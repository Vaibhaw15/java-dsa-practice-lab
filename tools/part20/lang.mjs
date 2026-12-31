// Part 20 keeps both languages side by side: L(hinglish, english) returns the Hinglish text for the part
// and remembers the pair. tools/i18n/english.mjs turns the pairs into tools/i18n/en/part20.json.
export const pairs = new Map();
export const L = (hi, en) => {
  pairs.set(hi, en);
  return hi;
};
export const j = String.raw;
/** Question card: T(tag)(question, { star?, a, pts, table, code, run, bad, say, ... }) */
export const T = (tag) => (q, o) => ({ tag, q, ...o });
