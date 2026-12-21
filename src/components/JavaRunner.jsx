import { useEffect, useRef, useState } from "react";
import { Play, Loader2, Eraser, RefreshCw, Check, X, Eye, Code2 } from "lucide-react";
import JavaEditor from "./JavaEditor";
import { prepareJava, mapDiagnostics } from "../lib/prepareJava";

/*
 * <JavaRunner id code onCodeChange expected actions />
 *
 * Compiles and runs Java in the browser with CheerpJ's Java 17 runtime (javac
 * included). Adapted from the stream-atlas "Add in-browser Java runner" commit:
 *
 *  - public/java-runner/StreamAtlasLauncher.jar (source in java-runner/) compiles
 *    the code in memory and runs main() in a fresh class loader.
 *  - CheerpJ is downloaded on the first Run, never at page load, and shared by
 *    every runner on the page; runs are queued.
 *  - CheerpJ runs Java on the page's main thread: an infinite loop freezes the
 *    tab until reload. Memory grows ~25-35 MB per run, so after
 *    RELOAD_SUGGEST_RUNS the runner suggests a reload and after
 *    RELOAD_REQUIRED_RUNS pressing Run reloads the page and re-runs the example
 *    automatically (your edits are kept in localStorage).
 *
 * Additions for this site: snippets are wrapped in a main() (see
 * lib/prepareJava.js), compiler line numbers are mapped back to the editor, and
 * the output is compared with the output printed in the guide.
 */

const DEFAULT_CHEERPJ_URL = "https://cjrtnc.leaningtech.com/5.0/loader.js";
// CheerpJ maps "/app/" to the web server root, so public/java-runner/... lives here:
const DEFAULT_LAUNCHER_JAR = `/app${import.meta.env.BASE_URL}java-runner/StreamAtlasLauncher.jar`;
const LAUNCHER_CLASS = "StreamAtlasLauncher";

const RELOAD_SUGGEST_RUNS = 10;
const RELOAD_REQUIRED_RUNS = 15;
const RELOAD_SUGGEST_HEAP = { runs: 3, mb: 600 }; // Chrome only (performance.memory)
const RELOAD_REQUIRED_HEAP = { runs: 5, mb: 800 };
const RESTORE_KEY = "javadsa:restore";

// A reload triggered by the memory guard leaves a note about which example to re-run.
let restore = null;
if (typeof window !== "undefined") {
  try {
    const r = JSON.parse(sessionStorage.getItem(RESTORE_KEY) || "null");
    sessionStorage.removeItem(RESTORE_KEY);
    if (r && Date.now() - r.at < 60000) restore = r;
  } catch {}
}
export const restoreTargetId = () => (restore && restore.run ? restore.id : null);

let runtimePromise = null;
let queue = Promise.resolve();
let pending = 0;
let runCount = 0;
const reloadListeners = new Set();

function heapMB() {
  const m = typeof performance !== "undefined" && performance.memory;
  return m ? m.usedJSHeapSize / 1048576 : 0;
}
const reloadSuggested = () =>
  runCount >= RELOAD_SUGGEST_RUNS || (runCount >= RELOAD_SUGGEST_HEAP.runs && heapMB() > RELOAD_SUGGEST_HEAP.mb);
export const reloadRequired = () =>
  runCount >= RELOAD_REQUIRED_RUNS || (runCount >= RELOAD_REQUIRED_HEAP.runs && heapMB() > RELOAD_REQUIRED_HEAP.mb);

// CheerpJ writes System.out / System.err into the element with id="console".
function getConsoleEl() {
  let el = document.getElementById("console");
  if (!el) {
    el = document.createElement("pre");
    el.id = "console";
    el.setAttribute("aria-hidden", "true");
    el.style.display = "none";
    document.body.appendChild(el);
  }
  return el;
}

function ensureRuntime(cheerpjUrl) {
  if (!runtimePromise) {
    runtimePromise = (async () => {
      getConsoleEl();
      if (!window.cheerpjInit) {
        await new Promise((resolve, reject) => {
          const s = document.createElement("script");
          s.src = cheerpjUrl;
          s.async = true;
          s.onload = resolve;
          s.onerror = () => {
            s.remove();
            reject(new Error(`Could not load CheerpJ from ${cheerpjUrl}. Check your connection and try again.`));
          };
          document.head.appendChild(s);
        });
      }
      await window.cheerpjInit({ version: 17, status: "none" });
    })().catch((err) => {
      runtimePromise = null; // let the next click retry
      throw err;
    });
  }
  return runtimePromise;
}

