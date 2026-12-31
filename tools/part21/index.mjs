// Part 21: Interview Q&A. The order, numbers, question text and post counts come from questions.json, made from
// the PDF "Java & Spring Boot interview questions (0-5 years)" (18 topics, 344 questions from 50 interview posts).
// The cards are in t01.mjs ... t18.mjs (one file per topic) and top1-3.mjs (the most-asked questions of all topics).
import fs from "fs";
import { L } from "./lang.mjs";

const read = (f) => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), "utf8"));
const { top, topics } = read("./questions.json");
const revision = read("./revision.json");
const PER_PAGE = 10;

const cards = new Map();
for (const f of fs.readdirSync(new URL(".", import.meta.url)).filter((f) => /^(t\d\d[a-z]?|top\d)\.mjs$/.test(f)).sort())
  for (const c of (await import(`./${f}`)).cards) {
    if (cards.has(c.id)) throw new Error(`Q${c.id} is written twice (${f})`);
    cards.set(c.id, c);
  }

const missing = [], known = new Set();
const topicCards = topics.map((t, i) =>
  t.qs.flatMap(([q, posts], k) => {
    const id = `${i + 1}.${k + 1}`, c = cards.get(id);
    known.add(id);
    if (!c) return missing.push(id), [];
    const { r = revision[id], ...o } = c;
    if (!r) throw new Error(`Q${id} has no revision line`);
    return [{ ...o, n: id, q, r, posts, ...(posts && { tag: `${posts} POSTS` }) }];
  }));
for (const id of cards.keys()) if (!known.has(id)) throw new Error(`Q${id} is not in questions.json`);
if (missing.length) {
  console.log(`Part 21: ${missing.length} questions have no card: ${missing.join(" ")}`);
  if (!process.env.PARTIAL) process.exit(1);
}

export const intro = {
  num: 21,
  title: "INTERVIEW Q&A",
  subtitle: L("Java aur Spring Boot interviews (0-5 saal) ke 344 asli sawaal: samjho, diagram dekho, code chalao, aur interview mein kya bolna hai",
    "344 real questions from Java and Spring Boot interviews (0-5 years): understand it, see the diagram, run the code, and learn what to say in the interview"),
  intro: [
    L("Har card pe likha hai ki woh sawaal kitni interview posts mein aaya (23 posts = sabse common)", "Each card shows how many interview posts mentioned the question (23 posts = the most common)"),
    ...topics.map((t, i) => `${i + 1}. ${t.title}: ${t.qs.length} questions`),
  ],
};

const text = (id) => { const [a, b] = id.split("."); return topics[a - 1].qs[b - 1]; };
const pages = topicCards.flatMap((cs, i) => {
  const n = Math.max(1, Math.ceil(cs.length / PER_PAGE)), size = Math.ceil(cs.length / n);
  return Array.from({ length: n }, (_, p) => cs.slice(p * size, (p + 1) * size)).filter((x) => x.length).map((x) => ({
    title: `${i + 1}. ${topics[i].title}` + (n > 1 ? ` (Q${x[0].n} to Q${x.at(-1).n})` : ""),
    topics: x,
  }));
});

export const sections = [
  {
    title: "Start here: the 27 most-asked questions",
    blocks: [
      { t: "p", x: L("Sawaal 18 topics mein hain, aur har topic mein **sabse zyada pooche gaye sawaal pehle** aate hain. Number ka matlab: **Q2.3** = topic 2 (Collections) ka teesra sawaal. Time kam ho to pehle yeh 27 karo, phir har topic ke upar wale sawaal.",
        "The questions are in 18 topics, and in every topic **the most-asked questions come first**. How to read a number: **Q2.3** = the third question of topic 2 (Collections). If you are short of time, do these 27 first, then the top questions of each topic.") },
      { t: "table", rows: [["Posts", "No.", "Question"], ...top.map((id) => [String(text(id)[1]), `Q${id}`, text(id)[0]])] },
      { t: "remember", x: L("Har jawab ka format: **pehle 1 line mein definition, phir kaise kaam karta hai, phir apne project ka example**. Interviewer aage poochega to detail do.",
        "Format for every answer: **a one-line definition first, then how it works, then an example from your project**. Give more detail when the interviewer asks.") },
    ],
  },
  ...pages,
  {
    title: "Last-day revision: every answer in one line",
    blocks: [
      { t: "p", x: L("Interview se ek raat pehle sirf yeh page padho. Right column dhak ke khud jawab bolo, **zor se**.", "The night before the interview, read only this page. Cover the right column and say the answer yourself, **out loud**.") },
      ...topicCards.flatMap((cs, i) => cs.length ? [
        { t: "sub", x: `${i + 1}. ${topics[i].title}` },
        { t: "table", rows: [["Question", "One-line answer"], ...cs.map((c) => [`Q${c.n} ${c.r[0]}`, c.r[1]])] },
      ] : []),
      { t: "remember", x: L("Jawab nahi aata to chup mat raho. Bolo: 'Exactly yeh use nahi kiya, par main aise sochunga...' aur approach batao. Interviewer sochne ka tareeka dekhta hai.",
        "If you do not know the answer, do not stay silent. Say: 'I have not used exactly this, but I would approach it like this...' and explain. The interviewer looks at how you think.") },
    ],
  },
];
