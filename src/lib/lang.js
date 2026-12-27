import { useEffect, useState } from "react";
import indexHi from "../data/index.json";
import indexEn from "../data/en/index.json";

/**
 * Content language: "hi" (the original Hinglish) or "en" (English edition built by tools/i18n/apply.mjs).
 * Strings without a translation stay in Hinglish, so the English edition never has holes.
 */
const KEY = "javadsa:lang";
let lang = (() => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) === "en" ? "en" : "hi";
  } catch {
    return "hi";
  }
})();
const listeners = new Set();

export function setLang(next) {
  lang = next === "en" ? "en" : "hi";
  try {
    localStorage.setItem(KEY, JSON.stringify(lang));
  } catch {}
  listeners.forEach((l) => l());
}

export function useLang() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => listeners.delete(l);
  }, []);
  return lang;
}

export const indexFor = (l) => (l === "en" ? indexEn : indexHi);
export const useIndex = () => indexFor(useLang());

const flats = {};
/** Every section in reading order, with its part attached. */
export function flatFor(l) {
  return (flats[l] ??= indexFor(l).flatMap((p) => p.sections.map((s) => ({ ...s, part: p }))));
}

const hi = import.meta.glob("../data/part*.json");
const en = import.meta.glob("../data/en/part*.json");
const cache = {};
export function loadPart(num, l) {
  const f = `part${String(num).padStart(2, "0")}.json`;
  const key = (l === "en" && en["../data/en/" + f] ? "../data/en/" : "../data/") + f;
  if (!cache[key]) cache[key] = (key.includes("/en/") ? en : hi)[key]().then((m) => m.default);
  return cache[key];
}