/** Compile and run one Java source. Resolves to { exit, output, ms, prepared }. */
export function runJava(
  code,
  { cheerpjUrl = DEFAULT_CHEERPJ_URL, launcherJar = DEFAULT_LAUNCHER_JAR, onStatus = () => {}, onOutput = () => {} } = {}
) {
  const job = async () => {
    if (!runtimePromise) onStatus("loading");
    await ensureRuntime(cheerpjUrl);
    onStatus(runCount === 0 ? "warming" : "running");

    const prepared = prepareJava(code);
    const srcPath = `/str/${prepared.className}.java`;
    window.cheerpOSAddStringFile(srcPath, prepared.source);

    const con = getConsoleEl();
    con.textContent = "";
    const fix = (t) => mapDiagnostics(t, prepared.lineMap);
    const observer = new MutationObserver(() => onOutput(fix(con.textContent)));
    observer.observe(con, { childList: true, characterData: true, subtree: true });
    const t0 = performance.now();
    try {
      const exit = await window.cheerpjRunMain(LAUNCHER_CLASS, launcherJar, srcPath, prepared.className);
      const raw = con.textContent;
      if (exit === 1 && /ClassNotFoundException: StreamAtlasLauncher/.test(raw)) {
        throw new Error(
          `The Java runner couldn't load ${launcherJar.replace(/^\/app/, "")}. ` +
            "Make sure public/java-runner/StreamAtlasLauncher.jar is deployed."
        );
      }
      return { exit, output: fix(raw), ms: Math.round(performance.now() - t0), prepared };
    } finally {
      observer.disconnect();
      runCount++;
      if (reloadSuggested()) reloadListeners.forEach((fn) => fn());
    }
  };
  if (pending > 0) onStatus("queued");
  pending++;
  const p = queue.then(job, job).finally(() => pending--);
  queue = p.catch(() => {});
  return p;
}

const STATUS_TEXT = {
  idle: "Output",
  loading: "Loading Java runtime…",
  warming: "Compiling & running (first run warms up javac)…",
  queued: "Waiting for another run to finish…",
  running: "Compiling & running…",
  ok: "Finished",
  compile: "Compilation failed",
  runtime: "Exception thrown",
  nomain: "No main method",
  exit: "Exited",
  error: "Runner error",
};
const BUSY = new Set(["loading", "warming", "queued", "running"]);
const norm = (s) =>
  (s || "")
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.replace(/\s+$/, ""))
    .join("\n")
    .trim();

