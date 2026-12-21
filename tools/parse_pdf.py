#!/usr/bin/env python3
"""Parse the Java DSA Master Guide PDF into structured JSON (one file per part)."""
import json, re, sys, warnings
warnings.filterwarnings("ignore")
import pymupdf as fitz

PDF = sys.argv[1]
OUT = sys.argv[2]

COL = {
    "code": (0.15, 0.16, 0.13),
    "out": (0.05, 0.16, 0.12),
    "pink": (0.99, 0.89, 0.89),
    "yellow": (1.0, 0.95, 0.76),
    "navy": (0.12, 0.23, 0.37),
    "teal": (0.05, 0.49, 0.53),
}


def kind_of(fill):
    if not fill:
        return None
    k = tuple(round(v, 2) for v in fill)
    for n, c in COL.items():
        if all(abs(a - b) < 0.02 for a, b in zip(k, c)):
            return n
    return None


def span_style(sp):
    f = sp["font"]
    return ("mono" in f.lower(), "bold" in f.lower())


def line_markup(spans):
    """Prose line -> markup string. \x01 toggles code, \x02 toggles bold."""
    out = []
    code = bold = False
    for sp in spans:
        t = sp["text"]
        if not t:
            continue
        c, b = span_style(sp)
        if sp["font"].startswith("Helvetica"):
            c = b = False
        if c != code:
            out.append("\x01")
            code = c
        if b != bold and not c:
            out.append("\x02")
            bold = b
        out.append(t)
    if code:
        out.append("\x01")
    if bold:
        out.append("\x02")
    s = "".join(out)
    return s


def clean_markup(s):
    # merge adjacent toggles, trim spaces inside code toggles
    s = re.sub(r"\x01\s*\x01", "", s)
    s = re.sub(r"\x02\s*\x02", "", s)
    s = re.sub(r"\x01( +)", lambda m: m.group(1) + "\x01", s) if False else s
    return s


def code_line_text(spans, base_x, cw_default):
    """Rebuild a code line using x positions so indentation/alignment is exact."""
    sp0 = [s for s in spans if s["text"] != ""]
    if not sp0:
        return ""
    size = sp0[0]["size"]
    cw = size * 0.602
    s = ""
    for sp in sp0:
        col = int(round((sp["bbox"][0] - base_x) / cw))
        if col > len(s):
            s += " " * (col - len(s))
        s += sp["text"]
    return s.rstrip()


