import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Blocks from "../components/Blocks";
import { pretty, plain } from "../lib/text";
import { useLang, flatFor, loadPart } from "../lib/lang";

export default function SectionView({ sectionId, anchor }) {
  const lang = useLang();
  const flat = flatFor(lang);
  const [state, setState] = useState({ id: null, lang: null, part: null });
  const meta = flat.find((s) => s.id === sectionId);

  useEffect(() => {
    if (!meta) return;
    let live = true;
    loadPart(meta.part.num, lang).then((part) => live && setState({ id: sectionId, lang, part }));
    return () => {
      live = false;
    };
  }, [sectionId, meta, lang]);

  const section =
    state.id === sectionId && state.lang === lang && state.part ? state.part.sections.find((s) => s.id === sectionId) : null;

  // scroll to a method (from search) or to the top
  useEffect(() => {
    if (!section) return;
    const el = anchor && document.getElementById(anchor);
    if (el) el.scrollIntoView({ block: "start" });
    else window.scrollTo({ top: 0 });
  }, [section, anchor]);

  if (!meta) return <p className="missing">That section doesn’t exist. <a href="#/">Back to the start</a></p>;
  const i = flat.indexOf(meta);
  const prev = flat[i - 1],
    next = flat[i + 1];

  return (
    <article className="section">
      <p className="crumbs">
        <a href="#/">Parts</a> / Part {meta.part.num}: {pretty(meta.part.title)}
      </p>
      <h1>{pretty(meta.title)}</h1>
      {meta.methods.length > 1 && (
        <nav className="chips" aria-label="Methods in this section">
          {meta.methods.map((m) => (
            <a key={m.id} href={`#/s/${meta.id}?m=${m.id}`}>
              {plain(m.name)}
            </a>
          ))}
        </nav>
      )}
      {section ? <Blocks blocks={section.blocks} /> : <div className="loading">Loading…</div>}
      <footer className="pager">
        {prev ? (
          <a href={`#/s/${prev.id}`}>
            <ArrowLeft size={15} />
            <span>
              <small>Previous</small>
              {pretty(prev.title)}
            </span>
          </a>
        ) : (
          <span />
        )}
        {next && (
          <a href={`#/s/${next.id}`} className="next">
            <span>
              <small>Next</small>
              {pretty(next.title)}
            </span>
            <ArrowRight size={15} />
          </a>
        )}
      </footer>
    </article>
  );
}
