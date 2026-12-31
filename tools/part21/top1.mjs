// Part 21: Interview Q&A. Cards: most-asked questions: introduction, core Java, multithreading. Q(id): topic.question, as in questions.json.
import * as D from "./diagrams.mjs";
import { race, chm, poolFlow, deadlock } from "../part20/diagrams.mjs";
import { L, Q, F, j } from "./lang.mjs";

export const cards = [
      Q("18.2", {
        a: L("Yeh life story nahi, **60 se 90 second ka trailer** hai. Interviewer agla sawaal isi mein se uthata hai, isliye wahi cheezein bolo jin pe tum detail mein baat kar sakte ho.",
          "This is not your life story, it is a **60 to 90 second trailer**. The interviewer picks the next question from it, so mention only what you can discuss in detail."),
        fig: D.introduce,
        pts: [
          L("**Present:** naam, role, experience, main skills.", "**Present:** name, role, experience, main skills."),
          L("**Past:** 1-2 projects. Problem kya thi, tumne kya banaya, kya result aaya (number ho to best).", "**Past:** 1 or 2 projects. What the problem was, what you built, what the result was (a number is best)."),
          L("**Strength:** ek cheez jo tum achhe se karte ho, proof ke saath.", "**Strength:** one thing you do well, with proof."),
          L("**Why here:** is role se kaise match karta hai.", "**Why here:** how it matches this role."),
        ],
        after: [
          { t: "sub", x: "Sample answer (4+ years, Java backend)" },
          { t: "p", x: L("'Main Vaibhaw hoon, Java backend developer, 4 saal se zyada experience ke saath, mainly **Java, Spring Boot aur microservices** mein.", "'I am Vaibhaw, a Java backend developer with more than 4 years of experience, mainly in **Java, Spring Boot and microservices**.") },
          { t: "p", x: L("Recently maine ek multi-tenant authentication system pe kaam kiya: JWT, role-based access aur Redis se token management. Usse pehle CRM product ke REST APIs banaye aur Cashfree payment gateway integrate kiya, jahan retry aur fallback se transaction failures 15% kam hue.", "Recently I worked on a multi-tenant authentication system: JWT, role-based access and token management with Redis. Before that I built REST APIs for a CRM product and integrated the Cashfree payment gateway, where retries and fallbacks reduced transaction failures by 15%.") },
          { t: "p", x: L("Meri strength hai reliable backend banana, yaani failure cases pehle se sochna. Ab main aisa role chahta hoon jahan scale aur system design pe aur kaam karun, isliye yeh position mujhe achhi lagi.'", "My strength is building reliable backends, which means thinking about failure cases in advance. Now I want a role with more work on scale and system design, and that is why this position interests me.'") },
          { t: "p", x: L("Resume ki har line ke cross-questions **Part 18** mein hain.", "Cross-questions on every line of the resume are in **Part 18**.") },
          ...F(
            ["Is project mein tumhara **khud ka** contribution kya tha? ('hum' nahi, 'maine' bolo)", "What was **your own** contribution in this project? (say 'I', not 'we')"],
            ["15% kaise measure kiya? Number bola hai to uska hisaab ready rakho.", "How did you measure the 15%? If you say a number, be ready to explain it."],
            ["Sabse mushkil bug ya challenge kya tha?", "What was the hardest bug or challenge?"],
          ),
        ],
        bad: [
          L("Poora resume padh ke sunana, ya 3-4 minute bolna.", "Reading out the whole resume, or talking for 3 to 4 minutes."),
          L("Family, hobbies aur school se shuru karna.", "Starting with family, hobbies and school."),
          L("Aisi technology ka naam lena jispe agla sawaal nahi jhel sakte.", "Naming a technology you cannot answer the next question on."),
        ],
        say: L("'Present, past, strength, why here: chaar hisse, 90 second. Ratta nahi, flow yaad rakho.'", "'Present, past, strength, why here: four parts, 90 seconds. Remember the flow, do not memorise it word for word.'") }),
      Q("2.1", {
        a: L("HashMap andar se ek **array of buckets** (`Node[] table`) hai. Key ka hash batata hai ki kis bucket mein jaana hai, isliye `get` aur `put` average **O(1)** hain. Library socho: hash batata hai kaunsi shelf, `equals()` batata hai kaunsi kitaab.",
          "Inside, a HashMap is an **array of buckets** (`Node[] table`). The hash of the key tells which bucket to use, so `get` and `put` are **O(1)** on average. Think of a library: the hash tells you the shelf, `equals()` tells you the exact book."),
        fig: [D.hashmap, D.resize],
        how: [
          L("**Hashing:** `hash = h ^ (h >>> 16)`. Upar ke bits neeche mix hote hain, kyunki index sirf neeche ke bits se banta hai.", "**Hashing:** `hash = h ^ (h >>> 16)`. The upper bits are mixed into the lower ones, because the index uses only the lower bits."),
          L("**Index:** `(n - 1) & hash`. Capacity hamesha power of 2 hoti hai, isliye yeh `hash % n` ka fast version hai.", "**Index:** `(n - 1) & hash`. The capacity is always a power of 2, so this is a fast version of `hash % n`."),
          L("**Bucket khaali hai:** naya node seedha rakh do.", "**The bucket is empty:** put the new node there."),
          L("**Collision:** bucket mein pehle se node hai. Hash same aur `equals()` true to value **replace**, warna chain ke end mein naya node.", "**Collision:** the bucket already has a node. If the hash is the same and `equals()` is true, the value is **replaced**; otherwise a new node goes to the end of the chain."),
          L("**Treeification (Java 8):** chain 8 nodes se lambi ho aur table ki size kam se kam 64 ho to chain **red-black tree** ban jaati hai: worst case O(n) se O(log n). Table chhoti ho to tree ki jagah resize hota hai.", "**Treeification (Java 8):** when a chain grows beyond 8 nodes and the table size is at least 64, the chain becomes a **red-black tree**: the worst case goes from O(n) to O(log n). With a smaller table it resizes instead."),
          L("**Rehashing / resize:** size `capacity * 0.75` se upar gayi to table **double** hoti hai aur nodes baant diye jaate hain. Stored hash dobara use hota hai, `hashCode()` dobara call nahi hota.", "**Rehashing / resize:** when the size goes above `capacity * 0.75`, the table **doubles** and the nodes are redistributed. The stored hash is reused, `hashCode()` is not called again."),
        ],
        table: [
          ["Default", "Value"],
          ["Initial capacity", "16 (the table is created on the first put)"],
          ["Load factor", "0.75, so the first resize happens on the 13th entry"],
          ["Treeify / untreeify", "above 8 nodes with table 64+ / back to a list at 6 or fewer on resize"],
          ["null key", "One allowed, always in bucket 0"],
        ],
        run: j`static int spread(Object key) {              // same formula as HashMap.hash()
    int h = key.hashCode();
    return h ^ (h >>> 16);
}
class BadKey {                               // equals() without hashCode()
    String id;
    BadKey(String id) { this.id = id; }
    public boolean equals(Object o) { return o instanceof BadKey b && b.id.equals(id); }
}
record GoodKey(String id) { }                // a record generates both

System.out.println("Bucket for each key (table size 16):");
for (String k : List.of("apple", "FB", "Ea", "mango"))
    System.out.println("  " + k + " -> bucket " + (15 & spread(k)));

Map<String, Integer> map = new HashMap<>();
map.put("FB", 1);
map.put("Ea", 2);                            // same hashCode as "FB": a real collision
map.put("FB", 100);                          // same key: replaces the value
System.out.println("FB=" + map.get("FB") + ", Ea=" + map.get("Ea") + ", size=" + map.size());

Map<GoodKey, String> good = new HashMap<>();
good.put(new GoodKey("u1"), "found");
System.out.println("GoodKey: " + good.get(new GoodKey("u1")));

Map<BadKey, String> bad = new HashMap<>();
bad.put(new BadKey("u1"), "found");
System.out.println("BadKey:  " + bad.get(new BadKey("u1")) + "  (equal key, but hashCode missing)");`,
        rt: "Buckets, a real collision, and the missing hashCode() bug",
        after: F(
          ["**Capacity power of 2 kyun?** Index `&` se nikal jaata hai, aur resize pe node ya to wahin rehta hai ya `oldCapacity` aage jaata hai.", "**Why is the capacity a power of 2?** The index can be computed with `&`, and on a resize a node stays or moves ahead by `oldCapacity`."],
          ["**equals() override kiya, hashCode() nahi?** Equal keys alag buckets mein ja sakti hain, `get()` null dega.", "**What if you override equals() but not hashCode()?** Equal keys can land in different buckets, and `get()` returns null."],
          ["**Mutable object key ho to?** Put ke baad field badla to hash badal gaya, entry milegi nahi. Isliye key immutable rakho (String, record).", "**What if the key is mutable?** If a field changes after the put, the hash changes and the entry cannot be found. So keep keys immutable (String, record)."],
          ["**10,000 entries pata hain to?** `new HashMap<>(13334)`, ya Java 19+ mein `HashMap.newHashMap(10000)`, taaki beech mein resize na ho.", "**What if you know there will be 10,000 entries?** `new HashMap<>(13334)`, or `HashMap.newHashMap(10000)` in Java 19+, so that no resize is needed."],
          ["**Thread-safe hai?** Nahi. Concurrent put mein updates lost hote hain; `ConcurrentHashMap` use karo.", "**Is it thread-safe?** No. Concurrent puts can lose updates; use `ConcurrentHashMap`."],
        ),
        bad: [
          L("'Same hashCode matlab same key' bolna. Same hash wali keys alag ho sakti hain, `equals()` final decision leta hai.", "Saying 'same hashCode means same key'. Different keys can have the same hash; `equals()` makes the final decision."),
          L("Treeification mein sirf 8 bolna aur **table size 64** ki condition bhool jaana.", "Mentioning only 8 for treeification and forgetting the **table size 64** condition."),
        ],
        say: L("'HashMap array of buckets hai. put mein key ka hashCode spread karke (n-1) & hash se bucket milta hai. Collision ho to equals se check: same key to value replace, warna linked list mein add. Java 8 se chain 8 se lambi aur table 64 ya zyada ho to red-black tree banti hai, O(log n). Size 0.75 load factor cross kare to table double hoti hai. Average O(1). Isliye key immutable ho aur equals-hashCode dono sahi hon.'",
          "'A HashMap is an array of buckets. On put, the hashCode is spread and (n-1) & hash gives the bucket. On a collision it checks equals: the same key replaces the value, otherwise the node is added to a linked list. Since Java 8, if a chain grows beyond 8 and the table has at least 64 buckets, it becomes a red-black tree, O(log n). When the size crosses the 0.75 load factor, the table doubles. The average is O(1). So keys should be immutable, with both equals and hashCode correct.'") }),

      Q("2.2", {
        a: L("`HashMap` **thread-safe nahi** hai. `ConcurrentHashMap` kai threads ke saath safe hai aur phir bhi fast hai, kyunki poore map ko lock nahi karta: sirf **ek bucket** ko lock karta hai, aur `get()` normally koi lock nahi leta.",
          "`HashMap` is **not thread-safe**. `ConcurrentHashMap` is safe with many threads and still fast, because it does not lock the whole map: it locks only **one bucket**, and `get()` normally takes no lock."),
        fig: chm,
        table: [
          ["Point", "HashMap", "ConcurrentHashMap"],
          ["Thread-safe", "No", "Yes"],
          ["Lock", "None", "CAS for an empty bucket, synchronized on its first node otherwise"],
          ["null key / value", "One null key, many null values", "Not allowed (NullPointerException)"],
          ["Changing it while iterating", "ConcurrentModificationException (fail-fast)", "No exception (weakly consistent)"],
          ["Atomic compound methods", "No", "Yes: putIfAbsent, computeIfAbsent, merge"],
          ["size()", "Exact", "An estimate while other threads are writing"],
          ["Use it for", "One thread, local variables", "Shared caches, counters, registries"],
        ],
        run: j`import java.util.concurrent.*;

Map<String, Integer> hits = new ConcurrentHashMap<>();
ExecutorService pool = Executors.newFixedThreadPool(4);
for (int i = 0; i < 4; i++)
    pool.submit(() -> { for (int k = 0; k < 1000; k++) hits.merge("home", 1, Integer::sum); });
pool.shutdown();
pool.awaitTermination(5, TimeUnit.SECONDS);
System.out.println("merge() from 4 threads: " + hits.get("home"));   // always 4000

Map<String, Integer> plain = new HashMap<>(Map.of("a", 1, "b", 2, "c", 3));
try {
    for (String k : plain.keySet()) plain.put(k + k, 0);
} catch (ConcurrentModificationException e) {
    System.out.println("HashMap: " + e.getClass().getSimpleName());
}

Map<String, Integer> safe = new ConcurrentHashMap<>(Map.of("a", 1, "b", 2));
for (String k : safe.keySet()) safe.remove(k);
System.out.println("ConcurrentHashMap: no exception, now " + safe);

try {
    safe.put("x", null);
} catch (NullPointerException e) {
    System.out.println("ConcurrentHashMap: null is not allowed");
}`,
        rt: "Atomic merge, iteration and null",
        after: F(
          ["**null kyun allowed nahi?** `get()` null de to pata nahi chalega ki key nahi hai ya value null hai; beech mein doosra thread bhi badal sakta hai.", "**Why is null not allowed?** If `get()` returned null, you could not tell a missing key from a null value, and another thread may change it in between."],
          ["**Java 7 mein kaise tha?** 16 `Segment` locks. Java 8 se bucket level lock + CAS.", "**How was it in Java 7?** 16 `Segment` locks. Since Java 8: a lock per bucket + CAS."],
          ["**`Collections.synchronizedMap` se farak?** Woh har call pe poore map ka ek hi lock leta hai, isliye load mein slow.", "**How is `Collections.synchronizedMap` different?** It takes one lock on the whole map for every call, so it is slow under load."],
          ["**Hashtable?** Purana, har method synchronized. Naye code mein mat use karo.", "**Hashtable?** Old, every method is synchronized. Do not use it in new code."],
        ),
        bad: [
          L("`map.put(k, map.get(k) + 1)` ConcurrentHashMap pe bhi **race condition** hai: do alag calls hain. `merge()` ya `compute()` use karo.", "`map.put(k, map.get(k) + 1)` is a **race condition** even on a ConcurrentHashMap: it is two separate calls. Use `merge()` or `compute()`."),
        ],
        say: L("'HashMap thread-safe nahi hai. ConcurrentHashMap mein khaali bucket pe CAS aur bhare bucket pe sirf us bucket ka lock lagta hai, reads normally lock-free hain. Null allow nahi karta, iterator weakly consistent hai. Counter jaise compound kaam ke liye main merge ya computeIfAbsent use karta hoon, get phir put nahi.'",
          "'HashMap is not thread-safe. ConcurrentHashMap uses CAS for an empty bucket and locks only that bucket otherwise; reads are normally lock-free. It does not allow null and its iterators are weakly consistent. For compound work such as counters I use merge or computeIfAbsent, not get followed by put.'") }),

      Q("4.1", {
        a: L("Stream **data ka pipeline** hai, storage nahi. Teen hisse: **source** → **intermediate operations** (naya stream dete hain, lazy) → **terminal operation** (result deta hai aur kaam shuru karta hai).",
          "A stream is a **pipeline for data**, not storage. It has three parts: a **source** → **intermediate operations** (return a new stream, lazy) → a **terminal operation** (gives the result and starts the work)."),
        fig: D.streamPipe,
        table: [
          ["Point", "Intermediate", "Terminal"],
          ["Returns", "A Stream", "A value, a collection or nothing"],
          ["Runs", "Lazy: only when a terminal operation runs", "At once, starts the pipeline"],
          ["How many", "Zero or more", "Exactly one, then the stream is used up"],
          ["Examples", "filter, map, flatMap, distinct, sorted, limit, peek", "collect, toList, forEach, reduce, count, findFirst, anyMatch"],
        ],
        note: L("**Laziness ka fayda:** element ek-ek karke pipeline se guzarta hai, aur `findFirst` / `limit` / `anyMatch` jawab milte hi ruk jaate hain (short-circuit).",
          "**What laziness gives you:** elements pass through the pipeline one at a time, and `findFirst` / `limit` / `anyMatch` stop as soon as they have the answer (short-circuit)."),
        run: j`List<Integer> nums = List.of(5, 12, 7, 20, 33, 8);

System.out.println("1) No terminal operation:");
Stream<Integer> lazy = nums.stream().filter(n -> { System.out.println("  never printed"); return n > 10; });
System.out.println("  nothing ran");

System.out.println("2) findFirst stops early:");
int first = nums.stream()
    .filter(n -> { System.out.println("  filter " + n); return n > 10; })
    .map(n -> { System.out.println("  map " + n); return n * 10; })
    .findFirst().orElse(-1);
System.out.println("  result " + first);

record Emp(String name, String dept, int salary) { }
List<Emp> emps = List.of(new Emp("Asha", "IT", 90), new Emp("Ravi", "HR", 50), new Emp("Neha", "IT", 70));
Map<String, Double> avg = emps.stream()
    .collect(Collectors.groupingBy(Emp::dept, TreeMap::new, Collectors.averagingInt(Emp::salary)));
System.out.println("3) Average salary: " + avg);

Stream<Integer> once = nums.stream();
once.count();
try {
    once.count();                       // a stream works only once
} catch (IllegalStateException e) {
    System.out.println("4) Reuse: " + e.getClass().getSimpleName());
}`,
        rt: "Laziness, short-circuit, groupingBy, reuse",
        after: F(
          ["**map vs flatMap?** `map` ek element se ek element; `flatMap` ek element se kai, aur nested lists ko flat karta hai.", "**map vs flatMap?** `map` turns one element into one; `flatMap` turns one into many and flattens nested lists."],
          ["**Collection vs Stream?** Collection data rakhta hai aur baar-baar use hota hai; stream data process karta hai, ek hi baar.", "**Collection vs Stream?** A collection stores data and can be used many times; a stream processes data, once."],
          ["**parallelStream kab?** Bada data + CPU ka kaam + independent elements. DB / HTTP calls ke liye nahi, kyunki common ForkJoinPool block hota hai.", "**When parallelStream?** Large data + CPU work + independent elements. Not for DB / HTTP calls, because they block the common ForkJoinPool."],
        ),
        bad: [
          L("`forEach` mein bahar ki list mein `add` karna. `collect()` ya `toList()` use karo.", "Calling `add` on an outside list in `forEach`. Use `collect()` or `toList()`."),
          L("Same stream do baar use karna: `IllegalStateException`.", "Using the same stream twice: `IllegalStateException`."),
        ],
        say: L("'Stream source, intermediate aur terminal operations ka pipeline hai. filter, map jaise intermediate operations lazy hain, sirf pipeline banate hain. collect ya findFirst jaisa terminal operation execution shuru karta hai. Elements ek-ek karke guzarte hain, isliye short-circuit possible hai. Stream ek hi baar use hota hai aur source ko modify nahi karta.'",
          "'A stream is a pipeline of a source, intermediate and terminal operations. Intermediate ones like filter and map are lazy and only build the pipeline. A terminal one like collect or findFirst starts the execution. Elements pass one at a time, so short-circuiting is possible. A stream is used only once and does not modify the source.'") }),

      Q("4.2", {
        a: L("Sirf list mat sunao. Har feature ke saath **ek line ka use** bolo: 'kahan use kiya' hi asli sawaal hai.",
          "Do not only recite the list. Give **one line of real use** with each feature: 'where have you used them' is the real question."),
        table: [
          ["Feature", "What it does", "Where I used it"],
          ["Lambda", "Short code for a functional interface", "Comparators, executor tasks"],
          ["Functional interfaces", "Predicate, Function, Consumer, Supplier", "Reusable filters and validations"],
          ["Stream API", "Declarative processing of collections", "Entity to DTO mapping, groupingBy in reports"],
          ["Optional", "A value that may be missing", "findById().orElseThrow() in services"],
          ["Method reference", "Short form of a lambda", "OrderDto::from, String::trim"],
          ["default / static methods", "Add interface methods without breaking classes", "Shared helper methods in interfaces"],
          ["java.time", "Immutable, thread-safe dates", "Token expiry, report date ranges"],
          ["CompletableFuture", "Async tasks that can be combined", "Calling 2 or 3 services in parallel"],
        ],
        run: j`import java.time.*;
import java.util.concurrent.*;

interface Discount {
    double apply(double price);                                   // one abstract method
    default Discount then(Discount next) { return p -> next.apply(apply(p)); }
    static Discount percent(double x) { return p -> p - p * x / 100; }
}
record Order(int id, String city, double amount) { }

List<Order> orders = List.of(new Order(1, "Pune", 500), new Order(2, "Delhi", 1200), new Order(3, "Pune", 900));

// stream + method reference + collector
Map<String, Double> byCity = orders.stream()
    .collect(Collectors.groupingBy(Order::city, TreeMap::new, Collectors.summingDouble(Order::amount)));
System.out.println(byCity);

// Optional
String city = orders.stream().filter(o -> o.id() == 9).findFirst().map(Order::city).orElse("not found");
System.out.println("Order 9: " + city);

// functional interface with default and static methods
Discount offer = Discount.percent(10).then(p -> p - 50);
System.out.println("Price after offer: " + offer.apply(1000));

// java.time
System.out.println("Days: " + Duration.between(LocalDate.of(2026, 1, 1).atStartOfDay(), LocalDate.of(2026, 1, 31).atStartOfDay()).toDays());

// CompletableFuture
CompletableFuture<String> user = CompletableFuture.supplyAsync(() -> "Asha");
CompletableFuture<Integer> points = CompletableFuture.supplyAsync(() -> 120);
System.out.println(user.thenCombine(points, (u, p) -> u + " has " + p + " points").join());`,
        rt: "Java 8 features in one program",
        after: F(
          ["**Functional interface kya hai?** Jisme exactly **ek abstract method** ho. `@FunctionalInterface` optional hai, compiler check ke liye.", "**What is a functional interface?** One with exactly **one abstract method**. `@FunctionalInterface` is optional, it asks the compiler to check."],
          ["**Optional kahan nahi?** Entity field, method parameter aur DTO field mein nahi. Return type ke liye bana hai.", "**Where not to use Optional?** Not in entity fields, method parameters or DTO fields. It is meant for return types."],
          ["**orElse vs orElseGet?** `orElse` ka argument hamesha evaluate hota hai, `orElseGet` ka supplier sirf value missing ho tab.", "**orElse vs orElseGet?** The argument of `orElse` is always evaluated, the supplier of `orElseGet` only when the value is missing."],
          ["**Uske baad ke versions?** Java 11: `HttpClient`; 17: records, sealed classes, text blocks; 21: virtual threads.", "**Later versions?** Java 11: `HttpClient`; 17: records, sealed classes, text blocks; 21: virtual threads."],
        ),
        bad: [L("Jo feature project mein use nahi kiya, uska jhootha example dena. Table ka 'Where I used it' column apne project se badlo.", "Giving a false example for a feature you never used. Replace the 'Where I used it' column with your own project.")],
        say: L("'Main features: lambda, functional interfaces, Stream API, Optional, method references, default methods, java.time aur CompletableFuture. Project mein streams se entity ko DTO mein map karta hoon aur reports mein groupingBy, service layer mein findById ke saath orElseThrow, token expiry ke liye java.time, aur independent calls parallel karne ke liye CompletableFuture.'",
          "'The main features are lambdas, functional interfaces, the Stream API, Optional, method references, default methods, java.time and CompletableFuture. In my project I use streams to map entities to DTOs and groupingBy in reports, orElseThrow with findById in the service layer, java.time for token expiry, and CompletableFuture to run independent calls in parallel.'") }),
      Q("3.1", {
        a: [
          L("**Race condition:** do ya zyada threads same data ko ek saath badlein aur result timing pe depend kare. Example: stock mein 1 item, do customers ne ek saath check kiya, dono ko 'available' dikha, dono ne khareed liya.",
            "**Race condition:** two or more threads change the same data at the same time and the result depends on timing. Example: 1 item in stock, two customers check together, both see 'available', and both buy it."),
          L("Fix ka rule: **check aur update ek atomic step ho**. Par kahan? Yeh depend karta hai ki data memory mein hai ya database mein.",
            "The rule for the fix: **the check and the update must be one atomic step**. Where you do it depends on whether the data is in memory or in the database."),
        ],
        fig: race,
        table: [
          ["Where is the data?", "Solution", "When"],
          ["In memory, one number", "AtomicInteger, LongAdder", "Counters"],
          ["In memory, many steps", "synchronized, ReentrantLock", "Check then act, several fields"],
          ["In memory, a map", "ConcurrentHashMap merge / compute", "Caches, per-key counts"],
          ["Database, few conflicts", "Optimistic lock (@Version) + retry", "Profile edit, most business data"],
          ["Database, many conflicts", "Pessimistic lock (SELECT FOR UPDATE)", "Wallet balance, seat booking"],
          ["Database, simple change", "One atomic UPDATE with a condition", "Stock decrement"],
          ["Many servers, not one row", "Redis lock or a queue per key", "One job at a time per customer"],
        ],
        run: j`import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

class Shop {
    private int stock = 5;
    synchronized boolean buy() {            // check + update under one lock
        if (stock > 0) { stock--; return true; }
        return false;
    }
}
class AtomicShop {
    private final AtomicInteger stock = new AtomicInteger(5);
    boolean buy() {                         // same thing without a lock: a CAS loop
        while (true) {
            int s = stock.get();
            if (s == 0) return false;
            if (stock.compareAndSet(s, s - 1)) return true;
        }
    }
}
static int sell(Callable<Boolean> buy) throws Exception {
    ExecutorService pool = Executors.newFixedThreadPool(10);
    List<Future<Boolean>> results = pool.invokeAll(Collections.nCopies(50, buy));   // 50 customers
    pool.shutdown();
    int sold = 0;
    for (Future<Boolean> f : results) if (f.get()) sold++;
    return sold;
}
Shop a = new Shop();
AtomicShop b = new AtomicShop();
System.out.println("synchronized: 50 customers, 5 items, sold " + sell(a::buy));
System.out.println("CAS loop:     50 customers, 5 items, sold " + sell(b::buy));`,
        rt: "50 customers, 5 items: no overselling",
        codes: [
          { t: "Spring Data JPA: three ways to protect a database row", x: j`// 1. Atomic UPDATE: best for a simple decrement. 0 rows updated = out of stock.
@Modifying
@Query("update Product p set p.stock = p.stock - :qty where p.id = :id and p.stock >= :qty")
int decreaseStock(@Param("id") Long id, @Param("qty") int qty);

// 2. Optimistic lock: UPDATE ... WHERE id = ? AND version = ?
@Entity
public class Product {
    @Id private Long id;
    private int stock;
    @Version private Long version;      // conflict: ObjectOptimisticLockingFailureException, so retry
}

// 3. Pessimistic lock: SELECT ... FOR UPDATE, other transactions wait
@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("select p from Product p where p.id = :id")
Optional<Product> findByIdForUpdate(@Param("id") Long id);` },
        ],
        after: F(
          ["**2 servers hain to `synchronized` kaam karega?** Nahi. Woh sirf **ek JVM** ke andar kaam karta hai. DB lock ya distributed lock chahiye.", "**Does `synchronized` work with 2 servers?** No. It works only inside **one JVM**. You need a DB lock or a distributed lock."],
          ["**Optimistic vs pessimistic?** Conflict kam to optimistic (lock nahi, fail pe retry). Conflict zyada to pessimistic (baaki wait karte hain).", "**Optimistic vs pessimistic?** Few conflicts: optimistic (no lock, retry on failure). Many conflicts: pessimistic (others wait)."],
          ["**synchronized vs ReentrantLock?** ReentrantLock mein `tryLock`, timeout, fairness; par `unlock()` `finally` mein khud karna padta hai.", "**synchronized vs ReentrantLock?** ReentrantLock has `tryLock`, timeouts and fairness, but you must call `unlock()` in `finally` yourself."],
        ),
        bad: [
          L("Alag objects pe lock lena: do threads ke lock alag hain to koi protection nahi.", "Locking on different objects: if two threads use different locks, there is no protection."),
          L("Lock ke andar HTTP call ya slow kaam karna.", "Making an HTTP call or doing slow work while holding a lock."),
          L("`@Transactional` se race condition khud theek ho jaati hai, yeh sochna. Default isolation mein do transactions same value padh sakte hain.", "Thinking that `@Transactional` alone fixes a race condition. At the default isolation level two transactions can read the same value."),
        ],
        say: L("'Race condition tab hoti hai jab kai threads shared data ko bina coordination ke badlein. Memory mein counter ke liye Atomic, multi-step ke liye synchronized ya Lock. Lekin production mein app ke kai instances hote hain, isliye asli protection database mein karta hoon: simple decrement ke liye conditional UPDATE, normal cases mein @Version se optimistic locking, aur high contention mein SELECT FOR UPDATE.'",
          "'A race condition happens when several threads change shared data without coordination. In memory I use Atomic classes for counters and synchronized or a Lock for multi-step work. But in production the app has many instances, so the real protection goes in the database: a conditional UPDATE for a simple decrement, optimistic locking with @Version normally, and SELECT FOR UPDATE under high contention.'") }),

      Q("3.2", {
        a: L("Do alag problems hain. **Visibility:** ek thread ka change doosre ko dikhe. **Atomicity:** read-change-write beech mein na toote. `volatile` sirf pehli solve karta hai; `Atomic` aur `synchronized` dono.",
          "There are two separate problems. **Visibility:** one thread's change must be seen by others. **Atomicity:** read-change-write must not be interrupted. `volatile` solves only the first; `Atomic` and `synchronized` solve both."),
        fig: D.pickTool,
        table: [
          ["Point", "volatile", "AtomicInteger", "synchronized"],
          ["Visibility", "Yes", "Yes", "Yes"],
          ["Atomic count++", "No", "Yes (incrementAndGet)", "Yes"],
          ["Several variables together", "No", "No (one variable)", "Yes"],
          ["Blocks threads", "No", "No (CAS retry)", "Yes"],
          ["Typical use", "Stop flag", "Counter, id generator", "Check then act, invariants"],
        ],
        run: j`import java.util.concurrent.atomic.*;

class Worker implements Runnable {
    volatile boolean running = true;              // 1. volatile: a flag
    public void run() {
        while (running) {                         // without volatile this may never see the change
            try { Thread.sleep(5); } catch (InterruptedException e) { return; }   // the real work goes here
        }
        System.out.println("worker saw running = false");
    }
}
class Account {                                   // 3. synchronized: two fields change together
    private int balance = 100, withdrawals = 0;
    synchronized void withdraw(int amt) {
        if (balance >= amt) { balance -= amt; withdrawals++; }
    }
    synchronized String state() { return "balance=" + balance + ", withdrawals=" + withdrawals; }
}

Worker w = new Worker();
Thread t = new Thread(w);
t.start();
Thread.sleep(50);
w.running = false;
t.join();

AtomicInteger counter = new AtomicInteger();      // 2. atomic: one number
Account acc = new Account();
Runnable job = () -> {
    for (int i = 0; i < 1000; i++) counter.incrementAndGet();
    for (int i = 0; i < 10; i++) acc.withdraw(10);
};
Thread a = new Thread(job), b = new Thread(job);
a.start(); b.start(); a.join(); b.join();
System.out.println("atomic counter = " + counter);
System.out.println(acc.state());`,
        rt: "Each tool in the job it is made for",
        after: F(
          ["**`volatile int count; count++` safe hai?** Nahi. Yeh read, add, write teen steps hain; updates lost ho sakte hain.", "**Is `volatile int count; count++` safe?** No. It is three steps: read, add, write; updates can be lost."],
          ["**AtomicInteger andar se?** CAS (compare-and-swap) CPU instruction: value wahi hai to badlo, warna dobara try.", "**How does AtomicInteger work inside?** The CAS (compare-and-swap) CPU instruction: change the value if it is still the same, otherwise retry."],
          ["**LongAdder kab?** Bahut zyada threads ek hi counter badha rahe hon (metrics).", "**When LongAdder?** When very many threads increment one counter (metrics)."],
          ["**Singleton double-checked locking mein volatile kyun?** Taaki doosra thread aadha bana object na dekhe.", "**Why volatile in a double-checked locking singleton?** So that another thread does not see a half-built object."],
        ),
        bad: [L("'volatile thread-safe bana deta hai' bolna. Woh sirf visibility aur ordering deta hai, atomicity nahi.", "Saying 'volatile makes it thread-safe'. It gives only visibility and ordering, not atomicity for compound operations.")],
        say: L("'volatile sirf visibility deta hai, isliye flag ke liye. Atomic classes CAS se ek variable pe lock-free atomic update deti hain, isliye counter ke liye. synchronized mutual exclusion aur visibility dono deta hai, isliye jab kai steps ya kai variables ek saath badalne hon. Pehle dekhta hoon: flag hai, ek number hai, ya multi-step logic.'",
          "'volatile gives only visibility, so I use it for flags. Atomic classes give lock-free atomic updates of one variable with CAS, so I use them for counters. synchronized gives mutual exclusion and visibility, so I use it when several steps or variables must change together. I first ask: is it a flag, one number, or multi-step logic?'") }),

      Q("3.3", {
        a: L("Thread banana mehenga hai. **Thread pool** kuch threads bana ke rakhta hai aur unhe baar-baar use karta hai: restaurant mein har customer ke liye naya waiter hire nahi karte. `ExecutorService` tasks leta hai, queue mein rakhta hai aur threads ko deta hai.",
          "Creating a thread is expensive. A **thread pool** keeps some threads and reuses them: a restaurant does not hire a new waiter for each customer. `ExecutorService` accepts tasks, queues them and gives them to threads."),
        fig: poolFlow,
        table: [
          ["Factory method", "Behaviour", "Watch out"],
          ["newFixedThreadPool(n)", "n threads", "Unbounded queue: can run out of memory"],
          ["newCachedThreadPool()", "New thread when none is idle", "Unlimited threads"],
          ["newSingleThreadExecutor()", "1 thread, tasks in order", "Unbounded queue"],
          ["newScheduledThreadPool(n)", "Delayed and periodic tasks", "An exception stops the periodic task"],
          ["newWorkStealingPool()", "ForkJoinPool, for many small CPU tasks", "No fixed order"],
          ["newVirtualThreadPerTaskExecutor()", "Java 21+, a virtual thread per task", "For blocking I/O, not CPU work"],
        ],
        note: [
          L("**CPU-bound** (calculation, encryption): threads = **cores** (ya cores + 1). Zyada threads sirf context switching badhate hain.", "**CPU-bound** (calculation, encryption): threads = **cores** (or cores + 1). More threads only add context switching."),
          L("**I/O-bound** (DB, HTTP): threads = **cores × (1 + wait time / compute time)**. Example: 8 cores, 90 ms wait, 10 ms compute → 8 × (1 + 9) = **80**. Yeh starting point hai, load test se final karo. DB connection pool 20 ka hai to 80 threads mein se 60 wait hi karenge.", "**I/O-bound** (DB, HTTP): threads = **cores × (1 + wait time / compute time)**. Example: 8 cores, 90 ms wait, 10 ms compute → 8 × (1 + 9) = **80**. This is a starting point, settle it with a load test. If the DB connection pool has 20 connections, 60 of the 80 threads will only wait."),
        ],
        run: j`import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

AtomicInteger n = new AtomicInteger();
ThreadPoolExecutor pool = new ThreadPoolExecutor(
    2, 4,                                       // core, max
    30, TimeUnit.SECONDS,                       // extra idle threads stop after 30 s
    new ArrayBlockingQueue<>(10),               // bounded queue
    r -> new Thread(r, "order-" + n.incrementAndGet()),   // names help in thread dumps
    new ThreadPoolExecutor.CallerRunsPolicy()); // full: the caller does the work (slows it down)

List<Future<Integer>> results = new ArrayList<>();
for (int i = 1; i <= 5; i++) {
    int id = i;
    results.add(pool.submit(() -> { Thread.sleep(20); return id * id; }));
}
for (Future<Integer> f : results) System.out.print(f.get() + " ");
System.out.println();

pool.shutdown();                                // no new tasks, finish the old ones
if (!pool.awaitTermination(5, TimeUnit.SECONDS)) {
    pool.shutdownNow();                         // interrupt what is still running
}
System.out.println("terminated: " + pool.isTerminated());

int cores = 8;
System.out.println("CPU-bound: " + cores + " threads");
System.out.println("I/O-bound (90 ms wait, 10 ms compute): " + (int) (cores * (1 + 90.0 / 10)) + " threads");`,
        rt: "A production-style pool, a clean shutdown, and sizing",
        code: j`@Configuration
@EnableAsync
public class AsyncConfig {
    @Bean("orderExecutor")
    public ThreadPoolTaskExecutor orderExecutor() {
        ThreadPoolTaskExecutor ex = new ThreadPoolTaskExecutor();
        ex.setCorePoolSize(10);
        ex.setMaxPoolSize(20);
        ex.setQueueCapacity(100);
        ex.setThreadNamePrefix("order-");
        ex.setWaitForTasksToCompleteOnShutdown(true);
        ex.setAwaitTerminationSeconds(30);
        return ex;
    }
}

@Async("orderExecutor")
public CompletableFuture<Void> sendInvoice(Long orderId) { ... }`,
        ct: "Spring Boot: a pool for @Async",
        after: F(
          ["**shutdown vs shutdownNow?** `shutdown` chalte aur queued tasks poore karta hai; `shutdownNow` running ko interrupt karta hai aur queued tasks ki list wapas deta hai.", "**shutdown vs shutdownNow?** `shutdown` completes running and queued tasks; `shutdownNow` interrupts the running ones and returns the list of queued tasks."],
          ["**execute vs submit?** `submit` Future deta hai aur exception usme chhup jaata hai jab tak `get()` na karo.", "**execute vs submit?** `submit` returns a Future, and an exception stays hidden in it until you call `get()`."],
          ["**Max threads kab bante hain?** Queue **bharne ke baad**. Unbounded queue ho to max kabhi use hi nahi hota.", "**When are the max threads created?** **After the queue is full**. With an unbounded queue the max is never used."],
          ["**Rejection policies?** Abort (default, exception), CallerRuns, Discard, DiscardOldest.", "**Rejection policies?** Abort (default, throws), CallerRuns, Discard, DiscardOldest."],
        ),
        bad: [
          L("Har request pe naya pool banana, ya `shutdown()` bhool jaana (threads leak, JVM band nahi hota).", "Creating a new pool per request, or forgetting `shutdown()` (threads leak and the JVM does not exit)."),
          L("Production mein unbounded queue: load badhega to `OutOfMemoryError`.", "An unbounded queue in production: under load it ends in an `OutOfMemoryError`."),
        ],
        say: L("'Pool threads reuse karta hai aur concurrency limit karta hai. Production mein main ThreadPoolExecutor ya ThreadPoolTaskExecutor use karta hoon with bounded queue, thread names aur CallerRunsPolicy. CPU-bound ke liye threads cores ke barabar; I/O-bound ke liye cores into 1 plus wait by compute, phir load test. Shutdown mein pehle shutdown, awaitTermination, phir shutdownNow. Java 21 mein blocking I/O ke liye virtual threads bhi option hain.'",
          "'A pool reuses threads and limits concurrency. In production I use a ThreadPoolExecutor or ThreadPoolTaskExecutor with a bounded queue, thread names and CallerRunsPolicy. For CPU-bound work, threads equal cores; for I/O-bound work, cores times 1 plus wait by compute, then a load test. To stop it: shutdown, awaitTermination, then shutdownNow. In Java 21, virtual threads are also an option for blocking I/O.'") }),

      Q("3.4", {
        a: L("**Deadlock:** do threads ek doosre ke lock ka intezaar karte hain aur koi kabhi aage nahi badhta. Patli gali mein aamne-saamne do gaadiyan: dono keh rahe hain 'pehle tu hat'.",
          "**Deadlock:** two threads wait for each other's lock, and neither ever moves on. Like two cars face to face in a narrow lane, each saying 'you move first'."),
        fig: deadlock,
        pts: [
          L("**Chaar conditions, chaaron ek saath chahiye:** mutual exclusion, hold and wait, no preemption, circular wait. **Ek tod do, deadlock nahi hoga.** Sabse aasaan: circular wait.", "**Four conditions, all needed together:** mutual exclusion, hold and wait, no preemption, circular wait. **Break one and there is no deadlock.** The easiest is circular wait."),
          L("**Detect:** `jstack <pid>` ya `jcmd <pid> Thread.print`. End mein 'Found one Java-level deadlock' likha aata hai, threads aur line numbers ke saath. Code se: `ThreadMXBean.findDeadlockedThreads()`.", "**Detect:** `jstack <pid>` or `jcmd <pid> Thread.print`. It ends with 'Found one Java-level deadlock', with the threads and line numbers. From code: `ThreadMXBean.findDeadlockedThreads()`."),
          L("**Prevent:** (1) hamesha **same order** mein lock lo, (2) `tryLock(timeout)`, (3) lock chhota rakho aur nested locks se bacho, (4) `java.util.concurrent` classes use karo.", "**Prevent:** (1) always take locks in the **same order**, (2) `tryLock(timeout)`, (3) hold locks briefly and avoid nested locks, (4) use `java.util.concurrent` classes."),
        ],
        code: j`// Thread 1: transfer(A, B)          Thread 2: transfer(B, A)
void transfer(Account from, Account to, int amt) {
    synchronized (from) {              // T1 locks A,        T2 locks B
        synchronized (to) {            // T1 waits for B,    T2 waits for A: deadlock
            from.balance -= amt;
            to.balance += amt;
        }
    }
}`,
        ct: "The bug: lock order depends on the arguments",
        run: j`import java.util.concurrent.*;
import java.util.concurrent.locks.*;

class Account {
    final int id; int balance;
    final ReentrantLock lock = new ReentrantLock();
    Account(int id, int balance) { this.id = id; this.balance = balance; }
}
// Fix 1: always lock the smaller id first
static void transfer(Account from, Account to, int amt) {
    Account first = from.id < to.id ? from : to;
    Account second = first == from ? to : from;
    synchronized (first) {
        synchronized (second) { from.balance -= amt; to.balance += amt; }
    }
}
// Fix 2: do not wait forever
static boolean tryTransfer(Account from, Account to, int amt) throws InterruptedException {
    if (!from.lock.tryLock(50, TimeUnit.MILLISECONDS)) return false;
    try {
        if (!to.lock.tryLock(50, TimeUnit.MILLISECONDS)) return false;
        try { from.balance -= amt; to.balance += amt; return true; }
        finally { to.lock.unlock(); }
    } finally { from.lock.unlock(); }
}
Account a = new Account(1, 1000), b = new Account(2, 1000);
Thread t1 = new Thread(() -> { for (int i = 0; i < 1000; i++) transfer(a, b, 1); });
Thread t2 = new Thread(() -> { for (int i = 0; i < 1000; i++) transfer(b, a, 1); });
t1.start(); t2.start(); t1.join(); t2.join();
System.out.println("No deadlock: A=" + a.balance + ", B=" + b.balance);
System.out.println("tryLock transfer: " + tryTransfer(a, b, 100) + ", A=" + a.balance + ", B=" + b.balance);`,
        rt: "Two fixes: lock ordering and tryLock",
        after: F(
          ["**Database deadlock?** Do transactions rows ko ulte order mein lock karein. DB ek ko khud maar deta hai; app **retry** kare, aur rows hamesha same order (id) mein update karo.", "**Database deadlock?** Two transactions lock rows in the opposite order. The DB kills one of them; the app should **retry**, and always update rows in the same order (by id)."],
          ["**Deadlock vs livelock vs starvation?** Deadlock: sab ruke hain. Livelock: sab hil rahe hain par kaam nahi ho raha. Starvation: ek thread ko baari hi nahi milti.", "**Deadlock vs livelock vs starvation?** Deadlock: everyone is stuck. Livelock: everyone moves but no work gets done. Starvation: one thread never gets its turn."],
          ["**Production mein deadlock ho gaya to?** Pehle thread dump lo, phir restart. Restart se saboot chala jaata hai.", "**What if it happens in production?** Take a thread dump first, then restart. A restart destroys the evidence."],
        ),
        bad: [L("Sirf definition dena. Interviewer **detect (thread dump)** aur **prevent (lock ordering)** sunna chahta hai.", "Giving only the definition. The interviewer wants to hear **detect (thread dump)** and **prevent (lock ordering)**.")],
        say: L("'Deadlock tab hota hai jab do threads ek-ek lock pakad ke doosre ka wait karein. Chaar conditions chahiye, main circular wait todta hoon: sab jagah locks same order mein, jaise chhoti account id pehle. Doosra option tryLock with timeout. Detect karne ke liye jstack ya jcmd se thread dump, jisme JVM khud deadlock dikhata hai.'",
          "'A deadlock happens when two threads each hold one lock and wait for the other. It needs four conditions, and I break circular wait: take locks in the same order everywhere, for example the smaller account id first. Another option is tryLock with a timeout. To detect it I take a thread dump with jstack or jcmd, where the JVM itself reports the deadlock.'") }),
];