def parse():
    doc = fitz.open(PDF)
    elems_all = []  # list of (page_no, elem)
    for pno, page in enumerate(doc):
        H = page.rect.height
        draws = [d for d in page.get_drawings() if d["fill"] and d["rect"].width > 5]
        rects = []
        for d in draws:
            k = kind_of(d["fill"])
            if k:
                rects.append((k, d["rect"]))
        tabs = []
        try:
            tabs = page.find_tables().tables
        except Exception:
            pass
        tab_boxes = [fitz.Rect(t.bbox) for t in tabs]

        lines = []
        for b in page.get_text("dict", flags=fitz.TEXT_PRESERVE_WHITESPACE)["blocks"]:
            for ln in b.get("lines", []):
                spans = [s for s in ln["spans"]]
                if not "".join(s["text"] for s in spans).strip():
                    continue
                x0, y0, x1, y1 = ln["bbox"]
                if y0 > H - 45:  # footer
                    continue
                lines.append({"bbox": fitz.Rect(ln["bbox"]), "spans": spans})
        lines.sort(key=lambda l: (round(l["bbox"].y0, 0), l["bbox"].x0))

        elems = []

        # tables
        for t, tb in zip(tabs, tab_boxes):
            rows = t.extract()
            rows = [[(c or "").replace("\n", " ").strip() for c in r] for r in rows]
            elems.append({"y": tb.y0, "t": "table", "rows": rows})

        def in_table(l):
            c = l["bbox"]
            cx, cy = (c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2
            return any(tb.contains(fitz.Point(cx, cy)) for tb in tab_boxes)

        # assign lines to smallest containing rect
        assigned = {}
        for i, l in enumerate(lines):
            if in_table(l):
                continue
            c = l["bbox"]
            cx, cy = (c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2
            best = None
            for ri, (k, r) in enumerate(rects):
                if r.x0 - 1 <= cx <= r.x1 + 1 and r.y0 - 1 <= cy <= r.y1 + 1:
                    if best is None or r.get_area() < rects[best][1].get_area():
                        best = ri
            assigned[i] = best

        # group by rect
        groups = {}
        for i, ri in assigned.items():
            groups.setdefault(ri, []).append(i)

        used_pink = []
        for ri, idxs in groups.items():
            if ri is None:
                continue
            k, r = rects[ri]
            ls = [lines[i] for i in idxs]
            if k in ("code", "out"):
                base_x = min(
                    min(s["bbox"][0] for s in l["spans"] if s["text"].strip()) for l in ls
                )
                texts = []
                prev_y = None
                for l in ls:
                    texts.append(code_line_text(l["spans"], base_x, 5.0))
                # restore blank lines using vertical gaps
                res = []
                lh = min(l["bbox"].height for l in ls)
                for j, l in enumerate(ls):
                    if j > 0:
                        gap = l["bbox"].y0 - ls[j - 1]["bbox"].y1
                        nblank = int(round(gap / (lh * 0.95))) if gap > lh * 0.6 else 0
                        res.extend([""] * min(nblank, 3))
                    res.append(texts[j])
                elems.append({"y": r.y0, "t": k, "x": "\n".join(res).rstrip("\n"), "h": r.height})
            elif k == "yellow":
                txt = " ".join(clean_markup(line_markup(l["spans"])) for l in ls)
                elems.append({"y": r.y0, "t": "remember", "x": txt})
            elif k == "pink":
                used_pink.append((r.y0, ri, ls))
            elif k == "navy":
                # method header bar or table header (tables excluded earlier)
                big = [s for l in ls for s in l["spans"] if s["size"] > 12]
                name = " ".join(
                    "".join(s["text"] for s in l["spans"]).strip()
                    for l in ls
                    if any(s["size"] > 12 for s in l["spans"])
                )
                tag = " ".join(
                    "".join(s["text"] for s in l["spans"] if s["size"] <= 12).strip()
                    for l in ls
                )
                tag = re.sub(r"\s+", " ", tag).strip()
                elems.append({"y": r.y0, "t": "method", "name": re.sub(r"\s+", " ", name).strip(), "tag": tag})
            elif k == "teal":
                name = " ".join("".join(s["text"] for s in l["spans"]).strip() for l in ls)
                elems.append({"y": r.y0, "t": "section", "name": re.sub(r"\s+", " ", name).strip()})

        # pink boxes: combine stacked rects into one mistakes block
        used_pink.sort(key=lambda x: x[0])
        cur = None
        last_bottom = None
        for y, ri, ls in used_pink:
            r = rects[ri][1]
            if cur is not None and last_bottom is not None and r.y0 - last_bottom < 6:
                cur["ls"].extend(ls)
            else:
                if cur:
                    elems.append(finish_pink(cur))
                cur = {"y": y, "ls": list(ls)}
            last_bottom = r.y1
        if cur:
            elems.append(finish_pink(cur))

        # free lines (outside rects)
        free = [lines[i] for i, ri in assigned.items() if ri is None]
        free.sort(key=lambda l: (l["bbox"].y0, l["bbox"].x0))
        prose = None
        for l in free:
            spans = l["spans"]
            txt = "".join(s["text"] for s in spans).strip()
            first = spans[0]
            size = max(s["size"] for s in spans)
            y = l["bbox"].y0
            # label / subheading: bold navy
            if first["font"].endswith("Bold") and first["color"] == 0x1F3A5F:
                if prose:
                    elems.append(prose)
                    prose = None
                elems.append({"y": y, "t": "label", "x": re.sub(r"\s+", " ", txt)})
                continue
            if size >= 20 or (first["font"].endswith("Bold") and size > 12):
                if prose:
                    elems.append(prose)
                    prose = None
                elems.append({"y": y, "t": "title", "x": txt, "size": size})
                continue
            m = clean_markup(line_markup(spans))
            bullet = first["font"].startswith("Helvetica") and "•" in first["text"]
            if bullet:
                if prose:
                    elems.append(prose)
                prose = {"y": y, "t": "ul", "items": [m.replace("•", "", 1).strip()], "x0": l["bbox"].x0, "last": l["bbox"].y1}
                # consecutive bullets are merged later
                elems.append(prose)
                prose = None
                continue
            numbered = re.match(r"^\s*\d+\.\s", txt) and l["bbox"].x0 > 70
            if numbered:
                if prose:
                    elems.append(prose)
                    prose = None
                elems.append({"y": y, "t": "ol", "items": [m.strip()], "x0": l["bbox"].x0, "last": l["bbox"].y1})
                continue
            # continuation of bullet (indented) handled in merge pass
            if prose and l["bbox"].y0 - prose["last"] < 5 and abs(l["bbox"].x0 - prose["x0"]) < 4:
                prose["x"] += " " + m.strip()
                prose["last"] = l["bbox"].y1
            else:
                if prose:
                    elems.append(prose)
                prose = {"y": y, "t": "p", "x": m.strip(), "x0": l["bbox"].x0, "last": l["bbox"].y1}
        if prose:
            elems.append(prose)

        elems.sort(key=lambda e: e["y"])
        for e in elems:
            elems_all.append((pno, e))
    return elems_all


def finish_pink(cur):
    ls = cur["ls"]
    ls.sort(key=lambda l: (l["bbox"].y0, l["bbox"].x0))
    items = []
    title = None
    for l in ls:
        spans = l["spans"]
        t = "".join(s["text"] for s in spans).strip()
        if t.startswith("Common mistakes"):
            title = t
            continue
        m = clean_markup(line_markup(spans))
        if spans[0]["font"].startswith("Helvetica") and "•" in spans[0]["text"]:
            items.append(m.replace("•", "", 1).strip())
        elif items:
            items[-1] += " " + m.strip()
        else:
            items.append(m.strip())
    return {"y": cur["y"], "t": "mistakes", "items": items}


if __name__ == "__main__":
    elems = parse()
    json.dump([(p, e) for p, e in elems], open(OUT, "w"), ensure_ascii=False)
    print(len(elems), "elements")
