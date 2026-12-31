// Part 21 uses the same side-by-side L(hinglish, english) pairs as Part 20 (shared, because it reuses some Part 20 diagrams).
import { L, pairs } from "../part20/lang.mjs";
export { L, pairs };

/** Java / SQL / yml code. $~{ = a literal ${ */
export const j = (s, ...v) => String.raw(s, ...v).replaceAll("$~{", "${");

/** Question card. id = "topic.question" as in questions.json, which also gives the text and the number of posts.
 *  o.r = ["short title", "one-line answer"] for the revision sheet (older cards have it in revision.json). */
export const Q = (id, o) => ({ id, ...o });

/** "Follow-up questions" list: pairs of [hinglish, english]. */
export const F = (...items) => [
  { t: "label", x: "Follow-up questions" },
  { t: "ul", items: items.map(([hi, en]) => L(hi, en)) },
];

/** Diagrams of Parts 17 and 19 have a few Hinglish labels; the diagrams of this part are in simple English. */
const LABELS = {
  "user ki info": "information about the user",
  "Base64URL = sirf encoding, encryption NAHI → payload koi bhi padh sakta hai (password mat daalo)": "Base64URL is only encoding, NOT encryption → anyone can read the payload (no passwords in it)",
  "Payload badla → signature match nahi → 401.  Secret key sirf server ke paas.": "Payload changed → signature does not match → 401.  Only the server has the secret key.",
  "LOGIN: token kaise milta hai": "LOGIN: how you get the token",
  "Password galat → BadCredentialsException → 401 \"Invalid email or password\"": "Wrong password → BadCredentialsException → 401 \"Invalid email or password\"",
  "Permission / authority (kaam)": "Permission / authority",
  "1. AUTHENTICATION: Tum kaun ho?": "1. AUTHENTICATION: who are you?",
  "2. AUTHORIZATION: Tum kya kar sakte ho?": "2. AUTHORIZATION: what may you do?",
  "ya JWT token": "or a JWT",
  "galat": "wrong", "sahi": "right", "Galat ✗": "Wrong ✗",
  "Analogy: office gate pe guard ID card check karta hai": "Like a guard who checks your ID card at the office gate",
  "sabke liye (permitAll) ✓": "for everybody (permitAll) ✓", "USER role chahiye ✓": "needs role USER ✓", "sirf ADMIN ✗ → 403": "only ADMIN ✗ → 403",
  "Analogy: ID valid hai, par server room sirf ADMIN ke liye": "Your ID is valid, but the server room is only for ADMIN",
  "  Google pe login + consent (Allow)": "  login at Google + consent (Allow)", "  code app tak pahuncha": "  the code reaches the app",
  "back-channel: browser ko dikhta nahi": "back channel: the browser does not see it", "  user save/find → session ya apna JWT ✓": "  save / find the user → session or own JWT ✓",
  "Har partition: 1 leader (reads/writes) + followers (copy)": "Each partition: 1 leader (reads / writes) + followers (copies)",
  "Leader gira → ISR follower naya leader (KRaft controller)": "Leader down → an ISR follower becomes leader (KRaft controller)",
  "Eager (purana): sab ruk jaate hain": "Eager (old): everybody stops", "Cooperative sticky: sirf jo move hota hai": "Cooperative sticky: only what moves",
  "C1: (sab revoke) ⏸": "C1: (all revoked) ⏸", "poora group ruka ✗": "the whole group stopped ✗", "C1: P0 P1 chalte rahe ✓": "C1: P0 P1 keep running ✓", "sirf P2 ek pal ruka": "only P2 paused for a moment",
  "1s baad": "after 1 s", "2s baad": "after 2 s",
  "Non-blocking retry: main partition aage chalti rehti hai; fail message alag retry topics mein delay ke saath": "Non-blocking retry: the main partition goes on; the failed message waits in separate retry topics",
};
/** A diagram of another part, with a caption in both languages and English labels. */
export const cap = (img, hi, en) => {
  const b = Array.isArray(img) ? img[0] : img;
  return { ...b, svg: b.svg.replace(/>([^<]+)<\/text>/g, (m, t) => (LABELS[t] ? `>${LABELS[t]}</text>` : m)), cap: L(hi, en) };
};
