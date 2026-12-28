// Part 19 diagrams (Kafka).
import { svg, text, box, arrow, num, seq } from "../svg.mjs";

const img = (s, cap) => ({ t: "img", svg: s, cap });

// ------------------------------------------------------------ Cluster overview
const part = (x, y, label, leader) =>
  `<rect x="${x}" y="${y}" width="150" height="30" rx="6" class="bx ${leader ? "acc" : "dash"}"/>` +
  text(x + 75, y + 20, label + (leader ? "  (leader)" : "  (follower)"), leader ? "t" : "s");
export const cluster = img(
  svg(920, 290,
    box(20, 70, 140, 56, ["Producer", "order-service"], { cls: "acc" }),
    box(20, 200, 140, 56, ["Producer", "payment-service"], { cls: "acc" }),
    `<rect x="200" y="20" width="520" height="250" rx="14" class="bx dash"/>`,
    text(460, 42, "Kafka cluster: topic \"orders\" (3 partitions, replication factor 2)", "h"),
    [0, 1, 2].map((b) => [
      `<rect x="${215 + b * 170}" y="60" width="160" height="130" rx="10" class="bx"/>`,
      text(295 + b * 170, 82, `Broker ${b + 1}`, "t"),
    ]),
    part(220, 100, "P0", true), part(220, 140, "P2", false),
    part(390, 100, "P1", true), part(390, 140, "P0", false),
    part(560, 100, "P2", true), part(560, 140, "P1", false),
    text(460, 225, "Har partition: 1 leader (reads/writes) + followers (copy)"),
    text(460, 247, "Leader gira → ISR follower naya leader (KRaft controller)", "s"),
    arrow([[160, 98], [215, 115]]), arrow([[160, 228], [215, 160]]),
    box(760, 60, 140, 110, ["Consumer group", "\"billing\"", "C1: P0, P1", "C2: P2"], { cls: "good" }),
    box(760, 180, 140, 90, ["Consumer group", "\"analytics\"", "C1: P0, P1, P2"], { cls: "teal" }),
    arrow([[720, 115], [760, 115]]), arrow([[720, 210], [760, 220]]),
  ),
  "Producer → topic (partitions, brokers pe bate hue, replicated) → consumer groups (har group ko poora data)"
);

// ------------------------------------------------------------ Partition log + offsets
export const partitionLog = img(
  svg(920, 230,
    text(30, 30, "Partition P0 (append-only log)", "h", "start"),
    Array.from({ length: 10 }, (_, i) =>
      `<rect x="${30 + i * 76}" y="50" width="70" height="50" rx="6" class="bx ${i < 5 ? "good" : i < 8 ? "teal" : ""}"/>` +
      text(65 + i * 76, 72, `offset ${i}`, "s") + text(65 + i * 76, 90, i < 8 ? `msg` : "", "m")),
    text(830, 80, "← naye msgs", "s", "start"),
    arrow([[410, 140], [410, 104]], { cls: "good" }),
    text(410, 158, "committed offset = 5 (group ne 0-4 process kar liye)", "gd"),
    arrow([[638, 190], [638, 104]], { cls: "acc" }),
    text(638, 210, "log end / high watermark = 8 → lag = 8 - 5 = 3", "t"),
  ),
  "Offset = partition mein message ka number. Consumer group apna \"kahan tak padha\" (committed offset) khud rakhta hai"
);

// ------------------------------------------------------------ Consumer groups vs partitions
export const consumerGroup = img(
  svg(920, 300,
    text(230, 26, "Group A: 2 consumers, 4 partitions", "h"),
    text(690, 26, "Group B: 5 consumers, 4 partitions", "h"),
    [0, 1, 2, 3].map((i) => box(30, 45 + i * 55, 110, 42, [`P${i}`], { cls: "acc" })),
    box(280, 65, 150, 70, ["Consumer 1", "P0, P1"], { cls: "good" }),
    box(280, 165, 150, 70, ["Consumer 2", "P2, P3"], { cls: "good" }),
    arrow([[140, 66], [280, 95]]), arrow([[140, 121], [280, 105]]), arrow([[140, 176], [280, 195]]), arrow([[140, 231], [280, 205]]),
    [0, 1, 2, 3].map((i) => box(490, 45 + i * 55, 110, 42, [`P${i}`], { cls: "acc" })),
    [0, 1, 2, 3].map((i) => box(720, 45 + i * 50, 170, 38, [`Consumer ${i + 1}: P${i}`], { cls: "good" })),
    box(720, 245, 170, 38, ["Consumer 5: IDLE"], { cls: "bad" }),
    [0, 1, 2, 3].map((i) => arrow([[600, 66 + i * 55], [720, 64 + i * 50]])),
  ),
  "Ek partition ek group mein sirf ek consumer ko milta hai: consumers > partitions = kuch consumers khaali baithe"
);

