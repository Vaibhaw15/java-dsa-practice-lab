#!/usr/bin/env python3
"""raw.json (page elements) -> data/partNN.json + data/index.json"""
import json, re, sys, os

RAW, OUTDIR = sys.argv[1], sys.argv[2]
os.makedirs(OUTDIR, exist_ok=True)
E = json.load(open(RAW))

LABEL_MAX = 62


def is_label(t):
    return t.endswith(":") and len(t) <= LABEL_MAX


def nm(s):
    """normalise inline markup: keep spaces outside code/bold toggles"""
    if not isinstance(s, str):
        return s
    toks = re.split(r"([\x01\x02])", s)
    out = []
    state = {"\x01": False, "\x02": False}
    buf = ""
    # rebuild: for each toggle region trim inner whitespace
    res = ""
    i = 0
    parts = re.split(r"(\x01[^\x01]*\x01|\x02[^\x02]*\x02)", s)
    for p in parts:
        if p and p[0] in "\x01\x02" and len(p) >= 2 and p[-1] == p[0]:
            inner = p[1:-1]
            lead = inner[: len(inner) - len(inner.lstrip())]
            trail = inner[len(inner.rstrip()):]
            core = inner.strip()
            res += lead + (p[0] + core + p[0] if core else "") + trail
        else:
            res += p
    return res


def slug(s):
    s = re.sub(r"[^a-zA-Z0-9]+", "-", s.lower()).strip("-")
    return s[:48] or "x"


parts = []
cur_part = None
cur_sec = None
pending_intro = False


def new_section(name):
    global cur_sec
    cur_sec = {"title": name, "blocks": []}
    cur_part["sections"].append(cur_sec)


# ---- pass 1: flatten into parts/sections with raw blocks
prev = None
for pno, e in E:
    t = e["t"]
    if t == "title" and re.match(r"PART \d+:", e["x"]):
        m = re.match(r"PART (\d+):\s*(.*)", e["x"])
        part_page = pno
        cur_part = {"num": int(m.group(1)), "title": m.group(2).strip(), "subtitle": "", "intro": [], "sections": []}
        parts.append(cur_part)
        cur_sec = None
        pending_intro = False
        subtitle_done = False
        continue
    if cur_part is None:
        continue
    if cur_sec is None:
        # cover-page area: subtitle + "Is part mein kya hai" list
        if t == "p" and not subtitle_done and e["y"] > 0:
            subtitle_done = True
            if "Interview-ready" not in e["x"]:
                cur_part["subtitle"] = e["x"].split(" Explanation in Hinglish")[0].strip()
        if t == "label" and e["x"].startswith("Is part mein"):
            pending_intro = True
            continue
        if t == "label" and "Colour" in e["x"]:
            pending_intro = False
        if t == "ul" and pending_intro:
            cur_part["intro"].append(e["items"][0])
        elif t == "p" and pending_intro and cur_part["intro"] and "Colour guide" not in e["x"] and not e["x"].startswith("Colour"):
            # wrapped bullet continuation
            if e.get("x0", 0) > 60:
                cur_part["intro"][-1] += " " + e["x"]
        if t == "section":
            new_section(e["name"])
        elif pno > part_page:
            # content before the first section bar: give it an implicit section
            new_section("Methods")
            cur_sec["blocks"].append((pno, e))
        continue
    if t == "section":
        new_section(e["name"])
        continue
    if t == "title":
        if e["x"].startswith("Java DSA"):
            continue
        e = dict(e, t="label")
    cur_sec["blocks"].append((pno, e))

# an implicit section that only holds a stray paragraph belongs to the next section
for p in parts:
    secs = p["sections"]
    for i in range(len(secs) - 2, -1, -1):
        if secs[i]["title"] == "Methods" and all(e["t"] == "p" for _, e in secs[i]["blocks"]) and i + 1 < len(secs):
            secs[i + 1]["blocks"] = secs[i]["blocks"] + secs[i + 1]["blocks"]
            del secs[i]

# part-1 cover page has a different layout: patch subtitle
for p in parts:
    if not p["subtitle"]:
        p["subtitle"] = ""

SUBS = {
    1: "Interview-ready notes for LeetCode, GeeksforGeeks, HackerRank and product-company interviews",
}


