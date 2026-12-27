import { intro, sections as a } from "./a.mjs";
import { sections as b } from "./b.mjs";
import { sections as c } from "./c.mjs";
import { sections as d } from "./d.mjs";

export { intro };
// basics, producer, consumer, delivery, storage, Spring Boot integration (step by step), KafkaTemplate, listeners, errors, scenarios, design, production
export const sections = [...a, b[0], ...d, ...b.slice(1), ...c];
