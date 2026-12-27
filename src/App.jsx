import { useEffect, useState } from "react";
import { Menu, Search as SearchIcon, Moon, Sun, TerminalSquare, ChevronRight, X } from "lucide-react";
import Home from "./views/Home";
import SectionView from "./views/SectionView";
import Playground from "./views/Playground";
import Search from "./components/Search";
import { pretty } from "./lib/text";
import { useDone, useLocal } from "./lib/store";
import { useIndex, useLang, setLang } from "./lib/lang";

function useRoute() {
  const [h, setH] = useState(() => window.location.hash);
  useEffect(() => {
    const f = () => setH(window.location.hash);
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  const [path, query = ""] = h.replace(/^#/, "").split("?");
  const params = new URLSearchParams(query);
  const m = path.match(/^\/s\/([\w-]+)/);
  if (m) return { name: "section", id: m[1], anchor: params.get("m") };
  if (path.startsWith("/play")) return { name: "play" };
  return { name: "home" };
}

function Sidebar({ route, open, onClose }) {
  const done = useDone();
  const index = useIndex();
  const currentPart = route.name === "section" ? Number(route.id.match(/^p(\d+)-/)?.[1]) : null;
  const [openPart, setOpenPart] = useState(currentPart);
  useEffect(() => {
    if (currentPart) setOpenPart(currentPart);
  }, [currentPart]);
  return (
    <>
      <div className={`scrim ${open ? "show" : ""}`} onClick={onClose} />
      <nav className={`sidebar ${open ? "open" : ""}`} aria-label="Guide contents">
        <div className="sb-head">
          <span>Contents</span>
          <button className="icon-btn only-mobile" onClick={onClose} aria-label="Close menu">
            <X size={16} />
          </button>
        </div>
        <a className={`sb-link top ${route.name === "play" ? "active" : ""}`} href="#/play" onClick={onClose}>
          <TerminalSquare size={14} /> Playground
        </a>
        {index.map((p) => {
          const total = p.sections.reduce((n, s) => n + s.examples, 0);
          const d = [...done].filter((id) => id.startsWith(`p${p.num}-`)).length;
          const isOpen = openPart === p.num;
          return (
            <div className="sb-part" key={p.num}>
              <button className={`sb-part-btn ${currentPart === p.num ? "current" : ""}`} onClick={() => setOpenPart(isOpen ? null : p.num)} aria-expanded={isOpen}>
                <ChevronRight size={13} className={isOpen ? "rot" : ""} />
                <span className="n">{p.num}</span>
                <span className="t">{pretty(p.title).replace(/\s*\(.*\)$/, "")}</span>
                <span className="c">{total ? `${d}/${total}` : ""}</span>
              </button>
              {isOpen && (
                <ul>
                  {p.sections.map((s) => (
                    <li key={s.id}>
                      <a className={route.id === s.id ? "active" : ""} href={`#/s/${s.id}`} onClick={onClose}>
                        {pretty(s.title).replace(/\s*\(.*\)$/, "")}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </nav>
    </>
  );
}

export default function App() {
  const route = useRoute();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const lang = useLang();
  const [theme, setTheme] = useLocal("theme", window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    document.documentElement.lang = lang === "en" ? "en" : "hi-Latn";
  }, [lang]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName) && !document.activeElement?.closest(".cm-editor"))) {
        e.preventDefault();
        setSearch(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="app">
      <header className="topbar">
        <button className="icon-btn only-mobile" onClick={() => setMenu(true)} aria-label="Open menu">
          <Menu size={18} />
        </button>
        <a className="brand" href="#/">
          <span className="logo" aria-hidden>
            <i />
            <i />
            <i />
          </span>
          Java DSA <b>Practice Lab</b>
        </a>
        <div className="spacer" />
        <button className="search-btn" onClick={() => setSearch(true)}>
          <SearchIcon size={14} /> <span>Search</span> <kbd>Ctrl K</kbd>
        </button>
        <div className="lang-switch" role="group" aria-label="Content language">
          <button className={lang === "hi" ? "on" : ""} onClick={() => setLang("hi")} aria-pressed={lang === "hi"} title="Hinglish (original)">
            HI
          </button>
          <button className={lang === "en" ? "on" : ""} onClick={() => setLang("en")} aria-pressed={lang === "en"} title="English">
            EN
          </button>
        </div>
        <button className="icon-btn" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Toggle theme" title="Toggle theme">
          {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </header>
      <div className="layout">
        <Sidebar route={route} open={menu} onClose={() => setMenu(false)} />
        <main>
          {route.name === "home" && <Home />}
          {route.name === "section" && <SectionView sectionId={route.id} anchor={route.anchor} />}
          {route.name === "play" && <Playground />}
        </main>
      </div>
      <Search open={search} onClose={() => setSearch(false)} />
    </div>
  );
}
