// Builds the English edition: src/data/en/partNN.json and src/data/en/index.json.
// Strings are matched by their Hinglish text, so a translation still applies after a part is rebuilt;
// a string with no translation keeps its Hinglish text. Run after build-part: node tools/i18n/apply.mjs
import fs from "fs";
import { eachString, toReadable, fromReadable } from "./strings.mjs";
import { loadSource, loadEnglish, partNums } from "./load.mjs";

const data = new URL("../../src/data/", import.meta.url).pathname;
fs.mkdirSync(data + "en", { recursive: true });
const all = new Map();                                            // readable Hinglish -> raw English
let total = 0, done = 0;

for (const num of partNums()) {
  const file = `part${String(num).padStart(2, "0")}.json`;
  if (!fs.existsSync(data + file)) continue;
  const src = loadSource(num), en = loadEnglish(num);
  const dict = new Map();
  for (const [k, s] of Object.entries(src)) if (typeof en[k] === "string" && en[k].trim()) dict.set(s, fromReadable(en[k]));
  dict.forEach((v, k) => all.set(k, v));
  const part = JSON.parse(fs.readFileSync(data + file, "utf8"));
  let n = 0, hit = 0;
  eachString(part, (s, set) => {
    n++;
    const t = dict.get(toReadable(s));
    if (t !== undefined) { set(t); hit++; }
  });
  part.lang = "en";
  fs.writeFileSync(data + "en/" + file, JSON.stringify(part) + "\n");
  total += n; done += hit;
  console.log(`${file}: ${hit}/${n} strings in English`);
}

const index = JSON.parse(fs.readFileSync(data + "index.json", "utf8"));
for (const p of index) eachString(p, (s, set) => { const t = all.get(toReadable(s)); if (t !== undefined) set(t); });
fs.writeFileSync(data + "en/index.json", JSON.stringify(index) + "\n");
console.log(`total: ${done}/${total} strings in English; wrote src/data/en/`);