// ------------------------------------------------------------ acks / ISR
export const acksIsr = img(
  svg(920, 260,
    box(20, 90, 150, 60, ["Producer", "acks=all"], { cls: "acc" }),
    arrow([[170, 120], [260, 120]], { label: "1. write" }),
    box(260, 80, 190, 80, ["Leader (Broker 1)", "P0", "ISR = {1, 2, 3}"], { cls: "acc" }),
    arrow([[450, 105], [560, 60]], { label: "2. replicate", lx: 500, ly: 70 }),
    arrow([[450, 135], [560, 180]]),
    box(560, 30, 190, 60, ["Follower (Broker 2)", "in-sync ✓"], { cls: "good" }),
    box(560, 150, 190, 60, ["Follower (Broker 3)", "in-sync ✓"], { cls: "good" }),
    arrow([[260, 145], [170, 145]], { cls: "good", dash: true, label: "3. ack", ly: 166, lcls: "gd" }),
    text(460, 240, "acks=all + min.insync.replicas=2: kam se kam 2 in-sync copies likhi gayi tabhi ack; ISR 2 se kam = NotEnoughReplicas error"),
    box(780, 90, 120, 60, ["acks=0 / 1", "fast, loss risk"], { cls: "bad" }),
  ),
  "acks=all + ISR: leader tab tak ack nahi deta jab tak saare in-sync followers ne copy na kar liya ho"
);

// ------------------------------------------------------------ Delivery semantics
export const delivery = img(
  svg(920, 250,
    [["At-most-once", "commit → process", "crash = message LOST", "bad"],
     ["At-least-once", "process → commit", "crash = DUPLICATE (dobara aayega)", "acc"],
     ["Exactly-once", "transaction / idempotency", "na loss, na duplicate effect", "good"]].map(([a, b, c, cls], i) => [
      box(20, 20 + i * 75, 200, 60, [a], { cls }),
      box(250, 20 + i * 75, 300, 60, [b]),
      box(580, 20 + i * 75, 320, 60, [c], { cls }),
      arrow([[220, 50 + i * 75], [250, 50 + i * 75]]),
      arrow([[550, 50 + i * 75], [580, 50 + i * 75]]),
    ]),
  ),
  "Commit kab karte ho, wahi decide karta hai: loss ya duplicate. Practical default: at-least-once + idempotent consumer"
);

// ------------------------------------------------------------ Retry topics + DLT
export const retryDlt = img(
  svg(920, 230,
    box(20, 70, 130, 60, ["orders", "main topic"], { cls: "acc" }),
    arrow([[150, 100], [190, 100]]),
    box(190, 70, 130, 60, ["@KafkaListener", "fail ✗"], { cls: "bad" }),
    arrow([[320, 100], [360, 100]]),
    box(360, 70, 120, 60, ["orders-retry-0", "1s baad"]),
    arrow([[480, 100], [520, 100]]),
    box(520, 70, 120, 60, ["orders-retry-1", "2s baad"]),
    arrow([[640, 100], [680, 100]]),
    box(680, 70, 100, 60, ["orders-dlt"], { cls: "bad" }),
    arrow([[780, 100], [810, 100]]),
    box(810, 70, 100, 60, ["@DltHandler", "alert / save"], { cls: "good" }),
    arrow([[420, 130], [420, 175], [255, 175], [255, 130]], { cls: "good", label: "success → done", lx: 340, ly: 168, lcls: "gd" }),
    text(460, 215, "Non-blocking retry: main partition aage chalti rehti hai; fail message alag retry topics mein delay ke saath"),
  ),
  "@RetryableTopic: main topic → retry topics (backoff) → DLT → @DltHandler"
);

