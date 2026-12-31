// Builds a hand-written part (15, 16, ...) from tools/partNN/index.mjs:
//   node tools/build-part.mjs 15
// Writes src/data/partNN.json, runs every runnable example with javac/java (same wrapper as the site)
// to record its expected output, and adds or replaces the part in src/data/index.json.
//
// Content format (prose: `code` and **bold** become the site's inline markup):
//   section: { title, blocks?: [raw blocks], topics?: [topic | question] }
//   topic:    { name, star?, bonus?, idea[], steps?, pre?, code, title, cx?, mistakes?, remember }
//   question: { n?, q, star?, tag?, a (string | string[]), fig? (img blocks after a), pts?, table?, note? (after table), why?, how?, code?, ct?, codes?: [{x, t}],
//               run?, rt?, bad?, say?, after?: [raw blocks] }
//   image:    { t: "img", svg, cap? }  (inline SVG drawn with tools/svg.mjs; colours come from CSS, so it follows the theme)
import fs from "fs";
import path from "path";
import { spawn, spawnSync } from "child_process";
import { prepareJava } from "../src/lib/prepareJava.js";

const NUM = Number(process.argv[2]);
if (!NUM) {
  console.error("usage: node tools/build-part.mjs <part number>");
  process.exit(2);
}
const { intro, sections } = await import(`./part${NUM}/index.mjs`);
const dataDir = new URL("../src/data/", import.meta.url).pathname;

