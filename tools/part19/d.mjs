// Part 19: Kafka. Spring Boot integration, step by step (placed before the KafkaTemplate section).
import * as D from "./diagrams.mjs";

const j = (s, ...v) => String.raw(s, ...v).replaceAll("$~{", "${");
const S = (o) => ({ tag: "SETUP", ...o });

export const sections = [
  {
    title: "Spring Boot mein Kafka integrate karna: step by step (poora project)",
    blocks: [
      { t: "p", x: "Ab tak theory thi. Is section mein ek **chhota asli project** banate hain: **order-service** order save karke `order-events` topic pe event bhejta hai, aur **notification-service** use consume karke email bhejta hai. Har step ka code hai, aur har step ke saath picture taaki samajh aaye ki **kaunsi class kya kar rahi hai aur data kahan ja raha hai**." },
      { t: "p", x: "Pehle poori picture dekh lo. Numbers (1-5) neeche ke steps se match karte hain:" },
      D.springArch,
      { t: "p", x: "Spring Boot ka asli kamaal: aap sirf **yml, `KafkaTemplate` aur `@KafkaListener`** likhte ho. Beech ki saari classes (factories, containers) Boot khud banata hai:" },
      D.springBeans,
    ],
    topics: [
      S({ q: "Step 1: Kafka locally chalao (Docker, KRaft mode)", star: true,
        a: "Development ke liye ek single-node Kafka Docker mein chalao. KRaft mode hai, to ZooKeeper nahi chahiye. Saath mein **Kafka UI** taaki browser mein topics, messages aur consumer lag dikh sakein.",
        code: j`# docker-compose.yml
services:
  kafka:
    image: apache/kafka:3.8.0
    ports: ["9092:9092"]
    environment:
      KAFKA_NODE_ID: 1
      KAFKA_PROCESS_ROLES: broker,controller              # KRaft: same node is broker + controller
      KAFKA_LISTENERS: PLAINTEXT://:9092,CONTROLLER://:9093
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://localhost:9092
      KAFKA_CONTROLLER_LISTENER_NAMES: CONTROLLER
      KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: CONTROLLER:PLAINTEXT,PLAINTEXT:PLAINTEXT
      KAFKA_CONTROLLER_QUORUM_VOTERS: 1@localhost:9093
      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1          # single node: RF 1 (production: 3)
      KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR: 1
      KAFKA_TRANSACTION_STATE_LOG_MIN_ISR: 1

  kafka-ui:
    image: provectuslabs/kafka-ui:latest
    ports: ["8090:8080"]
    environment:
      KAFKA_CLUSTERS_0_NAME: local
      KAFKA_CLUSTERS_0_BOOTSTRAPSERVERS: kafka:9092
    depends_on: [kafka]

# docker compose up -d   ->  Kafka on localhost:9092, UI on http://localhost:8090`,
        ct: "docker-compose.yml",
        pts: [
          "`ADVERTISED_LISTENERS` woh address hai jo broker clients ko batata hai. Galat ho to app connect hoke bhi \"connection refused\" deti hai: sabse common setup bug.",
          "Production mein: managed Kafka (AWS MSK, Confluent Cloud) ya 3+ brokers, RF 3.",
        ] }),
      S({ q: "Step 2: dependency add karo", star: true,
        code: j`<!-- pom.xml: version comes from the Spring Boot parent -->
<dependency>
    <groupId>org.springframework.kafka</groupId>
    <artifactId>spring-kafka</artifactId>
</dependency>
<dependency>
    <groupId>org.springframework.kafka</groupId>
    <artifactId>spring-kafka-test</artifactId>
    <scope>test</scope>
</dependency>`,
        ct: "pom.xml",
        pts: [
          "Bas itna. `spring-kafka` aate hi `KafkaAutoConfiguration` active ho jaata hai (classpath pe `KafkaTemplate` mila).",
          "Version Spring Boot parent manage karta hai: alag se mat likho, warna mismatch hoga.",
        ] }),
      S({ q: "Step 3: application.yml (producer + consumer config)", star: true,
        code: j`spring:
  application:
    name: order-service
  kafka:
    bootstrap-servers: $~{KAFKA_BOOTSTRAP:localhost:9092}

    producer:                                   # used by KafkaTemplate
      key-serializer: org.apache.kafka.common.serialization.StringSerializer
      value-serializer: org.springframework.kafka.support.serializer.JsonSerializer
      acks: all                                 # durability
      retries: 2147483647
      properties:
        enable.idempotence: true                # no duplicates on retry
        linger.ms: 10                           # small wait -> better batches
        delivery.timeout.ms: 120000
        spring.json.add.type.headers: false     # consumer decides the type

    consumer:                                   # used by @KafkaListener (in notification-service)
      group-id: notification-service
      auto-offset-reset: earliest
      key-deserializer: org.apache.kafka.common.serialization.StringDeserializer
      value-deserializer: org.springframework.kafka.support.serializer.ErrorHandlingDeserializer
      properties:
        spring.deserializer.value.delegate.class: org.springframework.kafka.support.serializer.JsonDeserializer
        spring.json.value.default.type: com.shop.events.OrderCreatedEvent
        spring.json.trusted.packages: "com.shop.events"
        partition.assignment.strategy: org.apache.kafka.clients.consumer.CooperativeStickyAssignor

    listener:
      ack-mode: record                          # commit after each record succeeds
      concurrency: 3                            # 3 consumer threads (<= partitions)`,
        ct: "application.yml",
        table: [
          ["Setting", "Kyun"],
          ["JsonSerializer / JsonDeserializer", "Java object ↔ JSON bytes apne aap"],
          ["ErrorHandlingDeserializer", "Toota JSON consumer ko atkaata nahi (poison pill → DLT)"],
          ["acks=all + idempotence", "Message lost ya duplicate nahi"],
          ["add.type.headers=false + default.type", "Producer ki Java class ka naam consumer pe depend nahi karta"],
          ["trusted.packages", "Security: sirf apne packages ki classes deserialize ho"],
          ["ack-mode record", "Har record ke success ke baad commit: kam duplicates"],
          ["concurrency 3", "3 threads = 3 consumers is app instance mein"],
        ] }),
      S({ q: "Step 4: topic banao (NewTopic bean) aur event class", star: true,
        a: "Topic ko code se declare karo: Boot ka `KafkaAdmin` startup pe check karta hai aur topic na ho to bana deta hai (ho to kuch nahi karta). Event ek simple immutable **record** hai, jo dono services ke paas same shape mein ho (shared module ya copy).",
        codes: [
          { t: "KafkaTopicConfig.java", x: j`@Configuration
public class KafkaTopicConfig {
    public static final String ORDER_EVENTS = "order-events";

    @Bean
    NewTopic orderEvents() {
        return TopicBuilder.name(ORDER_EVENTS)
                .partitions(3)                 // max 3 consumers in parallel per group
                .replicas(1)                   // local; production: 3
                .config(TopicConfig.RETENTION_MS_CONFIG, String.valueOf(Duration.ofDays(7).toMillis()))
                .build();
    }

    @Bean
    NewTopic orderEventsDlt() {
        return TopicBuilder.name(ORDER_EVENTS + ".DLT").partitions(3).replicas(1).build();
    }
}` },
          { t: "OrderCreatedEvent.java", x: j`package com.shop.events;

public record OrderCreatedEvent(
        String eventId,          // unique: consumer uses it to drop duplicates
        String orderId,          // also the Kafka key -> ordering per order
        long customerId,
        BigDecimal amount,
        Instant createdAt) {

    public static OrderCreatedEvent of(Order o) {
        return new OrderCreatedEvent(UUID.randomUUID().toString(), o.getId(), o.getCustomerId(),
                                     o.getAmount(), Instant.now());
    }
}` },
        ],
        pts: [
          "DLT ke partitions main topic jitne rakho: `DeadLetterPublishingRecoverer` default mein **same partition number** pe bhejta hai.",
          "Production mein aksar topics platform team / Terraform banati hai aur `auto.create.topics.enable=false` hota hai. Tab NewTopic bean sirf local / dev ke liye.",
        ] }),
      S({ q: "Step 5: producer: controller → service → KafkaTemplate", star: true,
        fig: D.springSeq,
        a: "Upar ki picture code ka flow hai: controller service ko bulata hai, service DB mein save karti hai aur `KafkaTemplate.send()` karti hai. `send()` **turant** `CompletableFuture` deta hai, isliye client ko jawab Kafka ka wait kiye bina mil jaata hai. Asli network send background thread karta hai.",
        codes: [
          { t: "OrderController.java", x: j`@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {
    private final OrderService orderService;

    @PostMapping
    public ResponseEntity<Map<String, String>> create(@Valid @RequestBody CreateOrderRequest req) {
        Order order = orderService.placeOrder(req);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("orderId", order.getId()));
    }
}` },
          { t: "OrderService.java", x: j`@Service
@RequiredArgsConstructor
@Slf4j
public class OrderService {
    private final OrderRepository orderRepo;
    private final OrderEventPublisher publisher;

    @Transactional
    public Order placeOrder(CreateOrderRequest req) {
        Order order = orderRepo.save(Order.create(req.customerId(), req.amount()));
        publisher.orderCreated(OrderCreatedEvent.of(order));
        return order;
    }
}` },
          { t: "OrderEventPublisher.java", x: j`@Component
@RequiredArgsConstructor
@Slf4j
public class OrderEventPublisher {
    private final KafkaTemplate<String, OrderCreatedEvent> kafka;

    public void orderCreated(OrderCreatedEvent e) {
        kafka.send(KafkaTopicConfig.ORDER_EVENTS, e.orderId(), e)        // topic, KEY, value
             .whenComplete((result, ex) -> {
                 if (ex == null) {
                     RecordMetadata m = result.getRecordMetadata();
                     log.info("order {} -> {}-{} @offset {}", e.orderId(), m.topic(), m.partition(), m.offset());
                 } else {
                     log.error("order {} event NOT sent", e.orderId(), ex);   // alert / save for re-send
                 }
             });
    }
}` },
        ],
        pts: [
          "**Key = orderId:** ek order ke saare events same partition mein, sahi order mein.",
          "Publisher alag class mein: service clean rehti hai aur test mein mock karna aasaan.",
          "**Dhyan:** yahan DB save aur Kafka send do alag systems hain. DB rollback ho sakta hai event jaane ke baad, ya event fail ho DB save ke baad. Critical flow ke liye **transactional outbox** (scenarios section) use karo; yeh simple version hai.",
        ] }),
      S({ q: "Step 6: consumer: @KafkaListener (notification-service)", star: true,
        fig: D.container,
        a: "Consumer app mein ek `@KafkaListener` method likhte ho. Picture dikhati hai ki peeche kya hota hai: `concurrency = 3` se 3 threads, har thread ka apna `KafkaConsumer` aur poll loop. Method normal return hua to offset commit, exception aayi to error handler.",
        code: j`@Component
@RequiredArgsConstructor
@Slf4j
public class OrderEventsListener {
    private final ProcessedEventRepository processed;
    private final EmailService email;

    @KafkaListener(id = "orderListener", topics = KafkaTopicConfig.ORDER_EVENTS, groupId = "notification-service")
    @Transactional
    public void onOrderCreated(@Payload OrderCreatedEvent e,
                               @Header(KafkaHeaders.RECEIVED_PARTITION) int partition,
                               @Header(KafkaHeaders.OFFSET) long offset) {
        log.info("got order {} from partition {} offset {}", e.orderId(), partition, offset);

        if (!processed.markIfNew(e.eventId())) {             // INSERT ... ON CONFLICT DO NOTHING
            log.info("duplicate event {} skipped", e.eventId());
            return;
        }
        email.sendOrderConfirmation(e.customerId(), e.orderId(), e.amount());   // may throw -> retry
    }
}`,
        ct: "OrderEventsListener.java",
        pts: [
          "**Idempotent:** `eventId` pehle `processed_events` mein insert. Duplicate (retry / rebalance) aaya to skip. Kafka at-least-once hai, yeh line zaroor bolo.",
          "Exception throw karo, khud catch karke chup mat raho: tabhi error handler retry / DLT karega.",
          "`id = \"orderListener\"` se baad mein container ko pause / resume kar sakte ho (`KafkaListenerEndpointRegistry`).",
        ] }),
      S({ q: "Step 7: error handling: retry + DLT config", star: true,
        fig: D.retryDlt,
        a: "Bina config ke failed message 10 baar turant try hoke **skip** ho jaata hai (lost!). Ek `DefaultErrorHandler` bean do: backoff ke saath retry, phir DLT. Spring Boot yeh bean apne aap listener container factory mein laga deta hai. Non-blocking chahiye to `@RetryableTopic` (picture wala flow, error handling section mein detail).",
        code: j`@Configuration
public class KafkaErrorConfig {

    @Bean
    DefaultErrorHandler errorHandler(KafkaTemplate<Object, Object> template) {
        var recoverer = new DeadLetterPublishingRecoverer(template);        // -> order-events.DLT, same partition
        var backoff = new ExponentialBackOffWithMaxRetries(3);              // 1s, 2s, 4s
        backoff.setInitialInterval(1_000);
        backoff.setMultiplier(2.0);
        var handler = new DefaultErrorHandler(recoverer, backoff);
        handler.addNotRetryableExceptions(IllegalArgumentException.class);  // bad data: straight to DLT
        return handler;
    }
}

@Component
@Slf4j
class OrderDltListener {
    @KafkaListener(topics = "order-events.DLT", groupId = "notification-dlt")
    void onDlt(OrderCreatedEvent e,
               @Header(KafkaHeaders.DLT_EXCEPTION_MESSAGE) String error,
               @Header(KafkaHeaders.DLT_ORIGINAL_OFFSET) long originalOffset) {
        log.error("order {} failed for good (offset {}): {}", e.orderId(), originalOffset, error);
        // save to failed_events table + alert; replay after the fix
    }
}`,
        ct: "KafkaErrorConfig.java + DLT listener",
        pts: [
          "Deserialization errors (`ErrorHandlingDeserializer` se) by default not-retryable hain: seedha DLT.",
          "Retries ka total time `max.poll.interval.ms` (5 min) se kam rakho, warna rebalance.",
        ] }),
      S({ q: "Step 8: run karke check karo", star: true,
        code: j`# 1. start Kafka, then both apps
docker compose up -d
./mvnw spring-boot:run                 # order-service on :8080 (and notification-service on :8081)

# 2. create an order
curl -X POST localhost:8080/api/orders -H "Content-Type: application/json" \
     -d '{"customerId": 7, "amount": 499}'
# {"orderId":"o-1f3c..."}

# 3. order-service log
#   order o-1f3c... -> order-events-2 @offset 0
# 4. notification-service log
#   got order o-1f3c... from partition 2 offset 0

# 5. see the raw message and the consumer group
docker exec -it <kafka-container> /opt/kafka/bin/kafka-console-consumer.sh \
    --bootstrap-server localhost:9092 --topic order-events --from-beginning --property print.key=true
docker exec -it <kafka-container> /opt/kafka/bin/kafka-consumer-groups.sh \
    --bootstrap-server localhost:9092 --describe --group notification-service
# GROUP                 TOPIC         PARTITION  CURRENT-OFFSET  LOG-END-OFFSET  LAG
# notification-service  order-events  2          1               1               0`,
        ct: "Run and verify",
        pts: [
          "Kafka UI (`localhost:8090`) mein topic ke messages, partitions aur consumer group ka lag dikhta hai.",
          "Failure test: EmailService mein exception daalo → logs mein 3 retries → message `order-events.DLT` mein.",
          "Integration test: `@EmbeddedKafka` ya Testcontainers (error handling section).",
        ] }),
    ],
    end: [
      { t: "sub", x: "Interview-ready answer: \"How did you integrate Kafka with Spring Boot?\"" },
      { t: "ol", items: [
        "**Dependency:** `spring-kafka` add kiya; Spring Boot auto-configuration `application.yml` se ProducerFactory, KafkaTemplate, ConsumerFactory aur listener container factory bana deta hai.",
        "**Config:** bootstrap servers env variable se; producer pe JsonSerializer, `acks=all`, idempotence, thoda `linger.ms`; consumer pe group id, `ErrorHandlingDeserializer` + JsonDeserializer, trusted packages, `auto-offset-reset=earliest`, cooperative sticky assignor.",
        "**Topics:** `NewTopic` beans (local) ya platform team / Terraform (prod); partitions expected consumers ke hisaab se, DLT bhi same partitions.",
        "**Producer:** service DB mein save karke `KafkaTemplate.send(topic, key, event)`; key = business id (orderId) taaki ordering bani rahe; `whenComplete` mein failure log + alert; critical events ke liye outbox.",
        "**Consumer:** `@KafkaListener` with concurrency (partitions tak), AckMode RECORD, aur idempotent processing (`eventId` ko processed_events table mein).",
        "**Errors:** `DefaultErrorHandler` with exponential backoff aur `DeadLetterPublishingRecoverer`; bad data not-retryable; DLT listener alert karta hai aur fix ke baad replay.",
        "**Testing aur monitoring:** `@EmbeddedKafka` / Testcontainers integration tests; production mein consumer lag aur DLT count pe alerts.",
      ] },
      { t: "remember", x: "Interview mein bolo: \"spring-kafka add karke yml mein producer aur consumer config kiya: JSON serializers, acks all, idempotence, ErrorHandlingDeserializer. Producer side service order save karke KafkaTemplate se orderId key ke saath event bhejti hai aur callback mein failure handle karti hai. Consumer side @KafkaListener concurrency 3 ke saath, eventId se idempotent processing, aur DefaultErrorHandler se exponential backoff retry phir DLT. Tests @EmbeddedKafka se, aur production mein lag aur DLT pe monitoring.\"" },
    ],
  },
];