// ------------------------------------------------------------ Outbox
export const outbox = img(
  svg(920, 215,
    `<rect x="20" y="30" width="360" height="150" rx="14" class="bx dash"/>`,
    text(200, 52, "Ek DB transaction", "h"),
    box(40, 70, 150, 90, ["orders table", "INSERT order"], { cls: "good" }),
    box(210, 70, 150, 90, ["outbox table", "INSERT event"], { cls: "acc" }),
    arrow([[380, 115], [450, 115]]),
    box(450, 80, 190, 70, ["Relay", "poller / Debezium CDC"], { cls: "teal" }),
    arrow([[640, 115], [710, 115]], { label: "publish" }),
    box(710, 80, 190, 70, ["Kafka topic", "order-events"], { cls: "acc" }),
    text(460, 200, "DB save aur event ya dono hote hain ya koi nahi; relay retry karta rehta hai (consumer idempotent)"),
  ),
  "Transactional outbox: dual-write problem ka fix"
);

// ------------------------------------------------------------ Storage
export const storage = img(
  svg(920, 220,
    text(30, 28, "/var/kafka-logs/orders-0/   (ek partition = ek folder)", "m", "start"),
    [["00000000000000000000.log", "offset 0 - 49,999", ""], ["00000000000000050000.log", "offset 50,000 - 99,999", ""], ["00000000000000100000.log", "active segment (likh raha)", "acc"]].map(([n, r, c], i) =>
      box(30 + i * 295, 50, 270, 70, [[n, "m"], r], { cls: c })),
    text(30, 150, "Har segment ke saath .index (offset → byte position) aur .timeindex (time → offset).", "s", "start"),
    text(30, 172, "Sirf append (sequential disk write) + OS page cache + zero-copy (sendfile) = bahut fast.", "s", "start"),
    text(30, 194, "Retention purane POORE segments delete karta hai; compaction har key ki latest value rakhta hai.", "s", "start"),
  ),
  "Kafka disk pe: partition folder → segment files (.log + .index + .timeindex)"
);

// ============================================================ Spring Boot integration pictures

// ------------------------------------------------------------ Architecture of the demo project
export const springArch = img(
  svg(940, 330,
    box(15, 120, 110, 60, ["Client", "curl / UI"]),
    arrow([[125, 150], [160, 150]], { label: "POST", ly: 142 }),
    `<rect x="160" y="40" width="300" height="230" rx="14" class="bx dash"/>`,
    text(310, 62, "order-service (producer)", "h"),
    box(180, 80, 120, 50, ["OrderController"], { cls: "acc" }),
    box(320, 80, 120, 50, ["OrderService", "@Transactional"], { cls: "acc" }),
    box(180, 170, 120, 50, ["orders DB", "save order"], { cls: "good" }),
    box(320, 170, 120, 50, ["KafkaTemplate", "send(key=orderId)"], { cls: "acc" }),
    arrow([[300, 105], [320, 105]]), arrow([[350, 130], [260, 170]]), arrow([[380, 130], [380, 170]]),
    num(172, 84, 1), num(312, 84, 2), num(312, 174, 3),
    `<rect x="490" y="95" width="150" height="130" rx="12" class="bx"/>`,
    text(565, 117, "Kafka", "t"),
    box(500, 128, 130, 40, ["order-events", "3 partitions"], { cls: "acc" }),
    box(500, 175, 130, 40, ["order-events.DLT"], { cls: "bad" }),
    arrow([[440, 195], [500, 150]], { label: "4", lx: 465, ly: 165 }),
    `<rect x="670" y="40" width="255" height="230" rx="14" class="bx dash"/>`,
    text(797, 62, "notification-service (consumer)", "h"),
    box(690, 80, 215, 50, ["@KafkaListener", "groupId = notification"], { cls: "good" }),
    box(690, 145, 100, 50, ["Dedupe", "eventId check"], { cls: "teal" }),
    box(805, 145, 100, 50, ["Email / SMS", "send"], { cls: "teal" }),
    box(690, 210, 215, 44, ["Error → retry → DLT"], { cls: "bad" }),
    arrow([[630, 145], [690, 105]], { label: "5 poll", lx: 655, ly: 112 }),
    arrow([[740, 130], [740, 145]]), arrow([[855, 130], [855, 145]]),
    arrow([[690, 232], [630, 200]], { cls: "bad", dash: true }),
    text(470, 305, "1 request → 2 save → 3 send (async) → 4 Kafka likhta hai → 5 consumer group poll karke process karta hai; fail → retry → DLT"),
  ),
  "Demo project ka architecture: order-service event publish karta hai, notification-service consume karta hai"
);

