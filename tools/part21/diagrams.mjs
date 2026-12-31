// Part 21 diagrams (most-asked interview questions).
import { svg, text, box, arrow, seq } from "../svg.mjs";
import { L } from "./lang.mjs";

const img = (s, cap) => ({ t: "img", svg: s, cap });
const frame = (x, y, w, h, cls = "dash") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" class="bx ${cls}"/>`;
/** A left-to-right row of boxes joined by arrows. */
const row = (items, { x = 20, y, w, h, gap }) =>
  items.map(([lines, cls], i) => [
    box(x + i * (w + gap), y, w, h, lines, { cls }),
    i ? arrow([[x + i * (w + gap) - gap, y + h / 2], [x + i * (w + gap), y + h / 2]]) : "",
  ]);

export const introduce = img(
  svg(920, 150,
    text(460, 24, "Introduce yourself: 4 parts, 60 to 90 seconds", "h"),
    row([
      [["1. Present", "role, years, main skills"], "acc"],
      [["2. Past", "1 or 2 projects + a number"], "teal"],
      [["3. Strength", "what you do well"], "teal"],
      [["4. Why here", "what you want next"], "good"],
    ], { y: 48, w: 195, h: 76, gap: 33 }),
  ),
  L("Present → Past → Strength → Why here", "Present → Past → Strength → Why here")
);

export const hashmap = img(
  svg(920, 330,
    text(460, 24, "put(key, value): from key to bucket", "h"),
    row([
      [["key.hashCode()", "any int"], "acc"],
      [["spread the bits", "h ^ (h >>> 16)"], ""],
      [["find the bucket", "(n - 1) & hash"], "teal"],
      [["equals() check", "replace or add"], "good"],
    ], { y: 42, w: 195, h: 56, gap: 33 }),
    [0, 1, 2, 3].map((i) => box(40, 125 + i * 48, 120, 38, [`bucket ${["0", "1", "2", "n - 1"][i]}`])),
    box(220, 125, 130, 38, ["A = 1"], { cls: "acc" }), arrow([[160, 144], [220, 144]]),
    box(220, 173, 130, 38, ["B = 2"], { cls: "acc" }), arrow([[160, 192], [220, 192]]),
    box(410, 173, 130, 38, ["C = 3"], { cls: "acc" }), arrow([[350, 192], [410, 192]], { label: "next" }),
    text(565, 197, "collision: linked list, O(k)", "t", "start"),
    text(220, 245, "empty (null)", "s", "start"),
    box(220, 269, 130, 38, ["tree root"], { cls: "good" }), arrow([[160, 288], [220, 288]]),
    text(375, 285, "long chain (more than 8 nodes, table size 64+):", "t", "start"),
    text(375, 303, "red-black tree, O(log k)", "s", "start"),
  ),
  L("HashMap = array of buckets. Ek hi bucket mein kai keys aayein to pehle linked list, phir lambi chain red-black tree ban jaati hai", "HashMap = an array of buckets. Several keys in one bucket form a linked list first, and a long chain becomes a red-black tree")
);

export const resize = img(
  svg(920, 215,
    text(460, 24, "Resize 16 to 32: a node stays, or moves by exactly 16", "h"),
    box(40, 85, 190, 56, ["old table (16)", "bucket 5: hash 5, 21, 37"], { cls: "acc" }),
    box(420, 50, 210, 56, ["new table (32)", "bucket 5: hash 5, 37"], { cls: "good" }),
    box(420, 130, 210, 56, ["new table (32)", "bucket 21: hash 21"], { cls: "teal" }),
    arrow([[230, 105], [420, 78]], { cls: "good", label: "hash & 16 is 0: stays", lx: 325, ly: 72 }),
    arrow([[230, 122], [420, 158]], { label: "hash & 16 is not 0: 5 + 16", lx: 325, ly: 172 }),
    text(660, 100, "threshold = capacity x 0.75", "t", "start"),
    text(660, 120, "16 x 0.75 = 12, so the 13th", "s", "start"),
    text(660, 137, "entry triggers the resize", "s", "start"),
  ),
  L("Resize mein table double hoti hai aur har node ya to usi index pe rehta hai, ya `index + oldCapacity` pe jaata hai", "On a resize the table doubles, and every node either keeps its index or moves to `index + oldCapacity`")
);

export const streamPipe = img(
  svg(920, 180,
    text(460, 24, "Nothing runs until the terminal operation asks for data", "h"),
    row([
      [["Source", "list.stream()"], "acc"],
      [["filter()", "intermediate, lazy"], ""],
      [["map()", "intermediate, lazy"], ""],
      [["collect()", "terminal, starts the work"], "good"],
    ], { y: 50, w: 195, h: 60, gap: 33 }),
    arrow([[800, 110], [800, 145], [120, 145], [120, 110]], { cls: "good" }),
    text(460, 166, "elements are pulled one at a time through the whole pipeline", "gd"),
  ),
  L("Intermediate operations sirf recipe banate hain; terminal operation khaana banata hai", "Intermediate operations only write the recipe; the terminal operation cooks the meal")
);

export const pickTool = img(
  svg(920, 250,
    text(460, 24, "Which one do I need?", "h"),
    box(20, 95, 190, 60, ["Shared mutable data?"], { cls: "acc" }),
    arrow([[115, 95], [115, 68], [300, 68]], { label: "just a flag", lx: 210, ly: 61 }),
    arrow([[210, 125], [300, 125]], { label: "one number", lx: 254, ly: 118 }),
    arrow([[115, 155], [115, 191], [300, 191]], { label: "many steps", lx: 210, ly: 184 }),
    box(300, 42, 220, 52, ["volatile", "visibility only"], { cls: "teal" }),
    box(300, 100, 220, 52, ["AtomicInteger / LongAdder", "visibility + atomic (CAS)"], { cls: "good" }),
    box(300, 165, 220, 52, ["synchronized / Lock", "visibility + atomic block"], { cls: "good" }),
    text(540, 72, "stop flag, config reference", "s", "start"),
    text(540, 130, "counter, sequence, hit count", "s", "start"),
    text(540, 195, "check then act, two fields that must change together", "s", "start"),
  ),
  L("Flag = volatile, ek number = Atomic, ek se zyada steps = lock", "Flag = volatile, one number = Atomic, more than one step = lock")
);

export const exceptionFlow = img(
  svg(920, 215,
    text(460, 24, "One place turns every exception into a clean response", "h"),
    row([
      [["Client", "GET /orders/99"], "acc"],
      [["Controller", "calls the service"], ""],
      [["Service", "throws NotFound"], "bad"],
    ], { y: 48, w: 200, h: 56, gap: 60 }),
    box(540, 145, 340, 52, ["@RestControllerAdvice", "the closest @ExceptionHandler is picked"], { cls: "teal" }),
    arrow([[640, 104], [640, 145]], { cls: "bad", label: "exception goes up", lx: 710, ly: 128 }),
    arrow([[540, 171], [120, 171], [120, 104]], { cls: "good" }),
    text(330, 163, "404 + error JSON", "gd"),
  ),
  L("Controller mein try-catch nahi: exception upar jaata hai aur ek hi class use JSON response banati hai", "No try-catch in controllers: the exception goes up and one class turns it into a JSON response")
);

export const filterChain = img(
  svg(920, 290,
    text(460, 24, "Security runs before your controller", "h"),
    box(15, 60, 110, 60, ["Request", "Bearer token"], { cls: "acc" }),
    frame(150, 42, 560, 130),
    text(430, 60, "SecurityFilterChain", "t"),
    [["CORS / CSRF", "origin checks"], ["Authentication", "who are you?"], ["Exception", "translation: 401 / 403"], ["Authorization", "are you allowed?"]].map(([a, b], i) =>
      box(162 + i * 137, 78, 126, 66, i === 2 ? ["Exception", "translation", "401 / 403"] : [a, b], { cls: i === 1 ? "teal" : i === 3 ? "good" : "" })),
    [0, 1, 2].map((i) => arrow([[288 + i * 137, 111], [299 + i * 137, 111]])),
    arrow([[125, 90], [162, 100]]),
    arrow([[699, 111], [750, 111]], { cls: "good" }),
    box(750, 78, 155, 66, ["DispatcherServlet", "then your controller"], { cls: "good" }),
    box(180, 215, 210, 56, ["AuthenticationManager", "checks user / token"], { cls: "teal" }),
    arrow([[330, 144], [300, 215]], { both: true }),
    box(500, 215, 230, 56, ["SecurityContextHolder", "stores the logged-in user"], { cls: "teal" }),
    arrow([[390, 243], [500, 243]], { label: "success", ly: 236 }),
    arrow([[620, 215], [636, 144]]),
  ),
  L("Pehle authentication (kaun ho), phir authorization (kya kar sakte ho). Dono controller se pehle", "First authentication (who you are), then authorization (what you may do). Both before the controller")
);

export const beanLife = img(
  svg(920, 260,
    text(460, 24, "Life of a singleton bean", "h"),
    row([
      [["1. Create", "constructor"], "acc"],
      [["2. Inject", "dependencies"], "acc"],
      [["3. Aware", "setBeanName ..."], ""],
      [["4. BPP before", "init"], "teal"],
    ], { y: 48, w: 190, h: 56, gap: 40 }),
    arrow([[805, 104], [805, 130]]),
    [["5. Init methods", "@PostConstruct ..."], ["6. BPP after init", "AOP proxy made here"], ["7. Ready", "used by the app"], ["8. Destroy", "@PreDestroy ..."]].map((l, i) => [
      box(710 - i * 230, 130, 190, 56, l, { cls: ["acc", "teal", "good", "bad"][i] }),
      i ? arrow([[940 - i * 230, 158], [900 - i * 230, 158]]) : "",
    ]),
    text(460, 220, "Init order: @PostConstruct, afterPropertiesSet(), custom initMethod", "t"),
    text(460, 242, "Destroy order: @PreDestroy, destroy(), custom destroyMethod"),
  ),
  L("Create → inject → init → use → destroy. BPP = BeanPostProcessor, proxy yahin banta hai", "Create → inject → init → use → destroy. BPP = BeanPostProcessor, this is where proxies are made")
);

export const requestLife = img(
  seq({
    title: "GET /orders/7 inside Spring MVC",
    actors: ["Client", ["Filters", "Tomcat, Security"], ["Dispatcher", "Servlet"], ["Handler", "Mapping + Adapter"], ["Controller", "+ Service"], "Database"],
    msgs: [
      { from: 0, to: 1, label: "HTTP request" },
      { from: 1, to: 2, label: "doFilter()" },
      { from: 2, to: 3, label: "which method?" },
      { from: 3, to: 4, label: "resolve args, call" },
      { from: 4, to: 5, label: "query" },
      { from: 5, to: 4, label: "rows", ret: true },
      { from: 4, to: 3, label: "return DTO", ret: true },
      { from: 3, to: 2, label: "JSON (Jackson)", ret: true },
      { from: 2, to: 0, label: "200 OK, back through the filters", ret: true },
    ],
  }),
  L("Filter → DispatcherServlet → HandlerMapping → HandlerAdapter → Controller → HttpMessageConverter → response", "Filter → DispatcherServlet → HandlerMapping → HandlerAdapter → Controller → HttpMessageConverter → response")
);

