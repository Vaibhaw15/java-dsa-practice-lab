/*
 * prepareJava(code) -> { source, className, lineMap, wrapped }
 *
 * The guide's examples are mostly snippets (a few statements, sometimes with a
 * helper class or a static method). Interview platforms give you a full class,
 * so the editor accepts both:
 *   - code that already has `static void main` is compiled as written
 *   - anything else is wrapped: statements go into main(), static methods and
 *     fields go into class Main, and class/record/enum/interface declarations
 *     become top-level types.
 * The standard interview imports are always added on line 1 (same line as the
 * first line of generated code, so line numbers stay simple), and lineMap lets
 * us translate javac's line numbers back to the editor's.
 */

const PRELUDE = "import java.util.*;import java.util.stream.*;import java.util.function.*;import java.io.*;";

const MAIN_RE = /\bstatic\s+void\s+main\s*\(/;
// Leading annotations on the same line are allowed: "@Component class Repo {", "@Retention(...) @interface X {}".
const ANNOTATIONS = String.raw`(?:@(?!interface\b)[\w.]+(?:\([^)]*\))?\s+)*`;
const TYPE_RE = new RegExp(
  "^" + ANNOTATIONS + String.raw`(?:(?:public|private|protected|abstract|final|static|sealed|non-sealed|strictfp)\s+)*(?:class|interface|enum|record|@interface)\s+\w`
);
const MEMBER_RE = new RegExp("^" + ANNOTATIONS + String.raw`(?:(?:public|private|protected|final|synchronized)\s+)*static\s+`);
const IMPORT_RE = /^import\s+[\w.*]+;/;

export function detectClassName(code) {
  const pub = code.match(/public\s+(?:(?:final|abstract|strictfp)\s+)*class\s+([A-Za-z_$][\w$]*)/);
  if (pub) return pub[1];
  const withMain = code.match(/class\s+([A-Za-z_$][\w$]*)[^{]*\{[\s\S]*?static\s+void\s+main\s*\(/);
  return withMain ? withMain[1] : "Main";
}

function stripComments(line) {
  return line.replace(/\/\/.*$/, "").trim();
}

export function prepareJava(code) {
  const lines = code.replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n");

  if (MAIN_RE.test(code)) {
    // Already a program: add the imports on line 1 and keep everything else.
    const first = PRELUDE + (lines[0] ?? "");
    return {
      source: [first, ...lines.slice(1)].join("\n"),
      className: detectClassName(code),
      lineMap: lines.map((_, i) => i + 1),
      wrapped: false,
    };
  }

  // Split into top-level chunks by indentation: a chunk starts on a line with
  // no indentation and runs over indented lines and lines starting with a
  // closing bracket / else / catch / finally.
  const chunks = [];
  let cur = null;
  const startsChunk = (ln) => {
    if (!ln.trim()) return false;
    if (/^\s/.test(ln)) return false;
    if (/^[}\])]/.test(ln)) return false;
    if (/^(else|catch|finally|while\s*\(.*\)\s*;)\b/.test(ln) && cur) return false;
    if (/^[.?:+\-*/&|]/.test(ln)) return false;
    return true;
  };
  lines.forEach((ln, i) => {
    if (startsChunk(ln)) {
      cur = { lines: [{ text: ln, n: i + 1 }] };
      chunks.push(cur);
    } else if (cur) {
      cur.lines.push({ text: ln, n: i + 1 });
    } else {
      // leading blank/indented lines: treat as a chunk of their own
      cur = { lines: [{ text: ln, n: i + 1 }] };
      chunks.push(cur);
    }
  });

  const imports = [], types = [], members = [], stmts = [];
  for (const c of chunks) {
    const head = stripComments(c.lines[0].text);
    if (IMPORT_RE.test(head)) imports.push(c);
    else if (TYPE_RE.test(head)) types.push(c);
    else if (MEMBER_RE.test(head)) members.push(c);
    else stmts.push(c);
  }

  const out = [];
  const map = [];
  const push = (text, n) => {
    out.push(text);
    map.push(n ?? null);
  };
  const pushChunk = (c, indent = "") => c.lines.forEach((l) => push(indent + l.text, l.n));

  // line 1: prelude + imports from the snippet
  const impText = imports.map((c) => c.lines.map((l) => l.text).join(" ")).join("");
  push(PRELUDE + impText, imports.length ? imports[0].lines[0].n : null);
  types.forEach((c) => {
    c.lines.forEach((l, k) => push(k === 0 ? l.text.replace(/^public\s+/, "") : l.text, l.n));
  });
  push("public class Main {");
  members.forEach((c) => pushChunk(c, "    "));
  push("    public static void main(String[] args) throws Exception {");
  stmts.forEach((c) => pushChunk(c, "        "));
  push("    }");
  push("}");

  return { source: out.join("\n"), className: "Main", lineMap: map, wrapped: true };
}

/** Rewrite "Main.java:12: error" from javac so the line is the editor's line. */
export function mapDiagnostics(text, lineMap, shownName = "Main.java") {
  if (!text) return text;
  return text.replace(/^(?:\S*\/)?[\w$]+\.java:(\d+):/gm, (m, ln) => {
    const orig = lineMap[Number(ln) - 1];
    return orig ? `${shownName}:${orig}:` : `${shownName}:`;
  });
}
