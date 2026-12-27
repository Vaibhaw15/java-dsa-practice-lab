import { intro, sections as a } from "./a.mjs";
import { sections as b } from "./b.mjs";
import { sections as c } from "./c.mjs";
import { sections as d } from "./d.mjs";

export { intro };
export const sections = [...a, ...b, ...c, ...d];