# ---- pass 2: clean blocks per section
def clean_blocks(raw):
    out = []
    # 2a: merge code/out split across pages
    merged = []
    for pno, e in raw:
        if (
            merged
            and e["t"] in ("code", "out")
            and merged[-1][1]["t"] == e["t"]
            and pno == merged[-1][0] + 1
            and e["y"] < 90
            and merged[-1][1]["y"] + merged[-1][1].get("h", 0) > 740
        ):
            merged[-1][1]["x"] += "\n" + e["x"]
            merged[-1] = (pno, merged[-1][1])
            continue
        merged.append((pno, dict(e)))
    seq = [e for _, e in merged]

    # 2b: labels: merge wrapped subheadings
    res = []
    for e in seq:
        if (
            e["t"] == "label"
            and res
            and res[-1]["t"] == "label"
            and not res[-1]["x"].endswith(":")
            and not is_label(res[-1]["x"])
            and 0 < e["y"] - res[-1]["y"] < 16
        ):
            res[-1]["x"] += " " + e["x"]
            continue
        res.append(e)
    seq = res

    # 2c: merge lists / continuation paragraphs
    res = []
    for e in seq:
        if e["t"] in ("ul", "ol") and res and res[-1]["t"] == e["t"]:
            res[-1]["items"].extend(e["items"])
            res[-1]["last"] = e.get("last")
            continue
        if (
            e["t"] == "p"
            and res
            and res[-1]["t"] in ("ul", "ol")
            and e.get("x0", 0) > res[-1].get("x0", 0) + 3
            and e["y"] - (res[-1].get("last") or 0) < 6
        ):
            res[-1]["items"][-1] += " " + e["x"]
            res[-1]["last"] = e.get("last")
            continue
        res.append(e)
    seq = res

    # 2d: build final blocks, attach labels to code and pair outputs
    final = []
    i = 0
    pending_label = None
    while i < len(seq):
        e = seq[i]
        t = e["t"]
        if t == "label":
            txt = e["x"]
            if is_label(txt):
                # lookahead: is the next real block code/out?
                nxt = seq[i + 1] if i + 1 < len(seq) else None
                if nxt and nxt["t"] in ("code", "out"):
                    pending_label = txt[:-1]
                else:
                    final.append({"t": "label", "x": txt[:-1]})
                    pending_label = None
            else:
                final.append({"t": "sub", "x": txt})
            i += 1
            continue
        if t == "code":
            blk = {"t": "code", "x": e["x"], "title": pending_label or ""}
            pending_label = None
            # look for output right after (optionally with 'Output:' label)
            j = i + 1
            if j < len(seq) and seq[j]["t"] == "label" and seq[j]["x"] == "Output:":
                j += 1
            if j < len(seq) and seq[j]["t"] == "out":
                blk["expected"] = seq[j]["x"]
                i = j
            final.append(blk)
            i += 1
            continue
        if t == "out":
            final.append({"t": "out", "x": e["x"], "title": pending_label or "Output"})
            pending_label = None
            i += 1
            continue
        pending_label = None
        if t == "method":
            name = re.sub(r"^Method:\s*", "", e["name"]).strip()
            tag = e.get("tag", "").strip()
            tag = re.sub(r"^FREQUENCY:\s*", "", tag).strip()
            final.append({"t": "method", "name": name, "tag": tag})
        elif t == "p":
            final.append({"t": "p", "x": nm(e["x"])})
        elif t in ("ul", "ol"):
            final.append({"t": t, "items": [nm(x) for x in e["items"]]})
        elif t == "remember":
            x = e["x"].replace("\x02Remember:\x02", "").strip()
            x = re.sub(r"^\s*Remember:\s*", "", x)
            final.append({"t": "remember", "x": nm(x)})
        elif t == "mistakes":
            final.append({"t": "mistakes", "items": [nm(x) for x in e["items"]]})
        elif t == "table":
            rows = e["rows"]
            if rows:
                keep = [c for c in range(len(rows[0])) if any(r[c].strip() for r in rows)]
                rows = [[r[c] for c in keep] for r in rows]
                rows = [[c.replace("IntStream/Strea m", "IntStream/Stream") for c in r] for r in rows]
            final.append({"t": "table", "rows": rows})
        i += 0 if t in ("code", "out") else 1
        if t in ("code", "out"):
            i += 1
    return final


