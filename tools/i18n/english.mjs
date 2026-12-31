// Writes tools/i18n/en/partNN.json from the L(hinglish, english) pairs of a part that keeps both languages
// in its source (20, 21). Run after extract:
//   node tools/build-part.mjs 21 && node tools/i18n/extract.mjs 21 && node tools/i18n/english.mjs 21 && node tools/i18n/apply.mjs
// Strings without a pair (English questions, tables, titles) are the same in both editions.
import fs from "fs";
import { loadSource } from "./load.mjs";

const NUM = Number(process.argv[2]);
if (!NUM) {
  console.error("usage: node tools/i18n/english.mjs <part number>");
  process.exit(2);
}
const { pairs } = await import(`../part${NUM}/lang.mjs`);
await import(`../part${NUM}/index.mjs`);

const LABELS = { Kyun: "Why", Kaise: "How" };
const SAY = "Interview mein bolo: ";
const src = loadSource(NUM), en = {}, same = [], used = new Set();
for (const [k, s] of Object.entries(src)) {
  const body = s.startsWith(SAY) ? s.slice(SAY.length) : s;
  const t = pairs.get(body);
  if (t !== undefined) {
    used.add(body);
    en[k] = (body === s ? "" : "Say in the interview: ") + t;
  } else {
    en[k] = LABELS[s] || s;
    if (!LABELS[s]) same.push(s);
  }
}
fs.writeFileSync(new URL(`./en/part${NUM}.json`, import.meta.url), JSON.stringify(en, null, 1) + "\n");
console.log(`${used.size} translated, ${same.length} already English, ${pairs.size - used.size} unused pairs`);
[...pairs.keys()].filter((p) => !used.has(p)).forEach((p) => console.log("  unused: " + p.slice(0, 100)));
if (process.argv.includes("--list")) same.forEach((s) => console.log("  same: " + s));