export const layers = img(
  svg(920, 190,
    text(460, 24, "One idea, three layers", "h"),
    row([
      [["@RestController", "HTTP in and out"], "acc"],
      [["@Service", "business rules, @Transactional"], "teal"],
      [["@Repository", "DB + exception translation"], "good"],
    ], { x: 30, y: 45, w: 250, h: 56, gap: 55 }),
    box(180, 135, 560, 40, ["All three are @Component: found by component scanning, made into beans"], { cls: "dash" }),
    [155, 460, 765].map((x) => arrow([[Math.min(Math.max(x, 210), 710), 135], [x, 101]])),
  ),
  L("Teeno `@Component` hi hain; naam layer batata hai aur `@Repository` exception translation bhi deta hai", "All three are `@Component`; the name tells the layer, and `@Repository` also adds exception translation")
);

export const txProxy = img(
  svg(920, 270,
    text(460, 24, "The caller gets a proxy, not your object", "h"),
    box(20, 95, 140, 60, ["Controller", "calls pay()"], { cls: "acc" }),
    arrow([[160, 125], [230, 125]]),
    frame(230, 45, 400, 160),
    text(430, 66, "Proxy (made by Spring)", "t"),
    text(250, 95, "1. begin: autocommit off", "s", "start"),
    text(250, 118, "2. call the real pay()", "s", "start"),
    text(250, 141, "3a. returned normally: COMMIT", "gd", "start"),
    text(250, 164, "3b. RuntimeException or Error: ROLLBACK", "bd", "start"),
    text(250, 187, "4. connection goes back to the pool", "s", "start"),
    arrow([[630, 125], [710, 125]]),
    box(710, 85, 190, 80, ["Real PaymentService", "pay() { ... }"], { cls: "good" }),
    arrow([[760, 165], [760, 215], [850, 215], [850, 165]], { cls: "bad" }),
    text(805, 240, "this.other(): skips the proxy,", "bd"),
    text(805, 257, "so no transaction logic", "bd"),
  ),
  L("Transaction ka kaam proxy karta hai. `this.method()` proxy ke bahar hai, isliye wahan annotation kaam nahi karta", "The proxy does the transaction work. `this.method()` never passes the proxy, so the annotation has no effect there")
);

const lens = (cx, cy, cls) => `<path d="M${cx} ${cy - 41.4} A50 50 0 0 1 ${cx} ${cy + 41.4} A50 50 0 0 1 ${cx} ${cy - 41.4}Z" class="bx ${cls}"/>`;
const circle = (cx, cy, cls = "") => `<circle cx="${cx}" cy="${cy}" r="50" class="bx ${cls}"/>`;
export const joins = img(
  svg(920, 190,
    ["INNER", "LEFT", "RIGHT", "FULL OUTER"].map((n, i) => {
      const x = 115 + i * 230, y = 90;
      return [
        text(x, 24, n + " JOIN", "h"),
        circle(x - 28, y, i === 1 || i === 3 ? "acc" : ""), circle(x + 28, y, i === 2 || i === 3 ? "acc" : ""),
        lens(x, y, "good"),
        text(x - 54, y + 4, "A", "t"), text(x + 54, y + 4, "B", "t"),
        text(x, 168, ["only matching rows", "all of A + matches", "all of B + matches", "everything from both"][i], "s"),
      ];
    }),
  ),
  L("A = left table, B = right table. Rang wala hissa result mein aata hai; jahan match nahi, wahan NULL", "A = left table, B = right table. The coloured area is in the result; where there is no match you get NULL")
);

export const slowSql = img(
  svg(920, 150,
    text(460, 24, "Measure first, change one thing, measure again", "h"),
    row([
      [["1. Find", "slow query log"], "acc"],
      [["2. EXPLAIN", "ANALYZE"], "teal"],
      [["3. Index", "where, join, order"], "good"],
      [["4. Rewrite", "fewer rows / cols"], "good"],
      [["5. Re-check", "same data size"], "acc"],
    ], { y: 50, w: 150, h: 66, gap: 32 }),
  ),
  L("Pehle plan dekho, phir index socho. Andaze se index mat banao", "Look at the plan first, then think about indexes. Do not add indexes by guessing")
);

export const nPlusOne = img(
  svg(920, 225,
    box(20, 20, 420, 190, [], { cls: "bad" }), box(480, 20, 420, 190, [], { cls: "good" }),
    text(230, 48, "N+1: 1 + 100 = 101 queries", "h"), text(690, 48, "JOIN FETCH: 1 query", "h"),
    text(40, 80, "SELECT * FROM orders              (100 rows)", "m", "start"),
    text(40, 104, "SELECT * FROM items WHERE order_id = 1", "m", "start"),
    text(40, 128, "SELECT * FROM items WHERE order_id = 2", "m", "start"),
    text(40, 152, "...", "m", "start"),
    text(40, 176, "SELECT * FROM items WHERE order_id = 100", "m", "start"),
    text(500, 80, "SELECT o.*, i.*", "m", "start"),
    text(500, 104, "FROM orders o", "m", "start"),
    text(500, 128, "JOIN items i ON i.order_id = o.id", "m", "start"),
    text(690, 176, "one network round trip", "gd"),
  ),
  L("List ke liye 1 query, phir har row ke child ke liye 1 aur: total N+1", "1 query for the list, then 1 more for the children of each row: N+1 in total")
);

export const idempotency = img(
  seq({
    title: "Same Idempotency-Key, only one charge",
    actors: ["Client", ["Payment API", "Spring Boot"], ["DB", "unique key"], "Gateway"],
    msgs: [
      { from: 0, to: 1, label: "POST /payments  key = abc" },
      { from: 1, to: 2, label: "INSERT key abc (PROCESSING)" },
      { from: 1, to: 3, label: "charge 500, same key" },
      { from: 3, to: 1, label: "success, txn 91", ret: true },
      { from: 1, to: 2, label: "save response (DONE)" },
      { note: "The response is lost: network timeout. The client retries.", from: 0, to: 1, cls: "bad" },
      { from: 0, to: 1, label: "POST /payments  key = abc" },
      { from: 1, to: 2, label: "INSERT fails: key exists" },
      { from: 1, to: 0, label: "saved response, txn 91", ret: true },
    ],
  }),
  L("Retry pe dobara charge nahi hota: pehle wala response wapas milta hai", "A retry does not charge again: the first response is returned")
);

export const circuit = img(
  svg(920, 250,
    text(460, 24, "Circuit breaker states", "h"),
    box(40, 90, 210, 70, ["CLOSED", "calls go through,", "failures are counted"], { cls: "good" }),
    box(670, 90, 210, 70, ["OPEN", "calls fail fast,", "fallback is used"], { cls: "bad" }),
    box(355, 165, 210, 70, ["HALF_OPEN", "a few trial calls"], { cls: "teal" }),
    arrow([[250, 110], [670, 110]], { cls: "bad", label: "failure rate over the limit (50%)" }),
    arrow([[720, 160], [565, 195]], { label: "after the wait time", lx: 700, ly: 200 }),
    arrow([[355, 195], [200, 160]], { cls: "good", label: "trials succeed", lx: 235, ly: 200 }),
    arrow([[540, 165], [670, 135]], { cls: "bad", label: "trial fails", lx: 575, ly: 145 }),
  ),
  L("Circuit breaker ghar ke MCB jaisa hai: fault pe trip, thodi der baad test, theek hai to wapas chaalu", "A circuit breaker works like the one at home: it trips on a fault, tests after a while, and closes again if all is well")
);

export const kafkaDup = img(
  seq({
    title: "Why a Kafka message comes twice, and how to ignore it",
    actors: ["Kafka", ["Consumer", "Spring Boot"], ["DB", "processed_events"]],
    msgs: [
      { from: 0, to: 1, label: "event e-101" },
      { from: 1, to: 2, label: "one transaction: INSERT e-101 + update the order" },
      { note: "Crash before the offset commit", from: 0, to: 1, cls: "bad" },
      { from: 0, to: 1, label: "event e-101 again" },
      { from: 1, to: 2, label: "INSERT e-101: duplicate key" },
      { from: 1, to: 0, label: "skip the work, commit the offset", ret: true },
    ],
  }),
  L("At-least-once delivery: duplicate aana normal hai, use dobara process karna bug hai", "At-least-once delivery: getting a duplicate is normal, processing it twice is the bug")
);

export const comms = img(
  svg(920, 260,
    box(15, 15, 430, 230, [], { cls: "dash" }), box(475, 15, 430, 230, [], { cls: "dash" }),
    text(230, 42, "Synchronous: I wait for the answer", "h"), text(690, 42, "Asynchronous: I leave a message", "h"),
    box(40, 95, 130, 60, ["Order"], { cls: "acc" }), box(290, 95, 130, 60, ["Inventory"], { cls: "teal" }),
    arrow([[170, 112], [290, 112]], { label: "HTTP / gRPC" }), arrow([[290, 140], [170, 140]], { cls: "good", dash: true }),
    text(230, 160, "answer", "gd"),
    text(230, 195, "RestClient, OpenFeign, WebClient, gRPC", "t"), text(230, 218, "Inventory is down: Order is affected"),
    box(495, 95, 110, 60, ["Order"], { cls: "acc" }), box(645, 95, 90, 60, ["Broker"], { cls: "good" }),
    box(790, 65, 100, 44, ["Email"], { cls: "teal" }), box(790, 135, 100, 44, ["Invoice"], { cls: "teal" }),
    arrow([[605, 125], [645, 125]]), arrow([[735, 115], [790, 90]]), arrow([[735, 135], [790, 157]]),
    text(690, 205, "Kafka, RabbitMQ, SQS", "t"), text(690, 226, "Email is down: the message waits"),
  ),
  L("Turant jawab chahiye to sync; 'ho gaya, baaki log dekh lein' to async", "Need the answer now: sync. 'It happened, others can react': async")
);

export const saga = img(
  svg(920, 260,
    text(460, 24, "Saga: local transactions + compensation", "h"),
    row([
      [["Order Service", "T1: create order"], "good"],
      [["Payment Service", "T2: take payment"], "good"],
      [["Inventory Service", "T3: reserve stock FAILS"], "bad"],
    ], { x: 40, y: 50, w: 220, h: 60, gap: 90 }),
    box(350, 170, 220, 56, ["C2: refund payment"], { cls: "teal" }), box(40, 170, 220, 56, ["C1: cancel order"], { cls: "teal" }),
    arrow([[770, 110], [770, 198], [570, 198]], { cls: "bad", label: "undo", lx: 670, ly: 190 }),
    arrow([[350, 198], [260, 198]], { cls: "bad" }),
    text(460, 250, "Compensation runs in reverse order; every step must be idempotent"),
  ),
  L("Rollback nahi hota, ulta kaam hota hai: payment ka refund, order ka cancel", "There is no rollback, there is an opposite action: refund the payment, cancel the order")
);

export const slowApi = img(
  svg(920, 300,
    text(460, 24, "Where do the 4 seconds go?", "h"),
    box(300, 42, 320, 50, ["1. Trace of one slow request", "which span takes the time?"], { cls: "acc" }),
    [
      ["Database", "slow query, N+1,", "locks, pool wait", "EXPLAIN ANALYZE"],
      ["Code", "loops, big JSON,", "sequential calls", "profiler / JFR"],
      ["JVM", "GC pauses, heap,", "blocked threads", "GC log, thread dump"],
      ["Network", "slow downstream,", "no timeout, DNS", "trace, client metrics"],
    ].map(([a, b, c, d], i) => [
      arrow([[460, 92], [122 + i * 226, 130]]),
      box(20 + i * 226, 130, 204, 100, [a, b, c, [d, "m"]], { cls: ["good", "teal", "teal", "good"][i] }),
    ]),
    box(180, 252, 560, 38, ["2. Fix the biggest one, 3. compare p95 before and after"], { cls: "dash" }),
  ),
  L("Pehle measure karo ki time kahan ja raha hai, phir fix. Andaze se nahi", "First measure where the time goes, then fix. Do not guess")
);

