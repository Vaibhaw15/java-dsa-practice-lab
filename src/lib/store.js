import { useCallback, useEffect, useState } from "react";

const PFX = "javadsa:";

function read(key, fallback) {
  try {
    const v = localStorage.getItem(PFX + key);
    return v === null ? fallback : JSON.parse(v);
  } catch {
    return fallback;
  }
}
function write(key, value) {
  try {
    if (value === undefined || value === null) localStorage.removeItem(PFX + key);
    else localStorage.setItem(PFX + key, JSON.stringify(value));
  } catch {}
}

/** Your edits to one example. Stored only while they differ from the guide's code. */
export function useStoredCode(id, original) {
  const [code, setCode] = useState(() => read("code:" + id, original));
  const update = useCallback(
    (next) => {
      setCode(next);
      write("code:" + id, next === original ? null : next);
    },
    [id, original]
  );
  const reset = useCallback(() => update(original), [update, original]);
  return [code, update, reset, code !== original];
}

// ---- progress ("done" checkmarks) shared across the app
const listeners = new Set();
let doneSet = new Set(read("done", []));
function emit() {
  write("done", [...doneSet]);
  listeners.forEach((l) => l());
}
export function toggleDone(id) {
  doneSet = new Set(doneSet);
  doneSet.has(id) ? doneSet.delete(id) : doneSet.add(id);
  emit();
}
export function markDone(id) {
  if (doneSet.has(id)) return;
  doneSet = new Set(doneSet);
  doneSet.add(id);
  emit();
}
export function useDone() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => listeners.delete(l);
  }, []);
  return doneSet;
}

export function useLocal(key, initial) {
  const [v, setV] = useState(() => read(key, initial));
  const set = useCallback(
    (n) => {
      setV(n);
      write(key, n);
    },
    [key]
  );
  return [v, set];
}