// ------------------------------------------------------------ Bean wiring (auto-configuration)
export const springBeans = img(
  svg(940, 300,
    box(20, 115, 150, 70, ["application.yml", "spring.kafka.*"], { cls: "acc" }),
    arrow([[170, 150], [215, 150]]),
    box(215, 115, 150, 70, ["KafkaProperties", "+ auto-config"], { cls: "teal" }),
    arrow([[365, 135], [410, 70]]), arrow([[365, 165], [410, 230]]),
    text(560, 22, "PRODUCER SIDE", "h"),
    box(410, 40, 150, 60, ["ProducerFactory", "shared KafkaProducer"]),
    arrow([[560, 70], [600, 70]]),
    box(600, 40, 140, 60, ["KafkaTemplate", "thread-safe"], { cls: "acc" }),
    arrow([[740, 70], [780, 70]]),
    box(780, 40, 140, 60, ["Your service", "kafka.send(...)"], { cls: "good" }),
    text(560, 182, "CONSUMER SIDE", "h"),
    box(410, 200, 150, 60, ["ConsumerFactory", "new consumer / thread"]),
    arrow([[560, 230], [600, 230]]),
    box(600, 200, 140, 60, ["ContainerFactory", "concurrency, ackMode"], { cls: "acc" }),
    arrow([[740, 230], [780, 230]]),
    box(780, 200, 140, 60, ["Listener container", "→ @KafkaListener"], { cls: "good" }),
    text(470, 290, "Aap sirf yml + @KafkaListener + KafkaTemplate likhte ho; beech ka sab Spring Boot bana deta hai"),
  ),
  "Spring Boot auto-configuration: yml se factories, factories se KafkaTemplate aur listener containers"
);

// ------------------------------------------------------------ End-to-end request sequence
export const springSeq = img(
  seq({
    w: 980,
    title: "POST /api/orders: start se end tak",
    actors: [["Client"], ["OrderController"], ["OrderService"], ["KafkaTemplate", "(producer)"], ["Kafka broker"], ["@KafkaListener", "(consumer app)"]],
    msgs: [
      { from: 0, to: 1, label: "POST /api/orders", sub: '{ "customerId": 7, "amount": 499 }' },
      { from: 1, to: 2, label: "placeOrder(req)" },
      { from: 2, to: 2, label: "orderRepo.save(order)", sub: "DB transaction" },
      { from: 2, to: 3, label: "send(\"order-events\", orderId, event)" },
      { from: 3, to: 2, ret: 1, label: "CompletableFuture (turant)" },
      { from: 1, to: 0, ret: 1, label: "201 Created { orderId }" },
      { note: "Background sender thread: batch (linger.ms) → compress → send", from: 3, to: 4 },
      { from: 3, to: 4, label: "ProduceRequest (acks=all)" },
      { from: 4, to: 3, ret: 1, label: "ack: partition 2, offset 1042" },
      { from: 5, to: 4, label: "poll()" },
      { from: 4, to: 5, ret: 1, label: "records [OrderCreatedEvent]" },
      { note: "onOrderCreated(event): dedupe (eventId) + send email", from: 3, to: 5, cls: "good" },
      { from: 5, to: 4, label: "commit offset 1043" },
    ],
  }),
  "Client ko jawab Kafka ack ka wait kiye bina milta hai; consumer alag app mein apni speed se process karta hai"
);

