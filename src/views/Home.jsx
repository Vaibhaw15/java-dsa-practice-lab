import { ArrowRight, TerminalSquare, CheckCircle2, BookOpen } from "lucide-react";
import { useIndex } from "../lib/lang";
import { useDone } from "../lib/store";
import { pretty } from "../lib/text";

export const totals = (part) => part.sections.reduce((n, s) => n + s.examples, 0);

export default function Home() {
  const done = useDone();
  const index = useIndex();
  const all = index.reduce((n, p) => n + totals(p), 0);
  const doneCount = [...done].filter((id) => /^p\d+-/.test(id)).length;
  return (
    <div className="home">
      <div className="hero">
        <p className="eyebrow">Java DSA Master Guide · interactive edition</p>
        <h1>
          Read it once.
          <br />
          <span>Then type it until it sticks.</span>
        </h1>
        <p className="lede">
          Every example from your guide is an editor you can change and run. Java 17 compiles in your browser, so there is nothing to install. Try the
          “From memory” button on any example to hide the code and rebuild it yourself.
        </p>
        <div className="cta">
          <a className="btn primary" href="#/s/p1-s0">
            Start with Part 1 <ArrowRight size={15} />
          </a>
          <a className="btn" href="#/play">
            <TerminalSquare size={15} /> Open the playground
          </a>
        </div>
        <ul className="stats">
          <li>
            <b>{index.length}</b> parts
          </li>
          <li>
            <b>{all}</b> runnable examples
          </li>
          <li>
            <b>{doneCount}</b> practiced
          </li>
        </ul>
      </div>

      <h2 className="grid-h">Parts</h2>
      <div className="parts-grid">
        {index.map((p) => {
          const total = totals(p);
          const d = [...done].filter((id) => id.startsWith(`p${p.num}-`)).length;
          return (
            <a className="part-card" key={p.num} href={`#/s/${p.sections[0].id}`}>
              <span className="pnum">{String(p.num).padStart(2, "0")}</span>
              <h3>{pretty(p.title)}</h3>
              <p>{p.subtitle}</p>
              <div className="meter" aria-label={`${d} of ${total} practiced`}>
                <i style={{ width: total ? `${(d / total) * 100}%` : 0 }} />
              </div>
              <span className="pmeta">
                <BookOpen size={12} /> {p.sections.length} sections · <CheckCircle2 size={12} /> {d}/{total} practiced
              </span>
            </a>
          );
        })}
      </div>
    </div>
  );
}
