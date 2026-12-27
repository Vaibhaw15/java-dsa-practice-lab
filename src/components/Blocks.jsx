import { useState } from "react";
import { Copy, Check, AlertTriangle, Pin, Terminal, FileCode2 } from "lucide-react";
import { Rich } from "../lib/markup";
import { highlightJava } from "../lib/highlight";
import Practice from "./Practice";

export function StaticCode({ code, title, icon, onPlay }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="static-code">
      <div className="sc-bar">
        <span>
          {icon} {title}
        </span>
        <button
          type="button"
          className="jr-icon-btn"
          title="Copy"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              setCopied(true);
              setTimeout(() => setCopied(false), 1200);
            } catch {}
          }}
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
        </button>
      </div>
      <pre>
        <code>{highlightJava(code)}</code>
      </pre>
    </div>
  );
}

const FREQ = { "VERY HIGH": "vh", HIGH: "h", MEDIUM: "m", LOW: "l" };

function Block({ b }) {
  switch (b.t) {
    case "method":
      return null; // rendered by the group header
    case "label":
      return <h4 className="label">{b.x}</h4>;
    case "sub":
      return <h4 className="subhead">{b.x}</h4>;
    case "p":
      return (
        <p>
          <Rich text={b.x} />
        </p>
      );
    case "ul":
      return (
        <ul className="plain">
          {b.items.map((it, i) => (
            <li key={i}>
              <Rich text={it} />
            </li>
          ))}
        </ul>
      );
    case "ol":
      return (
        <ul className="plain numbered">
          {b.items.map((it, i) => (
            <li key={i}>
              {/* one wrapper: the li is a flex row, so loose text/code pieces would each become a column */}
              <span>
                <Rich text={it.replace(/^\d+\.\s*/, "")} />
              </span>
            </li>
          ))}
        </ul>
      );
    case "mistakes":
      return (
        <aside className="callout mistakes">
          <h5>
            <AlertTriangle size={14} /> Common mistakes
          </h5>
          <ul>
            {b.items.map((it, i) => (
              <li key={i}>
                <Rich text={it} />
              </li>
            ))}
          </ul>
        </aside>
      );
    case "remember":
      return (
        <aside className="callout remember">
          <Pin size={14} />
          <div>
            <strong>Remember</strong> <Rich text={b.x} />
          </div>
        </aside>
      );
    case "table": {
      const [head, ...rows] = b.rows;
      return (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {head.map((c, i) => (
                  <th key={i}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) => (
                    <td key={j}>{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    case "img":
      // Hand-drawn SVG diagrams from tools/partNN (our own content); colours come from CSS variables so they follow the theme.
      return (
        <figure className="diagram">
          <div className="diagram-svg" dangerouslySetInnerHTML={{ __html: b.svg }} />
          {b.cap && (
            <figcaption>
              <Rich text={b.cap} />
            </figcaption>
          )}
        </figure>
      );
    case "out":
      return (
        <div className="static-code out">
          <div className="sc-bar">
            <span>
              <Terminal size={12} /> {b.title || "Output"}
            </span>
          </div>
          <pre>{b.x}</pre>
        </div>
      );
    case "code":
      if (b.kind === "run") return <Practice block={b} />;
      if (b.kind === "diagram") return <StaticCode code={b.x} title="Diagram" icon={<FileCode2 size={12} />} />;
      if (b.kind === "reference")
        return <StaticCode code={b.x} title="Reference snippet (needs your own variables, copy it into the playground)" icon={<FileCode2 size={12} />} />;
      return <StaticCode code={b.x} title={b.title || "Syntax"} icon={<FileCode2 size={12} />} />;
    default:
      return null;
  }
}

/** Group blocks into one card per "Method:" header; blocks before the first header stay loose. */
export default function Blocks({ blocks }) {
  const groups = [];
  let cur = { head: null, items: [] };
  groups.push(cur);
  for (const b of blocks) {
    if (b.t === "method") {
      cur = { head: b, items: [] };
      groups.push(cur);
    } else cur.items.push(b);
  }
  return (
    <>
      {groups.map((g, gi) =>
        g.head ? (
          <section className="method" id={g.head.id} key={gi}>
            <header>
              <h3>{g.head.name}</h3>
              {g.head.tag && (
                <span className={`freq ${FREQ[g.head.tag] || "tag"}`}>
                  {FREQ[g.head.tag] ? `Frequency: ${g.head.tag.toLowerCase()}` : g.head.tag.toLowerCase()}
                </span>
              )}
            </header>
            <div className="method-body">
              {g.items.map((b, i) => (
                <Block b={b} key={i} />
              ))}
            </div>
          </section>
        ) : g.items.length ? (
          <div className="loose" key={gi}>
            {g.items.map((b, i) => (
              <Block b={b} key={i} />
            ))}
          </div>
        ) : null
      )}
    </>
  );
}
