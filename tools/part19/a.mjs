// Part 19: Kafka. Sections 0-3 (basics, producer, consumer, delivery + transactions).
import * as D from "./diagrams.mjs";

const j = (s, ...v) => String.raw(s, ...v).replaceAll("$~{", "${");   // $~{ = literal ${ in code
const T = (tag) => (o) => ({ tag, ...o });
const B = T("BASICS"), P = T("PRODUCER"), C = T("CONSUMER"), X = T("DELIVERY");

export const intro = {
  num: 19,
  title: "KAFKA INTERVIEW PREP",
  subtitle: "Apache Kafka + Spring Boot: basics, producer, consumer, delivery guarantees, storage, KafkaTemplate, @KafkaListener, retries + DLT, real-time scenarios, design, monitoring aur security. Har sawaal ka detail answer + interview mein bolne wali line",
  intro: [
    "Basics: topic, partition, offset, broker, replicas, KRaft, Kafka vs RabbitMQ, Kafka fast kyun",
    "Producer aur consumer ki har important config: acks, ISR, idempotence, batching, consumer groups, rebalancing, commits",
    "Spring Boot: KafkaTemplate, @KafkaListener, AckMode, @RetryableTopic + DLT, poison pills, testing",
    "Real-time scenarios (lag, duplicates, DB + Kafka dual write, outage), design aur production (monitoring, security, Streams, Connect)",
    "Spring Boot integration step by step: docker-compose, dependency, yml, topics, producer, consumer, DLT, run + verify (har step ke saath diagram)",
    "Runnable demos: partitioner, consumer group assignment, delivery semantics, retention vs compaction, retry + DLT",
  ],
};

