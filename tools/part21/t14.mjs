// Part 21: Interview Q&A. Cards: Design patterns, SOLID & system design. Q(id): topic.question, as in questions.json.
import * as D from "./diagrams.mjs";
import { L, Q, F, j } from "./lang.mjs";

export const cards = [
  Q("14.2", {
    r: ["SOLID", "One job, extend not edit, child replaces parent, small interfaces, depend on interfaces"],
    a: L("Paanch aadatein jo code ko **badalne mein aasan** rakhti hain. Har letter ke saath ek chhota example bolo.", "Five habits that keep code **easy to change**. Give one small example for each letter."),
    table: [
      ["Letter", "Meaning", "Broken example", "Fix"],
      ["S: Single responsibility", "One reason to change", "OrderService also builds PDFs and sends mail", "InvoiceService, MailService"],
      ["O: Open / closed", "Add new code, do not edit old code", "if (type == UPI) ... else if (CARD)", "A PaymentMethod interface"],
      ["L: Liskov substitution", "A child works wherever the parent does", "Penguin.fly() throws an exception", "Separate Flyable interface"],
      ["I: Interface segregation", "Small interfaces", "Robot must implement eat()", "Workable, Eatable"],
      ["D: Dependency inversion", "Depend on interfaces", "new MySqlRepo() inside the service", "Constructor injection of Repo"],
    ],
    run: j`interface PaymentMethod { String pay(int amount); }                       // D: the service depends on this
class Upi implements PaymentMethod  { public String pay(int a) { return "UPI " + a; } }
class Card implements PaymentMethod { public String pay(int a) { return "Card " + a; } }
class Wallet implements PaymentMethod { public String pay(int a) { return "Wallet " + a; } }   // O: only a new class

class Checkout {                                                          // S: only the checkout flow
    private final PaymentMethod method;
    Checkout(PaymentMethod method) { this.method = method; }
    String run(int amount) { return "paid by " + method.pay(amount); }
}
for (PaymentMethod m : List.of(new Upi(), new Card(), new Wallet()))      // L: any of them works
    System.out.println(new Checkout(m).run(500));`,
    rt: "S, O, L and D in one small program",
    after: F(["**Spring mein SOLID kahan?** DI = D, `HandlerInterceptor` jaise extension points = O, repository interfaces = I.", "**Where is SOLID in Spring?** DI = D, extension points such as `HandlerInterceptor` = O, repository interfaces = I."],
      ["**Zyada SOLID?** Har cheez ka interface banana bhi galat hai (KISS). Jahan badlav aata hai wahan lagao.", "**Too much SOLID?** An interface for everything is also wrong (KISS). Use it where change happens."]),
    say: L("'Single Responsibility: ek class ek kaam. Open/Closed: extend karo, modify nahi. Liskov: subclass parent ki jagah chale. Interface Segregation: chhote interfaces. Dependency Inversion: abstraction pe depend karo.' Phir payment gateway wala example.", "'Single Responsibility: one class, one job. Open/Closed: extend, do not modify. Liskov: a subclass works in place of its parent. Interface Segregation: small interfaces. Dependency Inversion: depend on abstractions.' Then the payment gateway example.") }),

  Q("14.3", {
    r: ["Singleton", "Private constructor + static instance; best: enum or holder class"],
    a: L("Poori app mein **ek hi object**. Interview mein 4 tareeke, aur best: **enum** ya **holder class**.", "**One object** in the whole app. In the interview know 4 ways, and the best ones: an **enum** or a **holder class**."),
    run: j`import java.util.concurrent.*;

class Eager {                                                    // 1. made when the class loads: thread-safe
    private static final Eager I = new Eager();
    private Eager() { }
    static Eager get() { return I; }
}
class Holder {                                                   // 2. lazy + thread-safe, no lock: best class version
    private Holder() { }
    private static class H { static final Holder I = new Holder(); }
    static Holder get() { return H.I; }
}
class Dcl {                                                      // 3. double-checked locking
    private static volatile Dcl i;                               // volatile is required
    private Dcl() { }
    static Dcl get() {
        if (i == null) synchronized (Dcl.class) { if (i == null) i = new Dcl(); }
        return i;
    }
}
enum Config { INSTANCE; String url() { return "db://prod"; } }   // 4. enum: safe from reflection and serialization

ExecutorService pool = Executors.newFixedThreadPool(8);
Set<Object> seen = ConcurrentHashMap.newKeySet();
List<Callable<Object>> tasks = new ArrayList<>();
for (int n = 0; n < 40; n++) tasks.add(() -> { seen.add(Dcl.get()); seen.add(Holder.get()); return null; });
pool.invokeAll(tasks);
pool.shutdown();
System.out.println("40 threads, different objects: " + seen.size() + " (one Dcl, one Holder)");
System.out.println(Eager.get() == Eager.get());
System.out.println(Config.INSTANCE.url());`,
    rt: "Four singletons",
    table: [
      ["Way", "Lazy", "Thread-safe", "Note"],
      ["Eager", "No", "Yes", "Fine if it is cheap to create"],
      ["synchronized get()", "Yes", "Yes", "A lock on every call"],
      ["Double-checked", "Yes", "Yes, with volatile", "Easy to get wrong"],
      ["Holder class", "Yes", "Yes", "Simple and fast"],
      ["Enum", "No", "Yes", "Reflection cannot break it"],
    ],
    after: F(["**Singleton kaise toot-ta hai?** Reflection (constructor mein check karke throw), serialization (`readResolve`), clone.", "**How can a singleton be broken?** Reflection (check and throw in the constructor), serialization (`readResolve`), clone."],
      ["**Spring app mein?** Khud mat likho, bean hi singleton hai (**Q6.11**).", "**In a Spring app?** Do not write one, a bean already is a singleton (**Q6.11**)."]),
    say: L("'Private constructor aur static access. Eager class load pe banta hai; lazy ke liye holder class ya double-checked locking with volatile. Sabse safe enum hai kyunki reflection aur serialization use nahi todte.'", "'A private constructor and static access. Eager creates it at class loading; for lazy use a holder class or double-checked locking with volatile. The safest is an enum because reflection and serialization cannot break it.'") }),

  Q("14.4", {
    r: ["Size and scale for 50K rps", "Measure one pod, pods = rps / capacity x margin; cache, replicas, queue"],
    a: L("Pehle **hisaab**, phir design. Ek pod load test mein 1000 rps sambhalta hai to 50,000 ke liye 50 pods, + 30% margin = 65. Phir dekho DB kitna jhelega.", "First the **arithmetic**, then the design. If one pod handles 1000 rps in a load test, 50,000 need 50 pods, + 30% margin = 65. Then see what the DB can take."),
    fig: D.scaleUp,
    run: j`int rps = 50_000;
double latencySec = 0.05;
System.out.println("requests in progress: " + (int) (rps * latencySec) + "   (Little's law: rate x latency)");
int perPod = 1000;                                              // from a load test
System.out.println("pods: " + (int) Math.ceil(rps * 1.3 / perPod));
double reads = rps * 0.9, hit = 0.95;
System.out.println("DB reads/s without cache: " + (int) reads);
System.out.println("DB reads/s with 95% hits: " + Math.round(reads * (1 - hit)));
System.out.println("DB writes/s: " + Math.round(rps * 0.1) + "  -> batch or queue them");
System.out.println("bandwidth: " + rps * 10 / 1000 + " MB/s with 10 KB responses");`,
    rt: "Back-of-the-envelope numbers",
    how: [
      L("App **stateless**: session Redis mein, HPA se auto-scale.", "Keep the app **stateless**: sessions in Redis, auto-scaling with HPA."),
      L("Reads: CDN + Redis + read replicas.", "Reads: CDN + Redis + read replicas."),
      L("Writes: slow kaam Kafka mein, batch insert, aakhir mein sharding.", "Writes: slow work to Kafka, batch inserts, sharding last."),
      L("Bachav: rate limit, timeout, circuit breaker, load shedding (429 / 503).", "Protection: rate limits, timeouts, circuit breaker, load shedding (429 / 503)."),
      L("Asli event se pehle **load test** (k6, Gatling, JMeter).", "A **load test** before the real event (k6, Gatling, JMeter)."),
    ],
    after: F(["**Achanak spike, auto-scale slow hai?** Pehle se scale karo (sale ka time pata hai), extra pods garam rakho, queue lagao.", "**A sudden spike and auto-scaling is slow?** Scale before it (you know the time of the sale), keep spare warm pods, add a queue."],
      ["**Pods badhaye par slow hi hai?** Bottleneck DB connection hai: 65 pods x 20 = 1300 connections. PgBouncer / chhota pool.", "**More pods but still slow?** DB connections are the bottleneck: 65 pods x 20 = 1300 connections. PgBouncer / a smaller pool."]),
    say: L("'Pehle requirement: peak rps, read-write ratio, latency target. Load test se per-pod capacity nikaal ke pods, margin ke saath. Stateless services auto-scale, reads cache aur replicas se, writes queue aur batching se, aur rate limiting se protect. DB aksar pehla bottleneck hota hai.'", "'First the requirements: peak rps, read-write ratio, latency target. A load test gives the capacity per pod and so the number of pods, with a margin. Stateless services auto-scale, reads go to cache and replicas, writes through a queue and batching, protected by rate limits. The DB is usually the first bottleneck.'") }),

  Q("14.5", {
    r: ["Millions of records, no OOM", "Stream or page, chunk of 1000, commit, clear; never findAll()"],
    a: L("`findAll()` = poora tanker ghar mein. **Balti-balti** lo: 1000 padho, process, likho, bhool jao. Memory hamesha same.", "`findAll()` = bringing the whole tanker home. Take it **bucket by bucket**: read 1000, process, write, forget. The memory stays constant."),
    run: j`static List<Integer> page(int afterId, int size, int total) {        // SELECT ... WHERE id > ? ORDER BY id LIMIT ?
    return IntStream.rangeClosed(afterId + 1, Math.min(afterId + size, total)).boxed().toList();
}
int last = 0, pages = 0, biggest = 0;
long sum = 0;
while (true) {
    List<Integer> chunk = page(last, 1000, 250_500);
    if (chunk.isEmpty()) break;
    biggest = Math.max(biggest, chunk.size());                      // the most we ever hold in memory
    for (int id : chunk) sum += id;                                 // process
    last = chunk.get(chunk.size() - 1);                             // save this: a restart continues here
    pages++;
}
System.out.println("250,500 rows, " + pages + " chunks, never more than " + biggest + " rows in memory");
System.out.println("sum " + sum);`,
    rt: "Keyset chunks",
    code: j`@Transactional(readOnly = true)
public void export(Writer out) {
    try (Stream<Order> s = repo.streamAll()) {                    // must be closed
        s.forEach(o -> { write(out, o); em.detach(o); });         // or the persistence context keeps them all
    }
}
@QueryHints(@QueryHint(name = "org.hibernate.fetchSize", value = "1000"))
@Query("select o from Order o") Stream<Order> streamAll();        // MySQL: also useCursorFetch=true in the URL

spring.jpa.properties.hibernate.jdbc.batch_size=1000              // batch inserts; flush() + clear() per chunk
// IDENTITY ids switch off insert batching: use a SEQUENCE`,
    ct: "Streaming with JPA",
    after: F(["**Aur tez?** Id range se partition karke parallel workers, ya Spring Batch (**Q7.4**).", "**Faster?** Parallel workers partitioned by ID range, or Spring Batch (**Q7.4**)."],
      ["**SQL se hi ho sakta hai?** `INSERT ... SELECT` ya ek `UPDATE` ho to data Java mein laao hi mat.", "**Can SQL do it alone?** If an `INSERT ... SELECT` or one `UPDATE` is enough, do not bring the data to Java at all."],
      ["**Excel export?** Apache POI ka `SXSSFWorkbook` (streaming).", "**An Excel export?** `SXSSFWorkbook` of Apache POI (streaming)."]),
    say: L("'Poora data memory mein nahi laata. Keyset pagination ya streaming with fetch size, 1000 ke chunks, JDBC batch insert, har chunk ke baad flush aur clear, aur last processed id save taaki restart ho sake. Bade jobs ke liye Spring Batch partitioning.'", "'I never load all data into memory. Keyset pagination or streaming with a fetch size, chunks of 1000, JDBC batch inserts, flush and clear after each chunk, and I save the last processed ID for a restart. For large jobs, Spring Batch with partitioning.'") }),

  Q("14.6", {
    r: ["Schema design", "Find nouns, relations, keys, constraints, then indexes for the queries"],
    a: L("Tareeka: requirement mein **noun** = table, **verb** = relation. Phir keys, constraints, aur aakhir mein queries ke hisaab se index. Example: customers, accounts, transactions.", "The method: a **noun** in the requirement = a table, a **verb** = a relation. Then keys, constraints, and finally indexes for the queries. Example: customers, accounts, transactions."),
    fig: D.bankErd,
    code: j`CREATE TABLE accounts (
  id          BIGINT PRIMARY KEY,
  customer_id BIGINT NOT NULL REFERENCES customers(id),
  account_no  VARCHAR(20) NOT NULL UNIQUE,
  balance     DECIMAL(19,2) NOT NULL DEFAULT 0 CHECK (balance >= 0),
  currency    CHAR(3) NOT NULL,
  version     BIGINT NOT NULL DEFAULT 0
);
CREATE TABLE transactions (
  id          BIGINT PRIMARY KEY,
  account_id  BIGINT NOT NULL REFERENCES accounts(id),
  transfer_id BIGINT,                                    -- the same for the debit and the credit row
  type        VARCHAR(6) NOT NULL CHECK (type IN ('DEBIT', 'CREDIT')),
  amount      DECIMAL(19,2) NOT NULL CHECK (amount > 0),
  reference   VARCHAR(50) NOT NULL UNIQUE,               -- idempotency
  created_at  TIMESTAMP NOT NULL
);
CREATE INDEX idx_tx_account ON transactions (account_id, created_at DESC);     -- the statement page

@Entity class Account {
    @Id Long id;
    @ManyToOne(fetch = FetchType.LAZY) Customer customer;    // no List<Transaction>: it can have a million rows
    BigDecimal balance;
    @Version long version;
}`,
    ct: "Tables and entity",
    after: F(["**Joint account?** customers aur accounts many-to-many: beech mein `account_holders`.", "**Joint accounts?** customers and accounts become many-to-many: a table `account_holders` in between."],
      ["**Balance store karein ya sum?** Dono: ledger sach hai, balance ek tez copy, usi transaction mein update.", "**Store the balance or sum it?** Both: the ledger is the truth, the balance a fast copy updated in the same transaction."],
      ["**Trades domain?** `traders, instruments, orders, trades(order_id, qty, price, executed_at)`.", "**The trades domain?** `traders, instruments, orders, trades(order_id, qty, price, executed_at)`."]),
    say: L("'Pehle entities aur relationships: customer ke kai accounts, account ke kai transactions. Primary aur foreign keys, amount DECIMAL, reference pe unique constraint idempotency ke liye, transactions append-only, aur statement query ke liye account_id + created_at index.'", "'First entities and relationships: a customer has many accounts, an account many transactions. Primary and foreign keys, amounts as DECIMAL, a unique constraint on the reference for idempotency, append-only transactions, and an index on account_id + created_at for the statement query.'") }),

  Q("14.7", {
    r: ["Strategy", "Interchangeable algorithms behind one interface; in Spring inject a Map of beans"],
    a: L("Ek kaam, kai tareeke: Google Maps mein car, bike, paidal. Har tareeka **alag class**, runtime pe chuno. Lambi `if-else` ka ilaaj.", "One job, several ways: car, bike or walk in Google Maps. Each way is **its own class**, chosen at runtime. The cure for a long `if-else`."),
    run: j`interface Discount { double apply(double price); }
enum Type { FESTIVAL, MEMBER, NONE }

Map<Type, Discount> strategies = new EnumMap<>(Map.of(      // small strategies can be lambdas
    Type.FESTIVAL, p -> p * 0.8,
    Type.MEMBER,   p -> p - 50,
    Type.NONE,     p -> p));

for (Type t : Type.values())
    System.out.println(t + ": " + strategies.get(t).apply(1000));`,
    rt: "Strategies in a map",
    code: j`public interface PaymentStrategy { PaymentType type(); Receipt pay(PaymentRequest r); }

@Component class UpiPayment  implements PaymentStrategy { public PaymentType type() { return UPI; }  ... }
@Component class CardPayment implements PaymentStrategy { public PaymentType type() { return CARD; } ... }

@Service
class PaymentService {
    private final Map<PaymentType, PaymentStrategy> byType;
    PaymentService(List<PaymentStrategy> all) {                         // Spring gives every implementation
        byType = all.stream().collect(Collectors.toMap(PaymentStrategy::type, s -> s));
    }
    Receipt pay(PaymentRequest r) {
        PaymentStrategy s = byType.get(r.type());
        if (s == null) throw new IllegalArgumentException("Unsupported: " + r.type());
        return s.pay(r);
    }
}`,
    ct: "In Spring",
    after: F(["**Java mein pehle se kahan hai?** `Comparator`: `list.sort(strategy)`.", "**Where does Java already use it?** `Comparator`: `list.sort(strategy)`."]),
    say: L("'Strategy ek family of algorithms ko interface ke peeche rakhta hai aur runtime pe choose karne deta hai. Payment methods ke liye use kiya: Spring saari implementations inject karta hai, type se map karke call karta hoon. Naya method add karna = nayi class, purana code untouched.'", "'Strategy puts a family of algorithms behind an interface and lets you choose at runtime. I used it for payment methods: Spring injects all implementations, I map them by type. A new method = a new class, the old code is untouched.'") }),

  Q("14.8", {
    r: ["Patterns you know", "Creational, structural, behavioural; say where you used 3 of them"],
    a: L("23 naam mat ginao. **Teen kism** batao aur 3-4 jo **sach mein use** kiye, Spring ke examples ke saath.", "Do not list 23 names. Give the **three groups** and 3 or 4 you **really used**, with examples from Spring."),
    table: [
      ["Pattern", "Group", "Solves", "In Java / Spring"],
      ["Singleton", "Creational", "One object", "Spring beans"],
      ["Factory", "Creational", "Hide which class is created", "BeanFactory, List.of()"],
      ["Builder", "Creational", "Many constructor parameters", "Lombok @Builder, HttpRequest"],
      ["Adapter", "Structural", "Two interfaces do not fit", "HandlerAdapter, InputStreamReader"],
      ["Proxy", "Structural", "Add behaviour around a call", "@Transactional, @Cacheable"],
      ["Decorator", "Structural", "Add features in layers", "BufferedReader(new FileReader())"],
      ["Facade", "Structural", "Simple door to a complex system", "JdbcTemplate, a service class"],
      ["Strategy", "Behavioural", "Choose an algorithm", "Comparator"],
      ["Observer", "Behavioural", "Tell many that something happened", "@EventListener"],
      ["Template method", "Behavioural", "Fixed steps, some open", "OncePerRequestFilter"],
      ["Chain of responsibility", "Behavioural", "Pass along handlers", "The security filter chain"],
    ],
    after: F(["**Proxy vs decorator?** Structure same: proxy **access control** karta hai (transaction, lazy), decorator **features jodta** hai.", "**Proxy vs decorator?** The same structure: a proxy **controls access** (transaction, lazy), a decorator **adds features**."],
      ["**Code dekhna hai?** **Part 15** mein har pattern ka chalne wala code hai.", "**Want the code?** **Part 15** has runnable code for the patterns."]),
    say: L("'Payment methods ke liye Strategy, objects banane ke liye Builder, third-party gateway ke liye Adapter, aur events ke liye Observer use kiya. Spring khud Singleton, Proxy, Factory aur Template Method pe bana hai.' Ek ko detail mein samjhane ke liye taiyar raho.", "'I used Strategy for payment methods, Builder to create objects, Adapter for a third-party gateway and Observer for events. Spring itself is built on Singleton, Proxy, Factory and Template Method.' Be ready to explain one in detail.") }),

  Q("14.9", {
    r: ["URL shortener", "Counter to Base62 code, DB code PK, Redis for reads, 302, async clicks"],
    a: L("Do APIs: `POST /urls` (lambi → chhoti) aur `GET /{code}` (redirect). Padhna likhne se ~100 guna zyada, to **cache** sab kuch hai.", "Two APIs: `POST /urls` (long → short) and `GET /{code}` (redirect). Reads are about 100 times more than writes, so the **cache** is everything."),
    fig: D.urlShort,
    run: j`class Shortener {
    static final String CHARS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
    private final Map<String, String> db = new HashMap<>();
    private long next = 125_000_000L;                          // from an ID generator
    String shorten(String url) { String code = encode(next++); db.put(code, url); return code; }
    String resolve(String code) { return db.get(code); }
    static String encode(long n) {
        StringBuilder sb = new StringBuilder();
        do { sb.append(CHARS.charAt((int) (n % 62))); n /= 62; } while (n > 0);
        return sb.reverse().toString();
    }
}
Shortener s = new Shortener();
String c = s.shorten("https://example.com/a/very/long/path");
System.out.println(c + " -> " + s.resolve(c));
System.out.println("7 characters give " + (long) Math.pow(62, 7) + " codes");`,
    rt: "Base62 encoding",
    table: [
      ["Decision", "Choice", "Why"],
      ["Code", "Unique number in Base62", "No collisions; a hash needs a collision check"],
      ["Number", "Each pod takes a range of 1000 (or Snowflake ID)", "No single bottleneck"],
      ["Redirect", "302 (or 307)", "301 is cached by the browser: clicks are not counted"],
      ["Storage", "code PK, long_url, user_id, expires_at", "Simple key lookup: easy to shard by code"],
      ["Clicks", "Event to Kafka", "The redirect stays fast"],
    ],
    after: F(["**Codes guess ho sakte hain?** Counter ko shuffle / XOR karo, ya random code + UNIQUE.", "**Can codes be guessed?** Scramble the counter, or use a random code + UNIQUE."],
      ["**Galat URL (phishing)?** Safe-browsing check, rate limit.", "**Bad URLs (phishing)?** A safe-browsing check and rate limits."],
      ["**Storage?** 10 crore URLs x 500 bytes = 50 GB: ek DB kaafi.", "**Storage?** 100 million URLs x 500 bytes = 50 GB: one DB is enough."]),
    say: L("'Requirements aur numbers se shuru: read-heavy, 100:1. Unique ID ko Base62 mein encode karke 7 character code, DB mein code primary key, Redis cache-aside, 302 redirect aur click analytics Kafka se async. Scale ke liye ID ranges per pod aur code pe sharding.'", "'I start with requirements and numbers: read-heavy, 100:1. A unique ID encoded in Base62 gives a 7-character code, the code is the primary key, Redis cache-aside, a 302 redirect, and click analytics async through Kafka. To scale: ID ranges per pod and sharding by code.'") }),

  Q("14.10", {
    r: ["Builder", "Fluent setters in a static nested class, validate in build(), private constructor"],
    a: L("`new User(\"Asha\", null, 25, null, true)`: kaunsa kya hai? Builder mein **naam ke saath** bharo, aakhir mein `build()` ek immutable object deta hai. Subway sandwich order jaisa.", "`new User(\"Asha\", null, 25, null, true)`: which is which? With a builder you fill values **by name**, and `build()` returns an immutable object. Like ordering a sandwich."),
    run: j`final class User {
    private final String name; private final int age; private final List<String> phones;
    private User(Builder b) { name = b.name; age = b.age; phones = List.copyOf(b.phones); }   // defensive copy
    static Builder builder(String name) { return new Builder(name); }                          // required value
    @Override public String toString() { return name + ", " + age + ", " + phones; }

    static final class Builder {
        private final String name; private int age; private final List<String> phones = new ArrayList<>();
        private Builder(String name) { this.name = name; }
        Builder age(int age) { this.age = age; return this; }                                  // return this = chaining
        Builder phone(String p) { phones.add(p); return this; }
        User build() {
            if (name == null || name.isBlank()) throw new IllegalStateException("name is required");
            if (age < 0) throw new IllegalStateException("age < 0");
            return new User(this);
        }
    }
}
System.out.println(User.builder("Asha").age(25).phone("98765").phone("91234").build());
try { User.builder("Ravi").age(-1).build(); }
catch (IllegalStateException e) { System.out.println("rejected: " + e.getMessage()); }`,
    rt: "Builder for an immutable class",
    after: F(["**Lombok?** `@Builder` yahi code generate karta hai; `@Singular` list ke liye.", "**Lombok?** `@Builder` generates this code; `@Singular` for lists."],
      ["**Record kaafi nahi?** 3-4 fields tak haan. Bahut saare optional fields ho to builder.", "**Is a record not enough?** Yes for 3 or 4 fields. With many optional fields, a builder."]),
    say: L("'Static nested Builder class fields ko fluent methods se collect karti hai, build mein validation hoti hai aur private constructor se immutable object banta hai: final fields, no setters, collections ki defensive copy. Kai optional parameters ho to telescoping constructors se behtar.'", "'A static nested Builder class collects the fields with fluent methods, build validates them, and a private constructor creates the immutable object: final fields, no setters, defensive copies of collections. Better than telescoping constructors when there are many optional parameters.'") }),

  Q("14.11", {
    r: ["CAP theorem", "During a network partition choose consistency or availability"],
    a: L("Do servers ke beech network toota (**P**, yeh hoga hi). Ab do hi raaste: **C** = galat jawab se behtar error, ya **A** = jawab do, chahe thoda purana. Partition na ho to dono milte hain.", "The network between two servers breaks (**P**, it will happen). Two choices: **C** = an error is better than a wrong answer, or **A** = answer, even if it is a little old. Without a partition you have both."),
    fig: D.capPic,
    table: [
      ["Choose", "Examples", "Systems"],
      ["CP", "Bank balance, last seat, distributed lock", "etcd, ZooKeeper, HBase, MongoDB (majority)"],
      ["AP", "Likes, product reviews, cart, DNS", "Cassandra, DynamoDB (default reads)"],
    ],
    after: F(["**'CA' system?** Distributed duniya mein nahi: partition se bach nahi sakte. Ek hi server wala DB CA jaisa hai.", "**A 'CA' system?** Not in a distributed world: you cannot avoid partitions. A DB on a single server is like CA."],
      ["**PACELC?** Partition na ho tab bhi **latency vs consistency** chunna padta hai.", "**PACELC?** Even without a partition you choose between **latency and consistency**."],
      ["**Eventual consistency?** Thodi der baad sab copies same ho jaati hain.", "**Eventual consistency?** After some time all copies are the same."]),
    say: L("'CAP kehta hai ki network partition ke dauran distributed system ko consistency aur availability mein se ek chunna padta hai. Payment aur inventory ke liye CP, social feed ya cart ke liye AP with eventual consistency. Yeh choice per use case hoti hai, poore system ki ek nahi.'", "'CAP says that during a network partition a distributed system must choose between consistency and availability. For payments and inventory CP, for a social feed or cart AP with eventual consistency. The choice is per use case, not one for the whole system.'") }),

  Q("14.12", {
    r: ["Order management service", "State machine, outbox + saga for stock and payment, idempotent create"],
    a: L("Order = **state machine**. Pehle states likho, phir services, phir failure cases. Interviewer failure cases pe zyada number deta hai.", "An order = a **state machine**. Write the states first, then the services, then the failure cases. Interviewers give most points for the failure cases."),
    fig: D.orderSys,
    run: j`enum Status {
    CREATED, RESERVED, PAID, SHIPPED, DELIVERED, CANCELLED;
    private static final Map<Status, Set<Status>> NEXT = Map.of(
        CREATED,  Set.of(RESERVED, CANCELLED),
        RESERVED, Set.of(PAID, CANCELLED),
        PAID,     Set.of(SHIPPED, CANCELLED),          // cancel after payment = refund
        SHIPPED,  Set.of(DELIVERED));
    Status to(Status s) {
        if (!NEXT.getOrDefault(this, Set.of()).contains(s)) throw new IllegalStateException(this + " -> " + s + " not allowed");
        return s;
    }
}
Status s = Status.CREATED.to(Status.RESERVED).to(Status.PAID).to(Status.SHIPPED);
System.out.println("now " + s);
try { s.to(Status.CANCELLED); }
catch (IllegalStateException e) { System.out.println(e.getMessage()); }`,
    rt: "The state machine",
    code: j`POST /orders            Idempotency-Key: abc     -> 201 {id, status: CREATED}
GET  /orders/{id}       GET /orders?status=PAID&cursor=...
POST /orders/{id}/cancel

orders(id, customer_id, status, total, idempotency_key UNIQUE, version, created_at)
order_items(order_id, product_id, qty, unit_price)          -- the price at order time
order_history(order_id, old_status, new_status, at)
outbox(id, topic, key, payload, sent)`,
    ct: "API and tables",
    table: [
      ["Failure", "Handling"],
      ["Double click on Buy", "UNIQUE idempotency key"],
      ["Stock not available", "Cancel, no payment taken"],
      ["Payment fails or no answer", "Release the stock; a reservation expires after 10 min"],
      ["Event comes twice", "The state machine ignores it"],
      ["Service down", "The event waits in Kafka"],
    ],
    say: L("'Order state machine se shuru karta hoon. Create API idempotent hai, order aur outbox event ek transaction mein. Stock reserve aur payment saga se, fail hone pe compensation. Status transitions validate hote hain aur history rakhi jaati hai. Reads ke liye keyset pagination aur cache.'", "'I start from the order state machine. The create API is idempotent, the order and outbox event are saved in one transaction. Stock reservation and payment run as a saga with compensation on failure. Status transitions are validated and a history is kept. Reads use keyset pagination and a cache.'") }),

  Q("14.13", {
    r: ["LLD: responsibilities", "Nouns to classes, one reason to change, vary behind interfaces"],
    a: L("Tareeka: (1) requirement ke **nouns** = classes, (2) har class se poochho 'tum **kis wajah** se badlogi?' ek se zyada ho to todo, (3) jo **badalta rahega** use interface ke peeche rakho.", "The method: (1) **nouns** in the requirement = classes, (2) ask each class 'for **what reason** would you change?', split it if there is more than one, (3) put what **keeps changing** behind an interface."),
    run: j`record Item(String name, double price) { }
interface Tax { double of(double amount); }                       // changes with the law
interface Sender { void send(String text); }                      // email today, WhatsApp tomorrow

class Cart {                                                      // only knows the items
    private final List<Item> items = new ArrayList<>();
    Cart add(Item i) { items.add(i); return this; }
    double total() { return items.stream().mapToDouble(Item::price).sum(); }
}
class Billing {                                                   // only the flow
    private final Tax tax; private final Sender sender;
    Billing(Tax tax, Sender sender) { this.tax = tax; this.sender = sender; }
    void bill(Cart c) { double t = c.total(); sender.send("total " + (t + tax.of(t))); }
}
Cart cart = new Cart().add(new Item("pen", 100)).add(new Item("bag", 900));
new Billing(a -> a * 0.18, t -> System.out.println("email: " + t)).bill(cart);
new Billing(a -> 0, t -> System.out.println("whatsapp: " + t)).bill(cart);      // new rules, no old class touched`,
    rt: "New tax and new channel without changing Billing",
    table: [
      ["Smell", "Do"],
      ["The class name has 'And' or 'Manager'", "Split it"],
      ["switch (type) in many places", "Polymorphism / Strategy"],
      ["To test it you need a DB and a mail server", "Inject interfaces"],
      ["One change touches 6 classes", "The responsibility is scattered: bring it together"],
    ],
    say: L("'Pehle requirements clear karke entities aur unki responsibility tay karta hoon, har class ek reason to change. Jo hissa vary karega, jaise tax, payment, notification, use interface ke peeche rakh ke inject karta hoon, to naya variant nayi class hota hai aur tested code nahi badalta.'", "'I clarify the requirements and define entities with their responsibility, one reason to change per class. What will vary, such as tax, payment or notification, goes behind an injected interface, so a new variant is a new class and tested code does not change.'") }),

  Q("14.14", {
    r: ["Music player", "Playlist index + repeat mode; next / previous with modulo"],
    a: L("State sirf 3 cheezein: **songs, index, repeat mode**. Poora khel `next()` mein hai: aakhri gaane ke baad kya? Interviewer edge cases dekhega: khaali playlist, pehle gaane pe previous.", "The state is only 3 things: **songs, index, repeat mode**. Everything is about `next()`: what comes after the last song? The interviewer checks edge cases: an empty playlist, previous on the first song."),
    run: j`enum Repeat { OFF, ONE, ALL }
record Song(String title) { }

class Player {
    private final List<Song> songs = new ArrayList<>();
    private int index = 0;
    private boolean playing = false;
    private Repeat repeat = Repeat.OFF;

    void add(Song s) { songs.add(s); }
    void repeat(Repeat r) { repeat = r; }
    void play() { if (!songs.isEmpty()) playing = true; }
    void pause() { playing = false; }
    void next() { move(1); }                                  // the user pressed next: leaves the song even in ONE
    void previous() { move(-1); }
    void songEnded() { if (repeat != Repeat.ONE) move(1); }   // the song finished by itself

    private void move(int step) {
        if (songs.isEmpty()) return;
        int i = index + step;
        if (i >= 0 && i < songs.size()) index = i;
        else if (repeat == Repeat.ALL) index = Math.floorMod(i, songs.size());
        else if (i >= songs.size()) playing = false;          // end of the list: stop
    }
    @Override public String toString() { return songs.isEmpty() ? "(empty)" : songs.get(index).title() + (playing ? "" : " (stopped)"); }
}
Player p = new Player();
p.play(); System.out.println(p);
for (String t : List.of("A", "B", "C")) p.add(new Song(t));
p.play();
p.next(); p.next();                            System.out.println("next x2:       " + p);
p.songEnded();                                 System.out.println("end, OFF:      " + p);
p.repeat(Repeat.ALL); p.play(); p.next();      System.out.println("next, ALL:     " + p);
p.previous();                                  System.out.println("previous, ALL: " + p);
p.repeat(Repeat.ONE); p.songEnded();           System.out.println("end, ONE:      " + p);`,
    rt: "The whole player",
    after: F(["**Shuffle?** Index ki ek shuffled list rakho, `songs` ko mat chhedo; warna shuffle off karne pe asli order kho jaayega.", "**Shuffle?** Keep a shuffled list of indexes and do not touch `songs`; otherwise the original order is lost."],
      ["**Naye repeat modes aate rahein?** `RepeatStrategy` interface.", "**More repeat modes in future?** A `RepeatStrategy` interface."],
      ["**UI ko batana ho gaana badla?** Observer: `PlayerListener`.", "**Tell the UI that the song changed?** Observer: `PlayerListener`."]),
    say: L("'Song, Player aur Repeat enum. Player state: list, current index, playing, mode. next aur previous ek hi move method se, ALL mein modulo se wrap, OFF mein end pe stop, ONE mein song khatam hone pe wahi. Edge cases empty list aur boundary test karta hoon.'", "'Song, Player and a Repeat enum. The state is the list, current index, playing and mode. next and previous use one move method: with ALL it wraps with modulo, with OFF it stops at the end, with ONE the same song repeats when it ends. I test the empty list and the boundaries.'") }),

  Q("14.15", {
    r: ["if-else: Strategy vs State", "Caller chooses an algorithm vs the object changes its own behaviour"],
    a: L("Pehle dekho **if kis cheez pe hai**. Type pe (`UPI / CARD`) → **Strategy**. Object ki **halat** pe (`PLACED / SHIPPED`) jo badalti rehti hai → **State**.", "First look at **what the if checks**. A type (`UPI / CARD`) → **Strategy**. The **condition** of the object (`PLACED / SHIPPED`), which changes over time → **State**."),
    table: [
      ["Point", "Strategy", "State"],
      ["Question", "How do I do it?", "What can I do now?"],
      ["Who chooses", "The caller", "The object itself moves on"],
      ["Do they know each other", "No", "Yes: next state"],
      ["Example", "Payment method, discount", "Order, vending machine, traffic light"],
    ],
    run: j`interface OrderState {                                             // State pattern
    default OrderState ship()   { throw new IllegalStateException("cannot ship when " + this); }
    default OrderState cancel() { throw new IllegalStateException("cannot cancel when " + this); }
}
enum States implements OrderState {
    PLACED    { public OrderState ship() { return SHIPPED; } public OrderState cancel() { return CANCELLED; } },
    SHIPPED   { },
    CANCELLED { }
}
class Order {
    private OrderState state = States.PLACED;
    void ship()   { state = state.ship(); }                        // no if-else here
    void cancel() { state = state.cancel(); }
    OrderState state() { return state; }
}
Order o = new Order();
o.ship();
System.out.println(o.state());
try { o.cancel(); } catch (IllegalStateException e) { System.out.println(e.getMessage()); }

Map<String, IntUnaryOperator> fee = Map.of("UPI", a -> 0, "CARD", a -> a * 2 / 100);     // Strategy
System.out.println("fee " + fee.get("CARD").applyAsInt(500));`,
    rt: "State for the order, Strategy for the fee",
    after: F(["**Har if-else ko pattern banayein?** Nahi. 2-3 stable cases ho to `if` / `switch` hi padhne mein aasan hai.", "**Turn every if-else into a pattern?** No. With 2 or 3 stable cases an `if` / `switch` is easier to read."]),
    say: L("'Agar condition algorithm choose karti hai to Strategy: har branch ek class, map se lookup. Agar condition object ke current state pe hai aur transitions hain to State pattern: har state apna behaviour aur next state jaanti hai. 2-3 fixed cases ho to simple switch.'", "'If the condition chooses an algorithm, Strategy: each branch is a class, looked up in a map. If it depends on the current state of the object and there are transitions, the State pattern: each state knows its behaviour and the next state. For 2 or 3 fixed cases a simple switch.'") }),

  Q("14.16", {
    r: ["Two identical requests at once", "UNIQUE constraint decides; conditional UPDATE; lock only if needed"],
    a: L("'Pehle check karo hai ya nahi, phir insert' **kaam nahi karta**: dono ek saath check karke dono insert kar denge. Faisla **DB ka UNIQUE constraint** kare.", "'Check if it exists, then insert' **does not work**: both check at the same time and both insert. Let a **UNIQUE constraint in the DB** decide."),
    run: j`import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

class Orders {
    final Map<String, String> table = new ConcurrentHashMap<>();            // UNIQUE(request_key)
    final AtomicInteger charged = new AtomicInteger();
    String create(String key) {
        if (table.putIfAbsent(key, "PROCESSING") != null) return "duplicate: 409 or the saved result";   // INSERT
        charged.incrementAndGet();
        table.put(key, "DONE");
        return "created";
    }
}
Orders orders = new Orders();
ExecutorService pool = Executors.newFixedThreadPool(2);
CountDownLatch go = new CountDownLatch(1);
Callable<String> click = () -> { go.await(); return orders.create("req-1"); };
Future<String> a = pool.submit(click), b = pool.submit(click);
go.countDown();
System.out.println(new TreeSet<>(List.of(a.get(), b.get())));
System.out.println("charged " + orders.charged + " time");
pool.shutdown();`,
    rt: "Two threads, one winner",
    table: [
      ["Tool", "When"],
      ["UNIQUE(idempotency_key)", "Creating something: best and simplest"],
      ["UPDATE ... WHERE status = 'NEW' (1 or 0 rows)", "Changing a state once"],
      ["SELECT ... FOR UPDATE", "Read, decide, write on one row"],
      ["Redis lock (SET NX PX)", "Several systems; not alone for money: a lock can expire"],
      ["Button disabled in the UI", "Nice for the user, no protection"],
    ],
    after: F(["**Java ka `synchronized`?** Sirf ek JVM mein. 3 pods pe bekaar.", "**`synchronized` in Java?** Only inside one JVM. Useless with 3 pods."],
      ["**Doosri request ko kya jawab?** Pehli khatam ho to wahi saved response; chal rahi ho to 409 / 202.", "**What does the second request get?** The same saved response if the first is finished; 409 / 202 while it is running."]),
    say: L("'Check-then-insert race condition hai. Client idempotency key bhejta hai, DB mein UNIQUE constraint ek ko hi insert karne deta hai; doosre ko duplicate key milta hai aur main saved result return karta hoon. State change ke liye conditional UPDATE. Synchronized multiple instances pe kaam nahi karta.'", "'Check-then-insert is a race condition. The client sends an idempotency key, and the UNIQUE constraint lets only one insert; the other gets a duplicate key error and I return the saved result. For state changes a conditional UPDATE. synchronized does not work with several instances.'") }),

  Q("14.17", {
    r: ["Parking lot", "Vehicle, Spot, Floor, Ticket, ParkingLot; strategy for fee and spot"],
    a: L("Pehle poochho: kitne floors, kaunsi gaadiyan, fee kaise? Phir classes: `Spot`, `Ticket`, `ParkingLot`. **Fee** aur **spot dhundna** badal sakta hai → interface.", "Ask first: how many floors, which vehicles, how is the fee calculated? Then the classes: `Spot`, `Ticket`, `ParkingLot`. The **fee** and **finding a spot** can change → interfaces."),
    run: j`enum Size { BIKE, CAR, TRUCK }
record Vehicle(String number, Size size) { }
class Spot {
    final int id; final Size size; Vehicle vehicle;
    Spot(int id, Size size) { this.id = id; this.size = size; }
    boolean fits(Vehicle v) { return vehicle == null && v.size().ordinal() <= size.ordinal(); }
}
record Ticket(int id, Spot spot, long inMinute) { }
interface Fee { int of(Vehicle v, long minutes); }

class ParkingLot {
    private final List<Spot> spots; private final Fee fee;
    private final Map<Integer, Ticket> open = new HashMap<>();
    private int nextId = 1;
    ParkingLot(List<Spot> spots, Fee fee) { this.spots = spots; this.fee = fee; }

    synchronized Optional<Ticket> park(Vehicle v, long now) {            // two gates, one spot
        Optional<Spot> spot = spots.stream().filter(s -> s.fits(v)).min(Comparator.comparing((Spot s) -> s.size).thenComparing(s -> s.id));
        return spot.map(s -> { s.vehicle = v; Ticket t = new Ticket(nextId++, s, now); open.put(t.id(), t); return t; });
    }
    synchronized int leave(int ticketId, long now) {
        Ticket t = open.remove(ticketId);
        if (t == null) throw new IllegalArgumentException("unknown ticket " + ticketId);
        int amount = fee.of(t.spot().vehicle, now - t.inMinute());
        t.spot().vehicle = null;
        return amount;
    }
}
Fee hourly = (v, min) -> (int) Math.ceil(min / 60.0) * (v.size() == Size.BIKE ? 10 : 30);
ParkingLot lot = new ParkingLot(List.of(new Spot(1, Size.BIKE), new Spot(2, Size.CAR)), hourly);
Ticket bike = lot.park(new Vehicle("B-1", Size.BIKE), 0).orElseThrow();
Ticket car  = lot.park(new Vehicle("C-1", Size.CAR), 0).orElseThrow();
System.out.println("bike on spot " + bike.spot().id + ", car on spot " + car.spot().id);
System.out.println("second car: " + lot.park(new Vehicle("C-2", Size.CAR), 10).map(t -> "parked").orElse("full"));
System.out.println("car pays " + lot.leave(car.id(), 61) + " for 61 minutes");
System.out.println("second car: " + lot.park(new Vehicle("C-2", Size.CAR), 62).map(t -> "parked").orElse("full"));`,
    rt: "Park, full, leave, pay",
    after: F(["**Kai gates, kai servers?** Spot DB mein: `UPDATE spots SET vehicle=? WHERE id=? AND vehicle IS NULL`.", "**Several gates and servers?** Spots in the DB: `UPDATE spots SET vehicle=? WHERE id=? AND vehicle IS NULL`."],
      ["**Spot dhundna O(n)?** Har size ke free spots ki `PriorityQueue`.", "**Finding a spot is O(n)?** A `PriorityQueue` of free spots per size."],
      ["**EV charging?** `Spot` ko features do, ya `ChargingSpot`.", "**EV charging?** Give `Spot` features, or a `ChargingSpot`."]),
    say: L("'Requirements ke baad Vehicle, Spot, Ticket aur ParkingLot. Smallest fitting spot allocate karta hoon, ticket entry time rakhta hai, fee Strategy interface se. Concurrency ke liye allocation atomic: single JVM mein synchronized, warna conditional DB update.'", "'After the requirements: Vehicle, Spot, Ticket and ParkingLot. I allocate the smallest fitting spot, the ticket keeps the entry time, and the fee is a Strategy interface. Allocation must be atomic: synchronized in one JVM, otherwise a conditional DB update.'") }),

  Q("14.18", {
    r: ["BookMyShow", "Hold a seat for 10 min atomically, then pay, then book; UNIQUE(show, seat)"],
    a: L("Asli sawaal ek hi hai: **ek seat do logon ko na bike**. Flow: seat chuno → **10 minute hold** → payment → BOOKED. Payment na aaye to hold khatam.", "There is really one question: **the same seat must not be sold twice**. The flow: choose a seat → **hold it for 10 minutes** → pay → BOOKED. No payment: the hold expires."),
    run: j`enum SeatStatus { FREE, HELD, BOOKED }
class Seat { SeatStatus status = SeatStatus.FREE; String user; long heldUntil; }
class Show {
    private final Map<String, Seat> seats = new TreeMap<>();
    Show(String... names) { for (String n : names) seats.put(n, new Seat()); }

    synchronized boolean hold(String user, List<String> names, long now) {        // all or nothing
        for (String n : names) if (!free(seats.get(n), now)) return false;
        for (String n : names) { Seat s = seats.get(n); s.status = SeatStatus.HELD; s.user = user; s.heldUntil = now + 10; }
        return true;
    }
    synchronized boolean confirm(String user, List<String> names, long now) {     // after the payment
        for (String n : names) { Seat s = seats.get(n); if (s.status != SeatStatus.HELD || !user.equals(s.user) || s.heldUntil <= now) return false; }
        names.forEach(n -> seats.get(n).status = SeatStatus.BOOKED);
        return true;
    }
    private boolean free(Seat s, long now) { return s.status == SeatStatus.FREE || (s.status == SeatStatus.HELD && s.heldUntil <= now); }
}
Show show = new Show("A1", "A2", "A3");
System.out.println("Asha holds A1, A2:  " + show.hold("Asha", List.of("A1", "A2"), 0));
System.out.println("Ravi holds A2, A3:  " + show.hold("Ravi", List.of("A2", "A3"), 5));
System.out.println("Ravi after 10 min:  " + show.hold("Ravi", List.of("A2", "A3"), 11));
System.out.println("Asha pays too late: " + show.confirm("Asha", List.of("A1", "A2"), 12) + " -> refund");
System.out.println("Ravi pays in time:  " + show.confirm("Ravi", List.of("A2", "A3"), 15));`,
    rt: "Hold, expire, confirm",
    code: j`movies, theatres, screens, seats(screen_id, row, no)
shows(id, movie_id, screen_id, starts_at)
show_seats(show_id, seat_id, status, held_by, held_until, PRIMARY KEY (show_id, seat_id))
bookings(id, user_id, show_id, status, payment_id)

UPDATE show_seats SET status = 'HELD', held_by = :u, held_until = now() + interval '10 minutes'
WHERE show_id = :s AND seat_id IN (:seats)
  AND (status = 'FREE' OR (status = 'HELD' AND held_until < now()));
-- updated rows must equal the number of seats, otherwise ROLLBACK`,
    ct: "Tables and the atomic hold",
    after: F(["**Blockbuster ki pehli minute?** Virtual waiting queue, seat map Redis se, hold Redis `SET NX EX 600` + final booking DB mein.", "**The first minute of a blockbuster?** A virtual waiting queue, the seat map from Redis, holds with Redis `SET NX EX 600` + the final booking in the DB."]),
    say: L("'Core concurrency hai. show_seats table mein atomic conditional update se seats 10 minute ke liye HELD, all or nothing. Payment success pe BOOKED, timeout pe wapas free. Browsing read-heavy hai to cache, booking path strongly consistent DB pe.'", "'The core is concurrency. An atomic conditional update on show_seats holds the seats for 10 minutes, all or nothing. After payment BOOKED, after the timeout free again. Browsing is read-heavy, so cached; the booking path uses a strongly consistent DB.'") }),

  Q("14.19", {
    r: ["Transfer API", "Idempotency key, one transaction, lock in ID order, ledger rows"],
    a: L("Chaar cheezein bolo: **idempotency, ek transaction, lock ka fixed order, ledger**.", "Say four things: **idempotency, one transaction, a fixed lock order, a ledger**."),
    code: j`POST /transfers      Idempotency-Key: 8f1c...
{ "fromAccount": 1, "toAccount": 2, "amount": "500.00", "currency": "INR" }
201 { "transferId": 77, "status": "COMPLETED" }      422 insufficient funds

@Transactional
public Transfer transfer(String key, TransferRequest r) {
    if (r.from().equals(r.to()) || r.amount().signum() <= 0) throw new BadRequestException("invalid transfer");
    Transfer t = transfers.saveAndFlush(new Transfer(key, r));     // UNIQUE(key): a duplicate request fails here

    Long first = Math.min(r.from(), r.to()), second = Math.max(r.from(), r.to());
    accounts.findForUpdate(first);                                 // always the smaller ID first: no deadlock
    accounts.findForUpdate(second);

    if (accounts.debit(r.from(), r.amount()) == 0) throw new InsufficientFundsException();   // rollback of all
    accounts.credit(r.to(), r.amount());
    ledger.save(debit(t, r));
    ledger.save(credit(t, r));                                     // the sum of the ledger is always 0
    return t.completed();
}`,
    ct: "API and service",
    run: j`import java.util.concurrent.*;

class Account { final int id; int balance; Account(int id, int b) { this.id = id; balance = b; } }
static boolean transfer(Account from, Account to, int amount) {
    Account first = from.id < to.id ? from : to, second = first == from ? to : from;
    synchronized (first) { synchronized (second) {                 // same order in every thread: no deadlock
        if (from.balance < amount) return false;
        from.balance -= amount; to.balance += amount;
        return true;
    } }
}
Account a = new Account(1, 1000), b = new Account(2, 1000);
ExecutorService pool = Executors.newFixedThreadPool(4);
List<Callable<Boolean>> tasks = new ArrayList<>();
for (int i = 0; i < 200; i++) { tasks.add(() -> transfer(a, b, 10)); tasks.add(() -> transfer(b, a, 10)); }
pool.invokeAll(tasks);
pool.shutdown();
System.out.println("total is still " + (a.balance + b.balance));`,
    rt: "400 transfers in both directions",
    after: F(["**Do alag banks / services?** Ek transaction possible nahi: debit → PENDING → credit, fail to refund (saga).", "**Two different banks / services?** One transaction is not possible: debit → PENDING → credit, refund on failure (saga)."],
      ["**Amount ka type?** `BigDecimal` ya paise mein `long`. `double` kabhi nahi.", "**The type of the amount?** `BigDecimal` or `long` in paise. Never `double`."]),
    say: L("'Idempotency-Key ke saath POST. Ek DB transaction mein dono accounts ID order mein lock, conditional debit, credit aur double-entry ledger. Balance kam ho to rollback aur 422. Duplicate key pe purana result. Alag services ho to saga.'", "'A POST with an Idempotency-Key. In one DB transaction I lock both accounts in ID order, do a conditional debit, a credit and double-entry ledger rows. Low balance means rollback and 422. A duplicate key returns the earlier result. Across services I use a saga.'") }),

  Q("14.20", {
    r: ["Notification service", "UNIQUE event ID, queue per channel, retry with backoff, DLT"],
    a: L("Teen musibat: **duplicate** (user ko 2 SMS), **provider down**, aur **ek slow channel sabko roke**. Design inhi teen ka jawab hai.", "Three troubles: **duplicates** (2 SMS to a user), the **provider is down**, and **one slow channel blocks the others**. The design answers these three."),
    fig: D.notifySys,
    run: j`class Notifier {
    final Set<String> sent = new HashSet<>();                          // UNIQUE(event_id, channel)
    final List<String> dlt = new ArrayList<>();
    int providerCalls = 0;
    void send(String eventId, String channel, int failFirst) {
        String key = eventId + ":" + channel;
        if (sent.contains(key)) { System.out.println(key + " duplicate, skipped"); return; }
        int waitSec = 1;
        for (int attempt = 1; attempt <= 3; attempt++) {
            providerCalls++;
            if (attempt > failFirst) { sent.add(key); System.out.println(key + " sent, attempt " + attempt); return; }
            System.out.println(key + " failed, next try in " + waitSec + " s");
            waitSec *= 2;                                              // backoff: 1, 2, 4
        }
        dlt.add(key);
    }
}
Notifier n = new Notifier();
n.send("order-7", "SMS", 1);
n.send("order-7", "SMS", 0);
n.send("order-8", "EMAIL", 9);
System.out.println("DLT " + n.dlt + ", provider calls " + n.providerCalls);`,
    rt: "Duplicate, retry, dead letter",
    code: j`notifications(id, event_id, user_id, channel, status, attempts, next_try_at, UNIQUE (event_id, channel))
templates(id, channel, language, body)     preferences(user_id, channel, enabled, quiet_from, quiet_to)
status: PENDING -> SENT -> DELIVERED (provider webhook) | FAILED`,
    ct: "Tables",
    after: F(["**OTP aur marketing ek queue mein?** Nahi: OTP ki alag high-priority queue.", "**OTP and marketing in one queue?** No: a separate high-priority queue for OTPs."],
      ["**Provider ne bheja par timeout aaya?** Retry se duplicate: provider ka idempotency key use karo. Uske bina 100% guarantee nahi.", "**The provider sent it but we got a timeout?** The retry sends it twice: use the provider's idempotency key. Without it there is no 100% guarantee."],
      ["**Provider poora down?** Circuit breaker + doosra provider.", "**The provider is completely down?** Circuit breaker + a second provider."]),
    say: L("'Services event publish karti hain; notification service event_id + channel pe unique constraint se dedupe karti hai, preferences aur template lagati hai, aur channel-wise topic mein daalti hai. Workers exponential backoff se retry, phir DLT. Provider fallback circuit breaker ke saath, delivery status webhook se.'", "'Services publish events; the notification service removes duplicates with a unique constraint on event_id + channel, applies preferences and a template, and puts it into a topic per channel. Workers retry with exponential backoff, then a DLT. A fallback provider with a circuit breaker, and delivery status by webhook.'") }),

  Q("14.21", {
    r: ["Social feed", "Fan-out on write for normal users, on read for celebrities; Redis lists; CDN"],
    a: L("Feed padhna bahut zyada hota hai, to feed **pehle se bana ke** rakho (fan-out on write). Par 5 crore followers wale star ke liye nahi: uski posts **padhte waqt** jodo. **Hybrid**.", "Feeds are read very often, so **prepare them in advance** (fan-out on write). But not for a star with 50 million followers: merge those posts **while reading**. **Hybrid**."),
    fig: D.feedPic,
    run: j`class Feed {
    static final int CELEBRITY = 3;                                        // follower limit in this demo
    final Map<String, Set<String>> followers = new HashMap<>(), following = new HashMap<>();
    final Map<String, Deque<Integer>> posts = new HashMap<>(), ready = new HashMap<>();
    int nextId = 1, writes = 0;
    void follow(String who, String whom) {
        followers.computeIfAbsent(whom, k -> new TreeSet<>()).add(who);
        following.computeIfAbsent(who, k -> new TreeSet<>()).add(whom);
    }
    boolean celebrity(String u) { return followers.getOrDefault(u, Set.of()).size() >= CELEBRITY; }
    void post(String user) {
        int id = nextId++;
        posts.computeIfAbsent(user, k -> new ArrayDeque<>()).addFirst(id);
        if (celebrity(user)) return;                                       // no fan-out
        for (String f : followers.getOrDefault(user, Set.of())) { ready.computeIfAbsent(f, k -> new ArrayDeque<>()).addFirst(id); writes++; }
    }
    List<Integer> read(String user) {
        Stream<Integer> stars = following.getOrDefault(user, Set.of()).stream().filter(this::celebrity)
            .flatMap(c -> posts.getOrDefault(c, new ArrayDeque<>()).stream());
        return Stream.concat(ready.getOrDefault(user, new ArrayDeque<>()).stream(), stars)
            .sorted(Comparator.reverseOrder()).limit(10).toList();
    }
}
Feed f = new Feed();
f.follow("ravi", "asha"); f.follow("ravi", "star"); f.follow("neha", "star"); f.follow("amit", "star");
f.post("asha"); f.post("star"); f.post("asha");
System.out.println("feed of ravi: " + f.read("ravi") + ", feed writes: " + f.writes);
System.out.println("feed of neha: " + f.read("neha"));`,
    rt: "Hybrid fan-out",
    table: [
      ["Part", "Choice"],
      ["Users, posts, follows", "Sharded SQL or Cassandra; follows(follower_id, followee_id)"],
      ["Photos, videos", "S3 + CDN, only the URL in the DB; upload with a pre-signed URL"],
      ["Ready feeds", "Redis list of the last 500 post IDs per active user"],
      ["Fan-out", "Kafka + workers, async"],
      ["Likes, comments", "Counter in Redis, written to the DB in batches"],
      ["Paging", "Cursor (last post ID), not OFFSET"],
    ],
    after: F(["**Jo user mahino se nahi aaya?** Uska feed pehle se mat banao, login pe banao.", "**A user who has not logged in for months?** Do not prepare the feed, build it at login."],
      ["**Post delete?** IDs feed mein reh jaate hain; padhte waqt filter karo.", "**A deleted post?** The IDs stay in feeds; filter them while reading."],
      ["**Consistency?** Eventual: post 5 second late dikhe to theek hai.", "**Consistency?** Eventual: it is fine if a post shows up 5 seconds late."]),
    say: L("'Requirements aur scale ke baad: posts service, follow graph, feed service. Normal users ke liye fan-out on write se follower ke Redis feed mein post ID, celebrities ke liye read time pe merge. Media S3 aur CDN pe, fan-out Kafka workers se async, cursor pagination, eventual consistency.'", "'After requirements and scale: a post service, a follow graph and a feed service. For normal users fan-out on write puts the post ID into each follower's Redis feed, for celebrities I merge at read time. Media on S3 and a CDN, async fan-out with Kafka workers, cursor pagination, eventual consistency.'") }),

  Q("14.22", {
    r: ["DRY and KISS", "One place for each piece of knowledge; the simplest thing that works"],
    a: L("**DRY** (Don't Repeat Yourself): ek rule ek hi jagah. **KISS** (Keep It Simple): sabse aasan solution jo kaam kare. **YAGNI**: jo aaj nahi chahiye mat banao.", "**DRY** (Don't Repeat Yourself): one rule in one place. **KISS** (Keep It Simple): the simplest solution that works. **YAGNI**: do not build what you do not need today."),
    run: j`// Not DRY: the GST rule is in two places, one will be forgotten
double invoiceTotal = 1000 + 1000 * 0.18;
double cartTotal    = 1000 + 1000 * 0.18;

class Price {                                       // DRY: one place
    static final double GST = 0.18;
    static double withGst(double p) { return p * (1 + GST); }
}
System.out.println(invoiceTotal + " " + cartTotal + " " + Price.withGst(1000));

// KISS
boolean clever = Optional.of(5).map(n -> n % 2).filter(r -> r == 0).isPresent();
boolean simple = 5 % 2 == 0;
System.out.println(clever + " " + simple);`,
    rt: "Before and after",
    after: F(["**DRY zyada ho jaaye to?** Do cheezein sirf **dikhne mein** same hon to unhe jodna galat hai: baad mein alag badlengi. Rule of three: teesri baar pe nikaalo.", "**Too much DRY?** If two things only **look** the same, joining them is wrong: they will change differently. Rule of three: extract it the third time."],
      ["**Microservices mein shared DTO library?** Thodi duplication coupling se behtar.", "**A shared DTO library in microservices?** Some duplication is better than coupling."]),
    say: L("'DRY matlab har business rule ka ek hi source, taaki change ek jagah ho. KISS matlab simplest readable solution. Dono mein balance: premature abstraction duplication se bhi mehnga pad sakta hai.'", "'DRY means a single source for each business rule, so a change happens in one place. KISS means the simplest readable solution. I balance both: a premature abstraction can cost more than duplication.'") }),

  Q("14.23", {
    r: ["Factory", "One place decides which class to create; the caller sees the interface"],
    a: L("Caller bolta hai 'mujhe EMAIL wala do', **kaunsi class** banegi yeh factory jaanti hai. `new` ek jagah simat jaata hai.", "The caller says 'give me the EMAIL one'; the factory knows **which class** to create. All the `new` calls are in one place."),
    run: j`interface Notification { String send(String to); }
class Email implements Notification { public String send(String to) { return "email to " + to; } }
class Sms   implements Notification { public String send(String to) { return "sms to " + to; } }

class NotificationFactory {
    private static final Map<String, Supplier<Notification>> MAKERS = new HashMap<>();
    static { MAKERS.put("EMAIL", Email::new); MAKERS.put("SMS", Sms::new); }
    static void register(String type, Supplier<Notification> maker) { MAKERS.put(type, maker); }   // open for new types
    static Notification create(String type) {
        Supplier<Notification> m = MAKERS.get(type);
        if (m == null) throw new IllegalArgumentException("unknown type " + type);
        return m.get();
    }
}
NotificationFactory.register("PUSH", () -> to -> "push to " + to);
for (String t : List.of("EMAIL", "SMS", "PUSH")) System.out.println(NotificationFactory.create(t).send("Asha"));
try { NotificationFactory.create("FAX"); } catch (IllegalArgumentException e) { System.out.println(e.getMessage()); }`,
    rt: "A factory without if-else",
    table: [
      ["Kind", "Idea"],
      ["Simple factory", "One method that returns the right object (above)"],
      ["Factory method", "Subclasses decide: abstract createDialog()"],
      ["Abstract factory", "Creates a family: DarkButton + DarkMenu"],
    ],
    after: F(["**Factory vs Strategy?** Factory object **banata** hai, Strategy use **kaam** karwata hai. Aksar saath.", "**Factory vs Strategy?** A factory **creates** the object, a strategy **does the work**. Often used together."],
      ["**JDK mein?** `List.of()`, `Calendar.getInstance()`, `LoggerFactory.getLogger()` (SLF4J).", "**In the JDK?** `List.of()`, `Calendar.getInstance()`, and `LoggerFactory.getLogger()` (SLF4J)."]),
    say: L("'Factory object creation ko ek jagah rakhta hai aur caller sirf interface jaanta hai. Type ke basis pe Supplier map se object deta hoon. Fayda: naya type add karne pe callers nahi badalte. Spring ka BeanFactory iska bada example hai.'", "'A factory keeps object creation in one place, and the caller knows only the interface. I return the object from a map of Suppliers by type. The benefit: callers do not change when a new type is added. The BeanFactory of Spring is a big example.'") }),

  Q("14.24", {
    r: ["Observer", "Subject tells all subscribers; @EventListener, Kafka on a larger scale"],
    a: L("YouTube channel: naya video aaya, sab **subscribers** ko khabar. Channel ko nahi pata subscribers kya karte hain.", "A YouTube channel: a new video, and all **subscribers** are told. The channel does not know what they do with it."),
    run: j`interface Listener { void onOrder(String id); }
class OrderService {
    private final List<Listener> listeners = new java.util.concurrent.CopyOnWriteArrayList<>();
    void subscribe(Listener l) { listeners.add(l); }
    void place(String id) {
        System.out.println("order " + id + " saved");
        for (Listener l : listeners) {
            try { l.onOrder(id); }                                    // one bad listener must not stop the others
            catch (RuntimeException e) { System.out.println("  listener failed: " + e.getMessage()); }
        }
    }
}
OrderService s = new OrderService();
s.subscribe(id -> System.out.println("  email for " + id));
s.subscribe(id -> { throw new IllegalStateException("sms gateway down"); });
s.subscribe(id -> System.out.println("  stock updated for " + id));
s.place("7");`,
    rt: "One event, three listeners",
    code: j`public record OrderPlaced(Long orderId) { }

events.publishEvent(new OrderPlaced(o.getId()));                       // ApplicationEventPublisher

@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)     // only if the order was really saved
@Async
public void sendMail(OrderPlaced e) { ... }`,
    ct: "In Spring",
    after: F(["**Observer vs pub/sub (Kafka)?** Observer ek JVM mein, seedha call. Pub/sub mein beech mein broker, alag services, message bachta hai.", "**Observer vs pub/sub (Kafka)?** An observer is a direct call inside one JVM. Pub/sub has a broker in between, separate services, and the message is stored."],
      ["**`@EventListener` async hai?** Nahi, default synchronous: usi thread aur transaction mein.", "**Is `@EventListener` async?** No, it is synchronous by default: the same thread and transaction."]),
    say: L("'Observer mein subject apne registered listeners ko state change pe notify karta hai, unhe jaane bina. Spring mein ApplicationEventPublisher aur @EventListener. Order placed hone pe email aur analytics isse decouple karta hoon, AFTER_COMMIT phase ke saath.'", "'In Observer the subject notifies its registered listeners about a change without knowing them. In Spring: ApplicationEventPublisher and @EventListener. I use it to decouple email and analytics from placing an order, with the AFTER_COMMIT phase.'") }),

  Q("14.25", {
    r: ["Adapter", "Wraps a foreign interface so it fits yours; third-party gateways"],
    a: L("Charger ka plug adapter: socket aur plug nahi milte, **beech mein adapter**. Code mein: third-party library ka method tumhare interface jaisa nahi, to ek class wrap karti hai.", "A plug adapter: the socket and plug do not fit, so you put an **adapter in between**. In code: the method of a third-party library does not match your interface, so a class wraps it."),
    run: j`interface PaymentGateway { boolean pay(String orderId, double rupees); }        // what our code wants

class RazorSdk {                                                              // foreign code, cannot be changed
    Map<String, Object> createCharge(long paise, String currency, String receipt) {
        return Map.of("status", paise > 0 ? "captured" : "failed", "receipt", receipt);
    }
}
class RazorAdapter implements PaymentGateway {
    private final RazorSdk sdk;
    RazorAdapter(RazorSdk sdk) { this.sdk = sdk; }
    public boolean pay(String orderId, double rupees) {
        var r = sdk.createCharge(Math.round(rupees * 100), "INR", orderId);   // rupees -> paise
        return "captured".equals(r.get("status"));                           // their status -> our boolean
    }
}
PaymentGateway gateway = new RazorAdapter(new RazorSdk());
System.out.println("order-7 paid: " + gateway.pay("order-7", 499.50));`,
    rt: "Adapter for a payment SDK",
    after: F(["**Fayda?** Gateway badla to sirf ek nayi adapter class. Test mein fake gateway aasan.", "**The benefit?** Changing the gateway means one new adapter class. A fake gateway in tests is easy."],
      ["**Adapter vs facade?** Adapter interface **badalta** hai taaki fit ho; facade complex system ko **simple** banata hai.", "**Adapter vs facade?** An adapter **converts** an interface so it fits; a facade makes a complex system **simple**."],
      ["**JDK mein?** `InputStreamReader`: bytes → characters. `Arrays.asList`.", "**In the JDK?** `InputStreamReader`: bytes → characters. `Arrays.asList`."]),
    say: L("'Adapter do incompatible interfaces ko jodta hai. Payment gateway ka SDK apne PaymentGateway interface ke peeche wrap karta hoon, to business code SDK pe depend nahi karta aur provider badalna aasan hai. Spring MVC ka HandlerAdapter bhi yahi hai.'", "'An adapter connects two incompatible interfaces. I wrap the SDK of the payment gateway behind my own PaymentGateway interface, so the business code does not depend on the SDK and changing the provider is easy. HandlerAdapter in Spring MVC is the same idea.'") }),

  Q("14.26", {
    r: ["Disaster recovery", "Set RTO and RPO, replicate data, warm standby, DNS failover, practise it"],
    a: L("Pehle do number poochho: **RTO** = kitni der band reh sakte hain, **RPO** = kitna data kho sakte hain. Inhi se design aur kharcha tay hota hai.", "First ask for two numbers: **RTO** = how long may we be down, **RPO** = how much data may we lose. They decide the design and the cost."),
    fig: D.drPic,
    table: [
      ["Strategy", "RTO", "RPO", "Cost"],
      ["Backup and restore", "Hours", "Hours", "Lowest"],
      ["Pilot light (DB replica on, apps off)", "Tens of minutes", "Minutes", "Low"],
      ["Warm standby (small running copy)", "Minutes", "Seconds", "Medium"],
      ["Active-active", "Almost 0", "Almost 0", "Highest, write conflicts"],
    ],
    how: [
      L("Infra code mein (Terraform): doosri region ek command se.", "Infrastructure as code (Terraform): the second region with one command."),
      L("Data: cross-region DB replica, S3 replication, Kafka MirrorMaker 2. Backups **alag account** mein (ransomware).", "Data: a cross-region DB replica, S3 replication, Kafka MirrorMaker 2. Backups in **another account** (ransomware)."),
      L("Failover: health check → replica ko primary banao → DNS / global LB switch (chhota TTL).", "Failover: health check → promote the replica → switch DNS / global LB (short TTL)."),
      L("Likha hua runbook aur har 3-6 mahine **drill**. Bina test ka DR plan sirf kaagaz hai.", "A written runbook and a **drill** every 3 to 6 months. A DR plan without tests is only paper."),
      L("Wapas aana (failback) bhi plan karo.", "Plan the way back (failback) too."),
    ],
    after: F(["**Async replication mein kya khota hai?** Aakhri kuch second ke writes. Payment ke liye reconcile karo.", "**What is lost with async replication?** The writes of the last seconds. For payments reconcile them."],
      ["**Multi-AZ aur multi-region?** AZ = ek data centre girna, region = poora shehar. Pehle Multi-AZ.", "**Multi-AZ vs multi-region?** AZ = one data centre fails, region = the whole area. Do Multi-AZ first."]),
    say: L("'Business se RTO aur RPO leta hoon aur services ko tiers mein baant-ta hoon: payment ke liye warm standby ya active-active, reports ke liye backup-restore. Cross-region replication, IaC, DNS failover aur regular DR drills. Data consistency ke liye failover ke baad reconciliation.'", "'I get RTO and RPO from the business and put services into tiers: warm standby or active-active for payments, backup and restore for reports. Cross-region replication, IaC, DNS failover and regular DR drills. After a failover, reconciliation for data consistency.'") }),

  Q("14.27", {
    r: ["Payment system: UPI + cards", "Payment state machine, strategy per method, webhook, ledger, reconciliation"],
    a: L("UPI **async** hai (user apne phone pe approve karta hai), card mein **redirect + OTP (3DS)**. Dono ko ek hi **state machine** ke peeche chhupao.", "UPI is **async** (the user approves on the phone), a card has a **redirect + OTP (3DS)**. Hide both behind one **state machine**."),
    run: j`enum St { CREATED, PENDING, SUCCESS, FAILED }
record Payment(String id, String method, int paise) { }
interface Method { String start(Payment p); }                                   // what the client must do next

class PaymentSystem {
    final Map<String, Method> methods = Map.of(
        "UPI",  p -> "open upi://pay?tr=" + p.id(),
        "CARD", p -> "redirect to the bank page (OTP)");
    final Map<String, St> status = new TreeMap<>();
    final Map<String, Payment> byKey = new HashMap<>();
    final List<String> ledger = new ArrayList<>();

    String pay(String key, String method, int paise) {
        Payment p = byKey.get(key);
        if (p == null) { p = new Payment("pay-" + (byKey.size() + 1), method, paise); byKey.put(key, p); status.put(p.id(), St.PENDING); }
        return p.id() + ": " + methods.get(method).start(p);
    }
    void webhook(String id, boolean ok, int paise) {
        if (status.get(id) != St.PENDING) return;                               // late or duplicate
        status.put(id, ok ? St.SUCCESS : St.FAILED);
        if (ok) { ledger.add("customer -" + paise); ledger.add("merchant +" + paise); }
    }
}
PaymentSystem s = new PaymentSystem();
System.out.println(s.pay("k1", "UPI", 50000));
System.out.println(s.pay("k1", "UPI", 50000) + "   (same key: same payment)");
System.out.println(s.pay("k2", "CARD", 9900));
s.webhook("pay-1", true, 50000);
s.webhook("pay-1", true, 50000);                                                // twice
s.webhook("pay-2", false, 9900);
System.out.println(s.status + " " + s.ledger);`,
    rt: "One state machine for both methods",
    table: [
      ["Part", "Design"],
      ["API", "POST /payments with an Idempotency-Key, GET /payments/{id}"],
      ["Methods", "Strategy: UPI intent / collect, card with 3DS"],
      ["Cards", "Token from the gateway, never the card number (PCI-DSS)"],
      ["Several gateways", "Router: success rate, cost; circuit breaker + fallback for new payments"],
      ["Result", "Signed webhook + status polling for PENDING"],
      ["Money", "Double-entry ledger, append-only"],
      ["Every day", "Reconciliation with the bank / gateway file"],
    ],
    after: F(["**User ka paisa kata par status PENDING?** Status API poll; final na mile to auto-refund, T+N din mein.", "**The money left the user's account but the status is PENDING?** Poll the status API; without a final answer, an automatic refund after the defined days."],
      ["**Gateway timeout pe doosre gateway se try?** Pehle pakka karo pehla fail hua, warna double charge.", "**Try a second gateway after a timeout?** First make sure the first one failed, otherwise you charge twice."]),
    say: L("'Payment ek state machine hai: CREATED, PENDING, SUCCESS, FAILED. UPI aur card alag strategies hain, same interface pe. Create idempotent, final status signed webhook aur polling se, paise double-entry ledger mein, aur daily reconciliation. Card data tokenised taaki PCI scope kam rahe.'", "'A payment is a state machine: CREATED, PENDING, SUCCESS, FAILED. UPI and card are strategies on the same interface. Creation is idempotent, the final status comes from a signed webhook and polling, money is in a double-entry ledger, with daily reconciliation. Card data is tokenised to keep the PCI scope small.'") }),

  Q("14.28", {
    r: ["Type a URL and press Enter", "DNS, TCP, TLS, HTTP request, server, response, render"],
    a: L("Order yaad rakho: **pata dhundo → haath milao → taala lagao → maango → banao → dikhao**.", "Remember the order: **find the address → shake hands → lock → ask → prepare → show**."),
    fig: D.urlJourney,
    how: [
      L("**URL + cache:** browser cache, HSTS (http → https).", "**URL + cache:** browser cache, HSTS (http → https)."),
      L("**DNS:** browser / OS cache → resolver → root → `.com` → domain ka server: IP milta hai.", "**DNS:** browser / OS cache → resolver → root → `.com` → the server of the domain: you get the IP."),
      L("**TCP:** SYN, SYN-ACK, ACK (HTTP/3 mein QUIC over UDP).", "**TCP:** SYN, SYN-ACK, ACK (HTTP/3 uses QUIC over UDP)."),
      L("**TLS:** certificate check, shared key banti hai.", "**TLS:** check the certificate, agree on a shared key."),
      L("**HTTP:** `GET /`, headers, cookies → CDN / load balancer → Spring Boot (**Q8.2**) → DB.", "**HTTP:** `GET /`, headers, cookies → CDN / load balancer → Spring Boot (**Q8.2**) → DB."),
      L("**Render:** HTML → DOM, CSS → CSSOM, JS, layout, paint; images aur API calls alag requests.", "**Render:** HTML → DOM, CSS → CSSOM, JS, layout, paint; images and API calls are separate requests."),
    ],
    after: F(["**DNS TCP ya UDP?** Aksar UDP port 53; bade jawab TCP, aur DoH HTTPS pe.", "**Does DNS use TCP or UDP?** Usually UDP port 53; large answers TCP, and DoH over HTTPS."],
      ["**Doosri baar fast kyun?** DNS cache, open connection (keep-alive), browser cache, CDN.", "**Why is the second visit faster?** DNS cache, open connection (keep-alive), browser cache, CDN."],
      ["**HTTP/1.1 vs HTTP/2?** HTTP/2 ek connection pe kai requests parallel, headers compressed.", "**HTTP/1.1 vs HTTP/2?** HTTP/2 sends many parallel requests over one connection, with compressed headers."]),
    say: L("'DNS se IP, TCP three-way handshake, TLS handshake, phir HTTP request. Load balancer se app server, jahan DispatcherServlet controller tak le jaata hai, DB se data aata hai. Response pe browser HTML parse karke DOM banata hai, CSS aur JS load karta hai aur page paint karta hai.'", "'DNS gives the IP, then the TCP three-way handshake, the TLS handshake and the HTTP request. The load balancer sends it to an app server, where the DispatcherServlet calls the controller and data comes from the DB. The browser parses the HTML into the DOM, loads CSS and JS and paints the page.'") }),
];