export default function JavaRunner({
  id = "scratch",
  code = "",
  onCodeChange = () => {},
  onResult = () => {},
  title = "Main.java",
  expected = null,
  actions = null,
  className = "",
}) {
  const [status, setStatus] = useState("idle");
  const [output, setOutput] = useState("");
  const [elapsed, setElapsed] = useState(null);
  const [exitCode, setExitCode] = useState(null);
  const [reloadSoon, setReloadSoon] = useState(false);
  const [showExpected, setShowExpected] = useState(false);
  const [match, setMatch] = useState(null); // null | true | false
  const [wrappedSrc, setWrappedSrc] = useState(null);
  const [showSrc, setShowSrc] = useState(false);
  const mounted = useRef(true);
  const outRef = useRef(null);
  const codeRef = useRef(code);
  codeRef.current = code;

  const autoRun = useRef(restore && restore.run && restore.id === id ? restore.code : null);

  useEffect(() => {
    mounted.current = true;
    const onReloadNeeded = () => mounted.current && setReloadSoon(true);
    reloadListeners.add(onReloadNeeded);
    if (reloadSuggested()) setReloadSoon(true);
    return () => {
      mounted.current = false;
      reloadListeners.delete(onReloadNeeded);
    };
  }, []);

  useEffect(() => {
    if (outRef.current) outRef.current.scrollTop = outRef.current.scrollHeight;
  }, [output]);

  const busy = BUSY.has(status);
  const busyRef = useRef(false);
  busyRef.current = busy;
  const safeSet = (fn) => mounted.current && fn();

  const run = async () => {
    if (busyRef.current) return;
    const source = codeRef.current;
    if (reloadRequired()) {
      reloadPage(true);
      return;
    }
    busyRef.current = true;
    setOutput("");
    setElapsed(null);
    setExitCode(null);
    setMatch(null);
    setStatus(runtimePromise ? "running" : "loading");
    try {
      const { exit, output: text, ms, prepared } = await runJava(source, {
        onStatus: (st) => safeSet(() => setStatus(st)),
        onOutput: (t) => safeSet(() => setOutput(t)),
      });
      safeSet(() => {
        setElapsed(ms);
        setOutput(text);
        setExitCode(exit);
        setWrappedSrc(prepared.wrapped ? prepared.source : null);
        setStatus(exit === 0 ? "ok" : exit === 1 ? "runtime" : exit === 2 ? "compile" : exit === 3 ? "nomain" : "exit");
        if (exit === 0 && expected != null) {
          const same = norm(text) === norm(expected);
          setMatch(same);
          setShowExpected(!same);
        }
      });
      onResult({ exit, same: exit === 0 && expected != null ? norm(text) === norm(expected) : null });
    } catch (err) {
      safeSet(() => {
        setStatus("error");
        setOutput(String(err && err.message ? err.message : err));
      });
    }
  };

  function reloadPage(thenRun = false) {
    setStatus("loading");
    setOutput("Reloading the page to free memory…");
    try {
      sessionStorage.setItem(RESTORE_KEY, JSON.stringify({ id, code: codeRef.current, run: thenRun, at: Date.now() }));
    } catch {}
    window.location.reload();
  }

  useEffect(() => {
    if (autoRun.current && code === autoRun.current) {
      autoRun.current = null;
      run();
    }
  });

  const tone = status === "ok" ? "ok" : ["compile", "runtime", "nomain", "exit", "error"].includes(status) ? "bad" : "";

  let placeholder = "Press Run (Ctrl/⌘ + Enter) to compile and run this code in your browser.";
  if (status === "loading") placeholder = "Downloading the Java runtime. This happens once per visit and takes a few seconds.";
  else if (busy) placeholder = "";
  else if (status === "ok") placeholder = "(no output)";

  return (
    <div className={`jr-shell ${className}`}>
      <div className="jr-toolbar">
        <span className="jr-title">{title}</span>
        <div className="jr-actions">
          {actions}
          <button type="button" className="jr-run-btn" onClick={() => run()} disabled={busy} title="Compile & run (Ctrl/⌘ + Enter)">
            {busy ? <Loader2 size={13} className="jr-spin" /> : <Play size={13} />}
            {busy ? "Running" : "Run"}
          </button>
        </div>
      </div>

      <JavaEditor value={code} onChange={onCodeChange} onRun={run} />

      <div className="jr-out-bar">
        <span className={`jr-status ${tone}`} aria-live="polite">
          {busy && <Loader2 size={12} className="jr-spin" />}
          {STATUS_TEXT[status]}
          {status === "exit" && exitCode !== null ? ` (code ${exitCode})` : ""}
          {elapsed !== null && <span className="jr-faint"> · {(elapsed / 1000).toFixed(2)}s</span>}
        </span>
        <span className="jr-out-tools">
          {match === true && (
            <span className="jr-badge good">
              <Check size={12} /> Matches the guide
            </span>
          )}
          {match === false && (
            <span className="jr-badge warn">
              <X size={12} /> Differs from the guide
            </span>
          )}
          {expected != null && !busy && (
            <button type="button" className="jr-chip" onClick={() => setShowExpected((v) => !v)} title="Output printed in the guide">
              <Eye size={12} /> {showExpected ? "Hide" : "Guide output"}
            </button>
          )}
          {wrappedSrc && !busy && (
            <button type="button" className="jr-chip" onClick={() => setShowSrc((v) => !v)} title="Your snippet was wrapped in a main()">
              <Code2 size={12} /> {showSrc ? "Hide program" : "Full program"}
            </button>
          )}
          {output && !busy && (
            <button
              type="button"
              className="jr-icon-btn"
              onClick={() => {
                setOutput("");
                setStatus("idle");
                setElapsed(null);
                setMatch(null);
              }}
              title="Clear output"
            >
              <Eraser size={12} />
            </button>
          )}
        </span>
      </div>
      <pre ref={outRef} className={`jr-out ${tone}`}>
        {output || placeholder}
      </pre>

      {showExpected && expected != null && (
        <div className="jr-expected">
          <div className="jr-expected-h">Output printed in the guide</div>
          <pre>{expected}</pre>
        </div>
      )}
      {showSrc && wrappedSrc && (
        <div className="jr-expected">
          <div className="jr-expected-h">What actually gets compiled (imports + main() added around your snippet)</div>
          <pre>{wrappedSrc}</pre>
        </div>
      )}

      {reloadSoon && !busy && (
        <div className="jr-reload">
          <span>
            The in-browser Java runtime is using a lot of memory. Reload to free it (your code and progress are kept). After a few more
            runs it reloads automatically.
          </span>
          <button type="button" className="jr-run-btn" onClick={() => reloadPage(false)}>
            <RefreshCw size={12} /> Reload
          </button>
        </div>
      )}
    </div>
  );
}
