import React from "react";
import { javaLanguage } from "@codemirror/lang-java";
import { highlightCode, classHighlighter } from "@lezer/highlight";

export function highlightJava(code) {
  const tree = javaLanguage.parser.parse(code);
  const out = [];
  let k = 0;
  highlightCode(
    code,
    tree,
    classHighlighter,
    (text, cls) => out.push(cls ? <span key={k++} className={cls}>{text}</span> : text),
    () => out.push("\n")
  );
  return out;
}
