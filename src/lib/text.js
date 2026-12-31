const SMALL = new Set(["and", "aur", "ka", "ke", "ki", "kab", "kya", "mein", "of", "the", "to", "vs", "for", "or", "se"]);
const KEEP = new Set(["DSA", "API", "IO", "FIFO", "LIFO", "XOR", "ASCII", "BFS", "DFS", "DP", "I/O", "QA"]);
const SPECIAL = { PRIORITYQUEUE: "PriorityQueue", HASHMAP: "HashMap", HASHSET: "HashSet", TREESET: "TreeSet", STRINGBUILDER: "StringBuilder", ARRAYLIST: "ArrayList" };

/** Headings come in ALL CAPS in the PDF; make them readable ("SORTING: Arrays.sort()" -> "Sorting: Arrays.sort()"). */
export function pretty(title) {
  if (!title) return "";
  return title
    .split(/(\s+)/)
    .map((w, i) => {
      const core = w.replace(/[^A-Za-z/]/g, "");
      if (!core || core !== core.toUpperCase() || core.length < 2 || /[a-z]/.test(w)) return w;
      if (SPECIAL[core]) return w.replace(core, SPECIAL[core]);
      if (KEEP.has(core)) return w;
      const lower = w.toLowerCase();
      if (i > 0 && SMALL.has(core.toLowerCase())) return lower;
      return lower.replace(/[a-z]/, (c) => c.toUpperCase());
    })
    .join("");
}

export const plain = (markup) => (markup || "").replace(/[\u0001\u0002]/g, "");