// ------------------------------------------------------------ Listener container internals
export const container = img(
  svg(940, 280,
    `<rect x="20" y="30" width="640" height="220" rx="14" class="bx dash"/>`,
    text(340, 52, "ConcurrentMessageListenerContainer (concurrency = 3)", "h"),
    [0, 1, 2].map((i) => [
      box(40 + i * 205, 70, 190, 95, [`Thread ${i + 1}`, "KafkaConsumer", i === 0 ? "P0, P1" : i === 1 ? "P2, P3" : "P4, P5"], { cls: "teal" }),
    ]),
    box(40, 185, 600, 50, ["Loop: poll() → deserialize → @KafkaListener method", "success → commit (AckMode)  ·  exception → error handler"], { cls: "acc" }),
    arrow([[640, 200], [700, 95]], { cls: "good" }), arrow([[640, 215], [700, 160]], { cls: "bad" }),
    box(700, 70, 220, 50, ["Return normally", "→ offset commit"], { cls: "good" }),
    box(700, 135, 220, 50, ["Exception throw", "→ DefaultErrorHandler"], { cls: "bad" }),
    box(700, 205, 220, 40, ["retry (backoff) → DLT"], { cls: "bad" }),
    arrow([[810, 185], [810, 205]], { cls: "bad" }),
  ),
  "@KafkaListener ke peeche: har thread ka apna KafkaConsumer aur poll loop; aap sirf method likhte ho"
);

// ------------------------------------------------------------ Transactions sequence
export const txSeq = img(
  seq({
    w: 940,
    title: "Kafka transaction: read → process → write (exactly-once)",
    actors: [["App", "transactional producer"], ["Txn coordinator"], ["output topic"], ["__consumer_offsets"]],
    msgs: [
      { from: 0, to: 1, label: "initTransactions()", sub: "transactional.id, zombie fencing" },
      { from: 0, to: 1, label: "beginTransaction()" },
      { from: 0, to: 2, label: "send(result records)" },
      { from: 0, to: 3, label: "sendOffsetsToTransaction(input offsets)" },
      { from: 0, to: 1, label: "commitTransaction()" },
      { from: 1, to: 2, label: "COMMIT marker" },
      { from: 1, to: 3, label: "COMMIT marker" },
      { note: "read_committed consumers ab yeh records dekhte hain; abort hota to kabhi nahi dikhte", from: 1, to: 3, cls: "good" },
    ],
  }),
  "Output records aur input offsets ek hi transaction mein: ya dono commit, ya dono abort"
);

// ------------------------------------------------------------ Rebalance: eager vs cooperative
export const rebalance = img(
  svg(940, 250,
    text(230, 26, "Eager (purana): sab ruk jaate hain", "h"),
    text(700, 26, "Cooperative sticky: sirf jo move hota hai", "h"),
    box(30, 50, 180, 50, ["C1: P0 P1 P2"], { cls: "good" }),
    arrow([[120, 100], [120, 130]], { label: "C2 join", lx: 165, ly: 120 }),
    box(30, 130, 180, 40, ["C1: (sab revoke) ⏸"], { cls: "bad" }),
    arrow([[120, 170], [120, 190]]),
    box(30, 190, 180, 45, ["C1: P0 P1   C2: P2"], { cls: "good" }),
    box(250, 130, 190, 40, ["poora group ruka ✗"], { cls: "bad" }),
    box(500, 50, 180, 50, ["C1: P0 P1 P2"], { cls: "good" }),
    arrow([[590, 100], [590, 130]], { label: "C2 join", lx: 635, ly: 120 }),
    box(500, 130, 180, 40, ["C1: P0 P1 chalte rahe ✓"], { cls: "good" }),
    arrow([[590, 170], [590, 190]]),
    box(500, 190, 180, 45, ["C1: P0 P1   C2: P2"], { cls: "good" }),
    box(720, 130, 200, 40, ["sirf P2 ek pal ruka"], { cls: "acc" }),
  ),
  "Rebalance: eager mein poora group stop-the-world, cooperative mein sirf move hone wale partitions"
);
