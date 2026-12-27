// Writes tools/i18n/src/partNN.json: { "1": "prose string", ... } (unique strings, readable markup).
// Translators write tools/i18n/en/partNN.json with the same keys. Run: node tools/i18n/extract.mjs [partNum...]
// Keys are stable: a string already in the old source file keeps its key (so existing translations stay valid),
// new strings get new keys after the highest one, and strings that are gone are dropped.
import fs from "fs";
import { eachString, toReadable } from "./strings.mjs";

const data = new URL("../../src/data/", import.meta.url).pathname;
const out = new URL("./src/", import.meta.url).pathname;
const only = process.argv.slice(2).map(Number);
for (const f of fs.readdirSync(data).filter((f) => /^part\d+\.json$/.test(f))) {
  const num = Number(f.match(/\d+/)[0]);
  if (only.length && !only.includes(num)) continue;
  const part = JSON.parse(fs.readFileSync(data + f, "utf8"));
  const prev = fs.existsSync(out + f) ? JSON.parse(fs.readFileSync(out + f, "utf8")) : {};
  const oldKey = new Map(Object.entries(prev).map(([k, v]) => [v, k]));
  let next = Math.max(0, ...Object.keys(prev).map(Number)) + 1;
  const seen = new Map();
  let chars = 0, added = 0;
  eachString(part, (s) => {
    const r = toReadable(s);
    if (seen.has(r)) return;
    if (oldKey.has(r)) seen.set(r, oldKey.get(r));
    else { seen.set(r, String(next++)); added++; }
    chars += r.length;
  });
  const obj = Object.fromEntries([...seen].map(([s, k]) => [k, s]).sort((a, b) => a[0] - b[0]));
  fs.writeFileSync(out + f, JSON.stringify(obj, null, 1) + "\n");
  console.log(f, seen.size, "strings", chars, "chars", added ? `(${added} new)` : "");
}
