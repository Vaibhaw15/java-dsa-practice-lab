// Writes tools/i18n/en/part20.json from the L(hinglish, english) pairs. Run after extract:
//   node tools/build-part.mjs 20 && node tools/i18n/extract.mjs 20 && node tools/part20/english.mjs && node tools/i18n/apply.mjs
// Strings without a pair (English questions, tables, titles) are the same in both editions.
import fs from "fs";
import { pairs } from "./lang.mjs";
import "./index.mjs";
import { loadSource } from "../i18n/load.mjs";

const LABELS = { Kyun: "Why", Kaise: "How" };
const SAY = "Interview mein bolo: ";
const src = loadSource(20), en = {}, same = [], used = new Set();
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
fs.writeFileSync(new URL("../i18n/en/part20.json", import.meta.url), JSON.stringify(en, null, 1) + "\n");
console.log(`${used.size} translated, ${same.length} already English, ${pairs.size - used.size} unused pairs`);
[...pairs.keys()].filter((p) => !used.has(p)).forEach((p) => console.log("  unused: " + p.slice(0, 100)));
if (process.argv.includes("--list")) same.forEach((s) => console.log("  same: " + s));
