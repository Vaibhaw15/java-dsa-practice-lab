// Part 19: Kafka. Sections 4-7 (storage, KafkaTemplate, listeners, error handling + testing).
import * as D from "./diagrams.mjs";

const j = (s, ...v) => String.raw(s, ...v).replaceAll("$~{", "${");
const T = (tag) => (o) => ({ tag, ...o });
const S = T("STORAGE"), K = T("SPRING"), E = T("ERRORS");

export const sections = [
  // ------------------------------------------------------------ s4
  {
    title: "Storage: Kafka disk pe kaise rakhta hai, retention vs compaction",
    blocks: [
      { t: "p", x: "Storage ke sawaal kam aate hain, par jab aate hain to senior candidate ko alag dikhate hain. **Partition = folder, segment = file, retention purane segments delete karta hai, compaction har key ki latest value rakhta hai.**" },
      D.storage,
    ],
    topics: [
      S({ q: "How does Kafka store messages on disk?", star: true,
        pts: [
          "Har partition broker pe ek **folder** hai: `orders-0/`, `orders-1/`. Partition ke replicas alag brokers ke folders mein.",
          "Folder ke andar log **segments** mein bata hota hai: `00000000000000050000.log` (file ka naam = us segment ka pehla offset). Sirf aakhri (**active**) segment mein likha jaata hai, baaki read-only.",
          "Har segment ke saath **`.index`** (offset → file mein byte position, sparse) aur **`.timeindex`** (timestamp → offset). Isse kisi bhi offset ya time pe seek karna fast hai (binary search).",
          "Naya segment tab banta hai jab `segment.bytes` (1 GB) bhar jaaye ya `segment.ms` (7 din) ho jaaye.",
          "Messages **record batches** mein stored hain, producer wale format mein hi (compressed batch waise hi), isliye zero-copy possible hai.",
          "Kafka `fsync` har message pe nahi karta; durability replication se aati hai (data kai brokers ke page cache / disk pe).",
        ],
        say: "\"Har partition ek folder hai jisme log segments hain; file ka naam us segment ka pehla offset hota hai, aur sirf active segment mein append hota hai. Har segment ke saath offset index aur time index hota hai, isliye kisi offset ya timestamp pe seek fast hai. Retention aur compaction poore segments pe kaam karte hain.\"" }),
      S({ q: "What is the difference between retention and log compaction?", star: true,
        table: [
          ["Point", "Retention (cleanup.policy=delete)", "Compaction (cleanup.policy=compact)"],
          ["Kya rakhta hai", "Time / size limit tak saare messages", "Har key ki sirf LATEST value"],
          ["Kya hatata hai", "Limit se purane poore segments", "Same key ki purani values"],
          ["Config", "retention.ms (7 din default), retention.bytes", "min.cleanable.dirty.ratio, delete.retention.ms"],
          ["Delete kaise", "Time ke saath apne aap", "Tombstone: key + null value"],
          ["Use", "Events / logs (orders, clicks)", "Latest state: user profile, config, cache, __consumer_offsets"],
        ],
        pts: [
          "Dono ek saath: `cleanup.policy=compact,delete` (compact bhi karo aur bahut purana bhi hatao).",
          "Compaction active segment pe nahi chalta, aur order / offsets nahi badalte (sirf beech ke purane records gaayab).",
          "Compacted topic se naya consumer shuru se padhe to har key ki latest state mil jaati hai: **cache warm-up / table restore** ke liye perfect (Kafka Streams KTable yahi use karta hai).",
        ],
        run: j`record Msg(long offset, String key, String value) { public String toString() { return offset + ":" + key + "=" + value; } }

List<Msg> log = new ArrayList<>();
String[][] in = {{"u1", "Delhi"}, {"u2", "Pune"}, {"u1", "Mumbai"}, {"u3", "Goa"}, {"u2", null}, {"u1", "Kolkata"}};
for (int i = 0; i < in.length; i++) log.add(new Msg(i, in[i][0], in[i][1]));
System.out.println("Original log : " + log);

// retention: drop everything older than offset 2 (time / size limit), old values of u1 still there
System.out.println("Retention    : " + log.stream().filter(m -> m.offset() >= 2).toList());

// compaction: keep the latest record per key, offsets unchanged; null value = tombstone (deleted later)
Map<String, Msg> latest = new LinkedHashMap<>();
for (Msg m : log) latest.put(m.key(), m);
List<Msg> compacted = latest.values().stream().sorted(Comparator.comparingLong(Msg::offset)).toList();
System.out.println("Compacted    : " + compacted);
System.out.println("After tombstones expire: " + compacted.stream().filter(m -> m.value() != null).toList());`,
        rt: "Retention vs compaction on the same log",
        say: "\"Retention time ya size ke hisaab se purane poore segments delete karta hai, default 7 din; events ke liye. Compaction har key ki sirf latest value rakhta hai, aur key ke saath null value (tombstone) se delete hota hai; latest state ke liye, jaise user profile ya __consumer_offsets. Dono saath bhi chal sakte hain.\"" }),
    ],
  },

  // ------------------------------------------------------------ s5
  {
    title: "Spring Boot: KafkaTemplate, factories, keys aur headers",
    blocks: [
      { t: "p", x: "Spring Boot mein Kafka `spring-kafka` dependency se aata hai. Boot auto-configuration `application.yml` padh ke **ProducerFactory, KafkaTemplate, ConsumerFactory aur listener container factory** bana deta hai. Poora setup (yml, topics, producer, consumer) pichle section mein step by step hai; yahan KafkaTemplate ke interview sawaal." },
    ],
    topics: [
      K({ q: "What is KafkaTemplate, and is send() synchronous or asynchronous?", star: true,
        a: [
          "**`KafkaTemplate<K, V>`** Spring ka wrapper hai `KafkaProducer` ke upar (jaise `JdbcTemplate` JDBC ke upar). Yeh `ProducerFactory` se producer leta hai (ek shared, thread-safe producer), serialization, transactions aur Spring ke saath integration sambhalta hai.",
          "**`send()` asynchronous hai.** Yeh turant `CompletableFuture<SendResult<K, V>>` return karta hai (Spring Kafka 3.0+; pehle `ListenableFuture`). Message pehle producer ke buffer mein jaata hai, batch mein background thread bhejta hai. Result mein `RecordMetadata` (partition, offset) milta hai.",
          "Sync chahiye to `.get(10, TimeUnit.SECONDS)`: thread block hoga jab tak ack na aaye. Isse throughput bahut girta hai (har message ka round-trip), isliye sirf zarurat pe.",
        ],
        code: j`@Service
@RequiredArgsConstructor
public class OrderEventPublisher {
    private final KafkaTemplate<String, OrderEvent> kafka;

    public void publish(OrderEvent e) {
        kafka.send("order-events", e.orderId(), e)          // key = orderId -> ordering per order
             .whenComplete((res, ex) -> {
                 if (ex == null)
                     log.info("sent {} to {}-{}@{}", e.orderId(), res.getRecordMetadata().topic(),
                              res.getRecordMetadata().partition(), res.getRecordMetadata().offset());
                 else
                     log.error("send failed for {}", e.orderId(), ex);   // see next question
             });
    }

    public void publishAndWait(OrderEvent e) throws Exception {
        kafka.send("order-events", e.orderId(), e).get(10, TimeUnit.SECONDS);   // blocking
    }
}`,
        ct: "KafkaTemplate: async with callback, and blocking",
        say: "\"KafkaTemplate KafkaProducer ka Spring wrapper hai jo ProducerFactory se shared producer leta hai. send asynchronous hai: CompletableFuture of SendResult return karta hai, jisme partition aur offset milta hai; whenComplete mein success ya failure handle karte hain. Sync chahiye to get with timeout, par usse throughput girta hai.\"" }),
      K({ q: "How do you handle send failures?", star: true,
        pts: [
          "**Pehle Kafka ko retry karne do:** idempotence + `delivery.timeout.ms` (2 min) ke andar retriable errors apne aap retry hote hain. Aapko sirf **final failure** handle karna hai.",
          "**Callback mein handle karo:** `whenComplete((res, ex) -> ...)`: log with key, metric / alert, aur message ko safe jagah rakho.",
          "**Important events (payments, orders): transactional outbox.** Event pehle DB ki outbox table mein (business data ke saath same transaction), phir relay Kafka mein bhejta hai aur success pe mark karta hai. Kafka down ho to bhi event DB mein safe. (Section 9 mein detail.)",
          "**Sync request mein turant jawab chahiye** (jaise API ko batana ki event gaya ya nahi): `send().get(timeout)` aur exception pe 503 / retry-later.",
          "**`ProducerListener`** register karke sab failures ek jagah log kar sakte ho.",
          "Non-retriable errors pe (serialization, `RecordTooLargeException`) retry bekaar hai: fix data / config.",
          "**Kabhi mat karo:** exception ko silently ignore, ya `send()` ke baad maan lena ki message chala gaya.",
        ],
        code: j`kafka.send("payout-events", payoutId, event).whenComplete((res, ex) -> {
    if (ex != null) {
        meter.counter("kafka.send.failed", "topic", "payout-events").increment();
        log.error("payout event {} not sent", payoutId, ex);
        failedEventRepo.save(new FailedEvent(payoutId, "payout-events", toJson(event)));  // scheduler re-sends
    }
});`,
        ct: "Final failure: metric + log + save for re-send",
        say: "\"Retriable errors Kafka khud delivery timeout tak retry karta hai. Final failure callback mein aati hai, wahan log, metric aur alert, aur event ko DB mein save karte hain taaki scheduler dobara bheje. Critical events ke liye transactional outbox use karte hain taaki DB aur Kafka kabhi out of sync na hon.\"" }),
      K({ q: "How do you send a key and headers?",
        code: j`// 1. key: second argument
kafka.send("order-events", order.getId(), event);

// 2. key + headers with ProducerRecord
ProducerRecord<String, OrderEvent> rec = new ProducerRecord<>("order-events", order.getId(), event);
rec.headers().add("eventType", "ORDER_PAID".getBytes(StandardCharsets.UTF_8));
rec.headers().add("traceId", MDC.get("traceId").getBytes(StandardCharsets.UTF_8));
rec.headers().add("schemaVersion", "2".getBytes(StandardCharsets.UTF_8));
kafka.send(rec);

// 3. Spring Message API
Message<OrderEvent> msg = MessageBuilder.withPayload(event)
        .setHeader(KafkaHeaders.TOPIC, "order-events")
        .setHeader(KafkaHeaders.KEY, order.getId())
        .setHeader("eventType", "ORDER_PAID")
        .build();
kafka.send(msg);

// reading them
@KafkaListener(topics = "order-events")
void on(@Payload OrderEvent e, @Header(KafkaHeaders.RECEIVED_KEY) String key,
        @Header("eventType") String type, @Header(KafkaHeaders.OFFSET) long offset) { ... }`,
        ct: "Key and headers: three ways to send, one way to read",
        pts: [
          "**Key** se partition (aur ordering) decide hoti hai: business id do (orderId, userId, tenantId).",
          "**Headers** metadata ke liye: eventType, traceId / correlationId (distributed tracing), schemaVersion, source service, tenantId. Payload ko chhue bina routing / filtering.",
          "Spring JsonSerializer apne aap `__TypeId__` header daalta hai (type info). Different language consumers hon to `spring.json.add.type.headers=false` aur consumer pe default type.",
        ],
        say: "\"Key send ka doosra argument hai ya ProducerRecord mein deta hoon; woh partition aur ordering decide karti hai, isliye business id jaise orderId. Headers ProducerRecord.headers().add ya MessageBuilder se: eventType, traceId, schemaVersion jaisa metadata. Consumer pe @Header se padhte hain.\"" }),
      K({ q: "What are ProducerFactory and ConsumerFactory?",
        a: [
          "**`ProducerFactory`** (`DefaultKafkaProducerFactory`): producer configs rakhta hai aur `KafkaProducer` instances banata hai. Default mein **ek shared producer** sab threads ke liye (thread-safe). Transactions on hon to per-transaction producers cache karta hai. `KafkaTemplate` isi se banta hai.",
          "**`ConsumerFactory`** (`DefaultKafkaConsumerFactory`): consumer configs rakhta hai aur har listener container thread ke liye **naya `KafkaConsumer`** banata hai (consumer thread-safe nahi, isliye share nahi hota).",
          "**`ConcurrentKafkaListenerContainerFactory`**: `@KafkaListener` ke liye containers banata hai; isme concurrency, ack mode, error handler, batch listener, filter set karte ho.",
          "Boot yeh sab `application.yml` se auto-configure karta hai. Custom bean tab banate ho jab alag configs chahiye (jaise do clusters, ya ek topic ke liye alag deserializer).",
        ],
        code: j`@Configuration
public class KafkaConfig {
    @Bean
    ProducerFactory<String, OrderEvent> producerFactory(KafkaProperties props) {
        Map<String, Object> cfg = props.buildProducerProperties(null);
        cfg.put(ProducerConfig.COMPRESSION_TYPE_CONFIG, "zstd");
        return new DefaultKafkaProducerFactory<>(cfg);
    }

    @Bean
    KafkaTemplate<String, OrderEvent> kafkaTemplate(ProducerFactory<String, OrderEvent> pf) {
        return new KafkaTemplate<>(pf);
    }

    @Bean
    ConcurrentKafkaListenerContainerFactory<String, OrderEvent> kafkaListenerContainerFactory(
            ConsumerFactory<String, OrderEvent> cf, DefaultErrorHandler errorHandler) {
        var f = new ConcurrentKafkaListenerContainerFactory<String, OrderEvent>();
        f.setConsumerFactory(cf);
        f.setConcurrency(3);
        f.getContainerProperties().setAckMode(ContainerProperties.AckMode.RECORD);
        f.setCommonErrorHandler(errorHandler);
        return f;
    }
}`,
        ct: "Custom factories (only when the yml is not enough)",
        say: "\"ProducerFactory producer config rakhta hai aur ek shared thread-safe KafkaProducer deta hai jise KafkaTemplate use karta hai. ConsumerFactory har listener thread ke liye naya KafkaConsumer banata hai kyunki consumer thread-safe nahi. ConcurrentKafkaListenerContainerFactory listeners ke containers banata hai jisme concurrency, ack mode aur error handler set hote hain. Boot yeh sab yml se bana deta hai.\"" }),
    ],
  },

  // ------------------------------------------------------------ s6
  {
    title: "Spring Boot: @KafkaListener, concurrency, AckMode aur annotations",
    blocks: [
      { t: "p", x: "`@KafkaListener` ke peeche ek **listener container** hota hai jo poll loop chalata hai, aapka method call karta hai, aur offsets commit karta hai. Aapko loop nahi likhna padta. Sawaal: concurrency kya karta hai, commit kab hota hai (AckMode), aur annotations." },
    ],
    topics: [
      K({ q: "How does @KafkaListener work, and what does concurrency do?", star: true,
        a: [
          "Startup pe `KafkaListenerAnnotationBeanPostProcessor` har `@KafkaListener` method dhoondta hai aur container factory se ek **`ConcurrentMessageListenerContainer`** banata hai. Woh `concurrency` jitne **`KafkaMessageListenerContainer`** (har ek = ek thread + ek `KafkaConsumer`) chalata hai.",
          "Har thread: `poll()` → har record ko deserialize karke (ya poora batch) aapke method ko deta hai → method successfully return hua to AckMode ke hisaab se commit → exception aaya to **error handler** (retry / DLT).",
          "**`concurrency = \"3\"`** → 3 consumers same group mein → topic ke partitions unme bat jaate hain. 6 partitions = har thread ko 2. Concurrency > partitions = extra threads idle. Kai app instances (pods) hon to total consumers = pods × concurrency.",
        ],
        code: j`@Component
@Slf4j
public class PayoutEventsListener {

    @KafkaListener(topics = "payout-events", groupId = "notification-service", concurrency = "3")
    public void onPayout(PayoutEvent e, @Header(KafkaHeaders.RECEIVED_PARTITION) int partition) {
        log.info("payout {} status {} (partition {})", e.payoutId(), e.status(), partition);
        notificationService.notifyUser(e);          // exception -> error handler -> retry / DLT
    }

    // batch listener: whole poll at once (bulk insert)
    @KafkaListener(topics = "audit-events", groupId = "audit-writer", batch = "true")
    public void onAudit(List<AuditEvent> events) {
        auditRepository.saveAll(events);
    }
}`,
        ct: "@KafkaListener: record and batch",
        say: "\"@KafkaListener ke liye Spring ek ConcurrentMessageListenerContainer banata hai, jo concurrency jitne threads chalata hai, har thread ka apna KafkaConsumer. Container poll karta hai, mera method call karta hai, success pe AckMode ke hisaab se commit karta hai aur exception pe error handler ko deta hai. Concurrency 3 matlab group mein 3 consumers; partitions se zyada concurrency bekaar hai.\"" }),
      K({ q: "What are the different AckMode types?", star: true,
        table: [
          ["AckMode", "Commit kab", "Note"],
          ["BATCH (default)", "Poll ke saare records process hone ke baad", "Achha throughput; crash pe poora batch dobara"],
          ["RECORD", "Har record ke listener return hone ke baad", "Kam duplicates, zyada commits"],
          ["TIME", "Har ackTime ms ke baad", "Periodic"],
          ["COUNT", "Har ackCount records ke baad", "Periodic"],
          ["COUNT_TIME", "TIME ya COUNT jo pehle ho", ""],
          ["MANUAL", "Jab aap acknowledgment.acknowledge() bolo; agle poll pe batch mein commit", "Aapka control"],
          ["MANUAL_IMMEDIATE", "acknowledge() bolte hi turant commit", "Sabse zyada control, slow"],
        ],
        code: j`// spring.kafka.listener.ack-mode: manual_immediate
@KafkaListener(topics = "payments", groupId = "ledger")
public void on(PaymentEvent e, Acknowledgment ack) {
    ledgerService.record(e);           // idempotent DB write
    ack.acknowledge();                 // commit only after success
    // not calling acknowledge() -> offset not committed; nack(Duration) -> re-seek and redeliver later
}`,
        ct: "Manual acknowledgment",
        say: "\"Spring Kafka mein default AckMode BATCH hai: poll ke saare records process hone ke baad commit. RECORD har record ke baad commit karta hai. TIME aur COUNT periodic hain. MANUAL aur MANUAL_IMMEDIATE mein listener Acknowledgment.acknowledge call karta hai; immediate turant commit karta hai. Payments jaise flow mein hum RECORD ya MANUAL_IMMEDIATE ke saath idempotent processing rakhte hain.\"" }),
      K({ q: "What do @EnableKafka, @KafkaHandler, @Payload, @Header, and @SendTo do?",
        table: [
          ["Annotation", "Kaam"],
          ["@EnableKafka", "@KafkaListener processing on karta hai. Spring Boot mein auto-config khud laga deta hai, manually zarurat nahi"],
          ["@KafkaListener", "Method (ya class) ko topic ka listener banata hai: topics, groupId, concurrency, containerFactory, batch"],
          ["@KafkaHandler", "Class-level @KafkaListener ke saath: payload type ke hisaab se sahi method (OrderCreated vs OrderCancelled); isDefault = fallback"],
          ["@Payload", "Parameter = message ka body (value); @Valid ke saath validation bhi"],
          ["@Header", "Ek header parameter mein: KafkaHeaders.RECEIVED_KEY, RECEIVED_PARTITION, OFFSET, ya custom"],
          ["@Headers", "Saare headers ek Map mein"],
          ["@SendTo", "Listener ka return value doosre topic pe bhej do (reply / pipeline)"],
          ["@RetryableTopic / @DltHandler", "Non-blocking retries aur dead letter handler (agla section)"],
        ],
        code: j`@Component
@KafkaListener(topics = "order-events", groupId = "order-projection")
public class OrderEventsHandler {

    @KafkaHandler
    public void created(@Payload OrderCreated e) { projection.insert(e); }

    @KafkaHandler
    @SendTo("refund-requests")                         // return value is published
    public RefundRequest cancelled(@Payload OrderCancelled e, @Header(KafkaHeaders.RECEIVED_KEY) String key) {
        return new RefundRequest(e.orderId(), e.amount());
    }

    @KafkaHandler(isDefault = true)
    public void unknown(Object o) { log.warn("unknown event type {}", o.getClass()); }
}`,
        ct: "@KafkaHandler (type-based routing) + @SendTo",
        say: "\"@EnableKafka listener annotations on karta hai, Boot mein apne aap. Class pe @KafkaListener aur methods pe @KafkaHandler se payload type ke hisaab se routing hoti hai. @Payload body deta hai, @Header ek header jaise key ya partition, aur @SendTo listener ka return value doosre topic pe bhej deta hai.\"" }),
    ],
  },

  // ------------------------------------------------------------ s7
  {
    title: "Error handling aur testing: retries, DLT, poison pills, @EmbeddedKafka",
    blocks: [
      { t: "p", x: "Listener mein exception aaya to kya hoga? Bina setup ke Spring Kafka ka `DefaultErrorHandler` **10 baar turant** try karta hai (FixedBackOff 0 ms, 9 retries), phir log karke **skip** kar deta hai: message gaya! Production mein aapko retry with backoff aur **DLT (Dead Letter Topic)** chahiye." },
      D.retryDlt,
    ],
    topics: [
      E({ q: "How do you implement retries and a DLT using @RetryableTopic and @DltHandler?", star: true,
        a: "`@RetryableTopic` **non-blocking retry** deta hai: fail hua message main topic se uthake **retry topics** (`orders-retry-0`, `orders-retry-1`...) mein delay ke saath bheja jaata hai, aur saare attempts fail hone pe **DLT** (`orders-dlt`) mein. Main partition rukti nahi, baaki messages chalte rehte hain. `@DltHandler` method DLT ke messages leta hai (alert, DB mein save, manual review).",
        code: j`@Component
@Slf4j
public class OrderListener {

    @RetryableTopic(
        attempts = "4",                                         // 1 original + 3 retries
        backoff = @Backoff(delay = 1000, multiplier = 2.0, maxDelay = 10000),   // 1s, 2s, 4s
        exclude = { ValidationException.class, DeserializationException.class }, // no retry: straight to DLT
        dltStrategy = DltStrategy.FAIL_ON_ERROR,
        autoCreateTopics = "true")
    @KafkaListener(topics = "orders", groupId = "fulfilment")
    public void on(OrderEvent e, @Header(KafkaHeaders.RECEIVED_TOPIC) String topic) {
        log.info("processing {} from {}", e.orderId(), topic);   // orders, orders-retry-0, ...
        inventoryClient.reserve(e);                               // throws on 5xx / timeout
    }

    @DltHandler
    public void dlt(OrderEvent e, @Header(KafkaHeaders.RECEIVED_TOPIC) String topic,
                    @Header(KafkaHeaders.EXCEPTION_MESSAGE) String error) {
        log.error("order {} moved to {}: {}", e.orderId(), topic, error);
        failedOrderRepo.save(FailedOrder.of(e, error));          // + alert; replay after fix
    }
}`,
        ct: "@RetryableTopic + @DltHandler",
        run: j`static int calls = 0;
static void inventoryApi(String order) {                 // down for the first 2 calls of order-2
    if (order.equals("order-2") && ++calls <= 2) throw new RuntimeException("503 from inventory");
    if (order.equals("order-3")) throw new IllegalArgumentException("invalid quantity");   // never succeeds
}

String[] topics = {"orders", "orders-retry-0", "orders-retry-1", "orders-retry-2"};
long[] delay = {0, 1000, 2000, 4000};
for (String order : List.of("order-1", "order-2", "order-3")) {
    for (int attempt = 0; attempt <= topics.length; attempt++) {
        if (attempt == topics.length) { System.out.println("   " + order + " -> orders-dlt -> @DltHandler (alert + save)"); break; }
        try {
            inventoryApi(order);
            System.out.println("   " + order + " OK on " + topics[attempt] + (attempt > 0 ? " (after " + delay[attempt] + " ms)" : ""));
            break;
        } catch (IllegalArgumentException ex) {
            System.out.println("   " + order + " " + ex.getMessage() + " -> not retryable, straight to DLT");
            attempt = topics.length - 1;
        } catch (RuntimeException ex) {
            System.out.println("   " + order + " failed on " + topics[attempt] + ": " + ex.getMessage());
        }
    }
}`,
        rt: "Retry topics with backoff, non-retryable errors, DLT",
        pts: [
          "**Kis error pe retry:** temporary (timeout, 5xx, DB connection). **Kis pe nahi:** validation, deserialization, business rule (dobara karne se nahi sudhrega) → `exclude` / `notRetryOn`.",
          "**Ordering ka dhyan:** non-blocking retry mein fail message baaki se peeche chala jaata hai. Strict ordering chahiye to blocking retry (agla sawaal).",
          "Blocking alternative: `DefaultErrorHandler(new DeadLetterPublishingRecoverer(template), new ExponentialBackOff(...))` → same partition pe retry, phir `<topic>.DLT` (DLPR ka default suffix).",
          "DLT message ke headers mein original topic, partition, offset, exception class / message / stacktrace aate hain: debugging aur replay ke liye.",
        ],
        say: "\"@RetryableTopic se non-blocking retries: fail message retry topics mein exponential backoff ke saath jaata hai, main partition chalti rehti hai, aur saare attempts ke baad DLT mein. @DltHandler DLT ke messages leta hai jahan hum alert karte hain aur DB mein save karte hain replay ke liye. Validation ya deserialization errors ko exclude karte hain taaki woh seedha DLT jaayein.\"" }),
      E({ q: "What is the difference between blocking and non-blocking retries?", star: true,
        table: [
          ["Point", "Blocking (DefaultErrorHandler + BackOff)", "Non-blocking (@RetryableTopic)"],
          ["Kahan retry", "Same partition pe, consumer seek karke dobara", "Alag retry topics pe"],
          ["Baaki messages", "Ruk jaate hain (partition blocked)", "Chalte rehte hain"],
          ["Ordering", "Bani rehti hai", "Toot sakti hai"],
          ["Lambi delay", "Problem: max.poll.interval.ms ka dhyan", "Achha: delay topic mein"],
          ["Extra topics", "Sirf DLT", "Har retry level ka topic + DLT"],
          ["Kab", "Ordering zaroori, chhoti / kam retries", "Downstream outage, ordering zaroori nahi"],
        ],
        code: j`@Bean
DefaultErrorHandler errorHandler(KafkaTemplate<Object, Object> template) {
    var recoverer = new DeadLetterPublishingRecoverer(template);        // -> <topic>.DLT, same partition
    var backoff = new ExponentialBackOffWithMaxRetries(3);
    backoff.setInitialInterval(1000);
    backoff.setMultiplier(2.0);
    var handler = new DefaultErrorHandler(recoverer, backoff);
    handler.addNotRetryableExceptions(ValidationException.class);       // straight to DLT
    return handler;
}`,
        ct: "Blocking retry + DLT (DefaultErrorHandler)",
        say: "\"Blocking retry same partition pe seek karke dobara try karta hai, isliye ordering bani rehti hai par us partition ke baaki messages ruk jaate hain. Non-blocking retry message ko retry topics mein delay ke saath bhejta hai, partition chalti rehti hai par ordering toot sakti hai. Ordering zaroori ho to blocking, lambe outage aur independent events ke liye non-blocking.\"" }),
      E({ q: "How do you handle poison pill messages?", star: true,
        a: "**Poison pill** = aisa message jo kabhi process nahi ho sakta: galat format (JSON toota, schema mismatch), deserialization fail. Problem: deserialization `poll()` ke andar hi fail hota hai, listener tak pahunchta hi nahi, aur bina handling ke consumer **wahi offset baar-baar** padhta rehta hai: **partition atak jaata hai** aur logs bhar jaate hain.",
        pts: [
          "**`ErrorHandlingDeserializer`** lagao (asli deserializer ko delegate karke). Fail hone pe yeh exception throw nahi karta, `null` value + exception header deta hai, aur error handler use pakad leta hai.",
          "**`DeserializationException` not-retryable** hai (DefaultErrorHandler mein default), to seedha DLT mein jaata hai (`DeadLetterPublishingRecoverer` original raw bytes bhejta hai).",
          "Business-level poison pill (valid JSON par invalid data): validation exception ko not-retryable banao → DLT.",
          "DLT pe alert + dashboard. Producer ko fix karo; zarurat ho to DLT se fixed message replay.",
          "Roktham: **Schema Registry** (Avro / Protobuf) + compatibility rules, taaki producer galat schema bhej hi na paaye.",
        ],
        code: j`spring:
  kafka:
    consumer:
      value-deserializer: org.springframework.kafka.support.serializer.ErrorHandlingDeserializer
      properties:
        spring.deserializer.value.delegate.class: org.springframework.kafka.support.serializer.JsonDeserializer
        spring.json.trusted.packages: "com.shop.events"`,
        ct: "ErrorHandlingDeserializer",
        say: "\"Poison pill woh message hai jo deserialize ya process ho hi nahi sakta; bina handling ke consumer usi offset pe atak jaata hai. Hum ErrorHandlingDeserializer lagate hain jo exception ko header mein daal deta hai, DefaultErrorHandler use not-retryable maan ke DeadLetterPublishingRecoverer se DLT mein bhej deta hai, phir alert. Roktham ke liye Schema Registry.\"" }),
      E({ q: "How do you test Kafka code using @EmbeddedKafka or Testcontainers?", star: true,
        pts: [
          "**Unit test:** listener / service ki logic ko Kafka ke bina test karo (method ko seedha call karo, `KafkaTemplate` ko mock karo).",
          "**`@EmbeddedKafka`** (spring-kafka-test): JVM ke andar in-memory broker. Fast, Docker nahi chahiye. Par asli Kafka jaisa 100% nahi.",
          "**Testcontainers** (`KafkaContainer` / `ConfluentKafkaContainer`): Docker mein asli Kafka. Production jaisa; Boot 3.1+ mein `@ServiceConnection` se bootstrap servers apne aap set.",
          "Async listener ko test karne ke liye **Awaitility** (`await().atMost(...)`) se result ka wait, `Thread.sleep` nahi.",
          "Retry / DLT flow bhi test karo: failing message bhejo, DLT topic se consume karke assert.",
        ],
        codes: [
          { t: "@EmbeddedKafka", x: j`@SpringBootTest
@EmbeddedKafka(partitions = 1, topics = { "order-events" })
@TestPropertySource(properties = "spring.kafka.bootstrap-servers=$~{spring.embedded.kafka.brokers}")
class OrderFlowTest {
    @Autowired KafkaTemplate<String, OrderEvent> kafka;
    @Autowired OrderProjectionRepository repo;

    @Test
    void listenerSavesProjection() {
        kafka.send("order-events", "o-1", new OrderEvent("o-1", "CREATED"));
        await().atMost(Duration.ofSeconds(10))
               .untilAsserted(() -> assertThat(repo.findById("o-1")).isPresent());
    }
}` },
          { t: "Testcontainers (Boot 3.1+)", x: j`@SpringBootTest
@Testcontainers
class OrderFlowIT {
    @Container
    @ServiceConnection
    static KafkaContainer kafka = new KafkaContainer(DockerImageName.parse("apache/kafka:3.8.0"));

    // same test body: send, then await the side effect
}` },
        ],
        say: "\"Logic ko unit test karte hain Kafka ke bina. Integration ke liye @EmbeddedKafka in-memory broker deta hai, fast aur bina Docker; production jaisa test chahiye to Testcontainers ka KafkaContainer with @ServiceConnection. Listener async hai isliye Awaitility se wait karke assert karte hain, aur retry/DLT flow bhi test karte hain.\"" }),
    ],
  },
];