export const incident = img(
  svg(920, 160,
    text(460, 24, "Production failure: stop the damage first, find the cause second", "h"),
    row([
      [["1. Detect", "alert, impact"], "bad"],
      [["2. Mitigate", "rollback, flag off"], "acc"],
      [["3. Diagnose", "logs, metrics, trace"], "teal"],
      [["4. Fix", "test, small deploy"], "good"],
      [["5. RCA", "5 whys, actions"], "good"],
    ], { y: 52, w: 152, h: 70, gap: 30 }),
    text(460, 148, "Keep a timeline from the first minute: the RCA is written from it"),
  ),
  L("Detect → Mitigate → Diagnose → Fix → RCA", "Detect → Mitigate → Diagnose → Fix → RCA")
);

const cells = "abcabcbb".split("");
const win = (y, l, r, note, cls) => [
  cells.map((c, i) => box(40 + i * 48, y, 42, 38, [c], { cls: i >= l && i <= r ? cls : "", r: 6 })),
  text(445, y + 24, note, "t", "start"),
];
export const sliding = img(
  svg(920, 210,
    text(460, 24, "Sliding window on \"abcabcbb\"", "h"),
    win(42, 0, 2, "right = 2: window abc, best = 3", "good"),
    win(95, 0, 3, "right = 3: 'a' repeats (last seen at 0)", "bad"),
    win(148, 1, 3, "left jumps to 0 + 1 = 1: window bca, best stays 3", "good"),
  ),
  L("Repeat mila to `left` ko purane wale character ke ek aage le jao", "When a repeat is found, move `left` to one past the old position of that character")
);

// ------------------------------------------------------------ Core Java
export const platform = img(
  svg(920, 260,
    text(460, 24, "Compile once, run on any JVM", "h"),
    box(20, 95, 150, 60, ["Hello.java", "source code"], { cls: "acc" }),
    arrow([[170, 125], [290, 125]], { label: "javac" }),
    box(290, 95, 170, 60, ["Hello.class", "bytecode, same everywhere"], { cls: "good" }),
    ["Windows", "Linux", "macOS"].map((os, i) => [
      arrow([[460, 125], [600, 70 + i * 66]]),
      box(600, 45 + i * 66, 290, 50, [`JVM for ${os}`, "bytecode to machine code (JIT)"], { cls: "teal" }),
    ]),
    text(375, 180, "platform-independent", "gd"), text(745, 250, "the JVM itself is platform-dependent", "s"),
  ),
  L("Bytecode platform-independent hai, JVM nahi: har OS ka apna JVM hota hai", "The bytecode is platform-independent, the JVM is not: each OS has its own JVM")
);

export const pillars = img(
  svg(920, 150,
    text(460, 24, "Four pillars of OOP", "h"),
    [["Encapsulation", "hide data, expose", "safe methods"], ["Abstraction", "show what,", "hide how"], ["Inheritance", "reuse and extend", "a parent (is-a)"], ["Polymorphism", "one call,", "many behaviours"]].map((l, i) =>
      box(20 + i * 226, 45, 202, 84, l, { cls: ["acc", "teal", "teal", "good"][i] })),
  ),
  L("Data chhupao, kaam ka tareeka chhupao, reuse karo, aur ek call se alag behaviour", "Hide the data, hide the how, reuse, and get different behaviour from one call")
);

export const dispatch = img(
  svg(920, 225,
    box(20, 20, 420, 190, [], { cls: "dash" }), box(480, 20, 420, 190, [], { cls: "dash" }),
    text(230, 46, "Overloading: the compiler decides", "h"), text(690, 46, "Overriding: the JVM decides", "h"),
    box(45, 95, 130, 56, ["add(2, 3)"], { cls: "acc" }),
    box(260, 68, 155, 42, ["add(int, int)"], { cls: "good" }), box(260, 135, 155, 42, ["add(double, double)"]),
    arrow([[175, 115], [260, 90]], { cls: "good" }),
    text(230, 198, "looks at the argument types"),
    box(505, 95, 130, 56, ["Animal a", "a.sound()"], { cls: "acc" }),
    box(720, 68, 155, 42, ["Dog.sound()"], { cls: "good" }), box(720, 135, 155, 42, ["Animal.sound()"]),
    arrow([[635, 115], [720, 90]], { cls: "good" }),
    text(690, 198, "looks at the real object: new Dog()"),
  ),
  L("Overloading mein argument types, overriding mein asli object decide karta hai", "Argument types decide in overloading, the real object decides in overriding")
);

export const diamond = img(
  svg(920, 215,
    text(460, 24, "The diamond problem", "h"),
    box(380, 40, 160, 42, ["A: show()"], { cls: "acc" }),
    box(200, 105, 160, 42, ["B: show()"], { cls: "teal" }), box(560, 105, 160, 42, ["C: show()"], { cls: "teal" }),
    box(350, 165, 220, 42, ["D extends B, C: which show()?"], { cls: "bad" }),
    arrow([[300, 105], [420, 82]]), arrow([[620, 105], [500, 82]]),
    arrow([[400, 165], [300, 147]], { cls: "bad" }), arrow([[520, 165], [620, 147]], { cls: "bad" }),
  ),
  L("B aur C dono ke paas `show()` hai; D kaunsa le? Java class level pe yeh hone hi nahi deta", "Both B and C have `show()`; which one does D get? Java does not allow this for classes")
);

export const stringPool = img(
  svg(920, 250,
    text(460, 24, "Where do the strings live?", "h"),
    text(130, 60, "Stack (variables)", "t"),
    ["a = \"java\"", "b = \"java\"", "c = new String(\"java\")"].map((s, i) => box(20, 75 + i * 55, 220, 42, [[s, "m"]], { cls: "acc" })),
    frame(330, 45, 570, 190), text(860, 66, "Heap", "t"),
    frame(360, 80, 270, 100, "teal"), text(495, 100, "String pool", "t"),
    box(420, 115, 150, 46, ["\"java\""], { cls: "good" }),
    box(700, 170, 170, 46, ["\"java\"", "a separate object"], { cls: "bad" }),
    arrow([[240, 96], [420, 130]], { cls: "good" }), arrow([[240, 151], [420, 142]], { cls: "good" }),
    arrow([[240, 206], [700, 200]], { cls: "bad" }),
  ),
  L("a aur b same object hain (`==` true). c alag object hai (`==` false, `equals` true)", "a and b are the same object (`==` is true). c is a separate object (`==` is false, `equals` is true)")
);

export const defensive = img(
  svg(920, 170,
    text(460, 24, "Defensive copy: outside code never touches your object", "h"),
    row([
      [["Caller's list", "can change any time"], "bad"],
      [["Constructor", "List.copyOf(list)"], "teal"],
      [["Private final field", "own copy"], "good"],
      [["Getter", "read-only or a copy"], "teal"],
    ], { y: 55, w: 195, h: 64, gap: 33 }),
    text(460, 150, "Copy on the way in, and on the way out"),
  ),
  L("Mutable field ho to andar aate aur bahar jaate, dono waqt copy karo", "With a mutable field, copy it on the way in and on the way out")
);

export const copies = img(
  svg(920, 235,
    box(20, 15, 420, 205, [], { cls: "dash" }), box(480, 15, 420, 205, [], { cls: "dash" }),
    text(230, 42, "Shallow copy", "h"), text(690, 42, "Deep copy", "h"),
    box(45, 70, 130, 44, ["original"], { cls: "acc" }), box(45, 145, 130, 44, ["copy"], { cls: "teal" }),
    box(270, 105, 150, 50, ["Address", "shared"], { cls: "bad" }),
    arrow([[175, 92], [270, 120]], { cls: "bad" }), arrow([[175, 167], [270, 142]], { cls: "bad" }),
    box(505, 70, 130, 44, ["original"], { cls: "acc" }), box(505, 145, 130, 44, ["copy"], { cls: "teal" }),
    box(730, 67, 150, 50, ["Address 1"], { cls: "good" }), box(730, 142, 150, 50, ["Address 2", "own copy"], { cls: "good" }),
    arrow([[635, 92], [730, 92]], { cls: "good" }), arrow([[635, 167], [730, 167]], { cls: "good" }),
  ),
  L("Shallow: bahar ka object naya, andar ke objects shared. Deep: sab kuch naya", "Shallow: a new outer object, the inner objects are shared. Deep: everything is new")
);

export const jvmMemory = img(
  svg(920, 290,
    text(460, 24, "JVM memory areas", "h"),
    frame(20, 40, 430, 235), text(235, 62, "Shared by all threads", "t"),
    box(40, 78, 390, 86, ["Heap", "objects, arrays, String pool", "OutOfMemoryError: Java heap space"], { cls: "acc" }),
    box(40, 176, 390, 86, ["Metaspace (method area, native memory)", "class metadata, method bytecode", "OutOfMemoryError: Metaspace"], { cls: "teal" }),
    frame(470, 40, 430, 235), text(685, 62, "One per thread", "t"),
    box(490, 78, 390, 86, ["JVM stack", "a frame per call: local variables, references", "StackOverflowError"], { cls: "good" }),
    box(490, 176, 185, 86, ["PC register", "current instruction"], { cls: "good" }),
    box(695, 176, 185, 86, ["Native method stack", "for C / C++ code"], { cls: "good" }),
  ),
  L("Object heap mein, uska reference (local variable) stack mein, class ki info metaspace mein", "The object is on the heap, its reference (a local variable) on the stack, the class information in metaspace")
);

export const reachable = img(
  svg(920, 215,
    text(460, 24, "Reachable from a GC root = alive", "h"),
    box(20, 80, 190, 80, ["GC roots", "local variables, static", "fields, live threads"], { cls: "acc" }),
    box(290, 95, 110, 50, ["Order"], { cls: "good" }), box(470, 95, 110, 50, ["Customer"], { cls: "good" }),
    arrow([[210, 120], [290, 120]], { cls: "good" }), arrow([[400, 120], [470, 120]], { cls: "good" }),
    text(435, 175, "reachable: kept", "gd"),
    box(660, 60, 100, 50, ["A"], { cls: "bad" }), box(800, 60, 100, 50, ["B"], { cls: "bad" }),
    arrow([[760, 85], [800, 85]], { cls: "bad", both: true }),
    text(780, 140, "A and B point to each other,", "bd"), text(780, 158, "but no root reaches them:", "bd"), text(780, 176, "garbage", "bd"),
  ),
  L("Reference count nahi, reachability dekhi jaati hai: isliye circular references bhi collect ho jaate hain", "Java checks reachability, not a reference count: so circular references are collected too")
);

export const generations = img(
  svg(920, 180,
    text(460, 24, "Most objects die young", "h"),
    frame(20, 45, 560, 110), text(300, 66, "Young generation: minor GC, often and fast", "t"),
    box(40, 82, 240, 56, ["Eden", "new objects start here"], { cls: "acc" }),
    box(330, 82, 105, 56, ["Survivor 0"], { cls: "teal" }), box(455, 82, 105, 56, ["Survivor 1"], { cls: "teal" }),
    arrow([[280, 110], [330, 110]]), arrow([[435, 110], [455, 110]], { both: true }),
    box(660, 62, 240, 80, ["Old generation", "objects that survived", "many collections"], { cls: "good" }),
    arrow([[580, 100], [660, 100]], { label: "promote" }),
  ),
  L("Eden → Survivor → Old. Zyada tar objects Eden mein hi khatam ho jaate hain", "Eden → Survivor → Old. Most objects die in Eden")
);