const md = (s) => s.replace(/\*\*(.+?)\*\*/g, "\u0002$1\u0002").replace(/`([^`]+)`/g, "\u0001$1\u0001");
const mdBlock = (b) => {
  const o = { ...b };
  if (typeof o.x === "string" && o.t !== "code" && o.t !== "out") o.x = md(o.x);
  if (o.items) o.items = o.items.map(md);
  if (typeof o.cap === "string") o.cap = md(o.cap);
  if (o.rows) o.rows = o.rows.map((r) => r.map((c) => c.replace(/\*\*|`/g, "")));
  return o;
};
const arr = (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

function topicBlocks(tp) {
  const out = [];
  out.push({ t: "method", name: (tp.star ? "⭐ " : "") + tp.name, tag: tp.star ? "VERY HIGH" : tp.bonus ? "BONUS" : "HIGH" });
  out.push({ t: "label", x: "Samjho (idea)" });
  tp.idea.forEach((x) => out.push({ t: "p", x }));
  if (tp.steps) out.push({ t: "label", x: "Steps" }, { t: "ol", items: tp.steps });
  (tp.pre || []).forEach((b) => out.push(b));
  out.push({ t: "code", kind: "run", title: tp.title, x: tp.code });
  if (tp.cx) out.push({ t: "label", x: "Complexity" }, { t: "p", x: tp.cx });
  if (tp.mistakes) out.push({ t: "mistakes", items: tp.mistakes });
  out.push({ t: "remember", x: "Yaad kaise rakhein: " + tp.remember });
  return out;
}

function questionBlocks(q) {
  const out = [];
  const head = (q.n ? `Q${q.n}. ` : "") + (q.star ? "⭐ " : "") + q.q;
  const m = { t: "method", name: head };
  if (q.star) m.tag = "VERY HIGH";
  else if (q.tag) m.tag = q.tag;
  out.push(m);
  arr(q.a).forEach((x) => out.push({ t: "p", x }));
  arr(q.fig).forEach((b) => out.push(b));
  if (q.pts) out.push({ t: "ul", items: q.pts });
  if (q.table) out.push({ t: "table", rows: q.table });
  arr(q.note).forEach((x) => out.push({ t: "p", x }));
  if (q.why) {
    out.push({ t: "label", x: "Kyun" });
    arr(q.why).forEach((x) => out.push({ t: "p", x }));
  }
  if (q.how) {
    out.push({ t: "label", x: "Kaise" });
    Array.isArray(q.how) ? out.push({ t: "ol", items: q.how }) : out.push({ t: "p", x: q.how });
  }
  if (q.code) out.push({ t: "code", kind: "syntax", title: q.ct || "Spring code (copy into your project)", x: q.code });
  arr(q.codes).forEach((c) => out.push({ t: "code", kind: "syntax", title: c.t, x: c.x }));
  if (q.run) out.push({ t: "code", kind: "run", title: q.rt || "Runnable demo (plain Java)", x: q.run });
  arr(q.after).forEach((b) => out.push(b));
  if (q.bad) out.push({ t: "mistakes", items: q.bad });
  if (q.say) out.push({ t: "remember", x: "Interview mein bolo: " + q.say });
  return out;
}

/** Like spawnSync, but does not block the other examples. */
function exec(cmd, args, { timeout, env }) {
  return new Promise((resolve) => {
    const p = spawn(cmd, args, { env, stdio: ["ignore", "pipe", "pipe"], timeout });
    let stdout = "", stderr = "";
    p.stdout.setEncoding("utf8").on("data", (d) => (stdout += d));
    p.stderr.setEncoding("utf8").on("data", (d) => (stderr += d));
    p.on("error", (e) => resolve({ status: -1, stdout, stderr: String(e) }));
    p.on("close", (status, signal) => resolve({ status, stdout, stderr: stderr || (signal ? `killed: ${signal} (timeout?)` : "") }));
  });
}

async function run(code) {
  const { source, className } = prepareJava(code);
  const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || "/tmp", `p${NUM}-`));
  try {
    fs.writeFileSync(path.join(tmp, className + ".java"), source);
    const env = { ...process.env, JAVA_TOOL_OPTIONS: "" };
    const c = await exec("javac", ["--release", "17", "-nowarn", "-Xlint:none", "-d", tmp, path.join(tmp, className + ".java")], { env });
    if (c.status !== 0) return { error: "COMPILE\n" + c.stderr };
    const r = await exec("java", ["-cp", tmp, className], { timeout: 20000, env });
    if (r.status !== 0) return { error: "RUNTIME\n" + r.stderr };
    return { out: r.stdout.replace(/\r/g, "").replace(/\s+$/, "") };
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

const rawBlocks = (sec) => [...(sec.blocks || []), ...(sec.topics || []).flatMap((t) => (t.q ? questionBlocks(t) : topicBlocks(t))), ...(sec.end || [])];

// Run all examples first, a few at a time: more would disturb the demos that measure time.
const JOBS = 4;
const results = new Map();
const todo = [...new Set(sections.flatMap(rawBlocks).filter((b) => b.t === "code" && b.kind === "run").map((b) => b.x))];
await Promise.all(Array.from({ length: JOBS }, async () => {
  for (let code; (code = todo.shift()) !== undefined; ) results.set(code, await run(code));
}));

let failures = 0, examples = 0;
const meta = { num: NUM, title: intro.title, subtitle: intro.subtitle, intro: intro.intro };
const part = { ...meta, sections: [] };
const idx = { ...meta, sections: [] };

sections.forEach((sec, si) => {
  const id = `p${NUM}-s${si}`;
  const blocks = rawBlocks(sec).map(mdBlock);
  const methods = [];
  let n = 0;
  blocks.forEach((b, bi) => {
    if (b.t === "method") {
      b.id = `${id}-m${bi}`;
      methods.push({ id: b.id, name: b.name });
    }
    if (b.t === "code") {
      b.id = `${id}-c${bi}`;
      b.kind = b.kind || "syntax";
      if (b.kind === "run") {
        const r = results.get(b.x);
        if (r.error) {
          failures++;
          console.log(`\n## ${b.id} ${b.title}\n${r.error.split("\n").slice(0, 8).join("\n")}`);
        } else b.expected = r.out;
        n++;
      }
    }
  });
  examples += n;
  part.sections.push({ title: sec.title, id, blocks });
  idx.sections.push({ id, title: sec.title, methods, examples: n });
});

console.log(`part ${NUM}: ${sections.length} sections, ${examples} examples, ${failures} failed`);
if (failures) process.exit(1);

const file = `part${String(NUM).padStart(2, "0")}.json`;
fs.writeFileSync(path.join(dataDir, file), JSON.stringify(part, null, 1) + "\n");
const index = JSON.parse(fs.readFileSync(path.join(dataDir, "index.json"), "utf8"));
const at = index.findIndex((p) => p.num === NUM);
if (at >= 0) index[at] = idx;
else index.push(idx);
index.sort((a, b) => a.num - b.num);
fs.writeFileSync(path.join(dataDir, "index.json"), JSON.stringify(index, null, 1) + "\n");
console.log(`wrote ${file} and updated index.json`);

// Rebuild the English edition so it picks up the new text (strings without a translation stay in Hinglish;
// to translate new ones: node tools/i18n/extract.mjs <num>, fill tools/i18n/en/, re-run apply).
const apply = spawnSync("node", [new URL("./i18n/apply.mjs", import.meta.url).pathname], { encoding: "utf8" });
console.log((apply.stdout || apply.stderr).trim().split("\n").pop());
