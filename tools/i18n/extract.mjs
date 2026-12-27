// Writes tools/i18n/src/partNN.json: { "1": "prose string", ... } (unique strings, readable markup).
// Translators write tools/i18n/en/partNN.json with the same keys. Run: node tools/i18n/extract.mjs [partNum...]
import fs from "fs";
import { eachString, toReadable } from "./strings.mjs";

const data = new URL("../../src/data/", import.meta.url).pathname;
const out = new URL("./src/", import.meta.url).pathname;
const only = process.argv.slice(2).map(Number);
for (const f of fs.readdirSync(data).filter((f) => /^part\d+\.json$/.test(f))) {
  const num = Number(f.match(/\d+/)[0]);
  if (only.length && !only.includes(num)) continue;
  const part = JSON.parse(fs.readFileSync(data + f, "utf8"));
  const seen = new Map();
  let chars = 0;
  eachString(part, (s) => {
    const r = toReadable(s);
    if (!seen.has(r)) { seen.set(r, String(seen.size + 1)); chars += r.length; }
  });
  const obj = Object.fromEntries([...seen].map(([s, k]) => [k, s]));
  fs.writeFileSync(out + f, JSON.stringify(obj, null, 1) + "\n");
  console.log(f, seen.size, "strings", chars, "chars");
}