export const loaders = img(
  svg(920, 250,
    text(460, 24, "Parent delegation: ask the parent first", "h"),
    [["Bootstrap ClassLoader", "java.base: String, ArrayList", "good"], ["Platform ClassLoader", "other JDK modules: java.sql", "teal"], ["Application ClassLoader", "your classes and jars (classpath)", "acc"]].map(([a, b, c], i) =>
      box(310, 42 + i * 70, 300, 50, [a, b], { cls: c })),
    arrow([[340, 182], [340, 162]]), arrow([[340, 112], [340, 92]]),
    arrow([[580, 92], [580, 112]], { cls: "good" }), arrow([[580, 162], [580, 182]], { cls: "good" }),
    text(290, 142, "1. request goes up", "t", "end"), text(630, 142, "2. not found: child tries", "gd", "start"),
    text(460, 245, "Nobody finds it: ClassNotFoundException"),
  ),
  L("Pehle parent, phir khud. Isliye koi apna nakli `java.lang.String` load nahi karwa sakta", "The parent first, then itself. So nobody can sneak in a fake `java.lang.String`")
);

export const bigFile = img(
  svg(920, 150,
    text(460, 24, "Read a little, process, forget, repeat", "h"),
    row([
      [["10 GB file", "on disk"], "bad"],
      [["Buffer", "8 KB in memory"], "teal"],
      [["One line", "parse, validate"], "acc"],
      [["Batch of 1000", "save to the DB, clear"], "good"],
    ], { y: 50, w: 195, h: 64, gap: 33 }),
  ),
  L("Memory file ke size pe nahi, buffer + batch ke size pe depend karti hai", "Memory depends on the buffer + batch size, not on the file size")
);

// ------------------------------------------------------------ Collections
export const hierarchy = img(
  svg(920, 300,
    text(300, 24, "Collection family", "h"), text(780, 24, "Map family (separate)", "h"),
    box(225, 40, 150, 40, ["Collection"], { cls: "acc" }),
    [["List", "order, duplicates"], ["Set", "no duplicates"], ["Queue / Deque", "process in order"]].map((l, i) => [
      box(20 + i * 200, 115, 160, 46, l, { cls: "teal" }),
      arrow([[100 + i * 200, 115], [260 + i * 40, 80]]),
    ]),
    [["ArrayList", "LinkedList", "Vector (old)"], ["HashSet", "LinkedHashSet", "TreeSet"], ["ArrayDeque", "PriorityQueue", "LinkedList"]].map((l, i) => [
      box(20 + i * 200, 195, 160, 86, l.map((x) => [x, "t"]), { cls: "good" }),
      arrow([[100 + i * 200, 195], [100 + i * 200, 161]]),
    ]),
    box(700, 40, 160, 46, ["Map", "key to value"], { cls: "acc" }),
    box(680, 150, 200, 131, [["HashMap", "t"], ["LinkedHashMap", "t"], ["TreeMap", "t"], ["ConcurrentHashMap", "t"], ["Hashtable (old)", "t"]], { cls: "good" }),
    arrow([[780, 150], [780, 86]]),
  ),
  L("Map `Collection` ko extend nahi karta: uski family alag hai", "Map does not extend `Collection`: it is a separate family")
);

export const lists = img(
  svg(920, 250,
    text(460, 24, "How they sit in memory", "h"),
    text(20, 55, "ArrayList: one array, get(3) jumps straight there", "t", "start"),
    ["A", "B", "C", "D", "E", "", ""].map((c, i) => box(20 + i * 70, 68, 66, 40, [c], { cls: i === 3 ? "good" : i > 4 ? "dash" : "acc", r: 4 })),
    text(525, 93, "spare space; full: a new array of 1.5x", "s", "start"),
    text(20, 155, "LinkedList: separate nodes, get(3) walks A, B, C, D", "t", "start"),
    ["A", "B", "C", "D", "E"].map((c, i) => [
      box(20 + i * 130, 170, 80, 40, [c], { cls: i === 3 ? "good" : "teal" }),
      i ? arrow([[20 + i * 130 - 50, 190], [20 + i * 130, 190]], { both: true }) : "",
    ]),
    text(640, 187, "each node also stores", "s", "start"), text(640, 204, "prev and next references", "s", "start"),
  ),
  L("ArrayList ka data paas-paas hai (CPU cache friendly), LinkedList ke nodes heap mein bikhre hue", "ArrayList data sits together (CPU cache friendly), LinkedList nodes are scattered over the heap")
);

export const hashSet = img(
  svg(920, 165,
    text(460, 24, "HashSet is a HashMap with a dummy value", "h"),
    row([
      [["set.add(\"A\")", ""], "acc"],
      [["map.put(\"A\", PRESENT)", "hashCode, then equals"], "teal"],
    ], { y: 60, w: 230, h: 60, gap: 60 }),
    arrow([[540, 90], [630, 65]], { cls: "good", label: "put gives null", lx: 580, ly: 50 }),
    arrow([[540, 90], [630, 125]], { cls: "bad", label: "old value", lx: 570, ly: 128 }),
    box(630, 42, 260, 44, ["new: add() returns true"], { cls: "good" }),
    box(630, 104, 260, 44, ["duplicate: add() returns false"], { cls: "bad" }),
  ),
  L("Set ka element HashMap ki key banta hai, aur key unique hoti hai", "The element of the set becomes a key of the HashMap, and keys are unique")
);

export const contract = img(
  svg(920, 215,
    text(460, 24, "equals() overridden, hashCode() forgotten", "h"),
    box(20, 55, 250, 50, ["put(new Emp(1), \"Asha\")", "hashCode = 1829"], { cls: "acc" }),
    box(20, 135, 250, 50, ["get(new Emp(1))", "hashCode = 7702"], { cls: "acc" }),
    box(430, 55, 170, 50, ["bucket 5", "Emp(1) = Asha"], { cls: "good" }), box(430, 135, 170, 50, ["bucket 6", "empty"], { cls: "bad" }),
    arrow([[270, 80], [430, 80]], { cls: "good" }), arrow([[270, 160], [430, 160]], { cls: "bad" }),
    text(625, 85, "the value is here", "t", "start"), text(625, 158, "null: wrong bucket,", "bd", "start"), text(625, 176, "equals() is never called", "bd", "start"),
  ),
  L("Do equal objects, do alag hash, do alag buckets: isliye `get()` null deta hai (numbers example hain)", "Two equal objects, two hashes, two buckets: so `get()` returns null (the numbers are examples)")
);

export const iterators = img(
  svg(920, 200,
    text(460, 24, "The collection changes while I iterate. What happens?", "h"),
    [["Fail-fast", "ArrayList, HashMap", "modCount changed:", "ConcurrentModificationException", "bad"],
     ["Snapshot (fail-safe)", "CopyOnWriteArrayList", "iterates over the old array:", "never sees the change", "good"],
     ["Weakly consistent", "ConcurrentHashMap", "walks the live data:", "may or may not see the change", "teal"]].map(([a, b, c, d, cls], i) =>
      box(20 + i * 302, 48, 276, 120, [a, [b, "m"], c, d], { cls })),
  ),
  L("'Fail-safe' official Java term nahi hai; docs snapshot aur weakly consistent bolte hain", "'Fail-safe' is not an official Java term; the docs say snapshot and weakly consistent")
);

export const chmPut = img(
  svg(920, 265,
    text(460, 24, "ConcurrentHashMap.put(): what does the bucket look like?", "h"),
    box(20, 115, 150, 60, ["put(k, v)", "find the bucket"], { cls: "acc" }),
    [["Empty", "CAS the new node in, no lock", "good"], ["Has nodes", "synchronized (first node), then list or tree", "teal"], ["ForwardingNode", "a resize is running: help move, then retry", ""]].map(([a, b, cls], i) => [
      arrow([[170, 145], [290, 72 + i * 73]]),
      box(290, 45 + i * 73, 340, 54, [a, b], { cls }),
      i < 2 ? arrow([[630, 72 + i * 73], [740, 130]], { cls: "good" }) : "",
    ]),
    box(740, 105, 160, 60, ["addCount()", "size + resize check"], { cls: "good" }),
    text(820, 215, "get(): volatile reads, no lock", "gd"),
  ),
  L("Teen case: khaali = CAS, bhara = us bucket ka lock, resize chal raha = madad karo", "Three cases: empty = CAS, filled = lock that bucket, resizing = help")
);

// ------------------------------------------------------------ Multithreading
export const startRun = img(
  svg(920, 190,
    box(20, 15, 420, 160, [], { cls: "dash" }), box(480, 15, 420, 160, [], { cls: "dash" }),
    text(230, 42, "t.run(): a normal method call", "h"), text(690, 42, "t.start(): a new thread", "h"),
    box(45, 75, 150, 50, ["main thread", "calls run()"], { cls: "acc" }), box(270, 75, 150, 50, ["run()", "still in main"], { cls: "bad" }),
    arrow([[195, 100], [270, 100]], { cls: "bad" }), text(230, 155, "main waits until run() returns"),
    box(505, 60, 150, 44, ["main thread", "continues"], { cls: "acc" }), box(725, 110, 155, 50, ["Thread-0", "runs run()"], { cls: "good" }),
    arrow([[655, 95], [725, 125]], { cls: "good" }), text(590, 155, "both run together"),
  ),
  L("`run()` se koi naya thread nahi banta", "`run()` does not create a new thread")
);

export const whichLock = img(
  svg(920, 185,
    text(460, 24, "Which object is locked?", "h"),
    [["synchronized void m()", "this object", "other objects are not blocked"], ["static synchronized void m()", "the Class object", "one lock for all objects"], ["synchronized (lock) { ... }", "the object you choose", "only these lines are locked"]].map(([a, b, c], i) =>
      box(20 + i * 302, 50, 276, 100, [[a, "m"], [b, "t"], c], { cls: ["acc", "teal", "good"][i] })),
    text(460, 174, "Two threads block each other only if they use the same lock object"),
  ),
  L("Lock object pe hota hai, code pe nahi", "The lock is on an object, not on the code")
);

export const waitSleep = img(
  svg(920, 185,
    box(20, 15, 420, 155, [], { cls: "dash" }), box(480, 15, 420, 155, [], { cls: "dash" }),
    text(230, 42, "sleep(1000): keeps the lock", "h"), text(690, 42, "wait(): gives the lock away", "h"),
    box(45, 68, 160, 60, ["Thread A", "asleep, holds the lock"], { cls: "bad" }), box(255, 68, 160, 60, ["Thread B", "BLOCKED"], { cls: "bad" }),
    text(230, 153, "wakes up when the time is over"),
    box(505, 68, 160, 60, ["Thread A", "in the wait set"], { cls: "teal" }), box(715, 68, 160, 60, ["Thread B", "gets the lock, works"], { cls: "good" }),
    arrow([[715, 98], [665, 98]], { cls: "good" }), text(690, 153, "wakes up on notify() / notifyAll()"),
  ),
  L("sleep = chaabi jeb mein rakh ke so gaya. wait = chaabi de ke bola 'ho jaaye to bulana'", "sleep = asleep with the key in the pocket. wait = hands over the key and says 'call me when ready'")
);

