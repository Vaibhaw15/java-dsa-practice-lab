import React from "react";

/** The extractor marks inline code with \u0001 and bold with \u0002 toggles. */
export function Rich({ text }) {
  if (!text) return null;
  const out = [];
  let code = false,
    bold = false,
    buf = "",
    k = 0;
  const flush = () => {
    if (!buf) return;
    let node = buf;
    if (code) node = <code key={k++}>{buf}</code>;
    else if (bold) node = <strong key={k++}>{buf}</strong>;
    out.push(node);
    buf = "";
  };
  for (const ch of text) {
    if (ch === "\u0001") {
      flush();
      code = !code;
    } else if (ch === "\u0002") {
      flush();
      bold = !bold;
    } else buf += ch;
  }
  flush();
  return <>{out}</>;
}
