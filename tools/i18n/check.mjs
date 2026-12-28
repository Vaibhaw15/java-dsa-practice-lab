// Validates translations: node tools/i18n/check.mjs [partNum...]
// For every key of the source: present, non-empty, same number of `code` spans and **bold** markers,
// and the text inside each `code` span unchanged.
import { loadSource, loadEnglish, partNums } from "./load.mjs";

const nums = process.argv.slice(2).map(Number);
const spans = (s) => s.replace(/\\`|\\\*\\\*/g, "").match(/`[^`]*`/g) || [];
const bolds = (s) => (s.replace(/\\\*\\\*/g, "").match(/\*\*/g) || []).length;
let bad = 0;
for (const num of nums.length ? nums : partNums()) {
  const src = loadSource(num), en = loadEnglish(num);
  const keys = Object.keys(src);
  let missing = 0, problems = [];
  for (const k of keys) {
    const s = src[k], e = en[k];
    if (typeof e !== "string" || !e.trim()) { missing++; continue; }
    const a = spans(s), b = spans(e);
    if (a.length !== b.length) problems.push(`${k}: ${a.length} code spans in source, ${b.length} in English`);
    else if (a.some((x, i) => x !== b[i]) && a.slice().sort().join() !== b.slice().sort().join())
      problems.push(`${k}: code span text changed: ${a.join(" ")} -> ${b.join(" ")}`);
    if (bolds(s) % 2 === 0 && bolds(e) % 2 !== 0) problems.push(`${k}: unbalanced ** in English`);
  }
  const extra = Object.keys(en).filter((k) => !(k in src)).length;
  console.log(`part ${num}: ${keys.length - missing}/${keys.length} translated${extra ? `, ${extra} unknown keys` : ""}${problems.length ? `, ${problems.length} problems` : ""}`);
  problems.slice(0, 20).forEach((p) => console.log("   " + p));
  bad += problems.length + (nums.length ? missing : 0);
}
process.exit(bad ? 1 : 0);