export const buffer = img(
  svg(920, 185,
    text(460, 24, "Producer - consumer with a bounded buffer", "h"),
    box(20, 65, 180, 60, ["Producer", "makes items"], { cls: "acc" }), box(720, 65, 180, 60, ["Consumer", "uses items"], { cls: "good" }),
    ["item 1", "item 2", "", ""].map((c, i) => box(290 + i * 88, 70, 82, 50, [c], { cls: c ? "teal" : "dash", r: 4 })),
    arrow([[200, 95], [290, 95]], { label: "put()" }), arrow([[640, 95], [720, 95]], { label: "take()" }),
    text(245, 155, "buffer full: the producer waits", "bd"), text(690, 155, "buffer empty: the consumer waits", "bd"),
  ),
  L("Bounded buffer dono ki speed barabar rakhta hai: yahi back-pressure hai", "A bounded buffer keeps both at the same speed: this is back-pressure")
);

export const pingPong = img(
  seq({
    title: "Even / odd: two threads take turns",
    actors: ["Odd thread", ["Shared lock", "number"], "Even thread"],
    msgs: [
      { from: 2, to: 1, label: "number is 1, not my turn: wait()", cls: "bad" },
      { from: 0, to: 1, label: "print 1, number = 2, notifyAll()" },
      { from: 0, to: 1, label: "number is 2, not my turn: wait()", cls: "bad" },
      { from: 2, to: 1, label: "print 2, number = 3, notifyAll()" },
    ],
  }),
  L("Apni baari nahi to `wait()`, kaam ho gaya to `notifyAll()`", "Not my turn: `wait()`. Done: `notifyAll()`")
);

// ------------------------------------------------------------ Java 8 to 21
export const lambdaParts = img(
  svg(920, 190,
    text(460, 24, "A lambda is the body of one interface method", "h"),
    box(30, 60, 380, 90, [["interface Discount {", "m"], ["    double apply(double price);", "m"], ["}", "m"]], { cls: "teal" }),
    box(530, 60, 360, 90, [["Discount d = price -> price * 0.9;", "m"], ["d.apply(500)   // 450.0", "m"]], { cls: "good" }),
    arrow([[530, 105], [410, 105]], { cls: "good", label: "fills in apply()" }),
    text(460, 178, "Exactly one abstract method: so the compiler knows which method the lambda is"),
  ),
  L("Ek hi abstract method hai, isliye compiler ko pata hai lambda kis method ka code hai", "There is only one abstract method, so the compiler knows which method the lambda implements")
);

export const conflictRules = img(
  svg(920, 170,
    text(460, 24, "Same default method from two places: who wins?", "h"),
    row([
      [["1. The class", "class or superclass method"], "good"],
      [["2. The more specific", "child interface beats parent"], "teal"],
      [["3. Still two?", "compile error: override it"], "bad"],
    ], { x: 30, y: 50, w: 250, h: 62, gap: 55 }),
    text(460, 148, "Pick one inside the override with  Camera.super.start()"),
  ),
  L("Class > zyada specific interface > khud override karo", "Class > the more specific interface > override it yourself")
);

export const mapFlat = img(
  svg(920, 230,
    box(20, 15, 420, 200, [], { cls: "dash" }), box(480, 15, 420, 200, [], { cls: "dash" }),
    text(230, 42, "map: one in, one out", "h"), text(690, 42, "flatMap: one in, many out, flattened", "h"),
    box(45, 70, 140, 44, ["Order 1"], { cls: "acc" }), box(45, 145, 140, 44, ["Order 2"], { cls: "acc" }),
    box(275, 70, 140, 44, ["[pen, book]"], { cls: "teal" }), box(275, 145, 140, 44, ["[bag]"], { cls: "teal" }),
    arrow([[185, 92], [275, 92]]), arrow([[185, 167], [275, 167]]),
    box(505, 70, 140, 44, ["Order 1"], { cls: "acc" }), box(505, 145, 140, 44, ["Order 2"], { cls: "acc" }),
    box(755, 62, 120, 36, ["pen"], { cls: "good" }), box(755, 106, 120, 36, ["book"], { cls: "good" }), box(755, 153, 120, 36, ["bag"], { cls: "good" }),
    arrow([[645, 88], [755, 80]], { cls: "good" }), arrow([[645, 98], [755, 122]], { cls: "good" }), arrow([[645, 167], [755, 171]], { cls: "good" }),
  ),
  L("map: `Stream<List<Item>>`. flatMap: seedha `Stream<Item>`", "map: `Stream<List<Item>>`. flatMap: directly `Stream<Item>`")
);

export const pullOrder = img(
  svg(920, 185,
    text(460, 24, "One element goes through the whole pipeline, then the next", "h"),
    text(60, 70, "element", "s"), ["filter (even)", "map (x 10)", "findFirst"].map((t, i) => text(260 + i * 230, 70, t, "t")),
    [["1", "rejected", "", ""], ["2", "passes", "20", "found: stop"]].map(([e, a, b, c], r) => [
      box(30, 85 + r * 48, 60, 36, [e], { cls: "acc" }),
      box(185, 85 + r * 48, 150, 36, [a], { cls: r ? "good" : "bad" }), arrow([[90, 103 + r * 48], [185, 103 + r * 48]]),
      b ? [box(415, 85 + r * 48, 150, 36, [b], { cls: "good" }), arrow([[335, 103 + r * 48], [415, 103 + r * 48]])] : "",
      c ? [box(645, 85 + r * 48, 150, 36, [c], { cls: "good" }), arrow([[565, 103 + r * 48], [645, 103 + r * 48]])] : "",
    ]),
    text(500, 108, "3 and 4 are never even looked at", "s", "start"),
  ),
  L("`Stream.of(1, 2, 3, 4)`: poori list pe filter, phir poori pe map: aisa **nahi** hota", "`Stream.of(1, 2, 3, 4)`: it is **not** filter for the whole list, then map for the whole list")
);

export const versions = img(
  svg(920, 170,
    text(460, 24, "LTS versions and what to mention", "h"),
    row([
      [["Java 8", "lambda, streams,", "Optional, java.time"], "acc"],
      [["Java 11", "HttpClient, String", "methods, var"], "teal"],
      [["Java 17", "records, sealed,", "text blocks, switch"], "teal"],
      [["Java 21", "virtual threads,", "pattern switch"], "good"],
      [["Java 25", "scoped values,", "simple main()"], "good"],
    ], { y: 50, w: 150, h: 84, gap: 32 }),
  ),
  L("Feature jis version mein final hua ya uske beech wale version mein, LTS ke saath yaad rakho", "Remember features with the LTS version that has them (some became final in a version just before it)")
);

// ------------------------------------------------------------ Exceptions, Spring Core, Spring Boot
export const exceptionTree = img(
  svg(920, 270,
    box(370, 12, 180, 40, ["Throwable"], { cls: "dash" }),
    box(110, 95, 220, 52, ["Error", "OutOfMemory, StackOverflow"], { cls: "bad" }),
    box(560, 95, 220, 52, ["Exception", "things you can handle"], { cls: "acc" }),
    box(390, 195, 250, 56, ["Checked", "IOException, SQLException"], { cls: "teal" }),
    box(660, 195, 250, 56, ["RuntimeException (unchecked)", "NullPointer, IllegalArgument"], { cls: "good" }),
    arrow([[430, 52], [230, 95]]), arrow([[490, 52], [660, 95]]), arrow([[640, 147], [520, 195]]), arrow([[700, 147], [780, 195]]),
    text(220, 185, "do not catch: the JVM is in trouble"), text(515, 267, "the compiler forces you to handle it"), text(785, 267, "usually a bug: fix the code"),
  ),
  L("Checked = compiler poochta hai 'fail hua to?'. Unchecked = aksar tumhara bug", "Checked = the compiler asks 'what if it fails?'. Unchecked = usually your bug")
);

export const iocPic = img(
  svg(920, 190,
    box(20, 15, 400, 160, [], { cls: "dash" }), box(460, 15, 440, 160, [], { cls: "dash" }),
    text(220, 42, "Without IoC", "h"), text(680, 42, "With IoC: the container creates and connects", "h"),
    box(45, 80, 150, 56, ["OrderService", "new PayClient()"], { cls: "bad" }), box(250, 80, 145, 56, ["PayClient", "fixed forever"]), arrow([[195, 108], [250, 108]], { cls: "bad" }),
    box(480, 65, 150, 44, ["OrderService"], { cls: "good" }), box(480, 120, 150, 44, ["PayClient"], { cls: "good" }),
    box(730, 75, 150, 76, ["ApplicationContext", "scans, creates,", "injects"], { cls: "acc" }),
    arrow([[730, 95], [630, 87]], { cls: "good" }), arrow([[730, 135], [630, 142]], { cls: "good" }), arrow([[555, 120], [555, 109]], { cls: "good" }),
  ),
  L("IoC = control container ke paas. DI = jis tareeke se woh dependency deta hai", "IoC = the container has control. DI = the way it hands over the dependencies")
);

export const scopedProxy = img(
  svg(920, 170,
    text(460, 24, "A short-lived bean inside a singleton", "h"),
    box(30, 60, 200, 64, ["Singleton bean", "created once, injected once"], { cls: "acc" }),
    box(340, 60, 200, 64, ["Scoped proxy", "always the same object"], { cls: "teal" }),
    box(680, 45, 200, 40, ["Cart of user A"], { cls: "good" }), box(680, 100, 200, 40, ["Cart of user B"], { cls: "good" }),
    arrow([[230, 92], [340, 92]]), arrow([[540, 85], [680, 65]], { label: "request A", ly: 62 }), arrow([[540, 100], [680, 120]], { label: "request B", ly: 128 }),
  ),
  L("Proxy har call pe sahi object dhundta hai", "The proxy finds the right object on every call")
);

export const autoConfig = img(
  svg(920, 170,
    text(460, 24, "How auto-configuration decides", "h"),
    row([
      [["1. Read the list", "AutoConfiguration.imports"], "acc"],
      [["2. Class present?", "@ConditionalOnClass"], "teal"],
      [["3. Bean missing?", "OnMissingBean"], "teal"],
      [["4. Create the bean", "with your properties"], "good"],
    ], { y: 55, w: 195, h: 64, gap: 33 }),
    text(460, 152, "Your own @Bean always wins: then step 3 says no"),
  ),
  L("Jar classpath pe hai aur tumne bean nahi banaya, tab Spring Boot banata hai", "Spring Boot creates the bean if the jar is on the classpath and you have not made your own")
);

export const tomcatPool = img(
  svg(920, 190,
    text(460, 24, "One request = one Tomcat thread until the response is sent", "h"),
    box(20, 65, 130, 70, ["Clients", "many requests"], { cls: "acc" }),
    box(205, 65, 170, 70, ["Connections", "max-connections 8192", "accept-count 100"]),
    box(430, 65, 170, 70, ["Tomcat threads", "threads.max 200"], { cls: "teal" }),
    box(655, 65, 245, 70, ["HikariCP", "maximum-pool-size 10"], { cls: "bad" }),
    arrow([[150, 100], [205, 100]]), arrow([[375, 100], [430, 100]]), arrow([[600, 100], [655, 100]]),
    text(460, 170, "The smallest pool is the limit: 200 threads can wait for 10 DB connections"),
  ),
  L("Sabse chhota pool hi bottleneck hai", "The smallest pool is the bottleneck")
);

