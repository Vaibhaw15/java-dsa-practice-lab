// Shared helpers for the English edition: which strings of a part are prose (translated),
// and the readable markup used in translation files (`code`, **bold**) <-> the site's \u0001 / \u0002 toggles.

// A literal ` or ** in the source is written \` / \*\* so it is not read as markup.
export const toReadable = (s) =>
  s.replace(/`/g, "\\`").replace(/\*\*/g, "\\*\\*").replace(/\u0001/g, "`").replace(/\u0002/g, "**");
export const fromReadable = (s) =>
  s.replace(/\\\*\\\*/g, "\u0003").replace(/\\`/g, "\u0004")
   .replace(/\*\*/g, "\u0002").replace(/`/g, "\u0001")
   .replace(/\u0003/g, "**").replace(/\u0004/g, "`");

/** Calls fn(get, set) for every prose string of a part (or of an index.json entry). */
export function eachString(part, fn) {
  const str = (obj, key) => {
    if (typeof obj[key] === "string" && obj[key].trim()) fn(obj[key], (v) => (obj[key] = v));
  };
  const list = (arr) => arr && arr.forEach((_, i) => str(arr, i));
  str(part, "title");
  str(part, "subtitle");
  list(part.intro);
  for (const s of part.sections || []) {
    str(s, "title");
    for (const m of s.methods || []) str(m, "name");            // index.json
    for (const b of s.blocks || []) {
      switch (b.t) {
        case "method": str(b, "name"); break;
        case "p": case "label": case "sub": case "remember": str(b, "x"); break;
        case "ul": case "ol": case "mistakes": list(b.items); break;
        case "table": b.rows.forEach(list); break;
        case "code": str(b, "title"); break;
        case "img": str(b, "cap"); break;
      }
    }
  }
}
