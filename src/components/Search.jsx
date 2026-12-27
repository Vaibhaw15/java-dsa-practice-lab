import { useEffect, useMemo, useRef, useState } from "react";
import { Search as SearchIcon, CornerDownLeft } from "lucide-react";
import { pretty, plain } from "../lib/text";
import { useLang, indexFor } from "../lib/lang";

const entries = {};
const entriesFor = (lang) => (entries[lang] ??= indexFor(lang).flatMap((p) => [
  ...p.sections.flatMap((s) => [
    { kind: "Section", label: pretty(s.title), sub: `Part ${p.num}: ${pretty(p.title)}`, href: `#/s/${s.id}` },
    ...s.methods.map((m) => ({
      kind: "Method",
      label: plain(m.name),
      sub: `Part ${p.num} · ${pretty(s.title)}`,
      href: `#/s/${s.id}?m=${m.id}`,
    })),
  ]),
]));

export default function Search({ open, onClose }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const lang = useLang();
  const ref = useRef(null);
  useEffect(() => {
    if (open) {
      setQ("");
      setSel(0);
      setTimeout(() => ref.current?.focus(), 20);
    }
  }, [open]);
  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    const ENTRIES = entriesFor(lang);
    if (!t) return ENTRIES.filter((e) => e.kind === "Method").slice(0, 12);
    const words = t.split(/\s+/);
    return ENTRIES.filter((e) => words.every((w) => (e.label + " " + e.sub).toLowerCase().includes(w))).slice(0, 30);
  }, [q, lang]);
  if (!open) return null;
  const go = (e) => {
    location.hash = e.href;
    onClose();
  };
  return (
    <div className="modal" onMouseDown={onClose}>
      <div className="palette" onMouseDown={(e) => e.stopPropagation()}>
        <div className="p-input">
          <SearchIcon size={16} />
          <input
            ref={ref}
            value={q}
            placeholder="Search methods and sections: sort, substring, PriorityQueue…"
            onChange={(e) => {
              setQ(e.target.value);
              setSel(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              else if (e.key === "ArrowDown") {
                e.preventDefault();
                setSel((s) => Math.min(s + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setSel((s) => Math.max(s - 1, 0));
              } else if (e.key === "Enter" && results[sel]) go(results[sel]);
            }}
          />
          <kbd>esc</kbd>
        </div>
        <ul>
          {results.map((r, i) => (
            <li key={r.href} className={i === sel ? "sel" : ""} onMouseEnter={() => setSel(i)} onClick={() => go(r)}>
              <span className={`k ${r.kind}`}>{r.kind}</span>
              <span className="l">{r.label}</span>
              <span className="s">{r.sub}</span>
              {i === sel && <CornerDownLeft size={13} />}
            </li>
          ))}
          {!results.length && <li className="none">Nothing matches “{q}”.</li>}
        </ul>
      </div>
    </div>
  );
}
