// Part 19: Kafka. Sections 8-10 (real-time scenarios, design, monitoring / security / ecosystem).
import * as D from "./diagrams.mjs";

const j = (s, ...v) => String.raw(s, ...v).replaceAll("$~{", "${");
const T = (tag) => (o) => ({ tag, ...o });
const R = T("SCENARIO"), G = T("DESIGN"), M = T("PRODUCTION");

export const sections = [
  // ------------------------------------------------------------ s8
  {
    title: "Real-time scenarios: lag, duplicates, dual write, crash, outage",
    blocks: [
      { t: "p", x: "Scenario sawaal se interviewer dekhta hai ki aapne **production mein Kafka chalaya hai ya nahi**. Har jawab ka format: **(1) cause samjho, (2) kaise check karoge (command / metric), (3) fix, (4) future mein roktham.**" },
    ],
    topics: [
      R({ q: "Consumer lag is increasing. How do you debug it?", star: true,
        a: "**Lag** = partition ka log end offset − group ka committed offset, yaani kitne messages abhi padhne baaki hain. Lag badh raha hai matlab **producer ki speed > consumer ki speed**, ya consumer atka hua hai.",
        how: [
          "**Measure karo:** `kafka-consumer-groups.sh --bootstrap-server ... --describe --group billing` → har partition ka CURRENT-OFFSET, LOG-END-OFFSET, LAG aur CONSUMER-ID. Grafana mein `records-lag-max` / Burrow / Kafka exporter.",
          "**Pattern dekho:** saare partitions mein lag (consumer slow / kam consumers) ya **sirf ek partition** mein (hot partition ya woh consumer atka hai, ya poison pill pe loop).",
          "**Consumer zinda hai?** CONSUMER-ID khaali = koi assign nahi. Logs mein baar-baar rebalance (`max.poll.interval.ms` exceeded) to nahi?",
          "**Processing time dekho:** listener ka per-record time (metrics / APM). Aksar slow DB query, slow downstream API, ya lock.",
          "**Producer side:** traffic spike to nahi aaya (bytes-in rate)?",
        ],
        pts: [
          "**Fix:** processing tez karo (batch listener + bulk insert, N+1 query hatao, caching, async I/O); consumers badhao (concurrency / pods) **partition count tak**; zarurat ho to partitions badhao (ordering ka dhyan); rebalance loop ho to `max.poll.records` kam karo; atka hua poison pill DLT mein bhejo.",
          "**Roktham:** lag pe alert (threshold + growth rate), HPA consumer lag metric pe (KEDA), capacity planning.",
        ],
        say: "\"Pehle kafka-consumer-groups describe se per-partition lag dekhta hoon: saare partitions mein hai to consumer slow hai, ek mein hai to hot partition ya stuck consumer. Phir rebalance logs aur per-record processing time dekhta hoon. Fix: processing tez karna, jaise batch insert aur slow calls hatana, consumers partition count tak badhana, aur stuck poison pill ko DLT mein bhejna. Saath mein lag pe alert aur KEDA autoscaling.\"" }),
      R({ q: "The same payment event arrives twice. What do you do?", star: true,
        a: "Kafka at-least-once hai, isliye **duplicate aana normal hai** (producer retry, consumer crash before commit, rebalance). Payment mein double debit / double payout nahi hona chahiye, isliye **consumer ko idempotent** banate hain.",
        how: [
          "Har event mein unique **`eventId`** (ya business key jaise `paymentId + status`).",
          "Processing aur \"processed\" mark **ek hi DB transaction** mein: `processed_events(event_id PRIMARY KEY)` mein insert + business update.",
          "Duplicate aaya → unique constraint violation → skip karo aur commit (ack) kar do.",
          "External payout API ko **idempotency key** do (jaise Cashfree `transferId` = paymentId), taaki retry pe provider khud duplicate reject kare.",
          "State machine check: payment pehle se `SUCCESS` hai to dobara process mat karo.",
        ],
        code: j`@Transactional
@KafkaListener(topics = "payment-events", groupId = "ledger")
public void on(PaymentEvent e) {
    int inserted = jdbc.update(
        "INSERT INTO processed_events(event_id, processed_at) VALUES (?, now()) ON CONFLICT DO NOTHING", e.eventId());
    if (inserted == 0) { log.info("duplicate {} skipped", e.eventId()); return; }
    ledgerService.credit(e.accountId(), e.amount());      // same transaction as the insert above
}`,
        ct: "Idempotent consumer (processed_events table)",
        say: "\"Kafka at-least-once hai to duplicates expected hain. Har event ka unique eventId hota hai; consumer ek hi DB transaction mein processed_events table mein eventId insert karta hai aur business update karta hai. Duplicate pe insert conflict hota hai aur hum skip karte hain. External payout API ko idempotency key dete hain, aur status check bhi karte hain.\"" }),
      R({ q: "The DB save succeeds but the Kafka publish fails. What do you do?", star: true,
        fig: D.outbox,
        a: "Yeh **dual-write problem** hai: do alag systems (DB aur Kafka) ko ek saath atomically update nahi kar sakte. Order DB mein save hua par event nahi gaya → payment / inventory service ko pata hi nahi. Ulta (event gaya, DB rollback) aur bhi bura.",
        pts: [
          "**Transactional Outbox pattern (standard answer):** business row aur event ek **hi DB transaction** mein: `orders` table + `outbox` table. Ya dono save hote hain ya koi nahi.",
          "**Relay** outbox se padh ke Kafka mein bhejta hai: (a) **poller** (`@Scheduled`, `SELECT ... WHERE status='NEW' FOR UPDATE SKIP LOCKED`, send, mark SENT), ya (b) **CDC with Debezium** (DB ka WAL / binlog padh ke Kafka mein; polling nahi, low latency).",
          "Relay fail ho to retry karta rehta hai: event kabhi lost nahi. Par duplicate ho sakta hai (send hua, mark se pehle crash) → **consumers idempotent** (eventId).",
          "Outbox purane rows cleanup job se hatao.",
          "Kya **nahi** karna: `@Transactional` ke andar `kafka.send()` karke maan lena ki safe hai (DB commit fail ho sakta hai event jaane ke baad), ya sirf retry loop.",
        ],
        code: j`@Transactional
public Order placeOrder(CreateOrder cmd) {
    Order order = orderRepo.save(Order.from(cmd));
    outboxRepo.save(new OutboxEvent(UUID.randomUUID(), "order-events", order.getId(),
                                    "ORDER_CREATED", toJson(order)));   // same transaction
    return order;
}

@Scheduled(fixedDelay = 1000)
@Transactional
public void relay() {
    for (OutboxEvent ev : outboxRepo.lockNextBatch(100)) {             // FOR UPDATE SKIP LOCKED
        kafka.send("order-events", ev.getAggregateId(), ev.getPayload()).get(5, TimeUnit.SECONDS);
        ev.markSent();
    }
}`,
        ct: "Transactional outbox: write + relay",
        say: "\"Yeh dual-write problem hai. Hum transactional outbox use karte hain: order aur event dono ek hi DB transaction mein, outbox table mein. Phir ek relay, scheduled poller ya Debezium CDC, outbox se padh ke Kafka mein bhejta hai aur retry karta rehta hai, isliye event kabhi lost nahi hota. Duplicate ho sakta hai isliye consumers idempotent hain.\"" }),
      R({ q: "A consumer crashes after processing but before committing. What happens?", star: true,
        a: "Offset commit nahi hua, to Kafka ke hisaab se woh message **process hi nahi hua**. Consumer ke session timeout ke baad **rebalance** hota hai, partition doosre consumer (ya restart hue same consumer) ko milta hai, aur woh **last committed offset se** padhta hai → wahi message(s) **dobara process** honge. Yeh at-least-once ka normal behaviour hai: loss nahi, par duplicate.",
        pts: [
          "Kitne messages dobara aayenge: last commit ke baad ke saare. `AckMode.BATCH` mein poora batch (500 tak), `RECORD` mein sirf ek.",
          "**Handling:** consumer idempotent (eventId / upsert / status check). Isliye duplicate ka effect ek hi baar.",
          "Duplicate window kam karne ke liye: `AckMode.RECORD` / `MANUAL_IMMEDIATE`, chhote batches.",
          "Graceful shutdown (SIGTERM) pe Spring container current record khatam karke commit karta hai: kill -9 / OOM mein hi aisa hota hai.",
        ],
        say: "\"Offset commit nahi hua to rebalance ke baad naya consumer last committed offset se padhega, aur woh message dobara process hoga. Yeh at-least-once hai: loss nahi, duplicate. Isliye consumer idempotent rakhte hain, aur duplicate window kam karne ke liye RECORD ack mode ya chhote batches.\"" }),
      R({ q: "One partition is overloaded. How do you fix it?", star: true,
        a: "**Hot partition** tab hota hai jab **key skewed** hai: ek key (jaise ek bada tenant / merchant, ya `null` ki jagah constant key \"default\") ke bahut zyada messages, aur same key hamesha same partition mein jaati hai. Ek consumer pe saara load, baaki idle; us partition ka lag badhta hai.",
        how: [
          "**Confirm karo:** per-partition bytes-in / lag (`kafka-consumer-groups --describe`, broker metrics). Top keys nikalo (sample consume karke).",
          "**Key design badlo:** zyada granular key (tenantId ki jagah orderId / userId) agar ordering sirf us level pe chahiye.",
          "**Key salting:** hot key ko split karo: `merchantId + \"-\" + (hash(orderId) % 4)` → 4 partitions mein bat jaata hai. Ordering ab sirf sub-key ke andar; consumer side merge chahiye to dhyan.",
          "**Custom partitioner:** VIP / hot keys ko dedicated partitions, baaki hash.",
          "**Hot tenant ka alag topic** (aur alag consumers).",
          "Consumer side: us partition ki processing tez karo (batching, parallel consumer with key ordering).",
        ],
        say: "\"Hot partition usually skewed key se hota hai, jaise ek bada merchant. Pehle per-partition metrics aur top keys se confirm karta hoon. Fix: zyada granular key, hot key ko salt karke kuch partitions mein baantna, custom partitioner se hot keys ko dedicated partitions, ya us tenant ka alag topic. Salting mein ordering sirf sub-key level pe rehti hai, yeh trade-off bolta hoon.\"" }),
      R({ q: "How do you reprocess old messages?", star: true,
        pts: [
          "**Offset reset (CLI):** consumers band karo (group inactive hona chahiye), phir `kafka-consumer-groups.sh --group billing --topic orders --reset-offsets --to-datetime 2026-12-01T00:00:00.000 --execute`. Options: `--to-earliest`, `--to-offset 1200`, `--shift-by -500`, `--by-duration PT2H`. Pehle `--dry-run` chalao.",
          "**Naya consumer group** with `auto-offset-reset=earliest`: purane group ko chhue bina poora replay (jaise naya read model / bug fix ke baad backfill).",
          "**Code se seek:** `ConsumerSeekAware` / `seekToTimestamp()` ya `consumer.offsetsForTimes()` + `seek()`.",
          "**DLT replay:** fix deploy karke DLT ke messages ko main topic pe wapas publish karne wala chhota consumer / admin endpoint.",
          "Shart: data **retention ke andar** ho (default 7 din). Replay se pehle consumer **idempotent** ho, warna side effects (email, payment) dobara honge: replay ke time notifications band karne ka flag rakho.",
        ],
        say: "\"Consumers band karke kafka-consumer-groups reset-offsets se group ko kisi datetime, earliest ya specific offset pe le jaate hain, pehle dry-run. Ya naya consumer group earliest se, ya code mein seekToTimestamp. DLT wale messages fix ke baad main topic pe republish. Shart yeh ki data retention ke andar ho aur consumer idempotent ho.\"" }),
      R({ q: "A downstream API is down for 30 minutes. What should your consumer do?", star: true,
        a: "Galat tareeke: (1) har message 10 baar turant retry karke skip / DLT → 30 min ke saare messages DLT mein; (2) listener mein `Thread.sleep` / infinite retry → `max.poll.interval.ms` cross → rebalance loop. **Sahi soch: messages Kafka mein safe hain, lag badhne do, API theek hone pe process karo.**",
        pts: [
          "**Circuit breaker (Resilience4j)** downstream call pe: lagatar failures pe circuit OPEN → API pe load band.",
          "**Container pause:** circuit open hone pe `KafkaListenerEndpointRegistry.getListenerContainer(id).pause()`; half-open / health check theek hone pe `resume()`. Pause mein consumer `poll()` karta rehta hai (heartbeat + poll interval safe) par records nahi leta: **koi rebalance nahi, koi loss nahi**, sirf lag badhta hai.",
          "Ya **non-blocking retry topics** with lambi backoff (1 min, 5 min, 15 min) aur aakhir mein DLT; DLT ko baad mein replay.",
          "Blocking retry with `ExponentialBackOff` bhi chalta hai agar ordering zaroori hai, par max interval `max.poll.interval.ms` se kam rakho.",
          "Alert: circuit open + lag growth. API wapas aane pe lag catch-up ke liye consumers scale kar sakte ho.",
        ],
        code: j`@Component
@RequiredArgsConstructor
public class InventoryCircuitWatcher {
    private final KafkaListenerEndpointRegistry registry;

    @EventListener
    public void onState(CircuitBreakerOnStateTransitionEvent e) {      // from Resilience4j event publisher
        var c = registry.getListenerContainer("orderListener");
        switch (e.getStateTransition().getToState()) {
            case OPEN -> c.pause();                                     // stop taking records, no rebalance
            case HALF_OPEN, CLOSED -> c.resume();
            default -> { }
        }
    }
}
// @KafkaListener(id = "orderListener", topics = "orders") ...`,
        ct: "Circuit breaker → pause / resume the listener",
        say: "\"Messages Kafka mein safe hain, isliye hum unhe DLT mein nahi phenkte aur infinite retry bhi nahi karte. Downstream call pe Resilience4j circuit breaker hai; circuit open hone pe listener container pause karte hain, jisse consumer poll karta rehta hai par records nahi leta, to rebalance nahi hota. API theek hone pe resume, lag catch up. Alternative: lambi backoff wale retry topics aur DLT replay.\"" }),
      R({ q: "How do you prevent message loss end to end?", star: true,
        table: [
          ["Layer", "Setting / practice"],
          ["Producer", "acks=all, enable.idempotence=true, retries (default), delivery.timeout.ms; send callback handle karo; critical events ke liye outbox"],
          ["Broker / topic", "replication.factor=3, min.insync.replicas=2, unclean.leader.election.enable=false, brokers alag racks / AZs (broker.rack)"],
          ["Retention", "Itna lamba ki consumer outage / replay cover ho (jaise 7 din+)"],
          ["Consumer", "Auto commit off, process ke BAAD commit, idempotent processing"],
          ["Errors", "Kabhi silently skip nahi: retry → DLT → alert → replay"],
          ["Ops", "Lag, under-replicated partitions, offline partitions pe alert"],
        ],
        say: "\"Har layer pe: producer acks all, idempotence aur callback ya outbox; broker pe replication factor 3, min ISR 2, unclean leader election off, racks alag; consumer pe auto commit off aur process ke baad commit; errors ko DLT mein bhej ke alert aur replay, kabhi silent skip nahi; aur under-replicated partitions aur lag pe monitoring.\"" }),
    ],
  },

  // ------------------------------------------------------------ s9
  {
    title: "Design: partition count, schema evolution, bade messages",
    blocks: [
      { t: "p", x: "Design sawaal mein koi ek sahi number nahi hota. **Apna reasoning bolo**: throughput, parallelism, ordering, aur trade-offs." },
    ],
    topics: [
      G({ q: "How do you choose the number of partitions?", star: true,
        pts: [
          "**Throughput se:** partitions ≥ max(target throughput / ek partition pe producer throughput, target / ek consumer ki throughput). Jaise target 60 MB/s, ek consumer 10 MB/s process karta hai → kam se kam 6.",
          "**Parallelism se:** partitions = maximum consumers jo kabhi chahiye (future scale bhi). Pods × concurrency se zyada partitions rakho.",
          "**Thoda headroom:** 1-2 saal ki growth ke hisaab se, kyunki baad mein badhana ordering todta hai. Rule of thumb: 6, 12, 24 jaise numbers (consumer count ke divisors acche bante hain).",
          "**Bahut zyada partitions ka cost:** zyada open files, zyada memory, slow leader election / rebalance, zyada end-to-end latency, producer batching kharab. Har partition free nahi hai.",
          "Kam traffic wale topics: 3-6 kaafi hai.",
        ],
        say: "\"Target throughput ko ek consumer ki throughput se divide karke minimum nikalta hoon, phir maximum consumers aur 1-2 saal ki growth ke hisaab se headroom rakhta hoon, kyunki baad mein partitions badhana key ordering todta hai. Par bahut zyada partitions bhi nahi, kyunki memory, rebalance aur latency ka cost hai.\"" }),
      G({ q: "What happens to ordering if you increase the partition count?", star: true,
        a: "Partitions sirf **badh** sakte hain, ghat nahi sakte. Badhaane pe purana data wahin rehta hai, par naye messages ke liye `hash(key) % N` ka N badal gaya → **ek key ab doosre partition mein** ja sakti hai. Uske purane events purane partition mein, naye events naye mein: consumer naye partition ke events pehle padh sakta hai → **us key ka order toot jaata hai** (transition ke time). Compacted topics mein ek key ki do \"latest\" values do partitions mein reh jaati hain.",
        pts: [
          "Ordering zaroori nahi (ya key null) → badhana safe hai.",
          "Ordering zaroori hai → **naya topic** with zyada partitions banao, producers ko switch karo, purane topic ko drain hone do, phir consumers switch (ya dual consume with care).",
          "Ya pehle se partitions over-provision karo.",
        ],
        say: "\"Partition count badhane se hash mod N badal jaata hai, to ek key ke naye events naye partition mein jaate hain aur purane wahin rehte hain, isliye us key ki ordering toot sakti hai. Partitions ghata bhi nahi sakte. Ordering zaroori ho to naya topic zyada partitions ke saath banake migrate karte hain, ya shuru se headroom rakhte hain.\"" }),
      G({ q: "How do you change an event schema without breaking consumers?", star: true,
        pts: [
          "**Schema Registry** (Confluent / Apicurio) + Avro / Protobuf / JSON Schema: har schema version registered, producer galat schema register / bhej nahi sakta.",
          "**Compatibility mode:** `BACKWARD` (default; naya consumer purana data padh sake: pehle consumers upgrade karo), `FORWARD` (purana consumer naya data padh sake: pehle producers), `FULL` (dono).",
          "**Safe changes:** naya **optional field with default** add karna; field ko optional banana. Consumers unknown fields ignore karein (`@JsonIgnoreProperties(ignoreUnknown = true)` / `FAIL_ON_UNKNOWN_PROPERTIES=false`).",
          "**Breaking changes:** field rename / delete, type change (string → int), required field add. Inke liye: naya field add karo, kuch time dono bhejo, consumers migrate karo, phir purana hatao (expand → migrate → contract).",
          "Bahut bada change → **naya event type / naya topic** (`order-events-v2`), dono kuch time chalein.",
          "Header mein `schemaVersion` / `eventType` rakho taaki consumer branch kar sake.",
        ],
        say: "\"Schema Registry ke saath Avro ya Protobuf use karte hain aur BACKWARD compatibility rakhte hain. Sirf additive changes: naya optional field with default; consumers unknown fields ignore karte hain. Rename ya delete jaise breaking changes expand-migrate-contract se, ya bilkul naye event version / topic ke saath, aur header mein schemaVersion rakhte hain.\"" }),
      G({ q: "How do you handle a 10 MB message?", star: true,
        a: "Kafka ka default max message ~**1 MB** hai. Kafka bade messages ke liye bana nahi hai: bade messages broker memory, replication aur consumer fetch ko slow karte hain.",
        pts: [
          "**Best: Claim-check pattern.** File / payload S3 (ya blob store) mein upload karo, Kafka mein sirf chhota event bhejo: `{ \"docId\": 42, \"s3Key\": \"docs/42.pdf\", \"size\": 10485760, \"sha256\": \"...\" }`. Consumer S3 se download kare. S3 lifecycle se cleanup.",
          "**Compression** (zstd): agar JSON/text hai to 10 MB shayad 1-2 MB ho jaaye.",
          "**Chunking:** message ke tukde (same key, chunk number) aur consumer jode. Complex, kam use.",
          "**Limits badhana** (aakhri option): broker `message.max.bytes` / topic `max.message.bytes`, `replica.fetch.max.bytes`, producer `max.request.size`, consumer `max.partition.fetch.bytes` aur `fetch.max.bytes`: sab ek saath, warna `RecordTooLargeException` ya consumer atak jaata hai.",
        ],
        say: "\"Kafka ka default limit lagbhag 1 MB hai aur bade messages performance kharab karte hain. Hum claim-check pattern use karte hain: payload S3 mein, Kafka mein sirf reference event with key, size aur checksum. Compression bhi madad karta hai. Limits badhana aakhri option hai, aur tab broker, topic, replica fetch, producer aur consumer sab ki limits saath mein badhani padti hain.\"" }),
    ],
  },

  // ------------------------------------------------------------ s10
  {
    title: "Production: monitoring, security, Kafka Streams aur Kafka Connect",
    blocks: [
      { t: "p", x: "Aakhri round: production mein Kafka kaise chalaya, kya monitor kiya, kaise secure kiya, aur ecosystem (Streams, Connect). Aakhir mein poore part ki **one-page revision table** hai." },
    ],
    topics: [
      M({ q: "Which Kafka metrics do you monitor in production?", star: true,
        table: [
          ["Metric", "Kya batata hai", "Alert kab"],
          ["Consumer lag (records-lag-max, per group/partition)", "Consumers peeche hain", "Threshold cross ya lagatar badh raha"],
          ["UnderReplicatedPartitions", "Kuch replicas peeche / down", "> 0 kuch minutes"],
          ["OfflinePartitionsCount", "Partition ka koi leader nahi (unavailable)", "> 0 turant"],
          ["ActiveControllerCount", "Cluster mein ek hi active controller", "≠ 1"],
          ["IsrShrinksPerSec / IsrExpandsPerSec", "ISR baar-baar badal raha (network / slow disk)", "Spikes"],
          ["Request latency (Produce / FetchConsumer p99)", "Broker slow", "SLA se upar"],
          ["BytesInPerSec / BytesOutPerSec", "Traffic, capacity planning", "Sudden change"],
          ["Disk usage, network, CPU, GC", "Broker health", "Disk > 75%"],
          ["Producer: record-error-rate, request-latency", "Send failures", "> 0 errors"],
          ["Consumer: rebalance rate, commit failures", "Unstable group", "Baar-baar rebalance"],
        ],
        pts: [
          "Tools: JMX → Prometheus (JMX exporter / Kafka exporter) → Grafana; Burrow (lag); Spring Boot Actuator + Micrometer client metrics; managed: AWS MSK CloudWatch, Confluent Cloud.",
          "DLT message count pe bhi alert: DLT mein kuch aaya matlab koi fail hua.",
        ],
        say: "\"Sabse pehle consumer lag har group aur partition ka. Broker side under-replicated partitions, offline partitions aur active controller count, ISR shrinks, produce/fetch p99 latency, bytes in/out aur disk usage. Client side send error rate aur rebalance rate, aur DLT count. JMX se Prometheus aur Grafana, lag ke liye Burrow ya Kafka exporter.\"" }),
      M({ q: "How do you secure Kafka using SSL, SASL, and ACLs?", star: true,
        table: [
          ["Layer", "Kya", "Kaise"],
          ["Encryption (in transit)", "Client-broker aur broker-broker traffic encrypted", "SSL/TLS listener: keystore / truststore"],
          ["Authentication", "Client kaun hai", "mTLS (client certificate), ya SASL: SCRAM-SHA-512 (user/password), OAUTHBEARER (OAuth tokens), GSSAPI (Kerberos), AWS_MSK_IAM (MSK)"],
          ["Authorization", "Kaun kya kar sakta hai", "ACLs: principal + resource (topic, group, cluster, transactionalId) + operation (READ, WRITE, CREATE...)"],
          ["Encryption at rest", "Disk pe data", "Disk / volume encryption (EBS + KMS); sensitive fields ko app level pe encrypt"],
        ],
        code: j`# client (Spring Boot): SASL_SSL + SCRAM
spring.kafka.security.protocol=SASL_SSL
spring.kafka.properties.sasl.mechanism=SCRAM-SHA-512
spring.kafka.properties.sasl.jaas.config=org.apache.kafka.common.security.scram.ScramLoginModule required username="billing-svc" password="$~{KAFKA_PASSWORD}";
spring.kafka.ssl.trust-store-location=classpath:truststore.jks
spring.kafka.ssl.trust-store-password=$~{TRUSTSTORE_PASSWORD}

# ACLs: least privilege per service
kafka-acls.sh --bootstrap-server broker:9093 --command-config admin.properties \
  --add --allow-principal User:billing-svc --operation Read --topic payment-events --group billing
kafka-acls.sh ... --add --allow-principal User:payment-svc --operation Write --topic payment-events`,
        ct: "SASL_SSL client config + ACLs",
        pts: [
          "Har service ka **alag principal** aur sirf zaruri topics pe READ / WRITE (least privilege); `allow.everyone.if.no.acl.found=false`.",
          "Passwords / certs Secrets Manager / Vault se, code mein nahi.",
          "Plaintext listener (9092) production mein band; audit logs on.",
        ],
        say: "\"Teen layers: TLS se in-transit encryption, SASL ya mTLS se authentication (hum SCRAM-SHA-512 ya MSK pe IAM use karte hain), aur ACLs se authorization: har service ka alag principal aur sirf zaruri topics aur groups pe read ya write. Credentials Secrets Manager mein, plaintext listener band, aur disk encryption at rest.\"" }),
      M({ q: "What is Kafka Streams, and when would you use it?", star: true,
        a: "**Kafka Streams** ek Java **library** hai (alag cluster nahi) jo Kafka topics pe real-time processing karti hai: filter, map, join, aggregate, windowing. Aapki Spring Boot app ke andar chalti hai, scale karne ke liye bas aur instances chalao (partitions bat jaate hain). Local state **RocksDB** mein, backup changelog topic mein. Exactly-once (`processing.guarantee=exactly_once_v2`) support karti hai.",
        pts: [
          "**KStream** = events ki stream (har record ek event). **KTable** = har key ki latest state (compacted topic jaisa). **GlobalKTable** = har instance pe poori table (chhoti lookup data).",
          "Use cases: real-time aggregation (har merchant ka per-minute payment total), fraud detection (5 min mein 3 failed payments), enrichment (order stream + customer table join), event-driven materialized views.",
          "**Kab nahi:** simple consume + DB write (normal @KafkaListener kaafi), ya non-Kafka sources (tab Flink / Spark).",
        ],
        code: j`@Bean
KStream<String, Payment> failedPayments(StreamsBuilder b) {
    KStream<String, Payment> payments = b.stream("payments");
    payments.filter((k, p) -> p.status() == Status.FAILED)
            .groupByKey()                                              // key = userId
            .windowedBy(TimeWindows.ofSizeWithNoGrace(Duration.ofMinutes(5)))
            .count()
            .toStream()
            .filter((w, count) -> count >= 3)
            .map((w, count) -> KeyValue.pair(w.key(), new FraudAlert(w.key(), count)))
            .to("fraud-alerts");
    return payments;
}`,
        ct: "Kafka Streams: 3 failed payments in 5 minutes → alert",
        say: "\"Kafka Streams ek Java library hai jo app ke andar chalti hai aur topics pe filter, join, aggregation aur windowing karti hai, local state RocksDB mein aur changelog topic mein backup, exactly-once support ke saath. Hum ise real-time aggregation ya fraud detection jaise kaam ke liye use karte, jaise 5 minute mein 3 failed payments pe alert. Simple consume-and-save ke liye normal listener kaafi hai.\"" }),
      M({ q: "What is Kafka Connect, and when would you use it?", star: true,
        a: "**Kafka Connect** ek framework + runtime hai jo **bina code likhe** external systems aur Kafka ke beech data move karta hai, config (JSON) se. **Source connector** = system → Kafka (jaise DB changes). **Sink connector** = Kafka → system (jaise Elasticsearch, S3, DB). Distributed mode mein workers ka cluster, offsets / config Kafka topics mein, fault tolerant.",
        pts: [
          "Popular: **Debezium** (CDC: PostgreSQL / MySQL ka WAL / binlog → Kafka; outbox ke liye bhi), JDBC source / sink, **S3 sink** (archival / data lake), Elasticsearch sink (search), Snowflake / BigQuery sink.",
          "**SMTs (Single Message Transforms):** chhote transforms config mein (field rename, mask, route).",
          "**Kab use:** integration ka kaam jo standard hai (DB → Kafka, Kafka → S3 / ES). **Kab nahi:** business logic, complex transforms (tab Streams / app).",
          "Converters + Schema Registry se format (Avro / JSON); errors ke liye `errors.tolerance` + DLQ topic.",
        ],
        code: j`{
  "name": "orders-outbox-cdc",
  "config": {
    "connector.class": "io.debezium.connector.postgresql.PostgresConnector",
    "database.hostname": "orders-db", "database.port": "5432",
    "database.user": "debezium", "database.password": "$~{file:/secrets/db.properties:password}",
    "database.dbname": "orders", "topic.prefix": "orders",
    "table.include.list": "public.outbox",
    "transforms": "outbox",
    "transforms.outbox.type": "io.debezium.transforms.outbox.EventRouter"
  }
}`,
        ct: "Debezium source connector (outbox → Kafka)",
        say: "\"Kafka Connect bina code ke config se external systems aur Kafka ke beech data move karta hai: source connectors data Kafka mein laate hain, jaise Debezium CDC PostgreSQL ke WAL se, aur sink connectors Kafka se S3, Elasticsearch ya DB mein le jaate hain. Standard integration ke liye Connect, business logic ke liye apni app ya Kafka Streams.\"" }),
    ],
    end: [
      { t: "sub", x: "One-page revision: Kafka in 15 lines" },
      { t: "table", rows: [
        ["Topic", "Yaad rakhne wali line"],
        ["Basics", "Distributed replicated append-only log; topic → partitions → offsets; ordering sirf partition ke andar"],
        ["Replicas", "Leader + followers; ISR; leader gira → ISR se naya leader (controller)"],
        ["Fast", "Sequential I/O, page cache, zero-copy, batching, compression, partitions"],
        ["KRaft", "ZooKeeper hata, Raft controller quorum; Kafka 4.0 se only"],
        ["Partitioning", "key → murmur2 % N; null → sticky; same key = same partition"],
        ["Durability", "acks=all + RF 3 + min.insync.replicas 2 + idempotence"],
        ["Tuning", "batch.size + linger.ms + lz4/zstd = throughput"],
        ["Groups", "1 partition → 1 consumer per group; extra consumers idle"],
        ["Rebalance", "Cooperative sticky, static membership, max.poll.records kam"],
        ["Timeouts", "session.timeout = zinda?; max.poll.interval = atka?"],
        ["Commits", "Process ke baad commit = at-least-once + idempotent consumer"],
        ["EOS", "Transactions = Kafka-to-Kafka only; DB ke liye idempotency / outbox"],
        ["Spring", "KafkaTemplate async CompletableFuture; @KafkaListener concurrency; AckMode BATCH default"],
        ["Errors", "@RetryableTopic + @DltHandler; ErrorHandlingDeserializer for poison pills"],
        ["Scenarios", "Lag → describe group; duplicates → eventId; dual write → outbox; outage → circuit breaker + pause"],
      ] },
      { t: "remember", x: "Interview mein bolo: \"Main Kafka ko ek durable log ki tarah dekhta hoon: producer pe acks all aur idempotence, broker pe RF 3 aur min ISR 2, consumer pe process ke baad commit aur idempotent processing, failures ke liye retry topics aur DLT, aur lag pe monitoring. Isse koi event lost nahi hota aur duplicate ka effect ek hi baar hota hai.\"" },
    ],
  },
];
