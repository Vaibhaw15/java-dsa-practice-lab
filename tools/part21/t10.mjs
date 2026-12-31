// Part 21: Interview Q&A. Cards: Microservices. Q(id): topic.question, as in questions.json.
import * as D from "./diagrams.mjs";
import { L, Q, F, j } from "./lang.mjs";

export const cards = [
  Q("10.5", {
    r: ["Circuit breaker", "CLOSED, OPEN (fail fast + fallback), HALF_OPEN (test); Resilience4j"],
    a: L("Ghar ke MCB jaisa: bimaar service ko baar-baar call mat karo. Failures ek hadd se zyada → **OPEN**: call jaati hi nahi, turant fallback. Kuch der baad **HALF_OPEN**: do-chaar test calls.",
      "Like the fuse at home: do not keep calling a sick service. Too many failures → **OPEN**: no calls, an immediate fallback. After some time **HALF_OPEN**: a few test calls."),
    fig: D.circuit,
    code: j`@CircuitBreaker(name = "payment", fallbackMethod = "payLater")
public PaymentResult pay(PaymentRequest r) { return client.pay(r); }

private PaymentResult payLater(PaymentRequest r, Throwable t) {      // same parameters + the exception
    queue.add(r);
    return PaymentResult.pending();
}

resilience4j.circuitbreaker.instances.payment:
  sliding-window-size: 20
  minimum-number-of-calls: 10
  failure-rate-threshold: 50            # percent
  slow-call-duration-threshold: 2s      # slow calls count as well
  slow-call-rate-threshold: 80
  wait-duration-in-open-state: 30s
  permitted-number-of-calls-in-half-open-state: 3
  ignore-exceptions: com.shop.BadRequestException`,
    ct: "Resilience4j: code and yml",
    run: j`import java.util.function.*;

class Breaker {
    enum State { CLOSED, OPEN, HALF_OPEN }
    State state = State.CLOSED;
    int failures = 0, openedAt = 0;
    static int now = 0;                                       // a fake clock, in seconds
    <T> T call(Supplier<T> remote, T fallback) {
        if (state == State.OPEN) {
            if (now - openedAt < 30) return fallback;         // fail fast, no remote call
            state = State.HALF_OPEN;
        }
        try {
            T r = remote.get();
            state = State.CLOSED; failures = 0;
            return r;
        } catch (RuntimeException e) {
            if (++failures >= 3 || state == State.HALF_OPEN) { state = State.OPEN; openedAt = now; }
            return fallback;
        }
    }
}
Breaker b = new Breaker();
int[] calls = {0};
boolean[] up = {false};
Supplier<String> remote = () -> { calls[0]++; if (!up[0]) throw new RuntimeException("timeout"); return "paid"; };
for (int i = 1; i <= 5; i++) System.out.println(i + ": " + b.call(remote, "fallback") + ", state " + b.state + ", real calls " + calls[0]);
up[0] = true;                                                 // the service is healthy again
Breaker.now += 31;
System.out.println("after 31 s: " + b.call(remote, "fallback") + ", state " + b.state);`,
    rt: "A small circuit breaker",
    after: F(["**Retry ke saath order?** Retry bahar, breaker andar: har attempt breaker ginta hai. Resilience4j ka default yahi hai.", "**The order with retry?** Retry outside, breaker inside: each attempt is counted. This is the default of Resilience4j."],
      ["**4xx ko failure ginein?** Nahi, woh hamari galti hai: `ignore-exceptions`.", "**Should 4xx count as failures?** No, that is our mistake: `ignore-exceptions`."]),
    say: L("'Circuit breaker failure rate dekh ke calls rok deta hai taaki threads na phasein aur failure na phaile. CLOSED, OPEN, HALF_OPEN states. Resilience4j ka @CircuitBreaker use karta hoon, fallback, timeout aur retry ke saath.'", "'A circuit breaker watches the failure rate and stops calls, so threads are not stuck and the failure does not spread. The states are CLOSED, OPEN and HALF_OPEN. I use @CircuitBreaker from Resilience4j with a fallback, timeout and retry.'") }),

  Q("10.6", {
    r: ["Monolith vs microservices", "Small team: monolith; independent scaling and teams: microservices"],
    a: L("Microservices 'better' nahi, **trade-off** hain: independent deploy milta hai, badle mein network, distributed data aur ops ka kaam. Chhoti team ke liye **modular monolith** se shuru karo.", "Microservices are not 'better', they are a **trade-off**: you get independent deploys and pay with network calls, distributed data and more operations. A small team should start with a **modular monolith**."),
    fig: D.monoVsMicro,
    table: [
      ["Point", "Monolith", "Microservices"],
      ["Deploy", "Everything together", "Each service alone"],
      ["Scaling", "The whole app", "Only the busy service"],
      ["Transactions", "Easy: one DB", "Hard: Saga, outbox"],
      ["Debugging", "One log, one stack trace", "Needs distributed tracing"],
      ["Failure", "One memory leak stops everything", "Can be isolated"],
      ["Best for", "Small team, new product", "Many teams, different load per part"],
    ],
    after: F(["**Kab todna chahiye?** Jab teams ek doosre ka deploy rok rahi hon, ya ek hissa bahut zyada scale maang raha ho.", "**When should you split?** When teams block each other's deploys, or one part needs far more scale."]),
    say: L("'Monolith simple hai: ek deploy, ACID transactions, aasan debugging, chhoti team ke liye sahi. Microservices tab jab independent scaling, deployment aur team ownership chahiye, aur hum distributed complexity handle kar sakein. Main modular monolith se shuru karna prefer karta hoon.'", "'A monolith is simple: one deploy, ACID transactions, easy debugging, right for a small team. Microservices are right when we need independent scaling, deployment and team ownership and can handle the distributed complexity. I prefer to start with a modular monolith.'") }),

  Q("10.7", {
    r: ["Tracing", "One trace ID in headers and logs; Micrometer Tracing + Zipkin / Jaeger"],
    a: L("Courier ka tracking number: request gateway pe aate hi ek **trace ID** milta hai, jo har service ko header mein jaata hai aur har log line mein chhapta hai. **Span** = us safar ka ek hissa.", "Like a courier tracking number: the request gets a **trace ID** at the gateway, which goes to every service in a header and is printed in every log line. A **span** = one part of the journey."),
    fig: D.tracePic,
    table: [
      ["Tool", "Answers"],
      ["Metrics (Prometheus, Grafana)", "Is something wrong? How much?"],
      ["Traces (Zipkin, Jaeger, Tempo)", "Which service is slow?"],
      ["Logs (ELK, Loki)", "What exactly happened?"],
    ],
    code: j`<!-- Spring Boot 3 -->
<dependency><groupId>io.micrometer</groupId><artifactId>micrometer-tracing-bridge-otel</artifactId></dependency>
<dependency><groupId>io.opentelemetry</groupId><artifactId>opentelemetry-exporter-otlp</artifactId></dependency>

management.tracing.sampling.probability=0.1          # 10% in production (1.0 in dev)
logging.pattern.correlation=[%X{traceId:-},%X{spanId:-}]

@Bean
RestClient stockClient(RestClient.Builder builder) { // the injected builder adds the traceparent header
    return builder.baseUrl("http://stock").build();  // RestClient.create() would break the trace
}`,
    ct: "Micrometer Tracing",
    after: F(["**Trace ID vs correlation ID?** Trace ID tool banata hai (technical). Correlation ID business ka ho sakta hai, jaise order ID, jo kai requests mein same rahe.", "**Trace ID vs correlation ID?** The tool creates the trace ID (technical). A correlation ID can be a business one, such as an order ID, that stays the same over several requests."],
      ["**Kafka ke through?** Trace ID message headers mein jaata hai; `spring.kafka.template.observation-enabled=true`.", "**Through Kafka?** The trace ID travels in message headers; `spring.kafka.template.observation-enabled=true`."],
      ["**Naye thread mein gayab?** MDC ThreadLocal hai: context propagation / `TaskDecorator`.", "**Lost in a new thread?** MDC is a ThreadLocal: use context propagation / a `TaskDecorator`."]),
    say: L("'Micrometer Tracing har request ko trace ID deta hai jo W3C traceparent header se aage jaata hai aur logs ke MDC mein hota hai. Jaeger ya Zipkin mein spans ka timeline dikhta hai, aur usi trace ID se Kibana mein saari services ke logs milte hain.'", "'Micrometer Tracing gives each request a trace ID, which is passed on in the W3C traceparent header and is in the MDC of the logs. Jaeger or Zipkin shows the timeline of spans, and with the same trace ID I find the logs of all services in Kibana.'") }),

  Q("10.8", {
    r: ["Kafka vs REST", "Answer needed now: REST; tell others something happened: Kafka"],
    a: L("Ek sawaal poochho: **kya user ko jawab abhi chahiye?** Haan → REST. 'Bas bata do ki yeh hua' → Kafka.", "Ask one question: **does the user need the answer now?** Yes → REST. 'Just tell others that this happened' → Kafka."),
    table: [
      ["Point", "REST (sync)", "Kafka (async)"],
      ["Like", "A phone call", "A message in a group"],
      ["Receiver down", "The call fails", "The message waits"],
      ["Coupling", "Caller knows the receiver", "Producer knows only the topic"],
      ["Many receivers", "One call each", "One event, many consumer groups"],
      ["Consistency", "Immediate", "Eventual"],
      ["Example", "Check the price, card payment result", "OrderPlaced → email, invoice, analytics"],
    ],
    after: F(["**Dono saath?** Aksar haan: order save REST se, baaki sab `OrderPlaced` event se.", "**Both together?** Often: save the order with REST, everything else with an `OrderPlaced` event."],
      ["**Async ki keemat?** Duplicates, ordering, debugging mushkil; idempotent consumer chahiye.", "**The price of async?** Duplicates, ordering, harder debugging; you need idempotent consumers."]),
    say: L("'Jahan caller ko turant response chahiye wahan REST ya gRPC. Jahan event kai services ko batana ho, spike absorb karna ho ya receiver down hone pe bhi data na khona ho, wahan Kafka. Order flow mein payment sync, notification aur analytics async.'", "'Where the caller needs an immediate response, REST or gRPC. Where many services must know about an event, spikes must be absorbed or data must survive a receiver being down, Kafka. In an order flow the payment is sync, notification and analytics are async.'") }),

  Q("10.9", {
    r: ["Saga pattern", "Local transactions + compensations: payment ok, stock fails, so refund"],
    a: L("Kai services ka ek kaam, par ek DB transaction nahi ho sakta. Saga = **chhote local transactions ki line**; koi step fail ho to pichle steps ke **ulte kaam** (compensation) karo. Trip cancel karna: hotel mila nahi, to flight bhi cancel.",
      "One job over several services, but no single DB transaction. A saga = **a chain of small local transactions**; if a step fails, run the **reverse actions** (compensations) of the earlier ones. Like cancelling a trip: no hotel, so cancel the flight too."),
    fig: D.saga,
    run: j`record Step(String name, Runnable action, Runnable undo) { }
class Saga {
    static void run(List<Step> steps) {
        Deque<Step> done = new ArrayDeque<>();
        for (Step s : steps) {
            try { s.action().run(); done.push(s); System.out.println("done  " + s.name()); }
            catch (RuntimeException e) {
                System.out.println("FAIL  " + s.name() + ": " + e.getMessage());
                while (!done.isEmpty()) { Step d = done.pop(); d.undo().run(); System.out.println("undo  " + d.name()); }
                return;
            }
        }
    }
}
int[] wallet = {1000};
String[] order = {"-"};
Saga.run(List.of(
    new Step("create order", () -> order[0] = "PENDING", () -> order[0] = "CANCELLED"),
    new Step("take payment", () -> wallet[0] -= 300,     () -> wallet[0] += 300),
    new Step("reserve stock", () -> { throw new IllegalStateException("out of stock"); }, () -> { })));
System.out.println("order " + order[0] + ", wallet " + wallet[0]);`,
    rt: "Payment succeeds, stock fails",
    after: F(["**Kab nahi?** Data ek hi service / DB mein ho sakta ho to normal `@Transactional` behtar.", "**When not?** If the data can live in one service / DB, a normal `@Transactional` is better."],
      ["**Beech mein user kya dekhta hai?** `PENDING`. Saga mein isolation nahi hota, isliye intermediate status rakho.", "**What does the user see meanwhile?** `PENDING`. A saga has no isolation, so keep an intermediate status."]),
    say: L("'Saga distributed transaction ko local transactions ki series mein todta hai, aur failure pe compensating transactions chalte hain. Payment ho gaya par inventory fail: refund aur order CANCELLED. Consistency eventual hoti hai, isliye PENDING status aur idempotent steps zaroori hain.'", "'A saga breaks a distributed transaction into a series of local transactions and runs compensating transactions on failure. Payment done but inventory failed: refund and mark the order CANCELLED. Consistency is eventual, so a PENDING status and idempotent steps are needed.'") }),

  Q("10.10", {
    r: ["Choreography vs orchestration", "Events only vs a central coordinator; compensation in reverse, idempotent"],
    a: L("**Choreography:** dance group, har koi doosre ka step dekh ke apna karta hai (events). **Orchestration:** conductor sabko batata hai. Haan, saga async messaging ke saath hi sabse achha chalta hai.",
      "**Choreography:** a dance group, everyone reacts to the others (events). **Orchestration:** a conductor tells everyone what to do. And yes, a saga works best with async messaging."),
    fig: D.sagaStyles,
    table: [
      ["Point", "Choreography", "Orchestration"],
      ["Control", "Spread over the services", "One orchestrator"],
      ["Coupling", "Low", "The orchestrator knows all steps"],
      ["See the state", "Hard", "Easy: one table"],
      ["Danger", "Event chains nobody understands", "Too much logic in one place"],
      ["Tools", "Kafka", "Temporal, Camunda, or your own state table"],
    ],
    how: [
      L("Step fail hua: `StockFailed` event / reply aata hai.", "A step fails: a `StockFailed` event / reply arrives."),
      L("Pichle safal steps ke compensations **ulte order** mein: refund, phir order cancel.", "Run the compensations of the successful steps in **reverse order**: refund, then cancel the order."),
      L("Compensation bhi fail ho sakta hai: retry karo, isliye **idempotent** banao. Phir bhi na ho to DLT + manual alert.", "A compensation can fail too: retry it, so make it **idempotent**. If it still fails: DLT + a manual alert."),
      L("Jo wapas nahi ho sakta (email, courier) use **sabse aakhir mein** rakho.", "Put what cannot be undone (email, shipping) **last**."),
    ],
    after: F(["**Async mein reply na aaye?** Timeout rakho: orchestrator stuck sagas ko scan karke retry ya compensate karta hai.", "**No reply in an async saga?** Use a timeout: the orchestrator scans stuck sagas and retries or compensates."],
      ["**Event publish hona pakka kaise?** Outbox (**Q10.12**).", "**How do you make sure the event is published?** Outbox (**Q10.12**)."]),
    say: L("'Choreography mein services events pe react karti hain, simple flows ke liye. Orchestration mein central coordinator commands bhejta hai aur state rakhta hai, complex flows ke liye behtar. Fail hone pe completed steps ke compensating actions reverse order mein, sab idempotent. Kafka ke saath outbox use karta hoon.'", "'In choreography services react to events, good for simple flows. In orchestration a central coordinator sends commands and keeps the state, better for complex flows. On failure the compensating actions of the completed steps run in reverse, all idempotent. With Kafka I use an outbox.'") }),

  Q("10.11", {
    r: ["Microservices architecture", "Small services, own DB; gateway, discovery, config, messaging, observability"],
    a: L("Ek badi app ki jagah **chhoti services, har ek ek business kaam** ki malik: apna code, apna DB, apna deploy.", "Instead of one big app, **small services that each own one business capability**: own code, own DB, own deploy."),
    fig: D.microMap,
    table: [
      ["Block", "Job", "Example"],
      ["API gateway", "One entry: routing, auth, rate limit", "Spring Cloud Gateway, Kong"],
      ["Service discovery", "Find the address of a service", "Kubernetes DNS, Eureka"],
      ["Config + secrets", "Settings outside the code", "Config Server, Secrets Manager"],
      ["Communication", "Sync and async", "OpenFeign, Kafka"],
      ["Resilience", "Do not fall together", "Resilience4j"],
      ["Observability", "Logs, metrics, traces", "ELK, Prometheus, Jaeger"],
      ["Platform", "Run and deploy", "Docker, Kubernetes, CI/CD"],
    ],
    after: F(["**Service ki boundary kaise tay karein?** Business domain se (DDD bounded context), table ya layer se nahi.", "**How do you choose the boundaries?** By business domain (DDD bounded context), not by table or layer."]),
    say: L("'Application chhoti, independently deployable services mein bati hoti hai, har ek ek business capability aur apna database own karti hai. Building blocks: API gateway, service discovery, config server, REST aur Kafka communication, circuit breaker aur observability.' Phir apne project ke 3-4 services ke naam lo.", "'The application is split into small, independently deployable services, each owning one business capability and its own database. The building blocks: API gateway, service discovery, config server, REST and Kafka communication, circuit breakers and observability.' Then name 3 or 4 services of your project.") }),

  Q("10.12", {
    r: ["Transactional outbox", "Save data + event in one DB transaction; a relay publishes later"],
    a: L("Problem (**dual write**): DB mein order save, phir Kafka send se pehle crash → event khoya. Ulta karo to event gaya par order nahi. Fix: event ko bhi **usi DB transaction** mein ek table mein likh do.",
      "The problem (**dual write**): the order is saved in the DB, then a crash before the Kafka send → the event is lost. The other way round, the event is out but there is no order. The fix: write the event to a table in **the same DB transaction**."),
    fig: D.outboxPic,
    code: j`@Transactional
public Order create(CreateOrder c) {
    Order o = orders.save(new Order(c));
    outbox.save(new OutboxEvent(UUID.randomUUID(), "orders", o.getId().toString(), toJson(new OrderPlaced(o))));
    return o;                                        // both rows commit, or none
}

@Scheduled(fixedDelay = 500)
@Transactional
public void publish() {                              // SELECT ... WHERE sent = false ORDER BY id LIMIT 100 FOR UPDATE SKIP LOCKED
    for (OutboxEvent e : outbox.lockNextBatch(100)) {
        kafka.send(e.getTopic(), e.getKey(), e.getPayload()).join();
        e.setSent(true);
    }
}`,
    ct: "Write and publish",
    after: F(["**Duplicate ho sakta hai?** Haan: send ke baad, `sent=true` se pehle crash. Isliye consumer idempotent ho.", "**Can there be duplicates?** Yes: a crash after the send but before `sent=true`. So the consumer must be idempotent."],
      ["**Polling ki jagah?** Debezium DB ka log padhta hai (CDC): kam load, turant (**Q13.15**).", "**Instead of polling?** Debezium reads the DB log (CDC): less load, almost immediate (**Q13.15**)."],
      ["**Table badi ho jaayegi?** Purani sent rows roz delete karo.", "**The table grows?** Delete old sent rows every day."]),
    say: L("'DB aur Kafka mein ek saath atomic write possible nahi, isliye event ko outbox table mein business data ke saath usi transaction mein save karte hain. Poller ya Debezium use Kafka pe publish karta hai. Delivery at-least-once hoti hai, consumer idempotent hona chahiye.'", "'You cannot write to the DB and Kafka atomically, so we save the event in an outbox table in the same transaction as the business data. A poller or Debezium publishes it to Kafka. Delivery is at least once, so the consumer must be idempotent.'") }),

  Q("10.13", {
    r: ["Database per service", "Yes; share data by API or by events + a local copy, not by tables"],
    a: L("**Haan, apna DB.** Shared table = doosri team ka column rename tumhari service tod dega. Data chahiye to **poochho (API)** ya **copy rakho (events)**.", "**Yes, its own DB.** With a shared table, a column renamed by another team breaks your service. Need the data? **Ask (API)** or **keep a copy (events)**."),
    table: [
      ["Way", "Good", "Bad"],
      ["Call the owner's API", "Always fresh", "Depends on that service, slower"],
      ["Events + a local read copy", "Fast, works when the owner is down", "A little old (eventual)"],
      ["API composition in a BFF / gateway", "Good for one screen", "Joins in memory"],
      ["Shared database", "Easy at first", "Tight coupling: avoid"],
    ],
    after: F(["**Example?** Order service `CustomerUpdated` events se sirf `id, name, address` ki copy rakhti hai. Malik phir bhi customer service hai.", "**An example?** The order service keeps a copy of only `id, name, address` from `CustomerUpdated` events. The customer service is still the owner."],
      ["**Alag DB server zaroori?** Nahi, alag schema + alag user bhi chalta hai shuru mein.", "**A separate DB server?** Not needed at first, a separate schema + user also works."],
      ["**Report ke liye sab ka data?** Events se data warehouse; services ke DB pe cross-join nahi.", "**A report over all data?** Feed a data warehouse with events; no cross-joins over service databases."]),
    say: L("'Haan, database per service, taaki schema aur deploy independent rahe. Do services ko same data chahiye to ek owner hota hai; doosri API call karti hai ya events se apni read copy maintain karti hai. Table share karna distributed monolith banata hai.'", "'Yes, one database per service, so schema and deploys stay independent. If two services need the same data, one owns it; the other calls its API or maintains a read copy from events. Sharing tables creates a distributed monolith.'") }),

  Q("10.14", {
    r: ["Pod dies after the call succeeded", "Save intent first, idempotency key, then a recovery job asks the status"],
    a: L("Payment ho gaya, par hamare pod ko jawab milne se pehle woh mar gaya. Ab dobara call karein? Rule: **call se pehle likh do ki kya karne ja rahe ho**, aur retry **usi idempotency key** se karo.",
      "The payment succeeded, but our pod died before it got the answer. Call again? The rule: **write down what you are about to do before the call**, and retry with **the same idempotency key**."),
    how: [
      L("DB mein `PENDING` + unique key save karo, **commit**.", "Save `PENDING` + a unique key in the DB and **commit**."),
      L("Downstream ko usi key ke saath call karo (transaction ke bahar).", "Call the downstream service with that key (outside the transaction)."),
      L("Jawab aaya: `DONE`.", "Got the answer: set `DONE`."),
      L("Pod mara: recovery job purane `PENDING` uthata hai, **status API** se poochta hai ya same key se retry karta hai. Downstream purana result deta hai.", "The pod died: a recovery job picks old `PENDING` rows, asks the **status API** or retries with the same key. The downstream returns the earlier result."),
    ],
    run: j`class Bank {                                                    // downstream: remembers the keys
    int charged = 0;
    final Map<String, String> byKey = new HashMap<>();
    String charge(String key, int amt) { return byKey.computeIfAbsent(key, k -> { charged += amt; return "txn-" + byKey.size(); }); }
}
Bank bank = new Bank();
Map<String, String> db = new TreeMap<>();                       // our table: key -> status

String key = "order-7";
db.put(key, "PENDING");                                         // 1. intent, committed
bank.charge(key, 500);                                          // 2. it worked, but...
System.out.println("pod killed. our DB: " + db + ", bank charged " + bank.charged);

for (String k : new ArrayList<>(db.keySet()))                   // new pod: the recovery job
    if (db.get(k).equals("PENDING")) db.put(k, "DONE " + bank.charge(k, 500));
System.out.println("recovered.  our DB: " + db + ", bank charged " + bank.charged);`,
    rt: "Crash, recovery, charged only once",
    after: F(["**Downstream key support nahi karta?** Uska status / search API: 'reference order-7 ka payment hai?'. Woh bhi nahi, to reconciliation + manual check; andhe retry nahi.", "**The downstream does not support keys?** Use its status / search API: 'is there a payment with reference order-7?'. Without that, reconciliation + a manual check, never a blind retry."],
      ["**Kafka consumer mein yahi?** Offset commit nahi hua, message dobara aayega: wahi key bachati hai.", "**The same in a Kafka consumer?** The offset was not committed, so the message comes again: the same key protects you."]),
    say: L("'Call se pehle PENDING record aur idempotency key commit karta hoon. Restart ke baad recovery job PENDING records ka status downstream se poochta hai ya same key se retry karta hai, to charge ek hi baar hota hai. Exactly-once network pe possible nahi, at-least-once plus idempotency hai.'", "'Before the call I commit a PENDING record with an idempotency key. After a restart a recovery job asks the downstream for the status or retries with the same key, so the charge happens once. Exactly-once does not exist over a network; it is at-least-once plus idempotency.'") }),

  Q("10.15", {
    r: ["Service discovery", "A live phone book of service addresses: Eureka or Kubernetes DNS"],
    a: L("Pods aate jaate hain, IP badalta rehta hai. **Discovery = live phone book**: service start pe apna naam + IP register karti hai, baaki **naam** se dhundte hain.", "Pods come and go and IPs change. **Discovery = a live phone book**: a service registers its name + IP at startup, and others look it up **by name**."),
    code: j`@EnableEurekaServer @SpringBootApplication          // the registry
public class RegistryApp { }

spring.application.name=stock-service               // each client
eureka.client.service-url.defaultZone=http://eureka:8761/eureka

@FeignClient(name = "stock-service")                // a name, not a URL: load balanced
interface StockClient { @GetMapping("/stock/{id}") StockDto get(@PathVariable Long id); }`,
    ct: "Eureka + Feign",
    how: [
      L("Service register karti hai aur har 30 second heartbeat bhejti hai.", "The service registers and sends a heartbeat every 30 seconds."),
      L("Heartbeat na aaye (90 second) to list se hata di jaati hai.", "No heartbeat (90 seconds): it is removed from the list."),
      L("Client list cache karta hai aur Spring Cloud LoadBalancer ek instance chunta hai.", "The client caches the list and Spring Cloud LoadBalancer chooses an instance."),
    ],
    after: F(["**Eureka down ho jaaye?** Clients cached list se chalte rehte hain. Production mein 2+ Eureka.", "**What if Eureka is down?** Clients go on with their cached list. Run 2+ Eureka servers in production."],
      ["**Kubernetes mein chahiye?** Aksar nahi: `Service` ka DNS naam (`http://stock-service`) yahi kaam karta hai.", "**Needed in Kubernetes?** Usually not: the DNS name of a `Service` (`http://stock-service`) does the same."]),
    say: L("'Dynamic environment mein IPs badalte hain, isliye services Eureka mein naam se register hoti hain aur heartbeat bhejti hain; client naam se dhund ke load balance karta hai. Kubernetes mein yeh kaam Service aur DNS karte hain.'", "'IPs change in a dynamic environment, so services register by name in Eureka and send heartbeats; the client looks them up by name and load balances. In Kubernetes a Service and DNS do this.'") }),

  Q("10.16", {
    r: ["API gateway", "One entry point: routing, auth, rate limit, TLS, CORS, logging"],
    a: L("Society ka **main gate**: client ko 20 services ke pate nahi yaad rakhne, aur common kaam (token check, rate limit) ek jagah.", "The **main gate** of a housing society: the client need not know the addresses of 20 services, and common work (token check, rate limit) is in one place."),
    code: j`spring.cloud.gateway.routes:
  - id: orders
    uri: lb://order-service                       # lb = through discovery
    predicates: [ "Path=/api/orders/**" ]
    filters:
      - StripPrefix=1                             # /api/orders/7 -> /orders/7
      - name: RequestRateLimiter                  # Redis token bucket, needs a KeyResolver bean
        args: { redis-rate-limiter.replenishRate: 50, redis-rate-limiter.burstCapacity: 100 }
      - name: CircuitBreaker
        args: { name: orders, fallbackUri: "forward:/fallback/orders" }
# newer Spring Cloud versions use the prefix spring.cloud.gateway.server.webflux`,
    ct: "Spring Cloud Gateway",
    table: [
      ["In the gateway", "Not in the gateway"],
      ["Routing, TLS, CORS", "Business logic"],
      ["Token signature check, rate limiting", "'Is this order yours?' (the service checks it)"],
      ["Trace ID, access log", "Database access"],
    ],
    after: F(["**Single point of failure?** Isliye 2+ instances load balancer ke peeche; gateway stateless hota hai.", "**A single point of failure?** So run 2+ instances behind a load balancer; the gateway is stateless."],
      ["**Load balancer se farak?** LB sirf baant-ta hai; gateway path, token, limit samajhta hai.", "**How is it different from a load balancer?** An LB only distributes; a gateway understands paths, tokens and limits."]),
    say: L("'API gateway saare clients ka single entry point hai: routing, authentication, rate limiting, TLS aur logging ek jagah. Clients internal services se decouple rehte hain. Business logic gateway mein nahi, aur services token phir bhi verify karti hain.'", "'An API gateway is the single entry point for all clients: routing, authentication, rate limiting, TLS and logging in one place. Clients are decoupled from the internal services. No business logic in the gateway, and services still verify the token.'") }),

  Q("10.17", {
    r: ["Monolith to microservices", "Strangler fig: one module at a time behind a gateway, data last and careful"],
    a: L("Ek raat mein dobara mat likho. **Strangler fig**: purani app chalti rahe, ek-ek module bahar nikaalo, gateway traffic nayi service ko bheje.", "Do not rewrite everything in one night. **Strangler fig**: the old app keeps running, you take out one module at a time, and the gateway sends its traffic to the new service."),
    how: [
      L("Monolith ke andar hi saaf modules banao, cross-module table access band karo.", "First make clean modules inside the monolith and stop cross-module table access."),
      L("Monolith ke aage gateway lagao.", "Put a gateway in front of the monolith."),
      L("Pehla module chuno: kam risk, kam dependency (notification, reports).", "Choose the first module: low risk, few dependencies (notifications, reports)."),
      L("Service banao, data migrate karo: CDC se sync, dono ka result compare karo, phir switch.", "Build the service and migrate its data: sync with CDC, compare both results, then switch."),
      L("Traffic 1% → 10% → 100%, rollback ready. Phir purana code delete.", "Traffic 1% → 10% → 100%, rollback ready. Then delete the old code."),
    ],
    after: F(["**Sabse mushkil hissa?** Data: joins toot-te hain, transactions saga ban jaate hain.", "**The hardest part?** The data: joins break and transactions become sagas."],
      ["**Pehle kya chahiye?** CI/CD, monitoring, tracing. Inke bina 10 services sambhalna mushkil.", "**What do you need first?** CI/CD, monitoring and tracing. Without them 10 services are hard to manage."]),
    say: L("'Strangler fig pattern: gateway lagata hoon, bounded context ke hisaab se ek low-risk module nikaalta hoon, uska data CDC se migrate karke traffic dheere-dheere shift karta hoon. Big-bang rewrite nahi. Pehle CI/CD aur observability ready karta hoon.'", "'The strangler fig pattern: I add a gateway, extract one low-risk module along a bounded context, migrate its data with CDC and shift traffic gradually. No big-bang rewrite. CI/CD and observability come first.'") }),

  Q("10.18", {
    r: ["Rate limiting", "N requests per time, 429; token bucket, sliding window; Redis for many pods"],
    a: L("Ek client kitni requests kar sakta hai uski hadd. Zyada → `429 Too Many Requests` + `Retry-After`. Bachata hai: abuse, brute force, aur ek client ka sabka hissa kha jaana.", "A limit on how many requests a client may send. Too many → `429 Too Many Requests` + `Retry-After`. It protects against abuse, brute force and one client using everyone's share."),
    fig: D.bucket,
    table: [
      ["Algorithm", "Idea", "Note"],
      ["Fixed window", "Counter per minute", "Simple; double traffic at the edge of two minutes"],
      ["Sliding window log", "Keep the time of each request", "Exact, uses more memory"],
      ["Sliding window counter", "Weighted mix of two windows", "Good balance"],
      ["Token bucket", "Tokens refill at a fixed rate", "Allows bursts; the most used"],
      ["Leaky bucket", "Queue that drains at a fixed rate", "Smooth output"],
    ],
    run: j`class TokenBucket {
    final int capacity, perSecond; double tokens; long last = 0;
    TokenBucket(int capacity, int perSecond) { this.capacity = capacity; this.perSecond = perSecond; tokens = capacity; }
    synchronized boolean allow(long nowMs) {                     // the time is passed in: easy to test
        tokens = Math.min(capacity, tokens + (nowMs - last) / 1000.0 * perSecond);
        last = nowMs;
        if (tokens < 1) return false;
        tokens--;
        return true;
    }
}
class SlidingWindow {
    final int max; final long windowMs; final Deque<Long> times = new ArrayDeque<>();
    SlidingWindow(int max, long windowMs) { this.max = max; this.windowMs = windowMs; }
    synchronized boolean allow(long nowMs) {
        while (!times.isEmpty() && times.peekFirst() <= nowMs - windowMs) times.pollFirst();
        return times.size() < max && times.add(nowMs);
    }
}
TokenBucket b = new TokenBucket(3, 1);
SlidingWindow w = new SlidingWindow(3, 1000);
for (long t : new long[] {0, 100, 200, 300, 1100, 1300, 2500})
    System.out.println(t + " ms: bucket " + (b.allow(t) ? "ok " : "429") + "  window " + (w.allow(t) ? "ok" : "429"));`,
    rt: "Token bucket and sliding window",
    after: F(["**Kai pods hon to?** Counter Redis mein, Lua script se atomic. Warna 5 pods = 5 guna limit.", "**With several pods?** Keep the counter in Redis, atomic with a Lua script. Otherwise 5 pods = 5 times the limit."],
      ["**Kis cheez pe limit?** User / API key; IP pe sirf login jaisi public API ke liye.", "**Limit by what?** User / API key; by IP only for public APIs such as login."]),
    say: L("'Rate limiting abuse aur overload se bachata hai, limit cross hone pe 429. Token bucket average rate limit karta hai aur chhote burst allow karta hai; sliding window zyada accurate hai. Distributed setup mein Redis pe, aksar gateway level pe lagata hoon.'", "'Rate limiting protects against abuse and overload and returns 429 over the limit. A token bucket limits the average rate and allows short bursts; a sliding window is more accurate. In a distributed setup I use Redis, usually at the gateway.'") }),

  Q("10.19", {
    r: ["Distributed monolith", "Must deploy together, shared DB, long sync chains; fix boundaries, use events"],
    a: L("Services alag, par **ek saath deploy** karni padti hain aur ek gire to sab girein: microservices ki takleef + monolith ki takleef.", "The services are separate but must be **deployed together**, and when one falls all fall: the pain of both worlds."),
    table: [
      ["Sign", "Fix"],
      ["A release needs 4 services together", "Backward compatible APIs, contract tests"],
      ["Two services write the same tables", "One owner per table"],
      ["One request = chain of 6 sync calls", "Events, a local read copy, merge services"],
      ["A shared library with business classes", "Share only technical code; DTO per service"],
      ["One feature always changes the same 3 services", "Wrong boundary: merge them"],
    ],
    after: F(["**Services merge karna haar hai?** Nahi. Jo hamesha saath badalti hain woh ek service hain.", "**Is merging services a failure?** No. What always changes together is one service."],
      ["**Kaise naapein?** Git history: kaunse repos ek hi ticket mein badalte hain; trace mein sync chain ki lambai.", "**How do you measure it?** Git history: which repos change for the same ticket; the length of the sync chain in traces."]),
    say: L("'Signs: coordinated deployments, shared database, lambi synchronous chains aur shared domain library. Fix: bounded context ke hisaab se boundaries, database per service, backward-compatible contracts, aur jahan ho sake async events. Kabhi do services merge karna hi sahi hota hai.'", "'The signs are coordinated deployments, a shared database, long synchronous chains and a shared domain library. The fix: boundaries by bounded context, a database per service, backward-compatible contracts and async events where possible. Sometimes merging two services is right.'") }),
];