DIAGRAM = {"p2-s1-c1", "p3-s0-c1", "p5-s0-c0", "p6-s0-c3", "p8-s0-c1", "p10-s1-c1", "p12-s2-c0"}
REFERENCE = {"p6-s2-c13", "p13-s4-c1"}
# two lines are cut off at the page edge in the source PDF; restore them
FIX_LINES = [
    ("Map<Integer, Integer> total = w.stream().collect(Collectors.groupingBy(String::length, TreeMap::new, Collectors.summingInt(String::len",
     "Map<Integer, Integer> total = w.stream().collect(Collectors.groupingBy(String::length, TreeMap::new, Collectors.summingInt(String::length)));"),
    ("Collectors.mapping(Map.Entry::getKey, Collectors.collectingAndThen(Collectors.toList(), l -> { Collections.sort(l); return l;",
     "Collectors.mapping(Map.Entry::getKey, Collectors.collectingAndThen(Collectors.toList(), l -> { Collections.sort(l); return l; }))));"),
]
# snippet lists alternatives that declare the same variable twice
FIX_RENAME = {"p5-s7-c0": ("Queue<Integer> q      = new ArrayDeque<>();", "Queue<Integer> q2     = new ArrayDeque<>();")}

idx = []
for p in parts:
    p["subtitle"] = p["subtitle"] or SUBS.get(p["num"], "")
    for si, s in enumerate(p["sections"]):
        s["blocks"] = clean_blocks(s["blocks"])
        name = s["title"]
        name = re.sub(r"^PART( \d+)? END:\s*REVISION SECTION", "Revision and practice", name)
        name = re.sub(r"^(\d+|[A-Z])\.\s*", "", name)
        s["title"] = name.strip()
        s["id"] = f"p{p['num']}-s{si}"
        # ids for method anchors
        for bi, b in enumerate(s["blocks"]):
            if b["t"] == "method":
                b["id"] = f"{s['id']}-m{bi}"
            if b["t"] == "code":
                b["id"] = f"{s['id']}-c{bi}"
                for a, c in FIX_LINES:
                    lines = b["x"].split("\n")
                    for li, ln in enumerate(lines):
                        if ln.strip().startswith(a[:60]) and ln.rstrip().endswith(a[-20:]):
                            ind = ln[: len(ln) - len(ln.lstrip())]
                            if a.startswith("Collectors.mapping"):
                                lines[li] = ind + c
                            else:
                                lines[li] = ind + c
                            b["patched"] = "A line of this example runs off the page in the PDF; the end of it has been restored."
                    b["x"] = "\n".join(lines)
                if b["id"] in FIX_RENAME:
                    a, c = FIX_RENAME[b["id"]]
                    b["x"] = b["x"].replace(a, c)
                    b["patched"] = "The PDF declares q twice (alternatives side by side); the second is renamed q2 so it compiles."
                if b["id"] in DIAGRAM:
                    b["kind"] = "diagram"
                elif b["id"] in REFERENCE:
                    b["kind"] = "reference"
                elif b["title"] == "Syntax":
                    b["kind"] = "syntax"
                else:
                    b["kind"] = "run"
    json.dump(p, open(os.path.join(OUTDIR, f"part{p['num']:02d}.json"), "w"), ensure_ascii=False)
    idx.append(
        {
            "num": p["num"],
            "title": p["title"],
            "subtitle": p["subtitle"],
            "intro": p["intro"],
            "sections": [
                {
                    "id": s["id"],
                    "title": s["title"],
                    "methods": [{"id": b["id"], "name": b["name"]} for b in s["blocks"] if b["t"] == "method"],
                    "examples": sum(1 for b in s["blocks"] if b["t"] == "code" and b.get("kind") == "run"),
                }
                for s in p["sections"]
            ],
        }
    )
json.dump(idx, open(os.path.join(OUTDIR, "index.json"), "w"), ensure_ascii=False, indent=1)
tot = sum(1 for p in parts for s in p["sections"] for b in s["blocks"] if b["t"] == "code")
print(len(parts), "parts", sum(len(p["sections"]) for p in parts), "sections", tot, "code blocks")