export const batchFlow = img(
  svg(920, 190,
    text(460, 24, "Chunk step: chunk size 1000 = one commit per 1000 records", "h"),
    row([
      [["ItemReader", "one item at a time"], "acc"],
      [["ItemProcessor", "validate, transform"], "teal"],
      [["ItemWriter", "1000 items together"], "teal"],
      [["COMMIT", "progress is saved"], "good"],
    ], { y: 50, w: 195, h: 60, gap: 33 }),
    arrow([[810, 110], [810, 150], [120, 150], [120, 110]], { label: "next chunk", lx: 460, ly: 142 }),
    text(460, 180, "Crash in chunk 51? 50 chunks are safe: a restart continues from there"),
  ),
  L("Read → process → write → commit, chunk by chunk", "Read → process → write → commit, chunk by chunk")
);

export const bootStart = img(
  svg(920, 150,
    text(460, 24, "SpringApplication.run()", "h"),
    row([
      [["1. Environment", "yml, env, profiles"], "acc"],
      [["2. Context", "create it"], ""],
      [["3. Scan + auto-config", "bean definitions"], "teal"],
      [["4. Create beans", "Tomcat starts"], "teal"],
      [["5. Runners, ready", "takes traffic"], "good"],
    ], { y: 52, w: 156, h: 64, gap: 25 }),
  ),
  L("main() se 'Started in 3 seconds' tak", "From main() to 'Started in 3 seconds'")
);

// ------------------------------------------------------------ REST, JPA
export const paymentHook = img(
  seq({
    title: "Razorpay: the webhook is the truth, not the browser",
    actors: ["Browser", "Our backend", "Razorpay"],
    msgs: [
      { from: 0, to: 1, label: "POST /checkout" },
      { from: 1, to: 2, label: "create order (amount from our DB)" },
      { from: 2, to: 1, label: "order_id", ret: true },
      { from: 0, to: 2, label: "pay in the checkout window" },
      { from: 0, to: 1, label: "payment_id + signature: verify" },
      { from: 2, to: 1, label: "webhook payment.captured (maybe twice)", cls: "acc" },
      { from: 1, to: 2, label: "200 OK quickly", cls: "good" },
    ],
  }),
  L("Browser band ho jaaye tab bhi webhook aata hai", "The webhook arrives even if the browser is closed")
);

export const filterVs = img(
  svg(920, 160,
    text(460, 24, "Filter: outside Spring MVC. Interceptor: inside it", "h"),
    row([
      [["Filter", "raw request / response"], "acc"],
      [["DispatcherServlet", "finds the controller"], ""],
      [["Interceptor", "knows the handler"], "teal"],
      [["Controller", "your method"], "good"],
    ], { y: 52, w: 195, h: 60, gap: 33 }),
    text(460, 146, "To change the request itself: use a filter with an HttpServletRequestWrapper"),
  ),
  L("Security, CORS, logging → filter. Controller ki jaankari chahiye → interceptor", "Security, CORS, logging → filter. You need to know the controller → interceptor")
);

export const jpaLayers = img(
  svg(920, 150,
    text(460, 24, "Who calls whom", "h"),
    row([
      [["Spring Data JPA", "repositories, less code"], "acc"],
      [["JPA", "only a specification"], "dash"],
      [["Hibernate", "the implementation"], "teal"],
      [["JDBC + driver", "sends SQL to the DB"], "good"],
    ], { y: 52, w: 195, h: 60, gap: 33 }),
  ),
  L("JPA = niyam, Hibernate = kaam karne wala, Spring Data JPA = shortcut", "JPA = the rules, Hibernate = the worker, Spring Data JPA = the shortcut")
);

export const lockTypes = img(
  svg(920, 200,
    box(20, 15, 430, 170, [], { cls: "dash" }), box(470, 15, 430, 170, [], { cls: "dash" }),
    text(235, 42, "Optimistic: check at the end", "h"), text(685, 42, "Pessimistic: lock at the start", "h"),
    box(40, 65, 180, 44, ["A reads version 1"], { cls: "acc" }), box(250, 65, 180, 44, ["A saves: version 2"], { cls: "good" }),
    box(40, 125, 180, 44, ["B reads version 1"], { cls: "acc" }), box(250, 125, 180, 44, ["B saves: 0 rows", "conflict"], { cls: "bad" }),
    arrow([[220, 87], [250, 87]]), arrow([[220, 147], [250, 147]]),
    box(490, 65, 180, 44, ["A: FOR UPDATE"], { cls: "acc" }), box(700, 65, 180, 44, ["A commits"], { cls: "good" }),
    box(490, 125, 180, 44, ["B: FOR UPDATE", "waits for A"], { cls: "bad" }), box(700, 125, 180, 44, ["B continues"], { cls: "good" }),
    arrow([[670, 87], [700, 87]]), arrow([[670, 147], [700, 147]]), arrow([[790, 109], [790, 125]]),
  ),
  L("Conflict kam: optimistic. Conflict zyada ya paisa: pessimistic", "Few conflicts: optimistic. Many conflicts or money: pessimistic")
);

export const propagation = img(
  svg(920, 170,
    text(460, 24, "The caller already has transaction T1. What does the called method do?", "h"),
    box(20, 55, 276, 80, ["REQUIRED (default)", "joins T1", "one fails: all roll back"], { cls: "acc" }),
    box(322, 55, 276, 80, ["REQUIRES_NEW", "pauses T1, starts T2", "T2 commits on its own"], { cls: "teal" }),
    box(624, 55, 276, 80, ["NESTED", "savepoint inside T1", "can roll back only itself"], { cls: "good" }),
    text(460, 160, "REQUIRES_NEW needs a second DB connection while the first one waits"),
  ),
  L("REQUIRED = saath mein, REQUIRES_NEW = alag, NESTED = savepoint", "REQUIRED = together, REQUIRES_NEW = separate, NESTED = savepoint")
);

// ------------------------------------------------------------ Microservices, security
export const monoVsMicro = img(
  svg(920, 210,
    box(20, 15, 340, 180, [], { cls: "dash" }), box(390, 15, 510, 180, [], { cls: "dash" }),
    text(190, 42, "Monolith: one deploy, one DB", "h"), text(645, 42, "Microservices: each one alone", "h"),
    box(60, 62, 260, 60, ["Users + Orders + Payments", "one process"], { cls: "acc" }), box(110, 148, 160, 34, ["one database"]), arrow([[190, 122], [190, 148]]),
    ["Users", "Orders", "Payments"].map((n, i) => [
      box(410 + i * 165, 62, 140, 60, [n, "own deploy"], { cls: "teal" }), box(425 + i * 165, 148, 110, 34, ["own DB"]), arrow([[480 + i * 165, 122], [480 + i * 165, 148]]),
    ]),
    arrow([[550, 92], [575, 92]]), arrow([[715, 92], [740, 92]]),
  ),
  L("Monolith mein method call, microservices mein network call", "A method call in a monolith, a network call between microservices")
);

export const microMap = img(
  svg(920, 260,
    box(20, 95, 110, 56, ["Client"], { cls: "acc" }),
    box(180, 88, 150, 70, ["API gateway", "auth, routing,", "rate limit"], { cls: "teal" }),
    box(400, 30, 150, 50, ["Order service"], { cls: "good" }), box(400, 100, 150, 50, ["Payment service"], { cls: "good" }), box(400, 170, 150, 50, ["Stock service"], { cls: "good" }),
    [55, 125, 195].map((y) => [arrow([[330, 123], [400, y]]), box(600, y - 17, 70, 34, ["DB"]), arrow([[550, y], [600, y]])]),
    box(720, 30, 180, 44, ["Kafka", "events"], { cls: "acc" }), box(720, 88, 180, 44, ["Config + discovery"], {}), box(720, 146, 180, 74, ["Observability", "logs, metrics,", "traces"], {}),
    text(460, 248, "Each service: own code, own database, own deploy, own team"),
  ),
  L("Microservices ke main hisse", "The main building blocks")
);

export const tracePic = img(
  svg(920, 170,
    text(460, 24, "One trace ID, many spans", "h"),
    text(20, 60, "gateway", "s", "start"), box(130, 45, 760, 24, [["span A: 480 ms", "s"]], { cls: "acc", r: 4 }),
    text(20, 92, "order-service", "s", "start"), box(170, 77, 680, 24, [["span B: 430 ms", "s"]], { cls: "teal", r: 4 }),
    text(20, 124, "payment", "s", "start"), box(230, 109, 500, 24, [["span C: 320 ms  <- the slow one", "s"]], { cls: "bad", r: 4 }),
    text(20, 156, "stock", "s", "start"), box(745, 141, 90, 24, [["span D", "s"]], { cls: "good", r: 4 }),
  ),
  L("Zipkin / Jaeger mein ek hi trace: slow hissa turant dikhta hai", "One trace in Zipkin / Jaeger: the slow part is visible at once")
);

export const sagaStyles = img(
  svg(920, 220,
    box(20, 15, 430, 190, [], { cls: "dash" }), box(470, 15, 430, 190, [], { cls: "dash" }),
    text(235, 42, "Choreography: services react to events", "h"), text(685, 42, "Orchestration: one boss", "h"),
    box(40, 85, 110, 44, ["Order"], { cls: "acc" }), box(180, 85, 110, 44, ["Payment"], { cls: "teal" }), box(320, 85, 110, 44, ["Stock"], { cls: "teal" }),
    arrow([[150, 107], [180, 107]]), arrow([[290, 107], [320, 107]]),
    arrow([[375, 129], [375, 165], [235, 165], [235, 129]], { cls: "bad" }), text(305, 185, "StockFailed: refund"),
    box(605, 62, 160, 44, ["Orchestrator", "keeps the state"], { cls: "acc" }),
    box(490, 145, 110, 40, ["Order"], { cls: "teal" }), box(630, 145, 110, 40, ["Payment"], { cls: "teal" }), box(770, 145, 110, 40, ["Stock"], { cls: "teal" }),
    arrow([[650, 106], [555, 145]], { both: true }), arrow([[685, 106], [685, 145]], { both: true }), arrow([[720, 106], [815, 145]], { both: true }),
  ),
  L("3 steps tak choreography, zyada ya complex ho to orchestration", "Up to about 3 steps choreography, more or complex: orchestration")
);

export const outboxPic = img(
  svg(920, 170,
    text(460, 24, "Transactional outbox: the order and its event are saved together", "h"),
    box(20, 45, 380, 105, [], { cls: "dash" }), text(210, 66, "one DB transaction"),
    box(40, 80, 160, 52, ["orders", "INSERT order 7"], { cls: "good" }), box(220, 80, 160, 52, ["outbox", "INSERT event"], { cls: "good" }),
    box(480, 80, 170, 52, ["Relay", "poller or Debezium"], { cls: "acc" }), box(730, 80, 170, 52, ["Kafka topic", "at least once"], { cls: "teal" }),
    arrow([[380, 106], [480, 106]]), arrow([[650, 106], [730, 106]]),
  ),
  L("Order save hua to event kabhi khoyega nahi", "If the order is saved, the event is never lost")
);

export const bucket = img(
  svg(920, 170,
    text(460, 24, "Token bucket: capacity 10, refill 5 per second", "h"),
    box(40, 60, 170, 56, ["Refill", "5 tokens per second"], { cls: "acc" }),
    box(340, 50, 200, 76, ["Bucket", "max 10 tokens", "allows a short burst"], { cls: "teal" }),
    box(690, 45, 200, 40, ["Token there: allowed"], { cls: "good" }), box(690, 100, 200, 40, ["Empty: 429"], { cls: "bad" }),
    arrow([[210, 88], [340, 88]]), arrow([[540, 78], [690, 65]]), arrow([[540, 98], [690, 120]]),
  ),
  L("Har request ek token leti hai", "Every request takes one token")
);

