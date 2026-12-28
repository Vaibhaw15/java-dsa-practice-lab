// Reads tools/i18n/src/partNN.json and every tools/i18n/en/partNN*.json (a part may be split into several files).
import fs from "fs";

const dir = new URL("./", import.meta.url).pathname;
export const srcFile = (num) => `${dir}src/part${String(num).padStart(2, "0")}.json`;

export function loadSource(num) {
  return JSON.parse(fs.readFileSync(srcFile(num), "utf8"));
}

export function loadEnglish(num) {
  const pre = `part${String(num).padStart(2, "0")}`;
  const en = {};
  for (const f of fs.readdirSync(dir + "en").filter((f) => f.startsWith(pre) && f.endsWith(".json")).sort())
    Object.assign(en, JSON.parse(fs.readFileSync(dir + "en/" + f, "utf8")));
  return en;
}

export const partNums = () =>
  fs.readdirSync(dir + "src").filter((f) => /^part\d+\.json$/.test(f)).map((f) => Number(f.match(/\d+/)[0])).sort((a, b) => a - b);
