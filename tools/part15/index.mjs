import { intro, sections as s1 } from "./content1.mjs";
import { sections as s2 } from "./content2.mjs";

export { intro };
export const sections = [...s1, ...s2];
