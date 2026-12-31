# Java DSA Practice Lab

An interactive React site built from **Java DSA Master Guide** (14 parts, 205 pages).
Every example in the guide is an editor you can change and run. Java 17 compiles and runs in the browser.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/
```

The first **Run** downloads the CheerpJ runtime (a few seconds, once per visit), so you need internet access.

## What's in it

- **All 14 parts**: methods, syntax, parameters, tips, "common mistakes" and "remember" boxes, revision tables, coding problems.
- **Part 15: Interview Coding Prep** (not from the PDF): the most-asked interview programs (class design, strings, arrays, numbers,
  Java 8 streams, multithreading, DSA, design patterns, SOLID). Each topic has the idea, steps, runnable code, complexity,
  common mistakes and a "Yaad kaise rakhein" memory trick. ⭐ marks the must-do topics.
- **Part 16: Spring Boot Interview Q&A** (not from the PDF): 200 questions in 5 levels (basics, core, REST, JPA/Hibernate,
  security/caching/microservices/testing) plus 4+ years topics (internals, transactions, locking, performance, saga/outbox,
  idempotency, observability) and scenario questions. Spring code is shown to copy into a project (it can't run in the browser);
  16 runnable plain-Java demos show what Spring does inside (mini IoC container, DispatcherServlet, @Transactional proxy,
  dirty checking, N+1, JWT, circuit breaker, saga, rate limiter...).
- **Part 17: Authentication & Authorization** (not from the PDF): Spring Security + JWT in depth. 15 diagrams (filter chain,
  login and request flows, SecurityContext, JWT structure, BCrypt, 401 vs 403, RBAC, refresh token, session vs JWT, OAuth2),
  every core class explained, a complete project file by file (entity to controller), refresh token rotation, logout,
  CSRF/CORS/OAuth2, an interview script and scenario questions. 4 runnable demos, including a mini Spring Security.
- **Part 18: Resume Interview Prep + AWS** (not from the PDF): questions an interviewer asks on each line of a Java backend resume
  (multi-tenant auth with JWT/RBAC/KMS, Redis token management, sessions and audit, lockout and recovery, master data and
  consistency, pagination, a payment gateway integration, retries and circuit breakers, WebClient, exception handling,
  Firebase, PostgreSQL tuning), AWS with Spring Boot (SDK v2, credentials, Secrets Manager, RDS, KMS envelope encryption,
  IAM policies, ECR, GitHub Actions to ECS), behavioural questions and a last-day revision table. 11 diagrams, 4 runnable demos.
- **Part 19: Kafka Interview Prep** (not from the PDF): basics (topics, partitions, offsets, replicas, KRaft, Kafka vs RabbitMQ),
  producer (partitioning, ordering, acks, ISR, idempotence, batching), consumer (groups, rebalancing, timeouts, commits,
  parallelism), delivery guarantees and transactions, storage, a step-by-step Spring Boot integration (docker-compose to DLT),
  KafkaTemplate, @KafkaListener and AckMode, retries and DLT, testing, real-time scenarios, design, monitoring and security,
  Streams and Connect. 15 diagrams, 5 runnable demos.
- **Part 20: Multithreading Interview Prep** (based on the PDF *Java Multithreading & Concurrency: The Complete Guide*): threads and
  lifecycle, race conditions, volatile and the Java Memory Model, synchronized, every type of lock, wait/notify, thread pools,
  Future and CompletableFuture, virtual threads, atomics and CAS, concurrent collections, synchronizers, deadlock, ThreadLocal,
  10 coding problems and a last-day cheat sheet. 11 diagrams, 40 runnable demos.
- **Part 21: Interview Q&A**: all 344 questions of "Java & Spring Boot interview questions (0–5 years)" (18 topics collected from 50 interview
  posts), in the order and numbering of that PDF (Q12.10 = topic 12, question 10): Core Java, Collections, Multithreading, Java 8+, exceptions,
  Spring Core, Spring Boot, REST, JPA, microservices, security, SQL, Kafka and caching, design patterns and system design, 57 coding questions,
  testing and DevOps, front end, project and HR. It starts with the 27 most-asked questions and ends with a one-line revision table of every
  answer. Each question has a simple explanation, code, follow-up questions and an answer to say in the interview. 113 diagrams, 183 runnable demos.
- **612 runnable examples** (297 from the guide + 63 in Part 15 + 16 in Part 16 + 4 in Part 17 + 4 in Part 18 + 5 in Part 19 + 40 in Part 20 + 183 in Part 21), each with Run (Ctrl/Cmd + Enter), Reset, Copy and Mark done.
  - After a run it compares your output to the output printed in the guide ("Matches the guide").
  - **From memory** hides the code so you can rebuild it. Matching the guide's output marks it practiced.
- **Snippet mode**: examples are usually a few statements. The runner adds the standard imports and a `main()`
  (static methods go in the class, `class`/`record` declarations become top-level types).
  "Full program" under the output shows exactly what was compiled. Compiler line numbers are mapped back to your editor.
  Code that already has `static void main` is compiled as written.
- **Playground** with templates (snippet, LeetCode style, full program, fast input).
- **HI / EN switch** in the header: the original Hinglish text or an English edition of every part (code, outputs and diagram
  labels stay as they are). The choice is saved in your browser.
- **Search** (Ctrl/Cmd + K), light and dark themes, progress per part. Your edits and progress are saved in your browser.

## In-browser Java runner

Same approach as the stream-atlas commit "Add in-browser Java runner (CheerpJ, Java 17)":

- `src/components/JavaRunner.jsx`: loads CheerpJ lazily, queues runs, and guards memory
  (suggests a reload after 10 runs; after 15 it reloads and re-runs the example, keeping your edits).
- `public/java-runner/StreamAtlasLauncher.jar` (source and `build.sh` in `java-runner/`): compiles in memory and runs `main()` in a fresh class loader.

Limits: CheerpJ runs Java on the page's main thread, so an infinite loop freezes the tab until you reload it.
There is no keyboard input (`System.in` is empty); simulate input with a `StringReader`.

## Deploy

Any static host works (Netlify, Vercel, Cloudflare Pages, GitHub Pages). It uses hash routes, so no server rewrites are needed.
Under a sub-path build with `VITE_BASE=/your-repo/ npm run build` (the value must start and end with `/`).

## How the data was made

`src/data/*.json` was extracted from the PDF with `tools/parse_pdf.py` and `tools/assemble.py` (PyMuPDF; code and output blocks
are recognised by their fonts and box colours). `node tools/verify-examples.mjs` compiles and runs every example with the
same wrapper the site uses and compares to the guide's printed output: 293 of 297 match exactly and the other 4 print nothing in the guide.
Three small fixes to the source: two lines cut off at the page edge in the PDF were restored, and one example that declares `q` twice
renamed the second to `q2`. Those carry a note on the page.

Parts 15 to 21 are written by hand in `tools/part15/` to `tools/part21/`. `node tools/build-part.mjs 15` (or `16` to `21`) turns a part
into `src/data/partNN.json`, compiles and runs every example with `javac`/`java` (Java 17+) to record the expected output, and adds
the part to `index.json`. Inside the code templates, write `$~{` for a literal `${` (Spring placeholders).
Diagrams are inline SVG drawn with `tools/svg.mjs` (boxes, arrows, sequence diagrams) and shown by the `img` block; their colours
come from CSS variables, so they follow the light and dark themes.

## English edition

`node tools/i18n/extract.mjs` writes every prose string of each part to `tools/i18n/src/partNN.json` (`code` and **bold** as
readable markup). The English text lives in `tools/i18n/en/partNN*.json` under the same keys (a part may be split over
several files). Keys are stable: re-running extract keeps the key of every string that is still there and gives new strings
new keys, so only those need translating; `node tools/i18n/check.mjs` checks that every key is there and that code spans and bold markers survived.
`node tools/i18n/apply.mjs` builds `src/data/en/` (it runs at the end of `build-part.mjs` too). Strings are matched by their
Hinglish text, so translations keep working after a part is rebuilt, and anything untranslated falls back to Hinglish.

Parts 20 and 21 keep both languages side by side in their source as `L(hinglish, english)`. After changing one, run build-part, extract,
`node tools/i18n/english.mjs 21` (writes `tools/i18n/en/part21.json`) and apply.

