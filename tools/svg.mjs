// Tiny SVG builder for the diagrams in hand-written parts (rendered by the "img" block).
// Colours are CSS classes (see "SVG diagrams" in src/styles.css), so diagrams follow the light/dark theme.
//   box classes: acc, teal, good, bad, dash        text classes: t (title), s (small), m (mono), h (heading), tl, gd, bd
//   line classes: acc, bad, good

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const f = (n) => Math.round(n * 10) / 10;

export const svg = (w, h, ...kids) =>
  `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img">${kids.flat(Infinity).join("")}</svg>`;

export const text = (x, y, s, cls = "s", anchor = "middle") =>
  `<text x="${f(x)}" y="${f(y)}" class="${cls}" text-anchor="${anchor}">${esc(s)}</text>`;

/** lines: string | [string | [string, cls]]; first line is a title ("t"), the rest small ("s"). */
export function box(x, y, w, h, lines, { cls = "", r = 10 } = {}) {
  const L = (Array.isArray(lines) ? lines : [lines]).map((l, i) => (Array.isArray(l) ? l : [l, i === 0 ? "t" : "s"]));
  const lh = 17;
  const y0 = y + h / 2 - (L.length * lh) / 2 + 12.5;
  return (
    `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${r}" class="bx ${cls}"/>` +
    L.map(([s, c], i) => text(x + w / 2, y0 + i * lh, s, c)).join("")
  );
}

function head(x1, y1, x2, y2, cls) {
  const a = Math.atan2(y2 - y1, x2 - x1), L = 9, W = 4.5;
  const bx = x2 - L * Math.cos(a), by = y2 - L * Math.sin(a);
  const px = -Math.sin(a) * W, py = Math.cos(a) * W;
  return `<polygon points="${f(x2)},${f(y2)} ${f(bx + px)},${f(by + py)} ${f(bx - px)},${f(by - py)}" class="ah ${cls}"/>`;
}

/** pts: [[x, y], ...]; label is drawn above the middle of the first segment unless lx/ly are given. */
export function arrow(pts, { cls = "", label, lx, ly, lcls = "s", anchor = "middle", dash = false, both = false } = {}) {
  const d = pts.map((p, i) => (i ? "L" : "M") + f(p[0]) + " " + f(p[1])).join(" ");
  const n = pts.length;
  let s = `<path d="${d}" class="ln ${cls}"${dash ? ' stroke-dasharray="6 4"' : ""}/>` + head(...pts[n - 2], ...pts[n - 1], cls);
  if (both) s += head(...pts[1], ...pts[0], cls);
  if (label) {
    const ls = Array.isArray(label) ? label : [label];
    const x = lx ?? (pts[0][0] + pts[1][0]) / 2;
    const y = ly ?? (pts[0][1] + pts[1][1]) / 2 - 7 - (ls.length - 1) * 15;
    s += ls.map((l, i) => text(x, y + i * 15, l, lcls, anchor)).join("");
  }
  return s;
}

export const num = (x, y, n) =>
  `<circle cx="${f(x)}" cy="${f(y)}" r="10" class="num"/>` + text(x, y + 4, n, "numt");

/**
 * Sequence diagram.
 * actors: [name | [name, sub]]
 * msgs:   { from, to, label, sub?, ret? (dashed reply), cls? }  |  { note, from, to, cls? }  (box across lifelines)
 */
export function seq({ actors, w = 920, margin = 85, msgs, title }) {
  const n = actors.length;
  const span = (w - 2 * margin) / (n - 1);
  const X = (i) => margin + i * span;
  const bw = Math.min(span - 12, 160);
  const top = title ? 34 : 12;
  const out = [];
  if (title) out.push(text(w / 2, 20, title, "h"));
  let y = top + 50 + 34;
  let k = 0;
  const rows = [];
  for (const m of msgs) {
    if (m.note !== undefined) {
      const a = Math.min(m.from, m.to), b = Math.max(m.from, m.to);
      const x1 = X(a) - 70, x2 = X(b) + 70;
      const ls = Array.isArray(m.note) ? m.note : [m.note];
      const h = 12 + ls.length * 17;
      rows.push(box(x1, y - 16, x2 - x1, h, ls.map((l) => [l, "s"]), { cls: m.cls || "dash", r: 6 }));
      y += h + 18;
      continue;
    }
    k++;
    const x1 = X(m.from), x2 = X(m.to);
    const cls = m.cls || (m.ret ? "good" : "");
    if (m.from === m.to) {
      rows.push(arrow([[x1, y - 6], [x1 + 34, y - 6], [x1 + 34, y + 10], [x1 + 4, y + 10]], { cls }));
      rows.push(`<text x="${f(x1 + 44)}" y="${f(y + 6)}" class="s" text-anchor="start"><tspan class="h">${k}</tspan>  ${esc(m.label)}</text>`);
      if (m.sub) rows.push(text(x1 + 44, y + 21, m.sub, "m", "start"));
      y += m.sub ? 54 : 40;
      continue;
    }
    rows.push(arrow([[x1, y], [x2, y]], { cls, dash: !!m.ret }));
    rows.push(`<text x="${f((x1 + x2) / 2)}" y="${f(y - 7)}" class="s" text-anchor="middle"><tspan class="h">${k}</tspan>  ${esc(m.label)}</text>`);
    if (m.sub) rows.push(text((x1 + x2) / 2, y + 16, m.sub, "m"));
    y += m.sub ? 52 : 38;
  }
  const end = y - 10;
  actors.forEach((a, i) => {
    const [name, sub] = Array.isArray(a) ? a : [a];
    out.push(`<line x1="${f(X(i))}" y1="${top + 50}" x2="${f(X(i))}" y2="${f(end)}" class="ln life"/>`);
    out.push(box(X(i) - bw / 2, top, bw, 50, sub ? [name, sub] : [name], { cls: i === 0 ? "acc" : "teal" }));
  });
  out.push(...rows);
  return svg(w, end + 10, out);
}