// ------------------------------------------------------------ SQL, Kafka, caching
export const indexTree = img(
  svg(920, 230,
    text(460, 24, "B+ tree index on salary: find 70 in 3 steps, not 1,000,000", "h"),
    box(385, 42, 150, 38, ["50 | 80"], { cls: "acc" }),
    box(130, 110, 150, 38, ["20 | 35"]), box(385, 110, 150, 38, ["60 | 70"], { cls: "teal" }), box(640, 110, 150, 38, ["90 | 95"]),
    arrow([[420, 80], [205, 110]]), arrow([[460, 80], [460, 110]], { cls: "good" }), arrow([[500, 80], [715, 110]]),
    box(325, 178, 120, 38, ["60, 65"]), box(475, 178, 120, 38, ["70, 75"], { cls: "good" }),
    arrow([[430, 148], [385, 178]]), arrow([[490, 148], [535, 178]], { cls: "good" }), arrow([[445, 197], [475, 197]], { both: true }),
    text(615, 201, "leaves are sorted and linked: ranges are fast too", "s", "start"),
  ),
  L("Kitaab ke peeche ka index: page number dekho, seedha wahan jao", "Like the index of a book: look up the page number and go there")
);

export const scaleDb = img(
  svg(920, 200,
    [["Partitioning", "one server, one big table in parts"], ["Sharding", "rows spread over servers"], ["Replication", "full copies on servers"]].map(([t, s], i) => [
      box(20 + i * 302, 15, 276, 170, [], { cls: "dash" }), text(158 + i * 302, 42, t, "h"), text(158 + i * 302, 62, s)]),
    ["2024", "2025", "2026"].map((y, i) => box(38 + i * 82, 90, 76, 60, [y, "orders"], { cls: "acc" })),
    box(345, 90, 110, 60, ["Server A", "users 1-1M"], { cls: "teal" }), box(465, 90, 110, 60, ["Server B", "users 1M-2M"], { cls: "teal" }),
    box(645, 78, 90, 44, ["Primary", "writes"], { cls: "good" }), box(785, 78, 90, 44, ["Replica", "reads"]), box(785, 132, 90, 44, ["Replica", "reads"]),
    arrow([[735, 95], [785, 95]]), arrow([[735, 110], [785, 150]]),
  ),
  L("Partition = ek server mein tukde, shard = kai servers, replica = copy", "Partition = pieces in one server, shard = several servers, replica = a copy")
);

export const sqlOrder = img(
  svg(920, 150,
    text(460, 24, "The order in which SQL really runs", "h"),
    row([
      [["1 FROM", "JOIN"], "acc"], [["2 WHERE", "rows"], ""], [["3 GROUP BY", "groups"], "teal"], [["4 HAVING", "groups"], ""],
      [["5 SELECT", "aliases"], "good"], [["6 ORDER BY", "sort"], ""], [["7 LIMIT", "cut"], "acc"],
    ], { x: 14, y: 55, w: 110, h: 56, gap: 20 }),
    text(460, 140, "An alias is born in step 5: WHERE cannot use it, ORDER BY can"),
  ),
  L("Likhte SELECT se hain, chalta FROM se hai", "You write SELECT first, but FROM runs first")
);

export const cacheLevels = img(
  svg(920, 160,
    text(460, 24, "The closer to the user, the faster", "h"),
    row([
      [["Browser", "Cache-Control"], "acc"], [["CDN", "images, JS"], ""], [["App memory", "Caffeine, ~100 ns"], "teal"], [["Redis", "shared, ~1 ms"], "teal"], [["Database", "disk, 5 to 100 ms"], "good"],
    ], { y: 55, w: 150, h: 60, gap: 32 }),
    text(460, 146, "A miss goes one step to the right"),
  ),
  L("Har level agle ka load kam karta hai", "Each level reduces the load of the next one")
);

export const cacheAside = img(
  seq({
    title: "Cache-aside: read and update",
    actors: ["App", "Redis", "Database"],
    msgs: [
      { from: 0, to: 1, label: "GET product:7" },
      { from: 1, to: 0, label: "miss", ret: true, cls: "bad" },
      { from: 0, to: 2, label: "SELECT" },
      { from: 0, to: 1, label: "SET product:7 (TTL 10 min)" },
      { note: "Later: the price changes", from: 0, to: 2 },
      { from: 0, to: 2, label: "1. UPDATE and commit" },
      { from: 0, to: 1, label: "2. DEL product:7" },
    ],
  }),
  L("Update pe cache ko delete karo, update nahi", "On an update delete the cache entry, do not update it")
);

export const rabbitKafka = img(
  svg(920, 190,
    box(20, 15, 430, 160, [], { cls: "dash" }), box(470, 15, 430, 160, [], { cls: "dash" }),
    text(235, 42, "RabbitMQ: a post office", "h"), text(685, 42, "Kafka: a diary", "h"),
    box(40, 75, 100, 46, ["Exchange", "routes"], { cls: "acc" }), box(180, 75, 110, 46, ["Queue"], { cls: "teal" }), box(330, 75, 100, 46, ["Consumer"], { cls: "good" }),
    arrow([[140, 98], [180, 98]]), arrow([[290, 98], [330, 98]]), text(235, 155, "after the ack the message is deleted"),
    [0, 1, 2, 3, 4].map((i) => box(490 + i * 50, 75, 46, 46, [String(i)], { cls: "teal", r: 4 })),
    box(775, 65, 110, 32, ["Group A"], { cls: "good" }), box(775, 105, 110, 32, ["Group B"], { cls: "good" }),
    arrow([[738, 90], [775, 81]]), arrow([[738, 106], [775, 121]]), text(685, 155, "messages stay; every group has its own offset"),
  ),
  L("Kaam baantna ho: RabbitMQ. Event history chahiye: Kafka", "Distribute work: RabbitMQ. Keep an event history: Kafka")
);

export const cdcPic = img(
  svg(920, 130,
    text(460, 24, "CDC: read the log of the database, not the tables", "h"),
    row([
      [["App", "normal INSERT"], "acc"], [["PostgreSQL", "WAL / binlog"], ""], [["Debezium", "reads the log"], "teal"], [["Kafka topic", "before + after"], "teal"], [["Search, cache, DWH", "consumers"], "good"],
    ], { y: 48, w: 150, h: 60, gap: 32 }),
  ),
  L("App ke code mein ek bhi line nahi badalti", "Not one line of the app changes")
);

// ------------------------------------------------------------ Design
export const scaleUp = img(
  svg(920, 220,
    text(460, 24, "50,000 requests per second: every layer removes some load", "h"),
    row([
      [["CDN", "static files"], "acc"], [["Load balancer", "spreads"], ""], [["App pods", "stateless, x 60"], "teal"], [["Redis", "95% of reads"], "teal"], [["DB", "primary + replicas"], "good"],
    ], { y: 50, w: 150, h: 60, gap: 32 }),
    arrow([[459, 110], [459, 150]]), box(384, 150, 150, 48, ["Kafka", "slow work later"], { cls: "acc" }), arrow([[534, 174], [622, 174]]), box(622, 150, 200, 48, ["Workers", "email, invoice, report"]),
  ),
  L("Ek jaadui cheez nahi: har layer thoda load kam karti hai", "There is no single magic part: every layer takes some load")
);

export const bankErd = img(
  svg(920, 200,
    box(20, 40, 190, 100, ["customers", "id PK", "name, email UNIQUE", "kyc_status"], { cls: "acc" }),
    box(300, 40, 230, 100, ["accounts", "id PK, customer_id FK", "account_no UNIQUE", "balance, currency, version"], { cls: "teal" }),
    box(640, 40, 260, 116, ["transactions", "id PK, account_id FK", "type, amount, created_at", "transfer_id", "reference UNIQUE"], { cls: "good" }),
    arrow([[210, 90], [300, 90]], { label: "1 to many" }), arrow([[530, 90], [640, 90]], { label: "1 to many" }),
    text(460, 185, "Money = DECIMAL, never FLOAT. Transactions are only added, never changed"),
  ),
  L("Customers → accounts → transactions", "Customers → accounts → transactions")
);

export const urlShort = img(
  svg(920, 210,
    box(20, 80, 100, 50, ["Client"], { cls: "acc" }), box(180, 80, 150, 50, ["Load balancer", "+ app pods"], { cls: "teal" }),
    box(420, 30, 180, 50, ["Redis", "code to long URL"], { cls: "good" }), box(420, 130, 180, 50, ["Database", "code PK, long_url"], {}),
    box(700, 30, 200, 50, ["Kafka: clicks", "analytics later"], { cls: "acc" }), box(700, 130, 200, 50, ["ID generator", "ranges of numbers"], {}),
    arrow([[120, 105], [180, 105]], { both: true }), arrow([[330, 95], [420, 55]]), arrow([[330, 115], [420, 155]]),
    arrow([[330, 88], [370, 12], [660, 12], [700, 45]]), arrow([[700, 155], [600, 155]]),
    text(460, 203, "GET /aZ3k9 : Redis hit in about 1 ms, then 302 to the long URL"),
  ),
  L("Padhna likhne se 100 guna zyada: isliye cache", "Reads are 100 times more than writes: so cache")
);

export const capPic = img(
  svg(920, 180,
    text(460, 24, "The network between two nodes breaks (P). Now you must choose", "h"),
    box(20, 45, 430, 120, [], { cls: "dash" }), box(470, 45, 430, 120, [], { cls: "dash" }),
    text(235, 70, "CP: right or no answer", "t"), text(685, 70, "AP: always an answer", "t"),
    box(40, 90, 180, 54, ["Node 1", "balance 500"], { cls: "good" }), box(250, 90, 180, 54, ["Node 2", "error: try later"], { cls: "bad" }),
    box(490, 90, 180, 54, ["Node 1", "likes 501"], { cls: "good" }), box(700, 90, 180, 54, ["Node 2", "likes 498 (old)"], { cls: "acc" }),
  ),
  L("Bank balance: CP. Likes ki ginti: AP", "Bank balance: CP. Number of likes: AP")
);

export const orderSys = img(
  svg(920, 230,
    box(20, 85, 100, 50, ["Client"], { cls: "acc" }), box(165, 85, 130, 50, ["API gateway"], {}),
    box(345, 70, 170, 80, ["Order service", "state machine", "+ outbox"], { cls: "teal" }), box(365, 180, 130, 38, ["Orders DB"], {}),
    box(570, 85, 120, 50, ["Kafka"], { cls: "acc" }),
    box(750, 15, 150, 44, ["Stock service"], { cls: "good" }), box(750, 67, 150, 44, ["Payment service"], { cls: "good" }), box(750, 119, 150, 44, ["Shipping service"], { cls: "good" }), box(750, 171, 150, 44, ["Notification"], { cls: "good" }),
    arrow([[120, 110], [165, 110]]), arrow([[295, 110], [345, 110]]), arrow([[430, 150], [430, 180]]), arrow([[515, 110], [570, 110]], { both: true }),
    [37, 89, 141, 193].map((y) => arrow([[690, 110], [750, y]], { both: true })),
  ),
  L("CREATED → RESERVED → PAID → SHIPPED → DELIVERED (ya CANCELLED)", "CREATED → RESERVED → PAID → SHIPPED → DELIVERED (or CANCELLED)")
);

