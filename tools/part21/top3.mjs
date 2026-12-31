// Part 21: Interview Q&A. Cards: most-asked questions: microservices, production, DSA. Q(id): topic.question, as in questions.json.
import * as D from "./diagrams.mjs";
import { L, Q, F, j } from "./lang.mjs";

export const cards = [
      Q("10.1", {
        a: L("**Idempotent** = same request 1 baar bhejo ya 5 baar, asar ek hi baar. Lift ka button: 5 baar dabao, lift ek hi aati hai. Duplicate aata kahan se hai? User double click, client timeout ke baad retry, gateway ka webhook dobara, Kafka redelivery.",
          "**Idempotent** = send the same request once or 5 times, the effect happens once. Like a lift button: press it 5 times, one lift comes. Where do duplicates come from? A double click, a client retry after a timeout, a repeated gateway webhook, Kafka redelivery."),
        fig: D.idempotency,
        how: [
          L("Client har **payment attempt** ke liye ek UUID banata hai aur `Idempotency-Key` header mein bhejta hai. Retry mein **wahi key**.", "The client creates a UUID for each **payment attempt** and sends it in the `Idempotency-Key` header. A retry uses **the same key**."),
          L("Server pehle key ko **UNIQUE constraint** wali table mein insert karta hai, status `PROCESSING`. Do request ek saath aayein to DB ek ko hi jeetne deta hai.", "The server first inserts the key into a table with a **UNIQUE constraint**, status `PROCESSING`. If two requests come together, the DB lets only one win."),
          L("Jeetne wala gateway ko call karta hai, **gateway ko bhi wahi key** bhejta hai.", "The winner calls the gateway, **passing the same key** to it."),
          L("Response key ke saath save, status `DONE`.", "The response is saved with the key, status `DONE`."),
          L("Duplicate aaya: `DONE` hai to purana response, `PROCESSING` hai to `409`, same key par body alag to `422`.", "A duplicate arrives: `DONE` returns the saved response, `PROCESSING` returns `409`, the same key with a different body returns `422`."),
        ],
        run: j`import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

class PaymentApi {
    private final Map<String, CompletableFuture<String>> keys = new ConcurrentHashMap<>();  // = table with a UNIQUE key
    final AtomicInteger charges = new AtomicInteger();

    String pay(String key, int amount) {
        CompletableFuture<String> mine = new CompletableFuture<>();
        CompletableFuture<String> old = keys.putIfAbsent(key, mine);   // atomic, like INSERT
        if (old != null) return old.join();                            // duplicate: same response
        String txn = "txn-" + charges.incrementAndGet() + " for Rs " + amount;   // real charge
        mine.complete(txn);
        return txn;
    }
}
PaymentApi api = new PaymentApi();
System.out.println("first call: " + api.pay("abc", 500));
System.out.println("retry:      " + api.pay("abc", 500));

ExecutorService pool = Executors.newFixedThreadPool(8);
pool.invokeAll(Collections.nCopies(20, () -> api.pay("xyz", 900)));    // 20 clicks at the same time
pool.shutdown();
System.out.println("money charged " + api.charges + " times for 22 requests");`,
        rt: "22 requests, 2 payments, 2 charges",
        codes: [
          { t: "Table + Spring Boot code", x: j`CREATE TABLE idempotency_keys (
    idem_key     VARCHAR(64) PRIMARY KEY,      -- the constraint does the real work
    request_hash VARCHAR(64) NOT NULL,
    status       VARCHAR(20) NOT NULL,         -- PROCESSING, DONE
    response     TEXT,
    created_at   TIMESTAMP   NOT NULL          -- delete after 24 to 48 hours
);

@PostMapping("/payments")
public ResponseEntity<PaymentDto> pay(@RequestHeader("Idempotency-Key") String key,
                                      @Valid @RequestBody PayRequest req) {
    String hash = Hashes.sha256(req);
    if (!keys.tryStart(key, hash)) {                     // INSERT ... ON CONFLICT DO NOTHING: 0 rows = duplicate
        IdemRecord old = keys.get(key);
        if (!old.requestHash().equals(hash)) return ResponseEntity.unprocessableEntity().build();
        if (old.isProcessing())              return ResponseEntity.status(HttpStatus.CONFLICT).build();
        return ResponseEntity.ok(old.responseAs(PaymentDto.class));
    }
    PaymentDto dto = paymentService.charge(key, req);    // the gateway gets the same key
    keys.finish(key, dto);
    return ResponseEntity.ok(dto);
}` },
        ],
        after: F(
          ["**Pehle SELECT karke check karein, phir INSERT?** Race condition: do requests dono SELECT mein 'nahi mila' dekhengi. Seedha INSERT karo, constraint ko decide karne do.", "**What about SELECT first, then INSERT?** A race condition: two requests can both see 'not found'. Insert directly and let the constraint decide."],
          ["**Gateway call ke baad server crash?** Key `PROCESSING` pe atki rahegi. Reconciliation job gateway se status pooch ke use poora karta hai.", "**The server crashes after the gateway call?** The key stays in `PROCESSING`. A reconciliation job asks the gateway for the status and completes it."],
          ["**Kaunse HTTP methods idempotent hain?** GET, PUT, DELETE. **POST nahi**, isliye key chahiye.", "**Which HTTP methods are idempotent?** GET, PUT, DELETE. **POST is not**, so it needs the key."],
          ["**Doosri services mein?** Event mein `paymentId` bhejo; har consumer apni table mein unique key rakhe. Business rule bhi: `UNIQUE(order_id)` on payments.", "**In other services?** Send the `paymentId` in the event; each consumer keeps a unique key in its own table. Add a business rule too: `UNIQUE(order_id)` on payments."],
        ),
        bad: [
          L("Sirf button disable karna. UI madad karta hai, guarantee nahi deta.", "Only disabling the button. The UI helps, but it guarantees nothing."),
          L("Har retry pe **nayi** key banana: tab key ka koi matlab nahi.", "Creating a **new** key for each retry: then the key is useless."),
        ],
        say: L("'Client har payment attempt ke liye idempotency key bhejta hai aur retry mein wahi key. Server us key ko unique constraint wali table mein insert karta hai, isliye concurrent duplicates mein ek hi jeetta hai. Processed key pe saved response return hota hai, dobara charge nahi. Gateway ko bhi wahi key jaati hai. Kafka consumers event id se dedupe karte hain, aur atki hui payments ke liye reconciliation job hai.'",
          "'The client sends an idempotency key for each payment attempt and reuses it on a retry. The server inserts that key into a table with a unique constraint, so only one of several concurrent duplicates wins. For a processed key the saved response is returned, with no second charge. The gateway gets the same key. Kafka consumers dedupe by event id, and a reconciliation job handles stuck payments.'") }),

      Q("10.2", {
        a: L("**Slow service, dead service se zyada khatarnak hai.** Payment 30 second le raha hai to Order ke saare threads uske wait mein atak jaate hain, phir Order bhi down, phir Gateway. Yahi **cascading failure** hai. Goal: jaldi fail karo, failure ko ek jagah rok do.",
          "**A slow service is more dangerous than a dead one.** If Payment takes 30 seconds, all threads of Order get stuck waiting, then Order goes down too, then the Gateway. This is a **cascading failure**. The goal: fail fast, and keep the failure in one place."),
        fig: D.circuit,
        table: [
          ["Tool", "What it does", "Rule"],
          ["Timeout", "Stops waiting", "Always set it: connect 1 s, read 2 to 3 s"],
          ["Retry", "Tries again after a temporary error", "2 or 3 times, backoff + jitter, only idempotent calls"],
          ["Circuit breaker", "Stops calling a failing service", "Open at 50% failures, test again after 30 s"],
          ["Bulkhead", "Limits the calls to one service", "Payment can use 20 threads at most, not all 200"],
          ["Fallback", "Gives a degraded answer", "Cached data, default value, 'try later'"],
          ["Queue", "Does the work later", "Email, invoice, notifications"],
        ],
        run: j`import java.util.function.*;

class CircuitBreaker {
    enum State { CLOSED, OPEN, HALF_OPEN }
    State state = State.CLOSED;
    int failures = 0, openedAt = 0;

    <T> T call(int now, Supplier<T> remote, Supplier<T> fallback) {
        if (state == State.OPEN) {
            if (now - openedAt < 5) return fallback.get();      // fail fast, no network call
            state = State.HALF_OPEN;                            // allow one trial call
        }
        try {
            T r = remote.get();
            state = State.CLOSED; failures = 0;
            return r;
        } catch (RuntimeException e) {
            if (++failures >= 3 || state == State.HALF_OPEN) { state = State.OPEN; openedAt = now; }
            return fallback.get();
        }
    }
}
CircuitBreaker cb = new CircuitBreaker();
int[] remoteCalls = {0};
for (int second = 1; second <= 10; second++) {
    boolean down = second <= 6;                                 // the service recovers at second 7
    String answer = cb.call(second,
        () -> { remoteCalls[0]++; if (down) throw new RuntimeException("timeout"); return "live rating 4.6"; },
        () -> "cached rating 4.5");
    System.out.println("t=" + second + "  " + answer + "  [" + cb.state + "]");
}
System.out.println("10 requests, only " + remoteCalls[0] + " remote calls");`,
        rt: "A mini circuit breaker: watch the states change",
        codes: [
          { t: "Resilience4j in Spring Boot", x: j`@Service
@RequiredArgsConstructor
public class RatingClient {
    private final RestClient ratingRest;             // built with connect and read timeouts

    // Retry wraps the circuit breaker. The fallback sits on the outer one,
    // otherwise it hides the exception and nothing is ever retried.
    @Retry(name = "rating", fallbackMethod = "cached")
    @CircuitBreaker(name = "rating")
    @Bulkhead(name = "rating")
    public Rating get(Long productId) {
        return ratingRest.get().uri("/ratings/{id}", productId).retrieve().body(Rating.class);
    }

    Rating cached(Long productId, Throwable t) {     // same arguments + the exception
        return Rating.unknown(productId);            // the page still opens
    }
}

# application.yml
resilience4j:
  circuitbreaker.instances.rating:
    slidingWindowSize: 20
    failureRateThreshold: 50
    slowCallDurationThreshold: 2s          # slow calls count too
    slowCallRateThreshold: 50
    waitDurationInOpenState: 30s
    permittedNumberOfCallsInHalfOpenState: 3
  retry.instances.rating:
    maxAttempts: 3
    waitDuration: 200ms
    enableExponentialBackoff: true
    enableRandomizedWait: true             # jitter
  bulkhead.instances.rating:
    maxConcurrentCalls: 20` },
        ],
        after: F(
          ["**Retry kab nahi?** 4xx errors pe nahi (request hi galat hai), aur bina idempotency key wale payment POST pe nahi.", "**When not to retry?** Not on 4xx errors (the request itself is wrong), and not on a payment POST without an idempotency key."],
          ["**Retry storm kya hai?** Service pehle se overload hai aur sab clients 3x retry bhej dete hain. Isliye backoff + jitter + circuit breaker.", "**What is a retry storm?** The service is already overloaded and all clients send 3x retries. That is why you need backoff + jitter + a circuit breaker."],
          ["**Payment ka fallback kya?** 'Success' kabhi nahi. Status `PENDING` rakho, user ko batao, aur baad mein confirm karo.", "**What is the fallback for a payment?** Never 'success'. Keep the status `PENDING`, tell the user, and confirm it later."],
          ["**Kubernetes mein?** Readiness probe unhealthy pod ko traffic se hatata hai. Liveness mein DB check mat rakho, warna sab pods restart honge.", "**In Kubernetes?** The readiness probe takes an unhealthy pod out of traffic. Do not check the DB in the liveness probe, or all pods will restart."],
        ),
        bad: [
          L("Timeout set na karna: kai HTTP clients ka default bahut lamba ya infinite hota hai.", "Not setting a timeout: many HTTP clients have a very long or infinite default."),
          L("Fallback mein galat data dena (balance 0 dikhana). 'Abhi available nahi' bolna behtar hai.", "Returning wrong data in a fallback (showing a balance of 0). It is better to say 'not available right now'."),
        ],
        say: L("'Har remote call pe timeout, taaki threads na atkein. Temporary errors pe 2-3 retry with exponential backoff aur jitter, sirf idempotent calls pe. Resilience4j circuit breaker: failure rate 50% ke upar to open, calls fail fast aur fallback, phir half-open mein test. Bulkhead se ek slow service saare threads nahi kha sakti. Jo kaam turant zaroori nahi, woh Kafka pe async.'",
          "'Every remote call has a timeout, so threads do not get stuck. For temporary errors, 2 or 3 retries with exponential backoff and jitter, only on idempotent calls. A Resilience4j circuit breaker opens above a 50% failure rate, so calls fail fast with a fallback, and then it tests in half-open. A bulkhead stops one slow service from using all threads. Work that is not needed at once goes async through Kafka.'") }),

      Q("13.1", {
        a: L("Kafka default **at-least-once** hai: message kabhi khota nahi, par **do baar aa sakta hai**. Consumer ne kaam kiya, offset commit se pehle crash hua, ya rebalance hua: message dobara aayega. Isliye duplicate ko rokna nahi, **ignore** karna hai.",
          "Kafka is usually used as **at-least-once**: a message is not lost, but it **can come twice**. The consumer does the work and crashes before the offset commit, or a rebalance happens: the message comes again. So you do not prevent the duplicate, you **ignore** it."),
        fig: D.kafkaDup,
        how: [
          L("Producer har event mein unique `eventId` daale (business id, ya outbox row ki id).", "The producer puts a unique `eventId` in each event (a business id, or the id of the outbox row)."),
          L("Consumer **ek hi DB transaction** mein `eventId` ko `processed_events` mein insert kare aur business update kare.", "In **one DB transaction** the consumer inserts the `eventId` into `processed_events` and does the business update."),
          L("Insert mein duplicate mila: kaam skip. Offset transaction ke **baad** commit hota hai.", "If the insert finds a duplicate: skip the work. The offset is committed **after** the transaction."),
        ],
        run: j`record Event(String id, String account, int amount) { }

class Consumer {
    final Set<String> processed = new HashSet<>();              // = processed_events table
    final Map<String, Integer> balance = new TreeMap<>();

    void handle(Event e) {                                      // = one DB transaction
        if (!processed.add(e.id())) {                           // = INSERT hits the primary key
            System.out.println("  " + e.id() + " duplicate, skipped");
            return;
        }
        balance.merge(e.account(), e.amount(), Integer::sum);
        System.out.println("  " + e.id() + " processed");
    }
}
List<Event> topic = List.of(new Event("e-101", "asha", 500), new Event("e-102", "ravi", 200), new Event("e-103", "asha", 100));
Consumer c = new Consumer();

System.out.println("run 1: crash after e-102, offset 1 was the last commit");
c.handle(topic.get(0));
int committed = 1;
c.handle(topic.get(1));                                         // done, but the offset is not committed

System.out.println("run 2: restart from offset " + committed);
for (int i = committed; i < topic.size(); i++) c.handle(topic.get(i));
System.out.println(c.balance);`,
        rt: "Crash, redelivery, and the correct balance",
        codes: [
          { t: "Spring Boot: idempotent @KafkaListener", x: j`CREATE TABLE processed_events (
    event_id     VARCHAR(64) PRIMARY KEY,
    processed_at TIMESTAMP NOT NULL DEFAULT now()
);

public interface ProcessedEventRepository extends JpaRepository<ProcessedEvent, String> {
    @Modifying
    @Query(value = "insert into processed_events(event_id) values (:id) on conflict do nothing", nativeQuery = true)
    int insertIfNew(@Param("id") String id);              // 1 = new, 0 = duplicate
}

@Service
@RequiredArgsConstructor
public class PaymentEventHandler {
    private final ProcessedEventRepository processed;
    private final OrderRepository orders;

    @Transactional                                        // both writes commit or roll back together
    public void handle(PaymentDone e) {
        if (processed.insertIfNew(e.eventId()) == 0) return;
        orders.markPaid(e.orderId());
    }
}

@Component
@RequiredArgsConstructor
public class PaymentListener {
    private final PaymentEventHandler handler;

    @KafkaListener(topics = "payments", groupId = "order-service")
    public void on(PaymentDone e) { handler.handle(e); }  // the offset is committed after this returns
}` },
        ],
        after: F(
          ["**`enable.idempotence=true` se kaam nahi hoga?** Woh **producer** ke retry se bane duplicates rokta hai. Consumer ka redelivery phir bhi hoga.", "**Is `enable.idempotence=true` not enough?** It stops duplicates caused by **producer** retries. Consumer redelivery still happens."],
          ["**Kafka exactly-once?** Kafka se Kafka (read-process-write) ke liye transactions hain. Bahar ka DB ya API us transaction mein nahi aata, isliye idempotent consumer chahiye.", "**Kafka exactly-once?** Transactions cover Kafka to Kafka (read-process-write). An outside DB or API is not part of them, so you need an idempotent consumer."],
          ["**Table ke bina?** Operation khud idempotent ho: `status = 'PAID'` set karna, ya upsert. `balance + 500` idempotent nahi hai.", "**Without a table?** Make the operation itself idempotent: set `status = 'PAID'`, or an upsert. `balance + 500` is not idempotent."],
          ["**Redis `SETNX` se dedupe?** Fast hai, par Redis aur DB ek transaction mein nahi: crash hua to message skip ho sakta hai. Payment ke liye DB table.", "**Dedupe with Redis `SETNX`?** It is fast, but Redis and the DB are not in one transaction: after a crash a message may be skipped. For payments use the DB table."],
        ),
        bad: [L("Pehle `eventId` alag transaction mein save, phir kaam: beech mein crash hua to message **hamesha ke liye skip**.", "Saving the `eventId` in a separate transaction before the work: a crash in between means the message is **skipped forever**.")],
        say: L("'Kafka at-least-once hai, isliye duplicate aana normal hai, consumer idempotent hona chahiye. Har event mein unique event id hoti hai. Consumer ek hi DB transaction mein processed_events mein id insert karta hai aur business update karta hai. Id pehle se hai to skip. Offset DB commit ke baad. Producer pe enable.idempotence rakhta hoon, par woh sirf producer retries cover karta hai.'",
          "'Kafka delivers at least once, so duplicates are normal and the consumer must be idempotent. Every event has a unique event id. In one DB transaction the consumer inserts the id into processed_events and does the business update. If the id already exists, it skips. The offset is committed after the DB commit. I keep enable.idempotence on in the producer, but that covers only producer retries.'") }),

      Q("10.3", {
        a: L("Do tareeke hain. **Synchronous:** phone call, saamne wale ka jawab chahiye. **Asynchronous:** WhatsApp message, bhej do, woh jab free ho dekh lega.",
          "There are two ways. **Synchronous:** a phone call, you need the other side to answer. **Asynchronous:** a WhatsApp message, you send it and they read it when they are free."),
        fig: D.comms,
        table: [
          ["Option", "Style", "Use it when"],
          ["RestTemplate", "Blocking, old", "Existing code; use RestClient in new code"],
          ["RestClient (Spring 6.1+)", "Blocking, fluent", "Default for normal Spring MVC services"],
          ["OpenFeign", "Blocking, an interface only", "Many internal REST calls, little boilerplate"],
          ["WebClient", "Non-blocking, reactive", "WebFlux, streaming, many parallel calls"],
          ["gRPC", "Binary, HTTP/2, strict contract", "Fast internal calls, high volume"],
          ["Kafka / RabbitMQ", "Asynchronous events", "Notifications, several consumers, load spikes"],
        ],
        codes: [
          { t: "The same call in 3 ways + an event", x: j`// 1. OpenFeign: declare an interface, Spring writes the client
@FeignClient(name = "inventory-service", fallback = InventoryFallback.class)
public interface InventoryClient {
    @GetMapping("/stock/{sku}")
    StockDto getStock(@PathVariable("sku") String sku);
}

// 2. RestClient: blocking, no extra dependency
StockDto s = restClient.get().uri("/stock/{sku}", sku)
    .retrieve()
    .onStatus(HttpStatusCode::is4xxClientError, (req, res) -> { throw new SkuNotFoundException(sku); })
    .body(StockDto.class);

// 3. WebClient: non-blocking, two calls in parallel
Mono<StockDto> stock = webClient.get().uri("/stock/{sku}", sku).retrieve().bodyToMono(StockDto.class);
Mono<PriceDto> price = webClient.get().uri("/price/{sku}", sku).retrieve().bodyToMono(PriceDto.class);
Mono<ProductView> view = Mono.zip(stock, price, ProductView::new).timeout(Duration.ofSeconds(2));

// 4. Messaging: say that it happened, do not wait
kafkaTemplate.send("orders", order.id().toString(), new OrderPlaced(order.id(), order.total()));` },
        ],
        after: F(
          ["**Service ka address kaise milta hai?** Service discovery: Eureka, ya Kubernetes ka Service DNS. URL hardcode nahi.", "**How do you find the address of a service?** Service discovery: Eureka, or the Service DNS in Kubernetes. No hardcoded URLs."],
          ["**Auth token aage kaise bhejein?** Feign `RequestInterceptor` ya WebClient filter `Authorization` aur trace id header copy karta hai.", "**How do you pass the auth token on?** A Feign `RequestInterceptor` or a WebClient filter copies the `Authorization` and trace id headers."],
          ["**Sync chain A → B → C → D mein problem?** Latency judti hai aur availability girti hai: 4 services 99.9% wali = lagbhag 99.6%.", "**What is wrong with a sync chain A → B → C → D?** Latency adds up and availability drops: 4 services at 99.9% each = about 99.6%."],
          ["**DB save aur Kafka send dono kaise pakke?** Transactional **outbox**: event ko usi DB transaction mein table mein likho, alag process Kafka pe bheje.", "**How do you make sure of both the DB save and the Kafka send?** A transactional **outbox**: write the event to a table in the same DB transaction, and a separate process sends it to Kafka."],
        ),
        bad: [
          L("Ek service se doosri service ka **database seedha padhna**: dono tightly coupled ho jaati hain.", "Reading another service's **database directly**: the two become tightly coupled."),
          L("Feign / RestClient bina timeout ke use karna.", "Using Feign / RestClient without setting timeouts."),
        ],
        say: L("'Turant jawab chahiye to synchronous: REST with OpenFeign ya RestClient, reactive app mein WebClient, high volume internal calls mein gRPC. Baaki logon ko sirf batana hai to Kafka pe event, jisse services loosely coupled rehti hain. Jaise order place karte waqt stock check sync, par email aur invoice async. Sync calls pe timeout, retry aur circuit breaker hamesha.'",
          "'If I need the answer now, synchronous: REST with OpenFeign or RestClient, WebClient in a reactive app, gRPC for high-volume internal calls. If others only need to know, an event on Kafka, which keeps services loosely coupled. For example, when placing an order the stock check is sync, but email and invoice are async. Sync calls always have a timeout, retries and a circuit breaker.'") }),

      Q("10.4", {
        a: L("Har service ka apna database hai, isliye ek `@Transactional` sabko cover nahi kar sakta. **2PC:** ek coordinator sabse poochta hai 'ready?', phir sab ek saath commit, tab tak **locks pakde rehte hain**. **Saga:** har service apna local transaction commit karti hai; aage fail hua to pichle steps ka **ulta kaam** (compensation).",
          "Each service has its own database, so one `@Transactional` cannot cover them all. **2PC:** a coordinator asks everyone 'ready?', then all commit together, and **locks are held** until then. **Saga:** each service commits its own local transaction; if a later step fails, the earlier steps are undone with an **opposite action** (compensation)."),
        fig: D.saga,
        table: [
          ["Point", "2PC", "Saga"],
          ["Consistency", "Strong, all or nothing", "Eventual"],
          ["Locks", "Held until everyone commits", "Only for each local transaction"],
          ["Coordinator crash", "Participants stay blocked", "The saga continues from its saved state"],
          ["Scale", "Poor, all must be available", "Good"],
          ["Undo", "Database rollback", "Compensation code that you write"],
          ["Use it for", "Few databases that support XA, short work", "Most microservices"],
        ],
        note: [
          L("**Choreography:** services events pe react karti hain, koi boss nahi. 2-3 steps ke liye simple, zyada steps mein flow samajhna mushkil.", "**Choreography:** services react to events, there is no boss. Simple for 2 or 3 steps, hard to follow with more."),
          L("**Orchestration:** ek orchestrator har step ko command deta hai aur state save karta hai. Flow ek jagah dikhta hai; complex flows ke liye (Camunda, Temporal, ya apni state table).", "**Orchestration:** one orchestrator commands each step and saves the state. The flow is visible in one place; for complex flows (Camunda, Temporal, or your own state table)."),
        ],
        run: j`record Step(String name, Runnable action, Runnable undo) { }

class SagaOrchestrator {
    boolean run(List<Step> steps) {
        Deque<Step> done = new ArrayDeque<>();
        for (Step s : steps) {
            try {
                s.action().run();
                System.out.println("  ok    " + s.name());
                done.push(s);                               // remember it for compensation
            } catch (RuntimeException e) {
                System.out.println("  FAIL  " + s.name() + ": " + e.getMessage());
                while (!done.isEmpty()) done.pop().undo().run();   // reverse order
                return false;
            }
        }
        return true;
    }
}
int[] stock = {1};
Runnable reserve = () -> { if (stock[0] == 0) throw new RuntimeException("out of stock"); stock[0]--; };
List<Step> placeOrder = List.of(
    new Step("create order",  () -> { }, () -> System.out.println("  undo  cancel order")),
    new Step("take payment",  () -> { }, () -> System.out.println("  undo  refund payment")),
    new Step("reserve stock", reserve,   () -> stock[0]++));

SagaOrchestrator saga = new SagaOrchestrator();
System.out.println("Order 1:");
System.out.println("  confirmed = " + saga.run(placeOrder));
System.out.println("Order 2:");
System.out.println("  confirmed = " + saga.run(placeOrder));`,
        rt: "An orchestrated saga: the second order is compensated",
        after: F(
          ["**Compensation bhi fail ho gaya?** Retry karte raho (isliye idempotent ho), phir bhi na ho to alert aur manual queue.", "**What if the compensation fails too?** Keep retrying (so it must be idempotent), and if it still fails, an alert and a manual queue."],
          ["**Beech ki state user ko dikhegi?** Haan, saga mein isolation nahi hota. `PENDING` status rakho, jab tak sab confirm na ho.", "**Can users see the in-between state?** Yes, a saga has no isolation. Keep the status `PENDING` until everything is confirmed."],
          ["**DB commit hua par event nahi gaya?** **Outbox pattern**: event usi local transaction mein save hota hai.", "**The DB committed but the event was not sent?** The **outbox pattern**: the event is saved in the same local transaction."],
          ["**Step ka order kaise?** Jo undo nahi ho sakta (email, shipping) use **sabse last** mein rakho.", "**How do you order the steps?** Put what cannot be undone (email, shipping) **last**."],
        ),
        bad: [L("Compensation ko 'rollback' bolna. Payment commit ho chuka hai; refund ek **naya transaction** hai.", "Calling compensation a 'rollback'. The payment is already committed; the refund is a **new transaction**.")],
        say: L("'Microservices mein main Saga use karta hoon, 2PC nahi, kyunki 2PC locks pakad ke rakhta hai aur coordinator pe block hota hai. Saga mein har service local transaction commit karti hai aur event bhejti hai; fail hone pe reverse order mein compensation, jaise refund aur order cancel. Simple flow mein choreography, complex mein orchestration. Events outbox se jaate hain aur har step idempotent hota hai.'",
          "'In microservices I use a Saga, not 2PC, because 2PC holds locks and blocks on the coordinator. In a saga each service commits a local transaction and sends an event; on failure, compensation runs in reverse order, such as a refund and an order cancel. Choreography for simple flows, orchestration for complex ones. Events go through an outbox, and every step is idempotent.'") }),
      Q("14.1", {
        a: L("Doctor bina test ke dawai nahi deta. Pehle **time kahan ja raha hai** woh dhundho (DB, code, JVM, network), phir sabse bade hisse ko fix karo.",
          "A doctor does not give medicine without a test. First find **where the time goes** (DB, code, JVM, network), then fix the biggest part."),
        fig: D.slowApi,
        how: [
          L("**Scope:** ek API ya sab? Kab se? p95 / p99 kitna? Kya us waqt **deploy, config change ya traffic spike** hua? Deploy ke turant baad hai to pehle rollback.", "**Scope:** one API or all? Since when? What are p95 / p99? Was there a **deploy, config change or traffic spike** at that time? If it began right after a deploy, roll back first."),
          L("**Trace:** ek slow request ka distributed trace kholo (Zipkin, Tempo, Datadog). Sabse lamba span batata hai DB hai ya downstream service.", "**Trace:** open the distributed trace of one slow request (Zipkin, Tempo, Datadog). The longest span shows whether it is the DB or a downstream service."),
          L("**DB:** `EXPLAIN ANALYZE`, N+1, lock wait. HikariCP mein `pending` > 0 matlab connection pool khatam.", "**DB:** `EXPLAIN ANALYZE`, N+1, lock waits. `pending` > 0 in HikariCP means the connection pool is used up."),
          L("**JVM:** GC pauses (GC log), heap. 5 second ke gap pe **3 thread dumps**: same line pe atke threads hi culprit hain.", "**JVM:** GC pauses (GC log), heap. Take **3 thread dumps** 5 seconds apart: threads stuck on the same line are the culprit."),
          L("**Code:** CPU high hai to profiler (JFR, async-profiler). Sequential calls, loop mein DB call, bada JSON.", "**Code:** if CPU is high, use a profiler (JFR, async-profiler). Look for sequential calls, a DB call in a loop, a large JSON."),
          L("**Network:** downstream slow, timeout missing, connection pool chhota.", "**Network:** a slow downstream service, a missing timeout, a small connection pool."),
          L("**Fix aur verify:** load test, p95 pehle aur baad mein, aur alert lagao.", "**Fix and verify:** a load test, p95 before and after, and add an alert."),
        ],
        table: [
          ["What you see", "Likely cause", "Fix"],
          ["CPU low, API slow", "Waiting: DB, HTTP, locks", "Trace, thread dump"],
          ["CPU 100%", "Heavy loop, regex, GC", "Profiler, GC log"],
          ["Slow only under load", "Pool or threads used up", "Faster queries first, then the pool size"],
          ["Slower every day, restart helps", "Memory leak", "Heap dump, Eclipse MAT"],
          ["Slow for some users only", "Large data, missing index", "Pagination, index"],
          ["Slow for the first few requests", "Cold JVM, cold cache", "Warm-up, readiness probe"],
        ],
        code: j`# JVM: what is it doing right now?
jcmd <pid> Thread.print > dump1.txt                 # three times, 5 s apart
jstat -gcutil <pid> 1000                            # GC every second
jcmd <pid> JFR.start duration=60s filename=/tmp/app.jfr
jcmd <pid> GC.heap_dump /tmp/heap.hprof             # pauses the app, take the pod out of traffic first

# Where does the time go on the network?
curl -o /dev/null -s -w "dns %{time_namelookup}  connect %{time_connect}  first byte %{time_starttransfer}  total %{time_total}\n" https://api.example.com/orders/7

# PostgreSQL: the queries that take the most time
SELECT query, calls, mean_exec_time, total_exec_time
FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 10;

# application.yml: metrics and Hikari warnings
management.endpoints.web.exposure.include: health,metrics,prometheus
spring.datasource.hikari.connection-timeout: 3000          # fail after 3 s, not 30 s
spring.datasource.hikari.leak-detection-threshold: 20000`,
        ct: "Commands to know by name",
        run: j`import java.util.concurrent.*;

class Remote {
    static String call(String name, int ms) {
        try { Thread.sleep(ms); } catch (InterruptedException e) { throw new RuntimeException(e); }
        return name;
    }
}
static String bucket(long ms) { return ms < 450 ? "under 450 ms" : "more than 450 ms"; }

long t0 = System.nanoTime();                                   // before: one after another
Remote.call("user", 200); Remote.call("orders", 200); Remote.call("offers", 200);
System.out.println("sequential: " + bucket((System.nanoTime() - t0) / 1_000_000));

ExecutorService pool = Executors.newFixedThreadPool(3);
t0 = System.nanoTime();                                        // after: together
List<CompletableFuture<String>> calls = Stream.of("user", "orders", "offers")
    .map(n -> CompletableFuture.supplyAsync(() -> Remote.call(n, 200), pool)).toList();
List<String> page = calls.stream().map(CompletableFuture::join).toList();
System.out.println("parallel:   " + bucket((System.nanoTime() - t0) / 1_000_000) + " " + page);
pool.shutdown();`,
        rt: "A common code fix: 3 independent calls in parallel",
        after: [
          { t: "label", x: "Ways to speed it up" },
          { t: "ul", items: [
            L("**DB:** index, N+1 fix, pagination, sirf zaroori columns.", "**DB:** an index, fix N+1, pagination, only the needed columns."),
            L("**Cache:** baar-baar padha jaane wala, kam badalne wala data Redis / Caffeine mein, TTL ke saath.", "**Cache:** data that is read often and changes rarely in Redis / Caffeine, with a TTL."),
            L("**Parallel:** independent calls `CompletableFuture` se. **Async:** email, PDF Kafka pe.", "**Parallel:** independent calls with `CompletableFuture`. **Async:** email and PDFs through Kafka."),
            L("**Scale:** sab optimize karne ke baad instances badhao. DB bottleneck hai to zyada instances use aur slow karenge.", "**Scale:** add instances after optimising. If the DB is the bottleneck, more instances make it even slower."),
          ] },
          ...F(
            ["**Average response time theek hai par users complain kar rahe hain?** p95 / p99 dekho. Average slow requests ko chhupa deta hai.", "**The average response time is fine but users complain?** Look at p95 / p99. An average hides the slow requests."],
            ["**Connection pool 10 se 100 kar dein?** Aksar nuksaan karta hai: DB pe zyada load. Pehle query fast karo.", "**Should you raise the connection pool from 10 to 100?** It often hurts: more load on the DB. Make the query faster first."],
            ["**Memory leak kaise dhundhoge?** `-XX:+HeapDumpOnOutOfMemoryError`, phir MAT mein dominator tree: static map, ThreadLocal, bina TTL ka cache.", "**How do you find a memory leak?** `-XX:+HeapDumpOnOutOfMemoryError`, then the dominator tree in MAT: a static map, a ThreadLocal, a cache without a TTL."],
          ),
        ],
        bad: [L("Seedha solution pe koodna ('cache laga dunga', 'server badha dunga') bina measure kiye.", "Jumping to a solution ('I will add a cache', 'I will add servers') without measuring.")],
        say: L("'Pehle scope: ek endpoint ya sab, kab se, koi deploy hua kya. Phir slow request ka trace dekhta hoon ki time DB, code ya downstream mein ja raha hai. DB hai to EXPLAIN aur N+1, pool ka pending count. CPU high to profiler, CPU low to thread dump, aur GC logs. Sabse bade bottleneck ko fix karta hoon: index, cache, parallel calls ya async. Phir p95 compare karke alert lagata hoon.' (Yahan apna ek real example jodo.)",
          "'First the scope: one endpoint or all, since when, was there a deploy. Then I look at the trace of a slow request to see whether the time goes to the DB, code or a downstream service. For the DB: EXPLAIN, N+1 and the pending count of the pool. High CPU: a profiler; low CPU: a thread dump; and the GC logs. I fix the biggest bottleneck: an index, a cache, parallel calls or async work. Then I compare p95 and add an alert.' (Add one real example of yours here.)") }),

      Q("18.3", {
        a: L("Ghar mein aag lagi ho to pehle **aag bujhao**, phir pata karo kaise lagi. Production mein bhi: pehle **mitigate** (users ka nuksaan roko), phir root cause.",
          "If the house is on fire, **put the fire out** first, then find out how it started. The same in production: **mitigate** first (stop the harm to users), then find the root cause."),
        fig: D.incident,
        how: [
          L("**Detect aur impact:** kya toota, kitne users, kab se. Team ko batao, incident channel kholo, ek log lead kare.", "**Detect and assess the impact:** what broke, how many users, since when. Tell the team, open an incident channel, one person leads."),
          L("**Mitigate:** last deploy **rollback**, feature flag off, traffic shift, scale, ya circuit breaker. Root cause ka wait mat karo.", "**Mitigate:** **roll back** the last deploy, turn a feature flag off, shift traffic, scale, or open a circuit breaker. Do not wait for the root cause."),
          L("**Saboot bachao:** restart se pehle thread dump, heap dump aur logs.", "**Save the evidence:** thread dump, heap dump and logs before a restart."),
          L("**Diagnose:** metrics (kab shuru hua) → logs (kaunsa error, **trace id** se) → trace (kaunsi service). 'Kya badla?' pe dhyan do.", "**Diagnose:** metrics (when it started) → logs (which error, by **trace id**) → trace (which service). Focus on 'what changed?'."),
          L("**Fix:** staging pe reproduce, bug ke liye test likho, chhota deploy, monitor.", "**Fix:** reproduce it in staging, write a test for the bug, make a small deploy, monitor."),
          L("**RCA:** 24-48 ghante mein blameless document, **5 Whys** aur action items owner + date ke saath.", "**RCA:** a blameless document within 24 to 48 hours, with **5 Whys** and action items that have an owner and a date."),
        ],
        code: j`@Component
public class TraceIdFilter extends OncePerRequestFilter {
    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String id = Optional.ofNullable(req.getHeader("X-Trace-Id")).orElse(UUID.randomUUID().toString());
        MDC.put("traceId", id);                    // every log line of this request gets it
        res.setHeader("X-Trace-Id", id);           // the client can report it
        try { chain.doFilter(req, res); }
        finally { MDC.clear(); }                   // the thread is reused, so clean up
    }
}

# application.yml
logging.pattern.level: "%5p [%X{traceId:-}]"`,
        ct: "Trace id in every log line (Micrometer Tracing can do this for you)",
        after: [
          { t: "out", title: "Sample RCA (short format)", x: "Title:      Checkout API returned 5xx for 22 minutes\nImpact:     14:05 to 14:27, about 18% of checkouts failed\nTimeline:   14:02 deploy v2.8 | 14:05 alert | 14:12 rollback started | 14:27 normal\n\n5 Whys\n 1. Why did checkout fail?         No free DB connections (Hikari timeout)\n 2. Why were there none?           Each request held one for 6 seconds\n 3. Why 6 seconds?                 A new query did a full scan on orders\n 4. Why a full scan?               The index migration was not in the release\n 5. Why was it not caught?         Staging has 1,000 rows, production has 9 million\n\nRoot cause: a query without an index, not seen because staging data is too small\n\nActions:    add the index (Asha, today)\n            staging data of production size (Ravi, 2 weeks)\n            alert when Hikari pending > 0 for 1 minute (Neha, this week)" },
          ...F(
            ["**Rollback possible nahi hai (DB migration)?** Isliye migrations backward compatible rakho: pehle column add, code deploy, baad mein purana column hatao. Warna fix-forward.", "**What if you cannot roll back (a DB migration)?** That is why migrations should be backward compatible: add the column, deploy the code, remove the old column later. Otherwise fix forward."],
            ["**Local pe reproduce nahi hota?** Production ka data size, config, traffic aur version compare karo; logs badhao, feature flag se chhote traffic pe try karo.", "**You cannot reproduce it locally?** Compare data size, config, traffic and versions with production; add logs, try it on a little traffic with a feature flag."],
            ["**Log, metric, trace mein farak?** Metric: kuch galat hai. Trace: kahan galat hai. Log: kyun galat hai.", "**What is the difference between logs, metrics and traces?** A metric says something is wrong. A trace says where. A log says why."],
          ),
        ],
        bad: [
          L("RCA mein kisi insaan ko blame karna. System ne galti hone di, yeh likho.", "Blaming a person in the RCA. Write how the system allowed the mistake."),
          L("'Restart kiya, theek ho gaya' pe rukna. Root cause mila hi nahi.", "Stopping at 'we restarted it and it was fine'. The root cause was never found."),
        ],
        say: L("'Pehle impact dekhta hoon aur mitigate karta hoon, zyada tar last deploy ka rollback ya feature flag off. Saath mein thread dump aur logs bachata hoon. Phir metrics se time, trace id se logs aur trace se service dhundhta hoon, aur dekhta hoon kya badla tha. Fix ke saath regression test. Ant mein blameless RCA: timeline, 5 whys, aur action items owner ke saath, taaki dobara na ho.' (Apna ek real incident STAR format mein ready rakho.)",
          "'First I check the impact and mitigate, usually by rolling back the last deploy or turning a feature flag off. I also save thread dumps and logs. Then I use metrics for the time, the trace id for the logs and the trace for the service, and look at what changed. The fix comes with a regression test. At the end, a blameless RCA: a timeline, 5 whys, and action items with owners, so that it does not happen again.' (Keep one real incident of yours ready in STAR format.)") }),
      Q("15.1", {
        a: L("String mein sabse lambi **continuous** substring dhundho jisme koi character repeat na ho. `\"abcabcbb\"` → `\"abc\"` → **3**. Pattern: **sliding window**. Khidki ko right se badhao; repeat mile to left se chhota karo.",
          "Find the longest **continuous** substring in which no character repeats. `\"abcabcbb\"` → `\"abc\"` → **3**. The pattern: **sliding window**. Grow the window on the right; when a character repeats, shrink it from the left."),
        fig: D.sliding,
        how: [
          L("`last` map mein har character ki **aakhri position** rakho, aur window ka start `left = 0`.", "Keep the **last position** of each character in the map `last`, and the window start `left = 0`."),
          L("`right` ko ek-ek karke aage badhao.", "Move `right` forward one by one."),
          L("Character pehle window ke andar dikha tha (`last >= left`) to `left = last + 1`.", "If the character was already seen inside the window (`last >= left`), set `left = last + 1`."),
          L("Position update karo, aur `best = max(best, right - left + 1)`.", "Update the position, and `best = max(best, right - left + 1)`."),
        ],
        run: j`// Approach 1: brute force, O(n^2). Say it first, then improve it.
static int brute(String s) {
    int best = 0;
    for (int i = 0; i < s.length(); i++) {
        Set<Character> seen = new HashSet<>();
        for (int k = i; k < s.length() && seen.add(s.charAt(k)); k++) best = Math.max(best, k - i + 1);
    }
    return best;
}
// Approach 2: sliding window, O(n)
static int longest(String s) {
    Map<Character, Integer> last = new HashMap<>();
    int best = 0, left = 0;
    for (int right = 0; right < s.length(); right++) {
        Integer prev = last.put(s.charAt(right), right);      // put() returns the old index
        if (prev != null && prev >= left) left = prev + 1;    // jump past the old one
        best = Math.max(best, right - left + 1);
    }
    return best;
}
// Follow-up: return the substring itself
static String longestText(String s) {
    Map<Character, Integer> last = new HashMap<>();
    int best = 0, left = 0, start = 0;
    for (int right = 0; right < s.length(); right++) {
        Integer prev = last.put(s.charAt(right), right);
        if (prev != null && prev >= left) left = prev + 1;
        if (right - left + 1 > best) { best = right - left + 1; start = left; }
    }
    return s.substring(start, start + best);
}
for (String s : List.of("abcabcbb", "bbbbb", "pwwkew", "abba", ""))
    System.out.println("\"" + s + "\" -> " + longest(s) + " (brute " + brute(s) + ") \"" + longestText(s) + "\"");`,
        rt: "Brute force, sliding window, and the substring itself",
        table: [
          ["Approach", "Time", "Space"],
          ["Brute force + set", "O(n * k), at worst O(n^2)", "O(k)"],
          ["Sliding window + map", "O(n)", "O(k), k = different characters"],
        ],
        after: [
          { t: "label", x: "Dry run: \"abba\"" },
          { t: "table", rows: [
            ["right", "char", "last seen", "left", "window", "best"],
            ["0", "a", "-", "0", "a", "1"],
            ["1", "b", "-", "0", "ab", "2"],
            ["2", "b", "1", "2", "b", "2"],
            ["3", "a", "0 (before left, ignore)", "2", "ba", "2"],
          ] },
          ...F(
            ["**HashMap ki jagah?** Sirf ASCII ho to `int[128]` array: tez aur constant space.", "**Instead of a HashMap?** If the input is only ASCII, an `int[128]` array: faster, with constant space."],
            ["**At most K distinct characters?** Same window, map mein counts rakho, `map.size() > k` ho to left badhao.", "**At most K distinct characters?** The same window, keep counts in the map, and move left while `map.size() > k`."],
            ["**Substring vs subsequence?** Substring continuous hoti hai. `\"pwwkew\"` mein `\"pwke\"` subsequence hai, substring nahi.", "**Substring vs subsequence?** A substring is continuous. In `\"pwwkew\"`, `\"pwke\"` is a subsequence, not a substring."],
          ),
        ],
        bad: [
          L("`prev >= left` check bhool jaana: `\"abba\"` mein left peeche chala jaata hai aur jawab 3 aata hai (galat).", "Forgetting the `prev >= left` check: in `\"abba\"` left moves backwards and the answer becomes 3 (wrong)."),
          L("Empty string aur ek hi character wale case test na karna.", "Not testing an empty string and a string with one repeated character."),
        ],
        say: L("'Brute force mein har start se check karenge, O(n square). Better: sliding window. Main har character ka last index map mein rakhta hoon. Right badhata hoon; character window ke andar pehle aa chuka hai to left ko uske last index plus one pe le jaata hoon. Har step pe max length update. Har character ek baar process hota hai, isliye O(n) time.' (Code likhne se pehle yeh bolo, phir 'abba' pe dry run karo.)",
          "'Brute force checks from every start, O(n squared). Better: a sliding window. I keep the last index of each character in a map. I move right; if the character is already in the window, I move left to its last index plus one. At each step I update the maximum length. Each character is processed once, so it is O(n) time.' (Say this before writing the code, then do a dry run on 'abba'.)") }),
];
