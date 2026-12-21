import { useEffect, useRef, useState } from "react";
import { Brain, RotateCcw, Copy, Check, CheckCircle2, Circle, Lightbulb, Info } from "lucide-react";
import JavaRunner, { restoreTargetId } from "./JavaRunner";
import { useStoredCode, useDone, toggleDone, markDone } from "../lib/store";

function useNearViewport(force) {
  const [vis, setVis] = useState(!!force);
  const ref = useRef(null);
  useEffect(() => {
    if (vis || !ref.current) return;
    if (!("IntersectionObserver" in window)) return setVis(true);
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setVis(true);
          io.disconnect();
        }
      },
      { rootMargin: "900px 0px" }
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [vis]);
  return [vis, ref];
}

const RECALL_STUB = "// Type the example from memory, then press Run.\n// Stuck? Use \"Show answer\".\n";

/** One editable, runnable example from the guide. */
export default function Practice({ block }) {
  const [code, setCode, reset, edited] = useStoredCode(block.id, block.x);
  const [recall, setRecall] = useState(false);
  const [draft, setDraft] = useState(RECALL_STUB);
  const [copied, setCopied] = useState(false);
  const done = useDone();
  const isDone = done.has(block.id);
  const [vis, ref] = useNearViewport(restoreTargetId() === block.id);

  const shownCode = recall ? draft : code;
  const onChange = recall ? setDraft : setCode;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shownCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {}
  };

  const actions = (
    <>
      <button
        type="button"
        className={`jr-chip ${recall ? "on" : ""}`}
        onClick={() => {
          if (!recall) setDraft(RECALL_STUB);
          setRecall((r) => !r);
        }}
        title={recall ? "Go back to the guide's code" : "Hide the code and type it from memory"}
      >
        <Brain size={12} /> {recall ? "Show answer" : "From memory"}
      </button>
      {!recall && edited && (
        <button type="button" className="jr-chip" onClick={reset} title="Restore the guide's original code">
          <RotateCcw size={12} /> Reset
        </button>
      )}
      <button type="button" className="jr-icon-btn" onClick={copy} title="Copy code">
        {copied ? <Check size={12} /> : <Copy size={12} />}
      </button>
      <button type="button" className={`jr-chip ${isDone ? "done" : ""}`} onClick={() => toggleDone(block.id)} title="Mark as practiced">
        {isDone ? <CheckCircle2 size={13} /> : <Circle size={13} />} {isDone ? "Practiced" : "Mark done"}
      </button>
    </>
  );

  const lines = (shownCode || "").split("\n").length;
  return (
    <div className="practice" ref={ref} id={block.id}>
      {block.patched && (
        <div className="note">
          <Info size={13} /> {block.patched}
        </div>
      )}
      {vis ? (
        <JavaRunner
          id={block.id}
          code={shownCode}
          onCodeChange={onChange}
          title={`${block.title || "Example"} · Main.java`}
          expected={block.expected ?? null}
          actions={actions}
          onResult={({ same }) => {
            if (same === true && (recall || edited)) markDone(block.id);
          }}
        />
      ) : (
        <div className="jr-shell jr-placeholder" style={{ minHeight: lines * 21 + 140 }}>
          <div className="jr-toolbar">
            <span className="jr-title">{block.title || "Example"} · Main.java</span>
          </div>
          <pre className="ph-code">{shownCode}</pre>
        </div>
      )}
      {recall && block.expected && (
        <p className="hint">
          <Lightbulb size={13} /> Goal: your program should print exactly what the guide shows. A green “Matches the guide” badge marks it practiced.
        </p>
      )}
    </div>
  );
}