export const notifySys = img(
  svg(920, 200,
    box(20, 70, 140, 56, ["Services", "event_id, user, type"], { cls: "acc" }), box(205, 70, 160, 56, ["Notification API", "UNIQUE event_id"], { cls: "teal" }),
    box(410, 70, 140, 56, ["Kafka", "topic per channel"], {}),
    ["Email worker", "SMS worker", "Push worker"].map((n, i) => [box(600, 20 + i * 62, 130, 42, [n], { cls: "good" }), arrow([[550, 98], [600, 41 + i * 62]])]),
    box(780, 50, 120, 42, ["Provider"], {}), box(780, 125, 120, 42, ["DLT + alert"], { cls: "bad" }),
    arrow([[160, 98], [205, 98]]), arrow([[365, 98], [410, 98]]), arrow([[730, 45], [780, 65]]), arrow([[730, 165], [780, 150]]),
  ),
  L("Duplicate API pe rukta hai, retry worker mein hota hai", "Duplicates stop at the API, retries happen in the workers")
);

export const feedPic = img(
  svg(920, 210,
    box(20, 15, 430, 180, [], { cls: "dash" }), box(470, 15, 430, 180, [], { cls: "dash" }),
    text(235, 42, "Fan-out on write: normal users", "h"), text(685, 42, "Fan-out on read: celebrities", "h"),
    box(40, 85, 130, 50, ["Asha posts", "300 followers"], { cls: "acc" }), [62, 107, 152].map((y, i) => [box(290, y, 140, 34, [`feed of user ${i + 1}`], { cls: "good" }), arrow([[170, 110], [290, y + 17]])]),
    box(490, 85, 140, 50, ["Star posts", "50M followers"], { cls: "acc" }), box(740, 62, 140, 40, ["posts of the star"], { cls: "teal" }), box(740, 130, 140, 40, ["reader: merge"], { cls: "good" }),
    arrow([[630, 105], [740, 85]]), arrow([[810, 102], [810, 130]]),
  ),
  L("Hybrid: dono ka mix, yahi sahi jawab hai", "The right answer is a hybrid of both")
);

export const drPic = img(
  svg(920, 190,
    box(330, 12, 260, 40, ["DNS / global load balancer", "health checks"], { cls: "acc" }),
    box(60, 80, 330, 90, ["Region A: Mumbai (active)", "all services, primary DB", "RPO about seconds"], { cls: "good" }), box(530, 80, 330, 90, ["Region B: Hyderabad (standby)", "small copy of the services, replica DB", "scaled up on failover"], { cls: "teal" }),
    arrow([[400, 52], [280, 80]]), arrow([[520, 52], [640, 80]], { dash: true }), arrow([[390, 125], [530, 125]], { label: "async replication" }),
  ),
  L("Warm standby: paisa aur speed ka beech ka raasta", "Warm standby: the middle way between cost and speed")
);

export const urlJourney = img(
  svg(920, 140,
    text(460, 24, "From a click to a page", "h"),
    row([
      [["1. DNS", "name to IP"], "acc"], [["2. TCP", "3-way handshake"], ""], [["3. TLS", "certificate, keys"], "teal"], [["4. HTTP", "GET /"], ""], [["5. Server", "LB, app, DB"], "teal"], [["6. Browser", "HTML, CSS, JS"], "good"],
    ], { y: 50, w: 128, h: 58, gap: 22 }),
  ),
  L("DNS → TCP → TLS → HTTP → server → render", "DNS → TCP → TLS → HTTP → server → render")
);

// ------------------------------------------------------------ Coding
export const floyd = img(
  svg(920, 180,
    text(460, 24, "Cycle in a linked list: slow moves 1, fast moves 2", "h"),
    ["1", "2", "3", "4", "5"].map((v, i) => [box(120 + i * 140, 60, 80, 44, [v], { cls: i === 2 ? "acc" : i === 4 ? "good" : "" }), i ? arrow([[60 + i * 140, 82], [120 + i * 140, 82]]) : ""]),
    arrow([[720, 104], [720, 150], [440, 150], [440, 104]], { cls: "bad", label: "back to 3: the cycle", lx: 580, ly: 143 }),
    text(440, 52, "start of the cycle"), text(720, 52, "slow and fast meet"),
  ),
  L("Gol track pe tez dhaavak dheeme ko zaroor pakdega", "On a circular track the fast runner always catches the slow one")
);

export const intervals = img(
  svg(920, 190,
    text(460, 24, "Merge Intervals: sort by start, then compare with the last one", "h"),
    [[1, 3, 0, "1-3"], [2, 6, 1, "2-6"], [8, 10, 0, "8-10"], [15, 18, 0, "15-18"]].map(([a, b, r, t]) => box(40 + a * 45, 45 + r * 34, (b - a) * 45, 28, [t], { cls: "teal", r: 5 })),
    [[1, 6, "1-6"], [8, 10, "8-10"], [15, 18, "15-18"]].map(([a, b, t]) => box(40 + a * 45, 140, (b - a) * 45, 30, [t], { cls: "good", r: 5 })),
    text(880, 80, "input", "s", "end"), text(890, 185, "result", "s", "end"),
  ),
  L("Agla start <= pichla end? To jod do", "Next start <= last end? Then merge them")
);

export const lruPic = img(
  svg(920, 170,
    box(20, 55, 150, 70, ["HashMap", "key to node", "O(1) find"], { cls: "acc" }),
    text(560, 28, "doubly linked list: O(1) move and remove", "h"),
    [["head", "dash"], ["C = 3", "good"], ["A = 1", "teal"], ["B = 2", "bad"], ["tail", "dash"]].map(([t, c], i) => [box(230 + i * 138, 68, 100, 44, [t], { cls: c }), i ? arrow([[192 + i * 138, 90], [230 + i * 138, 90]], { both: true }) : ""]),
    text(418, 140, "newest"), text(694, 140, "oldest: removed first"), arrow([[170, 90], [230, 90]], { dash: true }),
  ),
  L("HashMap dhundta hai, linked list order yaad rakhti hai", "The HashMap finds, the linked list remembers the order")
);

// ------------------------------------------------------------ DevOps, front end, HR
export const deployPic = img(
  svg(920, 230,
    [["Rolling", "pods replaced one by one", 20], ["Blue-green", "switch everybody at once", 325], ["Canary", "5% first, then more", 630]].map(([h, s, x]) => [box(x, 12, 270, 205, [], { cls: "dash" }), text(x + 135, 36, h, "h"), text(x + 135, 54, s, "s")]),
    [["v2", "good"], ["v2", "good"], ["v1", ""], ["v1", ""]].map(([v, c], i) => box(38 + i * 60, 110, 52, 40, [v], { cls: c })), text(155, 185, "old and new run together", "s"),
    box(405, 66, 110, 32, ["router"], { cls: "acc" }), box(345, 140, 100, 46, ["blue: v1", "ready to go back"], {}), box(475, 140, 100, 46, ["green: v2", "live"], { cls: "good" }), arrow([[475, 98], [520, 140]], { cls: "good" }), arrow([[445, 98], [400, 140]], { dash: true }),
    box(710, 66, 110, 32, ["router"], { cls: "acc" }), box(650, 140, 100, 46, ["v1"], {}), box(780, 140, 100, 46, ["v2"], { cls: "good" }), arrow([[745, 98], [705, 140]], { label: "95%", lx: 700, ly: 118 }), arrow([[785, 98], [825, 140]], { cls: "good", label: "5%", lx: 832, ly: 118 }),
  ),
  L("Teen tareeke naya version live karne ke", "Three ways to bring a new version live")
);

export const pipelinePic = img(
  svg(920, 140,
    text(460, 24, "One commit, one image, every environment", "h"),
    row([
      [["Commit", "PR + review"], "acc"], [["Build + test", "mvn verify"], ""], [["Scan", "Sonar, CVE"], ""], [["Image", "tag = git SHA"], "teal"], [["Staging", "smoke tests"], "teal"], [["Production", "canary"], "good"], [["Watch", "auto rollback"], "good"],
    ], { y: 50, w: 108, h: 58, gap: 18 }),
  ),
  L("CI = commit se image tak, CD = image se production tak", "CI = from commit to image, CD = from image to production")
);

export const dockerPic = img(
  svg(920, 140,
    row([
      [["Dockerfile", "the recipe"], "acc"], [["Image", "layers, read-only"], "teal"], [["Registry", "ECR, Docker Hub"], ""], [["Container", "running process"], "good"],
    ], { y: 40, w: 170, h: 62, gap: 70, labels: ["build", "push", "run"] }),
  ),
  L("Image = class, container = object", "Image = class, container = object")
);

export const vdom = img(
  svg(920, 190,
    ["Old virtual DOM", "New virtual DOM", "Real DOM"].map((t, i) => text(150 + i * 310, 24, t, "h")),
    [0, 1, 2].map((i) => {
      const x = 150 + i * 310;
      return [box(x - 40, 40, 80, 32, ["ul"], { cls: "acc" }), [["li A", ""], [i ? "li B2" : "li B", i ? "good" : ""], ["li C", ""]].map(([t, c], k) => [box(x - 125 + k * 90, 110, 70, 32, [t], { cls: c }), arrow([[x, 72], [x - 90 + k * 90, 110]])])];
    }),
    text(305, 60, "compare (diff)", "s"), text(615, 60, "change only B", "s"), arrow([[250, 78], [360, 78]], { both: true }), arrow([[560, 78], [670, 78]], { cls: "good" }),
    text(460, 175, "Real DOM work is slow, so React does as little of it as possible"),
  ),
  L("Reconciliation: farak nikaalo, sirf utna badlo", "Reconciliation: find the difference, change only that")
);

export const reduxPic = img(
  svg(920, 150,
    row([
      [["Component", "dispatch(add(book))"], "acc"], [["Action", "type + payload"], ""], [["Reducer", "old state to new state"], "teal"], [["Store", "one source of truth"], "good"],
    ], { y: 30, w: 175, h: 58, gap: 55 }),
    arrow([[815, 88], [815, 128], [105, 128], [105, 88]], { cls: "good", label: "useSelector: the component renders again", lx: 460, ly: 121 }),
  ),
  L("Data hamesha ek hi disha mein ghoomta hai", "Data always moves in one direction")
);

export const myProject = img(
  svg(920, 240,
    box(20, 90, 110, 56, ["Web / mobile", "many tenants"], { cls: "acc" }), box(180, 90, 130, 56, ["API gateway", "rate limit"], {}),
    box(370, 70, 190, 96, ["Auth service", "Spring Security + JWT", "RBAC per tenant", "sessions, lockout"], { cls: "teal" }),
    box(640, 15, 250, 48, ["Redis", "refresh tokens, blacklist"], { cls: "good" }), box(640, 72, 250, 48, ["PostgreSQL", "tenants, users, roles, audit"], {}), box(640, 129, 250, 48, ["AWS KMS", "keys for signing / encryption"], { cls: "acc" }),
    box(370, 190, 190, 40, ["Master data services"], {}),
    arrow([[130, 118], [180, 118]]), arrow([[310, 118], [370, 118]]), arrow([[560, 100], [640, 39]]), arrow([[560, 112], [640, 96]]), arrow([[560, 128], [640, 153]]), arrow([[245, 146], [245, 210], [370, 210]]),
  ),
  L("Whiteboard pe yahi 7 dabbe banao, phir bolo", "Draw these 7 boxes on the whiteboard, then talk")
);
