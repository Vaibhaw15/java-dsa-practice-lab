// Compile + run every example with the same wrapper the site uses and compare to the guide's printed output.
import fs from "fs";
import path from "path";
import { execFileSync, spawnSync } from "child_process";
import { prepareJava } from "../src/lib/prepareJava.js";

const dir = new URL("../src/data", import.meta.url).pathname;
const files = fs.readdirSync(dir).filter((f) => /^part\d+\.json$/.test(f)).sort();
const only = process.argv[2];
const results = [];
const norm = (s) => s.replace(/\r/g, "").split("\n").map((l) => l.replace(/\s+$/, "")).join("\n").trim();
let n = 0;
for (const f of files) {
  const part = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  for (const sec of part.sections) for (const b of sec.blocks) {
    if (b.t !== "code" || b.kind !== "run") continue;
    if (only && !b.id.startsWith(only)) continue;
    const { source, className } = prepareJava(b.x);
    const tmp = fs.mkdtempSync("/tmp/j-");
    fs.writeFileSync(path.join(tmp, className + ".java"), source);
    const c = spawnSync("javac", ["--release", "17", "-nowarn", "-Xlint:none", "-d", tmp, path.join(tmp, className + ".java")], { encoding: "utf8", env: { ...process.env, JAVA_TOOL_OPTIONS: "" } });
    let status, detail = "";
    if (c.status !== 0) { status = "compile"; detail = (c.stderr || "").split("\n").slice(0, 4).join("\n"); }
    else {
      const r = spawnSync("java", ["-cp", tmp, className], { encoding: "utf8", timeout: 20000, input: "", env: { ...process.env, JAVA_TOOL_OPTIONS: "" } });
      if (r.status !== 0) { status = "runtime"; detail = (r.stderr || "").split("\n").slice(0, 3).join("\n"); }
      else if (b.expected === undefined) status = "ran-no-expected";
      else if (norm(r.stdout) === norm(b.expected)) status = "match";
      else { status = "mismatch"; detail = "GOT:\n" + norm(r.stdout).slice(0, 300) + "\nEXP:\n" + norm(b.expected).slice(0, 300); }
    }
    fs.rmSync(tmp, { recursive: true, force: true });
    results.push({ id: b.id, status, detail, title: b.title });
    n++;
  }
}
const count = {};
results.forEach((r) => (count[r.status] = (count[r.status] || 0) + 1));
console.log(n, count);
fs.writeFileSync(new URL("./harness.json", import.meta.url).pathname, JSON.stringify(results, null, 1));
for (const r of results.filter((r) => r.status !== "match")) console.log("\n##", r.id, r.status, r.title, "\n" + r.detail);