export const sections = [
  // ------------------------------------------------------------ s0
  {
    title: "Kafka basics: topic, partition, offset, broker, replicas",
    blocks: [
      { t: "p", x: "Kafka interview hamesha basics se shuru hota hai, aur yahin se pata chal jaata hai ki aapne Kafka sirf naam se suna hai ya use kiya hai. **Har term ko ek line mein define karo aur ek example do.** Neeche ka diagram poore part ka map hai: isko yaad kar lo, aadhe jawab isi se nikal aate hain." },
      D.cluster,
    ],
    topics: [
      B({ q: "What is Kafka, and why did you use it in your project?", star: true,
        a: [
          "**Apache Kafka ek distributed event streaming platform hai.** Simple bhasha mein: ek bahut tez, durable, **append-only log** jo kai servers (brokers) pe bata hota hai. Producers events likhte hain, consumers apni speed se padhte hain, aur events padhne ke baad bhi **delete nahi hote** (retention tak rehte hain), isliye ek event ko kai alag systems padh sakte hain aur purane events dobara bhi padh sakte hain.",
          "Teen kaam ke liye use hota hai: **(1) services ko decouple karna** (async communication, event-driven microservices), **(2) high-throughput data pipelines** (logs, clicks, metrics, CDC), **(3) stream processing** (real-time aggregation, fraud detection).",
        ],
        pts: [
          "**Decoupling:** order-service ko pata hi nahi ki payment, notification, analytics kaun-kaun sun raha hai. Naya consumer aaya to producer mein koi change nahi.",
          "**Spike absorb karna (buffer):** sale ke time 10x orders aaye to Kafka unhe store kar leta hai, consumers apni speed se process karte hain. Downstream gire to bhi event lost nahi.",
          "**Durability + replay:** events disk pe replicated hain; bug fix ke baad purane events dobara process kar sakte ho.",
          "**Scale:** partitions badhao, consumers badhao: horizontal scaling.",
          "**Project mein kaise bolein (apne asli use-case se milao):** \"Microservices mein **master data change events** (jaise category / branch update) publish kiye taaki doosri services apna cache update karein; **payout status events** (Cashfree disbursal success / fail) taaki notification aur reporting service async kaam karein; aur **audit / login events** ek alag consumer DB mein save karta tha taaki main request slow na ho.\"",
        ],
        bad: ["Kafka ko \"message queue\" bol ke chhod dena: woh ek **log** hai, padhne ke baad message delete nahi hota.", "Project ka use-case bolna jo aapne kabhi kiya hi nahi: cross-question mein pakde jaoge (topic name, partitions kitne the, key kya thi?)."],
        say: "\"Kafka ek distributed, replicated, append-only commit log hai. Humne use kiya services ko decouple karne ke liye: payout status aur master data change events publish kiye, consumers (notification, reporting, cache refresh) async process karte the. Fayda: producer fast rehta hai, spikes buffer ho jaate hain, downstream down ho to event lost nahi hota, aur zarurat pe replay kar sakte hain.\"" }),
      B({ q: "Explain topic, partition, offset, and broker.", star: true,
        fig: D.partitionLog,
        table: [
          ["Term", "Matlab", "Example"],
          ["Topic", "Events ki ek named category (jaise DB table ka naam)", "orders, payments, user-events"],
          ["Partition", "Topic ka ek hissa: ordered, append-only log. Parallelism aur scaling ki unit", "orders ke 6 partitions: P0..P5"],
          ["Offset", "Partition ke andar har message ka sequential number (0, 1, 2...)", "P3 ka offset 1042"],
          ["Broker", "Ek Kafka server; partitions store karta hai aur clients ko serve karta hai", "3 brokers ka cluster"],
          ["Cluster", "Kai brokers milke; partitions unpe bate hote hain", "broker-1, broker-2, broker-3"],
          ["Replica", "Partition ki copy doosre broker pe (fault tolerance)", "replication factor 3"],
        ],
        pts: [
          "**Ordering sirf ek partition ke andar guaranteed hai**, poore topic mein nahi. Yeh line zaroor bolo.",
          "Offset ek partition ke liye unique hai: \"P0 offset 5\" aur \"P1 offset 5\" alag messages hain.",
          "Message = **key + value + headers + timestamp**. Key se partition decide hota hai.",
          "Consumer group apna committed offset ek internal topic `__consumer_offsets` mein rakhta hai, isliye restart ke baad wahin se shuru karta hai.",
        ],
        say: "\"Topic events ki category hai; woh partitions mein bata hota hai, har partition ek ordered append-only log hai jisme har message ka ek offset hota hai. Partitions brokers pe distributed hote hain, isliye scale hota hai. Ordering sirf partition ke andar guaranteed hai, aur consumer group apna offset __consumer_offsets mein commit karta hai.\"" }),
      B({ q: "What are leader and follower replicas? What happens when a leader goes down?", star: true,
        a: "Har partition ki **replication factor (RF)** jitni copies hoti hain, alag-alag brokers pe. Unme se **ek leader** hota hai: saare writes aur (default) reads leader se hote hain. Baaki **followers** leader se data fetch karke copy rakhte hain. Jo followers leader ke saath barabar chal rahe hain (`replica.lag.time.max.ms`, default 30s, ke andar), woh **ISR (In-Sync Replicas)** kehlaate hain.",
        how: [
          "Leader wala broker crash hua → **controller** (KRaft quorum ka active controller) ko heartbeat band hone se pata chalta hai.",
          "Controller **ISR mein se ek follower ko naya leader** chunta hai aur metadata update karta hai (leader epoch badhta hai).",
          "Producers / consumers ko metadata refresh pe naya leader milta hai (`NOT_LEADER_OR_FOLLOWER` error → client khud retry karta hai).",
          "Purana broker wapas aaya to follower banke catch-up karta hai; baad mein \"preferred leader election\" se leadership balance hoti hai.",
        ],
        pts: [
          "Data loss nahi hota agar producer `acks=all` tha aur naya leader ISR se aaya, kyunki ISR mein woh saare acknowledged messages hain.",
          "`unclean.leader.election.enable=false` (default): ISR mein koi na bacha ho to out-of-sync replica ko leader **nahi** banate (data loss se bachav, par partition tab tak unavailable). True karo to availability milti hai par data loss ho sakta hai.",
          "Typical production: **RF=3, min.insync.replicas=2** → ek broker gire to bhi writes chalte rahein.",
        ],
        say: "\"Har partition ka ek leader aur RF-1 followers hote hain; reads/writes leader pe, followers copy karte hain, aur jo barabar chal rahe hain woh ISR hain. Leader gira to controller ISR mein se naya leader chunta hai, clients metadata refresh karke wahan chale jaate hain. acks=all ke saath koi acknowledged message lost nahi hota; unclean leader election hum off rakhte hain.\"" }),
      B({ q: "Why is Kafka so fast?", star: true,
        pts: [
          "**Sequential disk I/O:** sirf file ke end mein append. Sequential write random write se kai guna tez hai (HDD pe bhi).",
          "**OS page cache:** Kafka apna cache nahi banata, OS ka page cache use karta hai; recent data RAM se hi serve ho jaata hai.",
          "**Zero-copy (`sendfile`):** disk se network socket tak data seedha kernel mein jaata hai, JVM heap mein copy nahi hota.",
          "**Batching:** producer kai messages ek batch mein bhejta hai, broker batch ko waise hi likhta hai, consumer batch mein fetch karta hai: kam network calls.",
          "**Compression:** poora batch compress (lz4 / zstd / snappy): kam network aur disk.",
          "**Partitions = parallelism:** alag brokers aur consumers ek saath kaam karte hain.",
          "**Simple broker:** consumer **pull** karta hai aur apna offset khud track karta hai; broker ko har message ka ack yaad nahi rakhna padta (RabbitMQ jaisa).",
        ],
        say: "\"Kafka fast hai kyunki woh sirf sequential append karta hai, OS page cache aur zero-copy sendfile use karta hai, sab kuch batch aur compress karke bhejta hai, partitions se parallel kaam hota hai, aur broker dumb hai: consumer pull karta hai aur offset khud track karta hai.\"" }),
      B({ q: "What is the difference between Kafka and RabbitMQ?", star: true,
        table: [
          ["Point", "Kafka", "RabbitMQ"],
          ["Model", "Distributed log (pull)", "Message broker / queue (push)"],
          ["Padhne ke baad", "Message rehta hai (retention tak), replay possible", "Ack ke baad queue se delete"],
          ["Ordering", "Partition ke andar", "Queue ke andar (single consumer)"],
          ["Throughput", "Bahut high (lakhon msg/sec)", "Medium-high, per-message overhead zyada"],
          ["Routing", "Simple (topic + key)", "Rich: exchanges (direct, topic, fanout, headers)"],
          ["Consumers", "Consumer groups, har group ko poora data", "Competing consumers ek queue pe"],
          ["Priority / delay", "Built-in nahi", "Priority queues, TTL, delayed plugin"],
          ["Best for", "Event streaming, CDC, logs, analytics, replay", "Task queues, RPC, complex routing, per-message ack"],
        ],
        pts: [
          "**Kafka chuno** jab: high volume, kai consumers ko same event chahiye, replay / event sourcing, stream processing.",
          "**RabbitMQ chuno** jab: background jobs / task queue, complex routing rules, per-message priority ya delay, kam volume.",
        ],
        say: "\"Kafka ek distributed log hai: consumer pull karta hai, message padhne ke baad bhi rehta hai, replay ho sakta hai, aur throughput bahut high hai. RabbitMQ ek traditional broker hai: push karta hai, ack ke baad message delete, aur routing (exchanges), priority, delay mein strong hai. Event streaming ke liye Kafka, task queue aur complex routing ke liye RabbitMQ.\"" }),
      B({ q: "What is the difference between ZooKeeper and KRaft?",
        a: "Kafka ko **metadata** sambhalne ke liye ek system chahiye: kaun se brokers zinda hain, kis partition ka leader kaun hai, topics / configs / ACLs. Pehle yeh kaam **ZooKeeper** (alag Apache project) karta tha. Ab Kafka khud karta hai: **KRaft** (Kafka Raft), jisme kuch brokers / nodes **controller quorum** bante hain aur metadata ek internal Kafka log (`__cluster_metadata`) mein Raft consensus se rakhte hain.",
        table: [
          ["Point", "ZooKeeper mode", "KRaft mode"],
          ["Systems", "Kafka + alag ZooKeeper cluster", "Sirf Kafka"],
          ["Metadata", "ZooKeeper znodes mein", "Kafka ke metadata log mein (Raft)"],
          ["Controller failover", "Slow (metadata reload)", "Tez (standby controllers ke paas pehle se metadata)"],
          ["Scale", "Lakhon partitions pe dikkat", "Millions of partitions"],
          ["Status", "Kafka 3.x mein deprecated, 4.0 se REMOVED", "Kafka 3.3 se production-ready, 4.0 mein only option"],
        ],
        say: "\"ZooKeeper ek alag system tha jo Kafka ka metadata aur controller election sambhalta tha. KRaft mein Kafka khud ek Raft-based controller quorum se metadata ek internal log mein rakhta hai: ek system kam, failover tez, aur zyada partitions. Kafka 4.0 se ZooKeeper poori tarah hata diya gaya hai.\"" }),
    ],
  },

  // ------------------------------------------------------------ s1
  {
    title: "Producer: partitioning, ordering, acks, ISR, idempotence, tuning",
    blocks: [
      { t: "p", x: "Producer ke sawaal do cheezon pe ghoomte hain: **reliability** (message lost ya duplicate to nahi hoga? acks, ISR, idempotence, retries) aur **performance** (batch.size, linger.ms, compression). Neeche ka demo dikhata hai ki same key hamesha same partition mein kyun jaati hai." },
    ],
    topics: [
      P({ q: "How does a producer choose a partition?", star: true,
        pts: [
          "**Partition explicitly diya** (`new ProducerRecord(topic, partition, key, value)`) → wahi partition.",
          "**Key hai** → `murmur2(keyBytes) % numPartitions`. **Same key = hamesha same partition** (jab tak partition count na badle).",
          "**Key null hai** → **sticky partitioning** (Kafka 2.4+ aur 3.3 mein improved): ek partition ka batch bharne tak usi mein bhejo, phir agla partition. Round-robin se behtar batching.",
          "**Custom `Partitioner`** bhi likh sakte ho (jaise VIP customers ka alag partition), `partitioner.class` config se.",
        ],
        run: j`class Producer {
    final int partitions;
    final Map<Integer, List<String>> log = new TreeMap<>();
    int sticky = 0, inBatch = 0;
    Producer(int p) { partitions = p; for (int i = 0; i < p; i++) log.put(i, new ArrayList<>()); }

    // Real Kafka uses murmur2(keyBytes); hashCode keeps the demo simple, the idea is the same
    int partitionFor(String key) {
        if (key == null) {                                  // sticky: fill one batch, then move on
            if (inBatch == 3) { sticky = (sticky + 1) % partitions; inBatch = 0; }
            inBatch++;
            return sticky;
        }
        return Math.floorMod(key.hashCode(), partitions);
    }
    void send(String key, String value) {
        int p = partitionFor(key);
        log.get(p).add((key == null ? "-" : key) + ":" + value);
    }
}

Producer prod = new Producer(3);
String[][] events = {
    {"order-7", "CREATED"}, {"order-9", "CREATED"}, {"order-7", "PAID"},
    {"order-5", "CREATED"}, {"order-9", "PAID"}, {"order-7", "SHIPPED"},
};
for (String[] e : events) prod.send(e[0], e[1]);
for (int i = 0; i < 6; i++) prod.send(null, "click" + i);
prod.log.forEach((p, msgs) -> System.out.println("P" + p + " -> " + msgs));
System.out.println("order-7 ke saare events ek hi partition mein, sahi order mein: CREATED -> PAID -> SHIPPED");`,
        rt: "Key → partition (hash % N) aur null key → sticky batching",
        say: "\"Partition diya ho to wahi; key ho to murmur2 hash mod partition count, isliye same key hamesha same partition mein jaati hai; key null ho to sticky partitioner ek batch bharne tak ek partition mein bhejta hai. Zarurat pe custom Partitioner bhi laga sakte hain.\"" }),
      P({ q: "How do you guarantee message ordering?", star: true,
        a: "Kafka ordering **sirf ek partition ke andar** deta hai. To jin events ka order matter karta hai (ek order ke CREATED → PAID → SHIPPED), unhe **same key** do (jaise `orderId`), taaki woh same partition mein jaayein. Poore topic ka global order chahiye to sirf 1 partition (par phir parallelism khatam).",
        pts: [
          "**Producer side:** `enable.idempotence=true` (Kafka 3.0+ mein default) → retries ke baad bhi order aur no-duplicate bana rehta hai, `max.in.flight.requests.per.connection` ≤ 5 tak. Idempotence off ho aur in-flight > 1 ho, to retry se order ulat sakta hai.",
          "**Consumer side:** ek partition ek group mein ek hi consumer thread ko milta hai, isliye order bana rehta hai. **Par agar aap consumer ke andar records ko thread pool mein parallel process karte ho, to order toot jaayega** (fix: key-wise executor, ya Confluent parallel consumer with key ordering).",
          "**Partition count badhaya** to `hash % N` badal jaata hai → ek key ke naye events naye partition mein → transition ke time order toot sakta hai.",
          "Retry topics / DLT mein gaya message baaki events se aage-peeche ho jaata hai: strict ordering wale flow mein blocking retry use karo.",
        ],
        say: "\"Ordering sirf partition ke andar hai, isliye jin events ka order chahiye unko same key dete hain, jaise orderId. Producer pe idempotence on rakhte hain taaki retries se order na bigde, consumer mein ek partition ko ek thread process karta hai, aur partition count badhane se bachte hain kyunki key mapping badal jaati hai.\"" }),
      P({ q: "What is the difference between acks=0, acks=1, and acks=all?", star: true,
        fig: D.acksIsr,
        table: [
          ["acks", "Producer kab success maanta hai", "Speed", "Loss risk"],
          ["0", "Bhej diya, broker ka jawab ka wait nahi", "Sabse tez", "Bahut zyada (broker tak pahuncha bhi ya nahi, pata nahi)"],
          ["1", "Leader ne apne log mein likh liya", "Tez", "Leader ack ke baad, replicate hone se pehle gira = lost"],
          ["all (-1)", "Leader + saare ISR replicas ne likh liya", "Thoda slow", "Sabse kam (min.insync.replicas ke saath)"],
        ],
        pts: [
          "Kafka 3.0+ mein default `acks=all` hai (idempotence ke saath).",
          "acks=0: metrics / logs jahan thoda loss chalega. acks=all: payments, orders, kuch bhi important.",
        ],
        say: "\"acks=0 matlab ack ka wait hi nahi, acks=1 matlab sirf leader ne likha, acks=all matlab saare in-sync replicas ne likha. Important data ke liye acks=all aur min.insync.replicas=2 rakhte hain; acks=1 mein leader ke girne pe data lost ho sakta hai.\"" }),
      P({ q: "What are ISR and min.insync.replicas?", star: true,
        a: [
          "**ISR (In-Sync Replicas)** = leader + woh followers jo leader ke saath barabar chal rahe hain (`replica.lag.time.max.ms` ke andar catch-up). Koi follower slow ya down ho to ISR se nikal jaata hai, wapas catch-up kare to phir jud jaata hai.",
          "**`min.insync.replicas`** (broker / topic config) = acks=all ke saath kam se kam kitni in-sync copies honi chahiye tabhi write accept ho. ISR isse chhota ho gaya to producer ko `NotEnoughReplicasException` milta hai: Kafka **availability chhod ke durability** chunta hai.",
        ],
        pts: [
          "Classic combo: **RF=3, min.insync.replicas=2, acks=all** → 1 broker down ho tab bhi writes chalein aur har ack hua message kam se kam 2 brokers pe ho.",
          "min.insync.replicas=1 + acks=all ka matlab practically acks=1 jaisa (ISR mein sirf leader bacha to bhi accept).",
          "min.insync.replicas = RF (3/3) mat rakho: ek broker gira aur saare writes ruk gaye.",
          "Yeh setting **acks=0/1 pe kuch nahi karti**, sirf acks=all pe lagti hai.",
        ],
        say: "\"ISR woh replicas hain jo leader ke saath in-sync hain. min.insync.replicas batata hai ki acks=all ke saath kam se kam kitni copies chahiye; usse kam ISR ho to producer ko NotEnoughReplicas error milta hai. Hum RF 3, min ISR 2, acks all rakhte hain: ek broker down hone pe bhi chalta hai aur data do jagah safe rehta hai.\"" }),
      P({ q: "What is an idempotent producer?", star: true,
        a: "Problem: producer ne message bheja, broker ne likh liya, par **ack network mein kho gaya**. Producer retry karega → **duplicate**. **Idempotent producer** mein broker har producer ko ek **Producer ID (PID)** deta hai aur har partition ke liye har batch ka **sequence number** check karta hai. Same sequence dobara aaya to broker use likhta nahi, bas ack de deta hai. Galat sequence (gap) aaya to error. Nateeja: **retries ke baad bhi exactly one copy, sahi order mein**, per partition per producer session.",
        pts: [
          "Config: `enable.idempotence=true` (Kafka 3.0+ default), saath mein `acks=all`, `retries > 0`, `max.in.flight.requests.per.connection <= 5`.",
          "Limitation: sirf **ek producer session** ke andar. Producer restart hua to naya PID; app level se same message dobara bheja (jaise aapke code ne send do baar call kiya) to woh duplicate hi hai. Cross-session ke liye **transactions (`transactional.id`)** ya consumer-side idempotency.",
          "Yeh producer → broker duplicates rokta hai, **consumer ke duplicate processing ko nahi**.",
        ],
        say: "\"Idempotent producer mein broker har producer ko PID deta hai aur har partition pe sequence number check karta hai, isliye retry se aaya duplicate batch likha hi nahi jaata aur order bhi bana rehta hai. Kafka 3 se yeh default on hai acks=all ke saath. Yeh sirf ek producer session ke liye hai; end-to-end ke liye transactions ya idempotent consumer chahiye.\"" }),
      P({ q: "How do batch.size, linger.ms, and compression.type affect performance?", star: true,
        table: [
          ["Config", "Kya karta hai", "Default", "Tuning"],
          ["batch.size", "Ek partition ke batch ka max size (bytes)", "16384 (16 KB)", "64-256 KB for throughput"],
          ["linger.ms", "Batch bharne ke liye kitna wait karein", "5 ms (Kafka 4.0), pehle 0", "5-50 ms throughput ke liye"],
          ["compression.type", "Batch ko compress karna", "none", "lz4 / zstd (best balance), snappy"],
          ["buffer.memory", "Producer ka total send buffer", "32 MB", "High volume pe badhao"],
          ["max.in.flight.requests.per.connection", "Bina ack ke kitne requests ek saath", "5", "≤5 for idempotence"],
        ],
        pts: [
          "Batch tab jaata hai jab **ya to batch.size bhar jaaye ya linger.ms ho jaaye**, jo pehle ho.",
          "**Throughput chahiye:** batch.size badhao + linger.ms 10-20 ms + lz4/zstd. Bade batch, kam requests, achha compression ratio (compression batch pe hota hai, isliye bade batch = better).",
          "**Latency chahiye:** linger.ms 0-5, chhote batch.",
          "Compression ka CPU cost producer aur consumer pe hai; broker usually compressed batch waise hi store karta hai.",
        ],
        code: j`spring:
  kafka:
    producer:
      acks: all
      batch-size: 65536            # 64 KB
      compression-type: lz4
      properties:
        linger.ms: 20
        enable.idempotence: true
        delivery.timeout.ms: 120000`,
        ct: "application.yml (high throughput producer)",
        say: "\"Producer batch tab bhejta hai jab batch.size bhar jaaye ya linger.ms ho jaaye. Throughput ke liye batch.size 64 KB+, linger.ms 10-20 ms aur lz4 ya zstd compression rakhte hain, kyunki bade batch kam requests aur better compression dete hain; low latency chahiye to linger.ms kam rakhte hain.\"" }),
      P({ q: "How do retries and delivery.timeout.ms work?",
        a: "Retriable errors (leader change, network timeout, `NotEnoughReplicas`) pe producer **khud retry** karta hai. Modern Kafka mein `retries` default `Integer.MAX_VALUE` hai, aur asli limit **`delivery.timeout.ms`** (default 120000 = 2 min) hai: `send()` call se lekar success / final failure tak ka total time.",
        pts: [
          "`delivery.timeout.ms >= linger.ms + request.timeout.ms` hona chahiye.",
          "`request.timeout.ms` (30s): ek request ke jawab ka wait. `retry.backoff.ms` (100 ms): retries ke beech gap.",
          "2 min ke baad bhi fail → callback / `CompletableFuture` mein exception aata hai. **Yahan aapko handle karna hai**: log + alert, DB mein \"pending publish\" mark karo, ya outbox pattern (section 9).",
          "Non-retriable errors (`RecordTooLargeException`, serialization error, auth error) pe retry nahi hota, turant fail.",
          "Idempotence on hai to yeh saare retries duplicate nahi banate.",
        ],
        say: "\"Producer retriable errors pe khud retry karta hai; retries count practically infinite hai aur asli limit delivery.timeout.ms hai, default 2 minute. Uske baad bhi fail hua to callback mein exception aata hai jise hum log, alert ya outbox se handle karte hain. Idempotence on hone se retries duplicate nahi banate.\"" }),
    ],
  },

  // ------------------------------------------------------------ s2
  {
    title: "Consumer: consumer groups, rebalancing, commits, parallelism",
    blocks: [
      { t: "p", x: "Consumer ke sawaal sabse zyada pooche jaate hain, kyunki production ki zyadatar problems (lag, duplicates, rebalance loops) consumer side hoti hain. Basic rule: **ek partition ek consumer group mein sirf ek consumer ko milta hai.**" },
      D.consumerGroup,
    ],
    topics: [
      C({ q: "What is a consumer group? What happens if there are more consumers than partitions?", star: true,
        a: [
          "**Consumer group** = same `group.id` wale consumers jo milke ek topic padhte hain. Kafka topic ke partitions group ke consumers mein **baant deta hai**: har partition ek waqt mein group ke **sirf ek** consumer ko milta hai. Isse load share hota hai aur har message group mein ek hi baar process hota hai.",
          "**Alag groups ek doosre se independent hain**: \"billing\" group aur \"analytics\" group dono ko poora data milta hai, dono ke apne offsets. Yahi Kafka ka pub-sub hai.",
          "**Consumers > partitions:** extra consumers **idle** baithe rehte hain (koi partition nahi milta). Woh standby ka kaam karte hain: kisi consumer ke girne pe rebalance mein unhe partition mil jaata hai. Isliye **max parallelism = partition count**.",
        ],
        run: j`static Map<String, List<Integer>> assign(int partitions, List<String> consumers) {
    Map<String, List<Integer>> a = new LinkedHashMap<>();
    for (String c : consumers) a.put(c, new ArrayList<>());
    for (int p = 0; p < partitions; p++) a.get(consumers.get(p % consumers.size())).add(p);   // round robin
    return a;
}

static void show(String title, Map<String, List<Integer>> a) {
    System.out.println(title);
    a.forEach((c, ps) -> System.out.println("  " + c + " -> " + (ps.isEmpty() ? "IDLE (koi partition nahi)" : "P" + ps)));
}

int partitions = 4;
List<String> group = new ArrayList<>(List.of("c1", "c2"));
show("2 consumers, 4 partitions:", assign(partitions, group));
group.addAll(List.of("c3", "c4", "c5"));
show("5 consumers, 4 partitions:", assign(partitions, group));
group.remove("c2");
show("c2 crash -> rebalance (c5 ko kaam mil gaya):", assign(partitions, group));`,
        rt: "Consumer group: partitions ka assignment aur idle consumers",
        say: "\"Consumer group same group.id wale consumers hain jo partitions aapas mein baant lete hain; ek partition group mein ek hi consumer ko milta hai. Alag groups ko poora data independently milta hai. Consumers partitions se zyada hon to extra consumers idle rehte hain, standby ki tarah; isliye max parallelism partition count jitni hi hai.\"" }),
      C({ q: "What is rebalancing, and how do you reduce it?", star: true,
        fig: D.rebalance,
        a: "**Rebalance** = group ke partitions ko consumers mein dobara baantna. Hota hai jab: consumer join kare (naya pod / scale up), leave kare (shutdown, crash), heartbeat band ho (`session.timeout.ms`), ya `poll()` time pe na ho (`max.poll.interval.ms`), ya topic ke partitions badhein. Purane **eager** protocol mein rebalance ke dauraan **poora group ruk jaata hai** (stop-the-world), aur commit na hue records dobara process hote hain.",
        pts: [
          "**Cooperative rebalancing:** `partition.assignment.strategy=CooperativeStickyAssignor` → sirf jin partitions ko move hona hai wahi ruke, baaki chalte rahein (incremental). Spring Boot mein property se set karo.",
          "**Naya consumer protocol (KIP-848, Kafka 4.0 GA):** `group.protocol=consumer` → rebalance broker side, incremental, aur kaafi tez.",
          "**Static membership:** har pod ko fixed `group.instance.id` (jaise pod name). Rolling restart mein pod `session.timeout.ms` ke andar wapas aaya to **rebalance hi nahi** hota.",
          "**Processing fast rakho / `max.poll.records` kam karo** taaki `max.poll.interval.ms` cross na ho (sabse common reason).",
          "Heavy kaam (slow API) ko async karo ya `max.poll.interval.ms` badhao.",
          "Autoscaling ko bahut aggressive mat rakho (har minute pods up/down = har minute rebalance).",
          "Graceful shutdown: consumer `close()` kare taaki group ko turant pata chale aur offsets commit hon.",
        ],
        say: "\"Rebalance tab hota hai jab group mein consumer aaye, jaaye, heartbeat miss kare ya poll interval cross kare; eager mode mein poora group ruk jaata hai aur duplicates aate hain. Kam karne ke liye CooperativeStickyAssignor ya naya consumer protocol, static membership with group.instance.id, aur processing fast ya max.poll.records kam rakhte hain taaki max.poll.interval.ms cross na ho.\"" }),
      C({ q: "What is the difference between session.timeout.ms and max.poll.interval.ms?", star: true,
        table: [
          ["Config", "Kya detect karta hai", "Kaun bhejta hai", "Default"],
          ["session.timeout.ms", "Consumer process zinda hai ya nahi (crash, network)", "Background heartbeat thread (har heartbeat.interval.ms = 3s)", "45 s"],
          ["max.poll.interval.ms", "Consumer atka to nahi (processing bahut slow)", "Main thread ke do poll() calls ke beech ka gap", "300 s (5 min)"],
        ],
        pts: [
          "Heartbeat **alag thread** se jaata hai, isliye processing slow ho to bhi heartbeat chalta rehta hai. Isliye do alag timeouts hain.",
          "**Session timeout:** pod crash hua → 45s mein heartbeat nahi aaya → group se nikala → rebalance.",
          "**Poll interval:** `poll()` se mile 500 records process karne mein 5 min se zyada lag gaye → consumer khud group chhod deta hai → rebalance → uske uncommitted records doosre consumer ko → **duplicates**, aur yeh loop ban sakta hai.",
          "Fix (poll interval): `max.poll.records` kam karo, processing tez karo, ya `max.poll.interval.ms` badhao.",
          "Rule: `heartbeat.interval.ms` ≈ session timeout ka 1/3.",
        ],
        say: "\"session.timeout.ms heartbeat thread ke through check karta hai ki consumer zinda hai, default 45 second. max.poll.interval.ms check karta hai ki main thread do poll ke beech bahut der to nahi laga raha, default 5 minute; cross hua to consumer group chhod deta hai aur rebalance hota hai. Slow processing ka fix hai max.poll.records kam karna ya processing tez karna.\"" }),
      C({ q: "What is the difference between auto commit and manual commit?", star: true,
        a: "**Commit** = consumer group Kafka ko batata hai \"is partition mein yahan tak process ho gaya\" (agla offset `__consumer_offsets` mein save).",
        table: [
          ["Point", "Auto commit", "Manual commit"],
          ["Config", "enable.auto.commit=true, auto.commit.interval.ms=5000", "enable.auto.commit=false"],
          ["Kab hota hai", "Har 5s, agle poll() ke andar, jo bhi pichle poll mein mila", "Jab aap code mein bolo (process ke baad)"],
          ["Risk", "Process hone se pehle commit (loss) ya crash pe 5s ke duplicates", "Aapka control: process ke baad commit = at-least-once"],
          ["Use", "Logs, metrics jahan thoda loss / duplicate chalega", "Payments, orders, kuch bhi important"],
        ],
        pts: [
          "Raw Java client mein default auto commit **true** hai. **Spring Kafka mein default false** hai: container khud commit karta hai (`AckMode.BATCH`) jab listener successfully return kare.",
          "Auto commit mein loss tab hota hai jab aap records ko **async / doosre thread** mein process karte ho aur poll aage badh jaata hai.",
        ],
        say: "\"Auto commit har 5 second jo bhi poll hua use commit kar deta hai, chahe process hua ho ya nahi, isliye crash pe loss ya duplicates ho sakte hain. Manual commit mein hum process ke baad commit karte hain, jisse at-least-once milta hai. Spring Kafka mein auto commit default off hai aur container listener return hone ke baad commit karta hai.\"" }),
      C({ q: "What is the difference between commitSync() and commitAsync()?",
        table: [
          ["Point", "commitSync()", "commitAsync()"],
          ["Blocking", "Haan, broker ke jawab tak rukta hai", "Nahi, callback deta hai"],
          ["Retry", "Retriable error pe khud retry karta hai", "Retry nahi karta (purana commit naye ko overwrite kar sakta hai)"],
          ["Speed", "Slow (throughput kam)", "Fast"],
          ["Use", "Shutdown / rebalance se pehle final commit", "Normal loop mein har batch ke baad"],
        ],
        code: j`try {
    while (running) {
        ConsumerRecords<String, String> records = consumer.poll(Duration.ofMillis(500));
        for (ConsumerRecord<String, String> r : records) process(r);
        consumer.commitAsync((offsets, ex) -> {             // fast, no retry
            if (ex != null) log.warn("commit failed {}", offsets, ex);
        });
    }
} finally {
    try { consumer.commitSync(); }                          // last commit must succeed
    finally { consumer.close(); }
}`,
        ct: "Common pattern: async in the loop, sync at the end",
        say: "\"commitSync block karta hai aur retry karta hai, reliable par slow; commitAsync non-blocking aur fast hai par retry nahi karta. Pattern: loop mein commitAsync, aur shutdown ya rebalance pe ek final commitSync.\"" }),
      C({ q: "What do auto.offset.reset and max.poll.records do?", star: true,
        pts: [
          "**`auto.offset.reset`**: jab group ka **koi committed offset nahi** hai (naya group) ya committed offset ab exist nahi karta (retention ne delete kar diya), tab kahan se shuru karein:",
          "`latest` (default): sirf naye messages, purane skip.  `earliest`: partition ki shuruaat se sab.  `none`: exception throw karo.",
          "Dhyan: committed offset hai to yeh setting **kuch nahi karti**. Naya group banane pe purana data chahiye to `earliest`.",
          "**`max.poll.records`** (default 500): ek `poll()` mein max kitne records milenge. Kam rakho jab har record ka processing slow ho (taaki `max.poll.interval.ms` cross na ho); zyada rakho fast processing pe throughput ke liye.",
          "Related: `fetch.min.bytes`, `fetch.max.wait.ms` (broker kitna data jama kare bhejne se pehle), `max.partition.fetch.bytes` (1 MB per partition).",
        ],
        say: "\"auto.offset.reset tab use hota hai jab group ka committed offset nahi hai: latest matlab sirf naye messages, earliest matlab shuru se. max.poll.records ek poll mein records ki limit hai, default 500; slow processing mein kam rakhte hain taaki max.poll.interval.ms cross na ho.\"" }),
      C({ q: "Is KafkaConsumer thread-safe? How do you process messages in parallel?", star: true,
        a: "**Nahi.** `KafkaConsumer` thread-safe nahi hai: do threads se ek consumer pe `poll()` / `commit()` call karoge to `ConcurrentModificationException`. (Sirf `wakeup()` doosre thread se safe hai, shutdown ke liye.) `KafkaProducer` thread-safe hai aur share karna recommended hai.",
        pts: [
          "**Option 1: ek thread = ek consumer, partitions badhao.** Spring mein `@KafkaListener(concurrency = \"6\")` → 6 consumers (threads), har ek ko kuch partitions. Sabse simple aur ordering safe. Limit: partition count.",
          "**Option 2: ek consumer + worker pool.** Poll karo, records ko executor mein bhejo. Dikkat: ordering toot sakti hai aur commit tabhi karo jab us offset tak ke **saare** records ho jaayein. Fix: per-key / per-partition queue (same key ek hi worker pe).",
          "**Option 3: Confluent Parallel Consumer library:** ek partition ke andar bhi key-level parallelism, offsets sahi track karta hai.",
          "Slow I/O (API calls) ho to batch listener + async calls bhi option hai.",
        ],
        say: "\"KafkaConsumer thread-safe nahi hai, sirf wakeup doosre thread se call kar sakte hain. Parallelism ke liye sabse safe hai har thread ka apna consumer, jaise @KafkaListener concurrency, partitions tak. Usse zyada chahiye to ek consumer ke saath per-key worker queues ya Confluent parallel consumer, aur commit sirf tab jab us offset tak sab process ho gaya.\"" }),
    ],
  },

  // ------------------------------------------------------------ s3
  {
    title: "Delivery guarantees aur Kafka transactions (exactly-once)",
    blocks: [
      { t: "p", x: "**Commit kab karte ho, wahi decide karta hai ki crash pe message lost hoga ya duplicate.** Yeh section interview ka favourite hai: teeno semantics, transactions, aur yeh trap question ki \"kya exactly-once DB write ko bhi cover karta hai?\"" },
      D.delivery,
    ],
    topics: [
      X({ q: "Explain at-most-once, at-least-once, and exactly-once delivery.", star: true,
        table: [
          ["Semantics", "Kaise", "Crash pe", "Kab use"],
          ["At-most-once", "Pehle commit, phir process (ya acks=0)", "Message LOST, duplicate kabhi nahi", "Metrics, logs"],
          ["At-least-once", "Pehle process, phir commit + producer retries", "Message DOBARA aata hai, loss nahi", "Default choice: + idempotent consumer"],
          ["Exactly-once", "Kafka transactions (read-process-write) ya idempotent processing", "Effect sirf ek baar", "Kafka→Kafka pipelines, Kafka Streams"],
        ],
        run: j`static Set<String> db = new LinkedHashSet<>();
static List<String> effects = new ArrayList<>();

// process = side effect (e.g. send money / insert row); crashAfter = where the consumer dies
static int consume(List<String> msgs, int committed, boolean commitFirst, int crashAt, boolean idempotent) {
    for (int i = committed; i < msgs.size(); i++) {
        String m = msgs.get(i);
        if (commitFirst) committed = i + 1;
        if (i == crashAt && commitFirst) { System.out.println("   crash before processing " + m); return committed; }
        if (!idempotent || db.add(m)) effects.add(m); else System.out.println("   " + m + " already processed -> skip");
        if (i == crashAt) { System.out.println("   crash after processing " + m + " (not committed)"); return committed; }
        if (!commitFirst) committed = i + 1;
    }
    return committed;
}

List<String> msgs = List.of("pay-1", "pay-2", "pay-3");
String[] names = {"AT-MOST-ONCE (commit, then process)", "AT-LEAST-ONCE (process, then commit)", "AT-LEAST-ONCE + idempotent consumer"};
boolean[][] modes = {{true, false}, {false, false}, {false, true}};
for (int k = 0; k < 3; k++) {
    db.clear(); effects.clear();
    System.out.println(names[k]);
    int off = consume(msgs, 0, modes[k][0], 1, modes[k][1]);
    System.out.println("   restart from offset " + off);
    consume(msgs, off, modes[k][0], -1, modes[k][1]);
    System.out.println("   effects = " + effects);
}`,
        rt: "Commit order decides: loss vs duplicate (and the idempotent fix)",
        say: "\"At-most-once mein pehle commit phir process, crash pe message lost. At-least-once mein pehle process phir commit, crash pe message dobara aata hai. Exactly-once Kafka transactions se Kafka-to-Kafka flow mein milta hai. Practically hum at-least-once rakhte hain aur consumer ko idempotent banate hain, jaise processed event id ki table, taaki duplicate ka effect ek hi baar ho.\"" }),
      X({ q: "How do Kafka transactions work? What is read_committed?", star: true,
        fig: D.txSeq,
        a: "Kafka transactions ek **read-process-write** cycle ko atomic banate hain: input topic se padho, process karo, output topic(s) pe likho, aur **input ka consumer offset bhi usi transaction mein commit karo**. Ya to sab hota hai ya kuch nahi.",
        how: [
          "Producer ko fixed `transactional.id` do (idempotence apne aap on). `initTransactions()` → **transaction coordinator** (ek broker) register karta hai aur purane \"zombie\" producer (same transactional.id) ko **fence** kar deta hai (epoch badha ke).",
          "`beginTransaction()` → `send()` kai topics / partitions pe → `sendOffsetsToTransaction(offsets, groupMetadata)` → `commitTransaction()` (ya error pe `abortTransaction()`).",
          "Coordinator two-phase commit karta hai: `__transaction_state` log mein state, phir har partition mein **commit / abort marker** likhta hai.",
          "Consumer pe **`isolation.level=read_committed`**: sirf committed transactions ke messages dikhte hain; aborted messages skip; open transaction ke aage (Last Stable Offset) consumer nahi padhta. Default `read_uncommitted` sab dikhata hai.",
        ],
        code: j`producer.initTransactions();
while (true) {
    ConsumerRecords<String, String> in = consumer.poll(Duration.ofMillis(500));
    producer.beginTransaction();
    try {
        for (ConsumerRecord<String, String> r : in)
            producer.send(new ProducerRecord<>("order-totals", r.key(), transform(r.value())));
        producer.sendOffsetsToTransaction(nextOffsets(in), consumer.groupMetadata());
        producer.commitTransaction();                 // output + input offsets: all or nothing
    } catch (ProducerFencedException e) {
        producer.close(); break;                      // a newer instance took over
    } catch (KafkaException e) {
        producer.abortTransaction();                  // read_committed consumers never see it
    }
}

// Spring Boot: spring.kafka.producer.transaction-id-prefix=tx-  +  @Transactional / kafkaTemplate.executeInTransaction(...)`,
        ct: "Read-process-write transaction (plain client)",
        say: "\"Transactional producer ek transactional.id se register hota hai, coordinator purane zombie instance ko fence karta hai. Phir begin, kai topics pe send, consumer offsets bhi sendOffsetsToTransaction se usi transaction mein, aur commit ya abort. Coordinator har partition mein commit/abort marker likhta hai, aur read_committed consumers sirf committed data dekhte hain. Isse Kafka-to-Kafka exactly-once milta hai.\"" }),
      X({ q: "Does exactly-once cover database writes?", star: true,
        a: "**Nahi.** Yeh trap question hai. Kafka ka exactly-once sirf **Kafka ke andar** (Kafka topic → process → Kafka topic + offsets) hai. Agar aapka consumer DB mein insert karta hai, email bhejta hai ya payment API call karta hai, to woh side effect Kafka transaction ka hissa **nahi** hai: DB commit ho gaya aur Kafka commit se pehle crash hua → message dobara aayega → DB write dobara.",
        pts: [
          "**Idempotent consumer (sabse common):** har event ka unique `eventId`; `processed_events` table pe unique constraint; business write + eventId insert **ek hi DB transaction** mein. Duplicate aaya to unique violation → skip.",
          "**Natural idempotency:** `UPSERT` / `INSERT ... ON CONFLICT DO NOTHING`, ya \"status = PAID\" set karna (dobara karne se farak nahi).",
          "**Offsets DB mein rakho:** result aur offset ek hi DB transaction mein save, startup pe `consumer.seek()` DB wale offset se. (Kafka Connect sinks yahi karte hain.)",
          "External API (payment) ke liye **idempotency key** bhejo (jaise Cashfree `transferId`), taaki provider khud duplicate reject kare.",
          "Spring mein `KafkaTransactionManager` + `JpaTransactionManager` saath chalana \"best effort\" sync hai, asli atomic nahi: phir bhi idempotency chahiye.",
        ],
        say: "\"Nahi, Kafka ka exactly-once sirf Kafka ke andar hai. DB write ya external call uska hissa nahi, isliye crash pe dobara ho sakta hai. Hum at-least-once rakhte hain aur consumer idempotent banate hain: eventId ko processed_events table mein business write ke saath ek hi DB transaction mein insert karte hain, duplicate pe unique constraint se skip; external APIs ke liye idempotency key.\"" }),
    ],
  },
];
