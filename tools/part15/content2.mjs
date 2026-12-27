// Part 15 content, sections 5-10.
const j = String.raw;

const EMP = j`record Emp(String name, String dept, int salary) {}

List<Emp> emps = List.of(
    new Emp("Ravi", "IT", 60000), new Emp("Anita", "HR", 45000),
    new Emp("Mohan", "IT", 80000), new Emp("Zara", "Sales", 70000),
    new Emp("Kiran", "HR", 50000), new Emp("Amit", "IT", 80000));
`;

export const sections = [
  // ------------------------------------------------------------------ s5
  {
    title: "Java 8 streams",
    blocks: [
      { t: "p", x: "Stream = data ki pipeline: **source -> intermediate (filter, map, sorted, distinct) -> terminal (collect, count, forEach)**. Terminal operation ke bina kuch nahi chalta (lazy)." },
      { t: "table", rows: [
        ["Kaam", "Method"],
        ["Chhaanto", "filter(x -> ...)"],
        ["Badlo", "map(x -> ...)"],
        ["List of lists ko flat", "flatMap(List::stream)"],
        ["Duplicate hatao / sort", "distinct(), sorted(), sorted(Comparator...)"],
        ["Pehle k chhodo / lo", "skip(k), limit(k)"],
        ["List / Set / Map banao", "collect(Collectors.toList() / toSet() / toMap())"],
        ["Group karo", "Collectors.groupingBy(key, downstream)"],
        ["Do hisse (true/false)", "Collectors.partitioningBy(condition)"],
        ["String jodo", "Collectors.joining(\", \", \"[\", \"]\")"],
      ] },
      { t: "remember", x: "**\"Source, beech ke kaam, aakhri kaam.\"** Stream ek baar hi use hoti hai: dobara chahiye to nayi banao." },
    ],
    topics: [
      {
        name: "Even numbers filter", star: true,
        idea: ["`filter` sirf woh elements rakhta hai jinke liye condition true. `map` har element badalta hai."],
        steps: ["1. `list.stream()`.", "2. `.filter(n -> n % 2 == 0)`.", "3. `.collect(Collectors.toList())` ya `.toList()` (Java 16+)."],
        code: j`List<Integer> nums = List.of(1, 2, 3, 4, 5, 6, 7, 8, 9, 10);

List<Integer> evens = nums.stream()
        .filter(n -> n % 2 == 0)
        .collect(Collectors.toList());
System.out.println(evens);

List<Integer> squaresOfOdd = nums.stream()
        .filter(n -> n % 2 != 0)
        .map(n -> n * n)
        .toList();
System.out.println(squaresOfOdd);

int sumEven = nums.stream().filter(n -> n % 2 == 0).mapToInt(Integer::intValue).sum();
System.out.println("sum of evens = " + sumEven);

System.out.println(IntStream.rangeClosed(1, 20).filter(n -> n % 2 == 0).boxed().toList());`,
        title: "filter + map",
        cx: "O(n).",
        mistakes: ["`.toList()` unmodifiable list deta hai: `add` karoge to exception.", "Terminal operation bhool gaye: kuch nahi chala."],
        remember: "**filter = chhalni (chhaanto), map = machine (badlo).**",
      },
      {
        name: "Frequency count (groupingBy + counting)", star: true,
        idea: [
          "`groupingBy(Function.identity(), Collectors.counting())`: har alag value ek key, value = ginti (`Long`).",
          "Order chahiye to beech mein map factory do: `LinkedHashMap::new` ya `TreeMap::new`.",
        ],
        steps: ["1. Words: `Arrays.stream(s.split(\" \"))`. Characters: `s.chars().mapToObj(c -> (char) c)`.", "2. `collect(groupingBy(x -> x, LinkedHashMap::new, counting()))`."],
        code: j`String text = "apple banana apple cherry banana apple";
Map<String, Long> wordCount = Arrays.stream(text.split(" "))
        .collect(Collectors.groupingBy(Function.identity(), LinkedHashMap::new, Collectors.counting()));
System.out.println(wordCount);

Map<Character, Long> charCount = "mississippi".chars()
        .mapToObj(c -> (char) c)
        .collect(Collectors.groupingBy(c -> c, TreeMap::new, Collectors.counting()));
System.out.println(charCount);

String mostFrequent = wordCount.entrySet().stream()            // sabse zyada wala
        .max(Map.Entry.comparingByValue()).get().getKey();
System.out.println("most frequent = " + mostFrequent);

Character firstUnique = "swiss".chars().mapToObj(c -> (char) c)  // first non-repeating
        .collect(Collectors.groupingBy(c -> c, LinkedHashMap::new, Collectors.counting()))
        .entrySet().stream().filter(e -> e.getValue() == 1)
        .map(Map.Entry::getKey).findFirst().orElse(null);
System.out.println("first unique = " + firstUnique);`,
        title: "Word / char frequency with streams",
        cx: "O(n).",
        mistakes: ["`counting()` `Long` deta hai, `Integer` nahi: `Map<String, Integer>` likhoge to compile error.", "`s.chars()` IntStream deta hai: `(char) c` cast bhoole to numbers print honge."],
        remember: "**\"groupingBy(khud, counting)\" = frequency.** Order chahiye to beech mein `LinkedHashMap::new`.",
      },
      {
        name: "groupingBy department", star: true,
        idea: [
          "`groupingBy(Emp::dept)` -> `Map<String, List<Emp>>`.",
          "Doosra argument (downstream) batata hai har group ka kya banana hai: `counting()`, `averagingInt()`, `mapping(name, toList())`, `maxBy()`.",
        ],
        steps: ["1. `collect(groupingBy(Emp::dept, TreeMap::new, downstream))`.", "2. Downstream chuno: count, average, names, max."],
        code: EMP + j`
Map<String, Long> countByDept = emps.stream()
        .collect(Collectors.groupingBy(Emp::dept, TreeMap::new, Collectors.counting()));
System.out.println("count:   " + countByDept);

Map<String, Double> avgByDept = emps.stream()
        .collect(Collectors.groupingBy(Emp::dept, TreeMap::new, Collectors.averagingInt(Emp::salary)));
System.out.println("average: " + avgByDept);

Map<String, List<String>> namesByDept = emps.stream()
        .collect(Collectors.groupingBy(Emp::dept, TreeMap::new,
                 Collectors.mapping(Emp::name, Collectors.toList())));
System.out.println("names:   " + namesByDept);

Map<String, Optional<Emp>> topByDept = emps.stream()
        .collect(Collectors.groupingBy(Emp::dept, TreeMap::new,
                 Collectors.maxBy(Comparator.comparingInt(Emp::salary))));
topByDept.forEach((d, e) -> System.out.println("top " + d + " = " + e.get().name()));

Map<Boolean, List<String>> rich = emps.stream()                   // partitioningBy
        .collect(Collectors.partitioningBy(e -> e.salary() >= 60000,
                 Collectors.mapping(Emp::name, Collectors.toList())));
System.out.println("salary >= 60000: " + rich);`,
        title: "groupingBy with downstream collectors",
        cx: "O(n) (TreeMap ke saath O(n log k)).",
        mistakes: ["Simple `groupingBy` HashMap deta hai: order random dikhta hai. Sorted keys chahiye to `TreeMap::new`.", "`maxBy` `Optional` deta hai: `.get()` ya `collectingAndThen` chahiye."],
        remember: "**\"groupingBy(kis se, kaunsa map, har group ka kya)\".** Teen arguments: key, map factory, downstream.",
      },
      {
        name: "Second highest salary", star: true,
        idea: [
          "Salaries nikalo, `distinct()` (do log same salary pe ho sakte hain), descending sort, `skip(1)`, `findFirst()`.",
          "N-th highest: `skip(n - 1)`.",
        ],
        steps: ["1. `map(Emp::salary).distinct()`.", "2. `sorted(Comparator.reverseOrder())`.", "3. `skip(1).findFirst()`."],
        code: EMP + j`
Optional<Integer> second = emps.stream()
        .map(Emp::salary)
        .distinct()                                   // 80000 do baar hai
        .sorted(Comparator.reverseOrder())
        .skip(1)
        .findFirst();
System.out.println("2nd highest salary = " + second.orElse(-1));

int n = 3;
System.out.println(n + "rd highest = " + emps.stream().map(Emp::salary).distinct()
        .sorted(Comparator.reverseOrder()).skip(n - 1).findFirst().orElse(-1));

List<String> whoEarnsSecond = emps.stream()           // kaun kamata hai?
        .filter(e -> e.salary() == second.get())
        .map(Emp::name).toList();
System.out.println("earned by " + whoEarnsSecond);

Emp highest = emps.stream().max(Comparator.comparingInt(Emp::salary)).get();
System.out.println("highest: " + highest.name() + " " + highest.salary());`,
        title: "Second / N-th highest salary",
        cx: "O(n log n) (sort).",
        mistakes: ["`distinct()` bhool gaye: do log 80000 pe hon to second highest bhi 80000 aa jayega.", "`get()` khaali Optional pe NoSuchElementException. `orElse` use karo."],
        remember: "**\"Nikalo, unique, ulta sort, ek chhodo, pehla lo.\"** (map, distinct, sorted reverse, skip 1, findFirst). SQL wala bhi yaad rakho: `SELECT MAX(salary) FROM emp WHERE salary < (SELECT MAX(salary) FROM emp)`.",
      },
      {
        name: "List se duplicates nikalna",
        idea: ["`distinct()` duplicates hata deta hai (pehli baar wala order rakhta hai). Duplicate **kaun se** hain dhundne ke liye: `Set.add()` false wale, ya frequency > 1."],
        steps: ["1. Unique: `.distinct().toList()`.", "2. Duplicates: `filter(x -> !seen.add(x))`."],
        code: j`List<Integer> list = List.of(5, 3, 5, 1, 3, 7, 5);

System.out.println("unique: " + list.stream().distinct().toList());

Set<Integer> seen = new HashSet<>();
Set<Integer> dups = list.stream().filter(x -> !seen.add(x)).collect(Collectors.toCollection(LinkedHashSet::new));
System.out.println("duplicates: " + dups);

List<Integer> dups2 = list.stream()
        .collect(Collectors.groupingBy(x -> x, LinkedHashMap::new, Collectors.counting()))
        .entrySet().stream().filter(e -> e.getValue() > 1).map(Map.Entry::getKey).toList();
System.out.println("duplicates (count > 1): " + dups2);`,
        title: "distinct + find duplicates",
        cx: "O(n).",
        mistakes: ["Custom class pe `distinct()` tab hi kaam karta hai jab `equals`/`hashCode` override ho."],
        remember: "**distinct = hatao, `!set.add` = pakdo.**",
      },
      {
        name: "List se Map (toMap)",
        idea: [
          "`Collectors.toMap(keyFn, valueFn)`. **Duplicate key pe exception** (IllegalStateException), isliye teesra argument merge function do: `(a, b) -> a`.",
          "Chautha argument map type: `LinkedHashMap::new`.",
        ],
        steps: ["1. `toMap(Emp::name, Emp::salary)`.", "2. Duplicate keys possible? `(old, nu) -> old` ya `Integer::sum`."],
        code: EMP + j`
Map<String, Integer> nameToSalary = emps.stream()
        .collect(Collectors.toMap(Emp::name, Emp::salary, (a, b) -> a, LinkedHashMap::new));
System.out.println(nameToSalary);

Map<String, Integer> deptTotal = emps.stream()          // duplicate key (dept) -> merge = sum
        .collect(Collectors.toMap(Emp::dept, Emp::salary, Integer::sum, TreeMap::new));
System.out.println(deptTotal);

List<String> words = List.of("java", "go", "kotlin", "c");
Map<String, Integer> lengths = words.stream()
        .collect(Collectors.toMap(w -> w, String::length, (a, b) -> a, LinkedHashMap::new));
System.out.println(lengths);

try {
    emps.stream().collect(Collectors.toMap(Emp::dept, Emp::name));
} catch (IllegalStateException e) {
    System.out.println("Error: duplicate key without merge function");
}`,
        title: "toMap with merge function",
        cx: "O(n).",
        mistakes: ["Merge function nahi diya aur key repeat hui: `IllegalStateException: Duplicate key`.", "Value null hui to `toMap` NullPointerException deta hai."],
        remember: "**toMap(key, value, takraav pe kya, kaunsa map).** Duplicate ho sakta hai? Teesra argument zaroor do.",
      },
      {
        name: "joining",
        idea: ["`Collectors.joining(delimiter, prefix, suffix)` strings ko jodta hai. Sirf strings pe chalta hai, numbers ho to pehle `map(String::valueOf)`."],
        steps: ["1. `map(...)` se String banao.", "2. `collect(joining(\", \"))`."],
        code: j`List<String> names = List.of("Ravi", "Anita", "Mohan");
System.out.println(names.stream().collect(Collectors.joining(", ")));
System.out.println(names.stream().collect(Collectors.joining(" | ", "[", "]")));

List<Integer> nums = List.of(1, 2, 3, 4);
System.out.println(nums.stream().map(String::valueOf).collect(Collectors.joining("-")));

System.out.println(names.stream().map(n -> n.substring(0, 1)).collect(Collectors.joining()));
System.out.println(String.join(" & ", names));               // bina stream`,
        title: "joining",
        cx: "O(total length).",
        mistakes: ["Integer stream pe seedha `joining()`: compile error. Pehle `map(String::valueOf)`."],
        remember: "**joining(beech mein, shuru mein, aakhir mein).**",
      },
      {
        name: "flatMap + sort map by value + top N", bonus: true,
        idea: [
          "`flatMap`: list of lists ko ek list banata hai.",
          "Map ko value se sort: `entrySet().stream().sorted(Map.Entry.comparingByValue())`.",
        ],
        steps: ["1. `flatMap(List::stream)`.", "2. `sorted(Map.Entry.<K, V>comparingByValue().reversed())`.", "3. `limit(n)`."],
        code: j`List<List<Integer>> nested = List.of(List.of(1, 2), List.of(3, 4), List.of(5));
System.out.println(nested.stream().flatMap(List::stream).toList());

List<String> sentences = List.of("java is fun", "streams are fun");
System.out.println(sentences.stream().flatMap(s -> Arrays.stream(s.split(" "))).distinct().toList());

Map<String, Integer> marks = Map.of("Ravi", 72, "Anita", 91, "Mohan", 85, "Zara", 64);
marks.entrySet().stream()
        .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
        .limit(2)
        .forEach(e -> System.out.println(e.getKey() + " " + e.getValue()));

System.out.println(Stream.of(5, 2, 8, 1).reduce(0, Integer::sum));`,
        title: "flatMap, sort by value, reduce",
        cx: "Sort O(n log n).",
        mistakes: ["`comparingByValue().reversed()` pe type error: `Map.Entry.<String, Integer>comparingByValue()` likho."],
        remember: "**flatMap = \"dibbe khol ke sab ek line mein\".**",
      },
    ],
  },

  // ------------------------------------------------------------------ s6
  {
    title: "Multithreading",
    blocks: [
      { t: "p", x: "Basic words: **Thread** = kaam karne wala. **synchronized** = ek time pe ek hi thread andar. **wait()** = lock chhod ke so jao. **notify()/notifyAll()** = soye hue ko jagao. `wait`/`notify` hamesha `synchronized` ke andar, aur `wait` hamesha `while` loop mein (spurious wakeup)." },
      { t: "remember", x: "**\"while (condition galat) wait(); kaam karo; notifyAll();\"** Yeh ek template odd-even aur producer-consumer dono hai." },
    ],
    topics: [
      {
        name: "Odd-even do threads se",
        idea: [
          "Ek thread odd print kare, doosra even, bari-bari: 1 2 3 4 ...",
          "Shared counter + ek lock. Jiski baari nahi, woh `wait()`. Print karke `n++` aur `notifyAll()`.",
        ],
        steps: [
          "1. `synchronized void print(boolean odd)`.",
          "2. `while (n <= max)`: meri baari nahi (`(n % 2 == 1) != odd`) to `wait()`.",
          "3. Baari hai: print, `n++`, `notifyAll()`.",
        ],
        code: j`class OddEvenPrinter {
    private int n = 1;
    private final int max;
    OddEvenPrinter(int max) { this.max = max; }

    synchronized void print(boolean odd) throws InterruptedException {
        while (n <= max) {
            if ((n % 2 == 1) != odd) {      // meri baari nahi
                wait();                     // lock chhodo, so jao
                continue;                   // jaago to dobara check
            }
            System.out.println(Thread.currentThread().getName() + ": " + n);
            n++;
            notifyAll();                    // doosre ko jagao
        }
    }
}

OddEvenPrinter p = new OddEvenPrinter(10);
Thread odd = new Thread(() -> { try { p.print(true); } catch (InterruptedException e) {} }, "Odd");
Thread even = new Thread(() -> { try { p.print(false); } catch (InterruptedException e) {} }, "Even");
odd.start();
even.start();
odd.join();
even.join();
System.out.println("Done");`,
        title: "Odd-even with wait / notifyAll",
        cx: "O(max). Har number pe ek context switch.",
        mistakes: [
          "`wait()` ko `if` mein rakha: thread galat time pe jaag sakta hai (spurious wakeup). `while` chahiye.",
          "`synchronized` ke bahar `wait()`: IllegalMonitorStateException.",
          "`notify()` ki jagah `notifyAll()` safe hai jab ek se zyada thread wait kar rahe hon.",
        ],
        remember: "**\"Baari nahi to so jao, baari hai to likho aur jagao.\"**",
      },
      {
        name: "Deadlock",
        idea: [
          "Do thread ek-doosre ke lock ka intezaar karte hain, koi aage nahi badhta. T1 ke paas A hai aur B chahiye, T2 ke paas B hai aur A chahiye.",
          "4 conditions (Coffman): **mutual exclusion, hold and wait, no preemption, circular wait**. Ek bhi tod do, deadlock nahi hoga.",
          "Fix: **sab thread locks ek hi order mein lein** (circular wait tootega), ya `tryLock(timeout)`.",
        ],
        steps: [
          "1. Deadlock code: T1 `lock(A) -> lock(B)`, T2 `lock(B) -> lock(A)`.",
          "2. Fix: dono `lock(A) -> lock(B)` (ya id ke order mein).",
          "3. Detect: `jstack <pid>` ya thread dump \"Found one Java-level deadlock\" dikhata hai.",
        ],
        pre: [{ t: "code", kind: "syntax", title: "Deadlock code (isse yahan mat chalao: page atak jayega)", x: j`Object A = new Object(), B = new Object();

Thread t1 = new Thread(() -> {
    synchronized (A) {
        sleep(100);                 // T2 ko B lene ka time
        synchronized (B) { System.out.println("T1 got both"); }   // B ka intezaar...
    }
});
Thread t2 = new Thread(() -> {
    synchronized (B) {
        sleep(100);
        synchronized (A) { System.out.println("T2 got both"); }   // A ka intezaar...
    }
});
t1.start(); t2.start();             // dono hamesha ke liye ruk jaate hain` }],
        code: j`class Account {
    final int id;
    int balance;
    Account(int id, int balance) { this.id = id; this.balance = balance; }
}

static void transfer(Account from, Account to, int amt) {
    Account first = from.id < to.id ? from : to;     // FIX: hamesha chhota id pehle lock
    Account second = from.id < to.id ? to : from;
    synchronized (first) {
        synchronized (second) {
            from.balance -= amt;
            to.balance += amt;
        }
    }
}

Account a = new Account(1, 1000), b = new Account(2, 1000);
Thread t1 = new Thread(() -> { for (int i = 0; i < 1000; i++) transfer(a, b, 1); });   // A -> B
Thread t2 = new Thread(() -> { for (int i = 0; i < 1000; i++) transfer(b, a, 1); });   // B -> A
t1.start(); t2.start();
t1.join(); t2.join();
System.out.println("a = " + a.balance + ", b = " + b.balance + ", total = " + (a.balance + b.balance));
System.out.println("No deadlock: locks always taken in the same order");`,
        title: "Deadlock fix: lock ordering",
        cx: "Lock ordering ka extra cost lagbhag zero.",
        mistakes: [
          "`from` ka lock pehle, `to` ka baad mein: ulti direction ke transfers deadlock karte hain.",
          "Lock ke andar `sleep`/network call: lock zyada der pakda rehta hai.",
        ],
        remember: "**\"Sab ek hi line mein (order mein) lock lo, gol ghera (circular wait) nahi banega.\"** 4 conditions: **\"Mera, Pakda, Chheen nahi sakte, Gol\"** (mutual exclusion, hold & wait, no preemption, circular wait).",
      },
      {
        name: "Producer-consumer",
        idea: [
          "Producer items banata hai, consumer khata hai, beech mein **limited size ka buffer**.",
          "Buffer full -> producer `wait()`. Buffer khaali -> consumer `wait()`. Har add/remove ke baad `notifyAll()`.",
          "Asli code mein `BlockingQueue` (`put` / `take` khud wait karte hain).",
        ],
        steps: [
          "1. `put`: `while (q.size() == cap) wait();` add; `notifyAll()`.",
          "2. `take`: `while (q.isEmpty()) wait();` remove; `notifyAll()`.",
        ],
        code: j`import java.util.concurrent.*;

class Buffer {
    private final Queue<Integer> q = new LinkedList<>();
    private final int cap;
    Buffer(int cap) { this.cap = cap; }

    synchronized void put(int x) throws InterruptedException {
        while (q.size() == cap) wait();      // full: producer ruko
        q.add(x);
        notifyAll();                         // consumer ko jagao
    }

    synchronized int take() throws InterruptedException {
        while (q.isEmpty()) wait();          // khaali: consumer ruko
        int x = q.poll();
        notifyAll();                         // producer ko jagao
        return x;
    }
}

Buffer buf = new Buffer(2);
Thread producer = new Thread(() -> {
    try { for (int i = 1; i <= 5; i++) buf.put(i); } catch (InterruptedException e) {}
});
Thread consumer = new Thread(() -> {
    try { for (int i = 1; i <= 5; i++) System.out.println("Consumed " + buf.take()); } catch (InterruptedException e) {}
});
producer.start(); consumer.start();
producer.join(); consumer.join();

BlockingQueue<String> bq = new ArrayBlockingQueue<>(2);       // ready-made
Thread p2 = new Thread(() -> {
    try { for (String s : List.of("a", "b", "c", "STOP")) bq.put(s); } catch (InterruptedException e) {}
});
p2.start();
String item;
while (!(item = bq.take()).equals("STOP")) System.out.println("BlockingQueue took " + item);
p2.join();`,
        title: "Producer-consumer: wait/notify + BlockingQueue",
        cx: "put/take O(1).",
        mistakes: ["`if (q.isEmpty()) wait();` (while chahiye).", "Lock ke bahar `q.size()` check: race condition.", "`notify()` se galat thread jag sakta hai (producer ne producer ko jagaya). `notifyAll()` safe."],
        remember: "**\"Full to producer so jaye, khaali to consumer so jaye, har kaam ke baad sabko jagao.\"** Real life: `BlockingQueue.put / take`.",
      },
      {
        name: "Race condition: synchronized vs AtomicInteger + ExecutorService", bonus: true,
        idea: [
          "`count++` atomic nahi hai (read, add, write). Do thread ek saath karein to updates kho jaate hain.",
          "Fix: `synchronized` method ya `AtomicInteger.incrementAndGet()` (lock-free).",
          "Threads khud banane ki jagah **ExecutorService** (thread pool) + `Callable` / `Future`.",
        ],
        steps: ["1. `AtomicInteger c = new AtomicInteger()`.", "2. `ExecutorService ex = Executors.newFixedThreadPool(2)`.", "3. `Future<Integer> f = ex.submit(callable)`; `f.get()`; `ex.shutdown()`."],
        code: j`import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

class Counter {
    private int c = 0;
    synchronized void inc() { c++; }          // ek time pe ek thread
    int get() { return c; }
}

Counter safe = new Counter();
AtomicInteger atomic = new AtomicInteger();
Runnable job = () -> {
    for (int i = 0; i < 1000; i++) { safe.inc(); atomic.incrementAndGet(); }
};
Thread t1 = new Thread(job), t2 = new Thread(job);
t1.start(); t2.start(); t1.join(); t2.join();
System.out.println("synchronized = " + safe.get() + ", atomic = " + atomic.get());

ExecutorService ex = Executors.newFixedThreadPool(2);
Future<Integer> f1 = ex.submit(() -> IntStream.rangeClosed(1, 50).sum());
Future<Integer> f2 = ex.submit(() -> IntStream.rangeClosed(51, 100).sum());
System.out.println("sum 1..100 = " + (f1.get() + f2.get()));
ex.shutdown();`,
        title: "synchronized, AtomicInteger, ExecutorService",
        cx: "Atomic: lock-free CAS, high contention pe bhi tez.",
        mistakes: ["`volatile int count` se `count++` safe nahi hota (volatile sirf visibility deta hai, atomicity nahi).", "`ex.shutdown()` bhool gaye: program khatam nahi hota."],
        remember: "**volatile = sabko dikhe (visibility). synchronized / Atomic = ek ek karke (atomicity).**",
      },
    ],
  },

  // ------------------------------------------------------------------ s7
  {
    title: "DSA",
    topics: [
      {
        name: "Linked list reverse", star: true,
        idea: [
          "Teen pointer: **prev, curr, next**. Har node ka arrow ulta karo.",
          "Order: next bachao, arrow ulta, prev aage, curr aage.",
        ],
        steps: [
          "1. `prev = null`, `curr = head`.",
          "2. `next = curr.next; curr.next = prev; prev = curr; curr = next;`",
          "3. `return prev` (naya head).",
        ],
        code: j`class Node {
    int val; Node next;
    Node(int v) { val = v; }
}

static Node build(int... a) {
    Node dummy = new Node(0), t = dummy;
    for (int x : a) { t.next = new Node(x); t = t.next; }
    return dummy.next;
}

static void print(Node h) {
    StringBuilder sb = new StringBuilder();
    for (; h != null; h = h.next) sb.append(h.val).append(h.next != null ? " -> " : "");
    System.out.println(sb);
}

static Node reverse(Node head) {
    Node prev = null, curr = head;
    while (curr != null) {
        Node next = curr.next;   // 1. agla bachao
        curr.next = prev;        // 2. arrow ulta
        prev = curr;             // 3. prev aage
        curr = next;             // 4. curr aage
    }
    return prev;
}

static Node reverseRec(Node head) {
    if (head == null || head.next == null) return head;
    Node newHead = reverseRec(head.next);
    head.next.next = head;       // agla node mujhe point kare
    head.next = null;
    return newHead;
}

Node h = build(1, 2, 3, 4, 5);
print(h);
h = reverse(h);
print(h);
print(reverseRec(h));`,
        title: "Reverse linked list: iterative + recursive",
        cx: "Iterative O(n) / O(1). Recursive O(n) / O(n) stack.",
        mistakes: ["`next` bachaye bina `curr.next = prev`: baaki list kho gayi.", "`return curr` (woh null hai). `prev` return karo.", "Recursive mein `head.next = null` bhool gaye: cycle ban jaata hai."],
        remember: "**\"Bachao, palto, badho, badho\"** (next = curr.next; curr.next = prev; prev = curr; curr = next).",
      },
      {
        name: "Balanced brackets", star: true,
        idea: [
          "Khulne wala `( [ {` stack pe daalo. Band wala aaye to stack ka top uska jodi hona chahiye.",
          "Aakhir mein stack khaali = balanced.",
        ],
        steps: [
          "1. `Deque<Character> st = new ArrayDeque<>()`.",
          "2. Opening -> `push`.",
          "3. Closing -> stack khaali ya top match nahi -> false; warna `pop`.",
          "4. `return st.isEmpty()`.",
        ],
        code: j`static boolean isBalanced(String s) {
    Deque<Character> st = new ArrayDeque<>();
    for (char c : s.toCharArray()) {
        if (c == '(' || c == '[' || c == '{') st.push(c);
        else if (c == ')' || c == ']' || c == '}') {
            if (st.isEmpty()) return false;              // band pehle aa gaya
            char open = st.pop();
            if ((c == ')' && open != '(') || (c == ']' && open != '[') || (c == '}' && open != '{'))
                return false;
        }
    }
    return st.isEmpty();                                 // koi khula reh gaya?
}

static boolean isBalancedTrick(String s) {               // push the expected closing bracket
    Deque<Character> st = new ArrayDeque<>();
    for (char c : s.toCharArray()) {
        if (c == '(') st.push(')');
        else if (c == '[') st.push(']');
        else if (c == '{') st.push('}');
        else if (st.isEmpty() || st.pop() != c) return false;
    }
    return st.isEmpty();
}

for (String t : List.of("{[()]}", "([)]", "((", "())", "a(b)c{d}"))
    System.out.println(t + " -> " + isBalanced(t));
System.out.println(isBalancedTrick("{[]}()"));`,
        title: "Balanced brackets with a stack",
        cx: "O(n) time, O(n) space.",
        mistakes: ["Aakhir mein `st.isEmpty()` check nahi: `\"((\"` true aa jayega.", "Khaali stack pe `pop()`: exception. Pehle check.", "`Stack` class (purani, synchronized). `ArrayDeque` better."],
        remember: "**\"Khula to daalo, band to milao, aakhir mein khaali.\"**",
      },
      {
        name: "Binary search",
        idea: [
          "**Sorted** array mein har step pe aadha hissa hata do. `mid` ka element target se chhota to right jao, bada to left.",
        ],
        steps: [
          "1. `l = 0, r = n - 1`.",
          "2. `while (l <= r)`: `mid = l + (r - l) / 2`.",
          "3. Mila -> return. `a[mid] < t` -> `l = mid + 1`. Warna `r = mid - 1`.",
          "4. Nahi mila -> -1.",
        ],
        code: j`static int binarySearch(int[] a, int t) {
    int l = 0, r = a.length - 1;
    while (l <= r) {
        int mid = l + (r - l) / 2;          // (l + r) / 2 overflow kar sakta hai
        if (a[mid] == t) return mid;
        if (a[mid] < t) l = mid + 1;
        else r = mid - 1;
    }
    return -1;
}

static int firstOccurrence(int[] a, int t) { // follow-up: duplicates mein pehla
    int l = 0, r = a.length - 1, ans = -1;
    while (l <= r) {
        int mid = l + (r - l) / 2;
        if (a[mid] >= t) { if (a[mid] == t) ans = mid; r = mid - 1; }
        else l = mid + 1;
    }
    return ans;
}

static int binaryRec(int[] a, int t, int l, int r) {
    if (l > r) return -1;
    int mid = l + (r - l) / 2;
    if (a[mid] == t) return mid;
    return a[mid] < t ? binaryRec(a, t, mid + 1, r) : binaryRec(a, t, l, mid - 1);
}

int[] a = {2, 5, 8, 12, 16, 23, 38, 56};
System.out.println(binarySearch(a, 23) + " " + binarySearch(a, 7));
System.out.println(firstOccurrence(new int[]{1, 2, 2, 2, 3}, 2));
System.out.println(binaryRec(a, 56, 0, a.length - 1));
System.out.println(Arrays.binarySearch(a, 12));`,
        title: "Binary search: iterative, first occurrence, recursive",
        cx: "O(log n).",
        mistakes: ["`while (l < r)` se ek element wala case chhoot jaata hai.", "`l = mid` ya `r = mid` (bina ±1): infinite loop.", "Unsorted array pe binary search."],
        remember: "**\"Beech dekho, aadha phenko.\"** `l <= r`, `mid = l + (r - l) / 2`, `mid ± 1`.",
      },
      {
        name: "Bubble sort",
        idea: [
          "Padosi compare karo, bada right mein swap. Har pass mein sabse bada aakhir mein \"bubble\" ho jaata hai.",
          "Optimization: kisi pass mein ek bhi swap nahi hua = already sorted, ruk jao.",
        ],
        steps: [
          "1. `i = 0..n-2` (passes).",
          "2. `j = 0..n-2-i`: `a[j] > a[j+1]` to swap.",
          "3. `swapped == false` -> break.",
        ],
        code: j`static void bubbleSort(int[] a) {
    int n = a.length;
    for (int i = 0; i < n - 1; i++) {
        boolean swapped = false;
        for (int j = 0; j < n - 1 - i; j++) {      // aakhri i already sahi jagah
            if (a[j] > a[j + 1]) {
                int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;
                swapped = true;
            }
        }
        System.out.println("pass " + (i + 1) + ": " + Arrays.toString(a));
        if (!swapped) break;                        // sorted, ruko
    }
}

int[] a = {5, 1, 4, 2, 8};
bubbleSort(a);
System.out.println("sorted: " + Arrays.toString(a));`,
        title: "Bubble sort with early exit",
        cx: "Worst/average O(n²), best O(n) (already sorted + swapped flag). Space O(1). Stable.",
        mistakes: ["Inner loop `j < n - 1` (bina `- i`): faltu comparisons.", "`j < n` likha: `a[j + 1]` index bahar."],
        remember: "**\"Padosi se ladho, bada peeche bhejo. Koi lada nahi to ruk jao.\"** Interview follow-up: selection sort (minimum aage), insertion sort (taash ke patte).",
      },
      {
        name: "Linked list mein loop detect",
        idea: [
          "**Floyd's cycle (kachhua-khargosh):** slow 1 step, fast 2 step. Loop hai to kabhi na kabhi mil jayenge. fast null pe pahuncha to loop nahi.",
          "Loop kahan shuru: milne ke baad slow ko head pe le jao, dono 1-1 step chalo, jahan milein wahi start.",
        ],
        steps: [
          "1. `slow = fast = head`.",
          "2. `while (fast != null && fast.next != null)`: `slow = slow.next; fast = fast.next.next;`",
          "3. `slow == fast` -> loop hai.",
        ],
        code: j`class Node {
    int val; Node next;
    Node(int v) { val = v; }
}

static boolean hasCycle(Node head) {
    Node slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next;          // kachhua: 1 step
        fast = fast.next.next;     // khargosh: 2 step
        if (slow == fast) return true;
    }
    return false;
}

static Node cycleStart(Node head) {
    Node slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next; fast = fast.next.next;
        if (slow == fast) {
            slow = head;                               // ek ko head pe bhejo
            while (slow != fast) { slow = slow.next; fast = fast.next; }
            return slow;
        }
    }
    return null;
}

Node[] n = new Node[6];
for (int i = 0; i < 6; i++) n[i] = new Node(i + 1);
for (int i = 0; i < 5; i++) n[i].next = n[i + 1];   // 1->2->3->4->5->6
System.out.println("cycle? " + hasCycle(n[0]));
n[5].next = n[2];                                   // 6 -> 3: loop
System.out.println("cycle? " + hasCycle(n[0]));
System.out.println("loop starts at " + cycleStart(n[0]).val);`,
        title: "Floyd's cycle detection",
        cx: "O(n) time, O(1) space. (HashSet se bhi kar sakte ho: O(n) space.)",
        mistakes: ["`fast.next != null` check nahi: NullPointerException.", "Values compare (`slow.val == fast.val`) kiya: references compare karne hain."],
        remember: "**\"Kachhua aur khargosh: gol track pe khargosh peeche se aake pakad lega.\"** Ek 1 step, ek 2 step.",
      },
      {
        name: "LRU cache",
        idea: [
          "Fixed capacity cache. Full hone pe **Least Recently Used** (sabse purana use hua) nikalo. `get` aur `put` dono **O(1)**.",
          "**HashMap** (key -> node, O(1) lookup) + **Doubly linked list** (order: head ke paas latest, tail ke paas purana).",
          "Shortcut: `LinkedHashMap(cap, 0.75f, true)` + `removeEldestEntry` override.",
        ],
        steps: [
          "1. `get`: map mein nahi -> -1. Hai -> node ko front pe le jao, value do.",
          "2. `put`: hai to value update + front. Nahi to naya node front pe; size > cap to tail ke paas wala hatao (map se bhi).",
          "3. Dummy head/tail rakho: null checks khatam.",
        ],
        code: j`class LRUCache {
    class Node {
        int key, val; Node prev, next;
        Node(int k, int v) { key = k; val = v; }
    }
    private final int cap;
    private final Map<Integer, Node> map = new HashMap<>();
    private final Node head = new Node(0, 0), tail = new Node(0, 0);   // dummies

    LRUCache(int cap) { this.cap = cap; head.next = tail; tail.prev = head; }

    private void remove(Node n) { n.prev.next = n.next; n.next.prev = n.prev; }
    private void addFront(Node n) {
        n.next = head.next; n.prev = head;
        head.next.prev = n; head.next = n;
    }

    int get(int key) {
        Node n = map.get(key);
        if (n == null) return -1;
        remove(n); addFront(n);                  // abhi use hua -> front
        return n.val;
    }

    void put(int key, int val) {
        if (map.containsKey(key)) remove(map.get(key));
        Node n = new Node(key, val);
        addFront(n);
        map.put(key, n);
        if (map.size() > cap) {                  // purana (tail ke paas) nikalo
            Node lru = tail.prev;
            remove(lru);
            map.remove(lru.key);
        }
    }
}

class LRU2<K, V> extends LinkedHashMap<K, V> {   // shortcut
    private final int cap;
    LRU2(int cap) { super(cap, 0.75f, true); this.cap = cap; }   // true = access order
    @Override
    protected boolean removeEldestEntry(Map.Entry<K, V> e) { return size() > cap; }
}

LRUCache c = new LRUCache(2);
c.put(1, 1); c.put(2, 2);
System.out.println(c.get(1));      // 1 (ab 1 latest)
c.put(3, 3);                       // 2 nikla
System.out.println(c.get(2));      // -1
c.put(4, 4);                       // 1 nikla
System.out.println(c.get(1) + " " + c.get(3) + " " + c.get(4));

LRU2<String, Integer> l = new LRU2<>(2);
l.put("a", 1); l.put("b", 2); l.get("a"); l.put("c", 3);
System.out.println(l.keySet());`,
        title: "LRU cache: HashMap + doubly linked list",
        cx: "get / put O(1). Space O(capacity).",
        mistakes: ["Evict karte waqt map se key hatana bhool gaye (isliye node mein `key` bhi rakhte hain).", "Singly linked list: beech se node hatana O(n) ho jaata hai.", "`get` pe node front pe nahi kiya: LRU order galat."],
        remember: "**\"Map = dhundna tez, List = order. Naya/use hua aage, purana peeche se bahar.\"**",
      },
      {
        name: "Middle of linked list + merge two sorted lists", bonus: true,
        idea: [
          "**Middle:** slow 1 step, fast 2 step. fast aakhir pe = slow beech mein.",
          "**Merge:** dummy node, dono mein se chhota jodo (array merge jaisa).",
        ],
        steps: ["1. Middle: `while (fast != null && fast.next != null)`.", "2. Merge: dummy + tail pointer."],
        code: j`class Node {
    int val; Node next;
    Node(int v, Node n) { val = v; next = n; }
}

static Node middle(Node h) {
    Node slow = h, fast = h;
    while (fast != null && fast.next != null) { slow = slow.next; fast = fast.next.next; }
    return slow;
}

static Node merge(Node a, Node b) {
    Node dummy = new Node(0, null), t = dummy;
    while (a != null && b != null) {
        if (a.val <= b.val) { t.next = a; a = a.next; }
        else { t.next = b; b = b.next; }
        t = t.next;
    }
    t.next = (a != null) ? a : b;
    return dummy.next;
}

Node list = new Node(1, new Node(2, new Node(3, new Node(4, new Node(5, null)))));
System.out.println("middle = " + middle(list).val);

Node m = merge(new Node(1, new Node(4, new Node(6, null))), new Node(2, new Node(3, new Node(7, null))));
for (; m != null; m = m.next) System.out.print(m.val + " ");
System.out.println();`,
        title: "Middle + merge sorted lists",
        cx: "Dono O(n), O(1) space.",
        mistakes: ["Merge mein bacha hua list jodna bhool gaye."],
        remember: "**Middle = \"khargosh aakhir pe, kachhua beech mein\". Merge = \"dummy se shuru, chhota jodo\".**",
      },
    ],
  },

  // ------------------------------------------------------------------ s8
  {
    title: "Design patterns",
    blocks: [
      { t: "p", x: "Teen family yaad rakho: **Creational** (object kaise banana: Singleton, Factory, Builder), **Structural** (objects ko kaise jodna: Decorator, Adapter, Proxy), **Behavioral** (objects baat kaise karein: Strategy, Observer)." },
      { t: "table", rows: [
        ["Pattern", "Ek line mein", "Java / Spring mein kahan"],
        ["Singleton", "Ek hi object", "Runtime.getRuntime(), Spring beans (default scope)"],
        ["Factory", "Naam do, object lo (kaunsi class, factory decide kare)", "Calendar.getInstance(), NumberFormat.getInstance()"],
        ["Builder", "Step-by-step object banao", "StringBuilder, Stream.builder(), Lombok @Builder"],
        ["Strategy", "Algorithm runtime pe badlo", "Comparator, Collections.sort(list, comparator)"],
        ["Observer", "Ek badla, sabko khabar", "Event listeners, Spring ApplicationEvent"],
        ["Decorator", "Lapet ke naya feature jodo", "BufferedReader(new FileReader(...))"],
        ["Adapter", "Ek interface ko doosre mein badlo (charger adapter)", "Arrays.asList(), InputStreamReader"],
        ["Proxy", "Asli object ke aage ek naqli (control / lazy / logging)", "Spring AOP, @Transactional, Hibernate lazy loading"],
      ] },
      { t: "remember", x: "**\"Banao (Creational), Jodo (Structural), Baat karo (Behavioral).\"** Interview mein har pattern ke saath ek real Java example bolo: isse impression achha padta hai." },
    ],
    topics: [
      {
        name: "Singleton", star: true,
        idea: [
          "Class ka sirf ek object, global access point. Pura code (double-checked locking, holder, enum) **Class design** section mein hai.",
          "Kab: config, logger, cache, connection pool. Kab nahi: jab state test mein badalni ho (testing mushkil hoti hai).",
        ],
        steps: ["1. Private constructor.", "2. Static instance.", "3. Static getInstance() (thread-safe)."],
        code: j`enum Config {
    INSTANCE;
    private final Map<String, String> props = new HashMap<>();
    Config() { props.put("env", "prod"); props.put("timeout", "30"); }
    String get(String k) { return props.get(k); }
}

class Counter {                               // lazy holder version
    private int hits;
    private Counter() {}
    private static class Holder { static final Counter I = new Counter(); }
    static Counter get() { return Holder.I; }
    int hit() { return ++hits; }
}

System.out.println(Config.INSTANCE.get("env") + " " + Config.INSTANCE.get("timeout"));
Counter.get().hit();
Counter.get().hit();
System.out.println("hits = " + Counter.get().hit());
System.out.println(Counter.get() == Counter.get());`,
        title: "Singleton (enum + holder)",
        cx: "O(1).",
        mistakes: ["Singleton mein mutable shared state bina synchronization: multi-thread bug.", "Serialization se naya object (enum se bacho ya `readResolve()`)."],
        remember: "**\"Ek desh, ek PM.\"** Best: enum.",
      },
      {
        name: "Factory", star: true,
        idea: [
          "Object banane ka kaam ek jagah (factory) ko de do. Client sirf bolta hai \"circle chahiye\", kaunsi class `new` hogi woh factory decide karti hai.",
          "Fayda: client concrete classes se nahi juda (loose coupling). Nayi shape aaye to sirf factory badlo.",
        ],
        steps: ["1. Common interface `Shape`.", "2. Concrete classes `Circle`, `Square`.", "3. `ShapeFactory.create(type)` switch se sahi object return kare."],
        code: j`interface Notification { void send(String msg); }
class EmailNotification implements Notification {
    public void send(String msg) { System.out.println("Email: " + msg); }
}
class SmsNotification implements Notification {
    public void send(String msg) { System.out.println("SMS: " + msg); }
}
class PushNotification implements Notification {
    public void send(String msg) { System.out.println("Push: " + msg); }
}

class NotificationFactory {
    static Notification create(String type) {
        switch (type.toUpperCase()) {
            case "EMAIL": return new EmailNotification();
            case "SMS":   return new SmsNotification();
            case "PUSH":  return new PushNotification();
            default: throw new IllegalArgumentException("Unknown type: " + type);
        }
    }
}

for (String t : List.of("email", "sms", "push"))
    NotificationFactory.create(t).send("Your order is shipped");   // client ko class ka naam nahi pata

try { NotificationFactory.create("fax"); }
catch (IllegalArgumentException e) { System.out.println(e.getMessage()); }`,
        title: "Factory: notifications",
        cx: "O(1).",
        mistakes: ["Client code mein phir bhi `new EmailNotification()`: factory ka fayda khatam.", "Unknown type pe `null` return: baad mein NPE. Exception do."],
        remember: "**\"Factory = dukaan: naam bolo, cheez lo. Kaise bani, tumhe nahi pata.\"**",
      },
      {
        name: "Builder", star: true,
        idea: [
          "Bahut saare optional fields wala object step-by-step banao, aakhir mein `build()`. Object immutable reh sakta hai.",
          "\"Telescoping constructor\" problem (5 constructors alag-alag parameters ke saath) khatam.",
        ],
        steps: ["1. Private constructor jo Builder le.", "2. `static class Builder` with chaining setters (`return this`).", "3. `build()` mein validate."],
        code: j`class HttpRequest {
    private final String url, method, body;
    private final Map<String, String> headers;
    private final int timeout;

    private HttpRequest(Builder b) {
        url = b.url; method = b.method; body = b.body;
        headers = Map.copyOf(b.headers); timeout = b.timeout;
    }

    static class Builder {
        private final String url;
        private String method = "GET", body = "";
        private final Map<String, String> headers = new TreeMap<>();
        private int timeout = 30;

        Builder(String url) { this.url = url; }
        Builder method(String m) { method = m; return this; }
        Builder body(String b) { body = b; return this; }
        Builder header(String k, String v) { headers.put(k, v); return this; }
        Builder timeout(int t) { timeout = t; return this; }
        HttpRequest build() {
            if (method.equals("GET") && !body.isEmpty()) throw new IllegalStateException("GET cannot have a body");
            return new HttpRequest(this);
        }
    }
    public String toString() { return method + " " + url + " " + new TreeMap<>(headers) + " timeout=" + timeout + (body.isEmpty() ? "" : " body=" + body); }
}

HttpRequest get = new HttpRequest.Builder("/users").build();
HttpRequest post = new HttpRequest.Builder("/users")
        .method("POST").header("Content-Type", "json").header("Auth", "token")
        .body("{name:Ravi}").timeout(10).build();
System.out.println(get);
System.out.println(post);
try { new HttpRequest.Builder("/x").body("data").build(); }
catch (IllegalStateException e) { System.out.println("Error: " + e.getMessage()); }`,
        title: "Builder: HttpRequest",
        cx: "O(fields).",
        mistakes: ["Builder ke setters `void` (chaining toot gayi).", "Validation constructor mein bikhri hui: `build()` mein ek jagah karo."],
        remember: "**\"Subway sandwich: bread chuno, cheese, sauce... phir build (pack).\"**",
      },
      {
        name: "Strategy", star: true,
        idea: [
          "Ek kaam ke kai tareeke (algorithms). Har tareeka alag class (strategy), runtime pe badal sakte ho. `if-else` ki lambi chain khatam.",
          "Java ka `Comparator` khud ek strategy hai: sort same, compare ka tareeka badalta hai.",
        ],
        steps: ["1. Interface `PaymentStrategy { pay(amount) }`.", "2. Har tareeka ek class (ya lambda).", "3. Context (`Checkout`) strategy ko field mein rakhe, `setStrategy()` se badlo."],
        code: j`interface PaymentStrategy { void pay(int amount); }

class UpiPayment implements PaymentStrategy {
    public void pay(int amount) { System.out.println("Paid " + amount + " via UPI"); }
}
class CardPayment implements PaymentStrategy {
    public void pay(int amount) { System.out.println("Paid " + amount + " via Card (+2% fee = " + (amount * 102 / 100) + ")"); }
}

class Checkout {
    private PaymentStrategy strategy;
    void setStrategy(PaymentStrategy s) { strategy = s; }     // runtime pe badlo
    void checkout(int amount) { strategy.pay(amount); }
}

Checkout c = new Checkout();
c.setStrategy(new UpiPayment());
c.checkout(500);
c.setStrategy(new CardPayment());
c.checkout(500);
c.setStrategy(amt -> System.out.println("Paid " + amt + " via Wallet"));   // lambda bhi strategy
c.checkout(500);

List<String> names = new ArrayList<>(List.of("Mohan", "Al", "Ravi"));
names.sort(Comparator.comparing(String::length));         // Comparator = strategy
System.out.println(names);`,
        title: "Strategy: payment methods",
        cx: "O(1) switch.",
        mistakes: ["Context ke andar phir `if (type == UPI)`: strategy ka fayda gaya.", "Factory aur strategy mix up: factory object banata hai, strategy behaviour badalta hai."],
        remember: "**\"Google Maps: car / bike / walk, destination same, raasta (strategy) alag.\"**",
      },
      {
        name: "Observer",
        idea: [
          "Ek object (subject) badle to uske saare subscribers (observers) ko apne aap khabar. YouTube subscribe jaisa.",
        ],
        steps: ["1. `interface Observer { update(msg) }`.", "2. Subject ke paas `List<Observer>`, `subscribe`, `unsubscribe`, `notifyAll(msg)`."],
        code: j`interface Subscriber { void update(String video); }

class Channel {
    private final String name;
    private final List<Subscriber> subs = new ArrayList<>();
    Channel(String name) { this.name = name; }
    void subscribe(Subscriber s) { subs.add(s); }
    void unsubscribe(Subscriber s) { subs.remove(s); }
    void upload(String video) {
        System.out.println(name + " uploaded: " + video);
        for (Subscriber s : subs) s.update(video);          // sabko khabar
    }
}

class User implements Subscriber {
    private final String name;
    User(String name) { this.name = name; }
    public void update(String video) { System.out.println("  " + name + " notified: " + video); }
}

Channel ch = new Channel("JavaGuru");
User ravi = new User("Ravi"), anita = new User("Anita");
ch.subscribe(ravi);
ch.subscribe(anita);
ch.upload("Streams in 10 minutes");
ch.unsubscribe(ravi);
ch.upload("LRU cache explained");`,
        title: "Observer: YouTube channel",
        cx: "notify O(subscribers).",
        mistakes: ["Unsubscribe nahi kiya: memory leak (subject observers ko pakde rehta hai)."],
        remember: "**\"Subscribe karo, bell dabao: naya video aaya to sabko notification.\"**",
      },
      {
        name: "Decorator",
        idea: [
          "Object ko **lapet (wrap)** ke naya feature jodo, class badle bina. Har decorator same interface implement karta hai aur andar wale ko call karta hai.",
          "Java IO: `new BufferedReader(new InputStreamReader(new FileInputStream(f)))`.",
        ],
        steps: ["1. Interface `Coffee { cost(), desc() }`.", "2. Base `SimpleCoffee`.", "3. Decorator constructor mein `Coffee` le, cost mein apna jode."],
        code: j`interface Coffee { int cost(); String desc(); }

class SimpleCoffee implements Coffee {
    public int cost() { return 100; }
    public String desc() { return "Coffee"; }
}

abstract class CoffeeDecorator implements Coffee {
    protected final Coffee inner;
    CoffeeDecorator(Coffee c) { inner = c; }
}
class Milk extends CoffeeDecorator {
    Milk(Coffee c) { super(c); }
    public int cost() { return inner.cost() + 30; }
    public String desc() { return inner.desc() + " + Milk"; }
}
class Caramel extends CoffeeDecorator {
    Caramel(Coffee c) { super(c); }
    public int cost() { return inner.cost() + 50; }
    public String desc() { return inner.desc() + " + Caramel"; }
}

Coffee c = new SimpleCoffee();
System.out.println(c.desc() + " = " + c.cost());
c = new Milk(c);
System.out.println(c.desc() + " = " + c.cost());
c = new Caramel(new Milk(new SimpleCoffee()));
System.out.println(c.desc() + " = " + c.cost());
Coffee extra = new Milk(new Milk(new SimpleCoffee()));         // double milk
System.out.println(extra.desc() + " = " + extra.cost());`,
        title: "Decorator: coffee add-ons",
        cx: "O(layers).",
        mistakes: ["Har combination ki subclass (MilkCaramelCoffee...): class explosion. Decorator se mix-and-match."],
        remember: "**\"Pyaaz ki parat (onion layers): har layer kuch jodti hai, andar wahi coffee.\"**",
      },
      {
        name: "Adapter",
        idea: [
          "Do incompatible interfaces ko jodne wala beech ka class. Purana/third-party code badle bina naye interface mein fit karo.",
          "Mobile charger adapter: socket alag, phone wahi.",
        ],
        steps: ["1. Target interface (jo client chahta hai).", "2. Adaptee (jo hamare paas hai, alag method).", "3. Adapter: target implement kare, andar adaptee ko call kare (conversion ke saath)."],
        code: j`interface PaymentGateway { void pay(double rupees); }          // hamara app yeh chahta hai

class ForeignPayApi {                                            // third-party, alag method + dollars
    void makePayment(double dollars, String currency) {
        System.out.printf("ForeignPay charged %.2f %s%n", dollars, currency);
    }
}

class ForeignPayAdapter implements PaymentGateway {
    private final ForeignPayApi api = new ForeignPayApi();
    private static final double RATE = 80.0;
    public void pay(double rupees) {
        api.makePayment(rupees / RATE, "USD");                   // convert + delegate
    }
}

PaymentGateway g = new ForeignPayAdapter();
g.pay(800);

String[] arr = {"x", "y", "z"};
List<String> asList = Arrays.asList(arr);                        // array -> List adapter
System.out.println(asList.get(1) + " " + asList.size());`,
        title: "Adapter: third-party payment",
        cx: "O(1) extra.",
        mistakes: ["Adapter aur Decorator confuse: Adapter interface **badalta** hai, Decorator same interface rakh ke feature **jodta** hai."],
        remember: "**\"Travel adapter: plug alag, bijli wahi.\"**",
      },
      {
        name: "Proxy",
        idea: [
          "Asli object ke aage ek **stand-in** jo same interface rakhta hai aur access control, lazy loading, caching ya logging karta hai.",
          "Spring `@Transactional` / AOP proxy banata hai: method se pehle transaction shuru, baad mein commit.",
        ],
        steps: ["1. Interface `Image { display() }`.", "2. `RealImage` (mehenga: disk se load).", "3. `ProxyImage`: real tab hi banao jab pehli baar `display()` ho (lazy), aur cache karo."],
        code: j`interface Image { void display(); }

class RealImage implements Image {
    private final String file;
    RealImage(String file) { this.file = file; System.out.println("Loading " + file + " from disk"); }
    public void display() { System.out.println("Displaying " + file); }
}

class ProxyImage implements Image {
    private final String file;
    private RealImage real;                       // abhi nahi bana
    ProxyImage(String file) { this.file = file; }
    public void display() {
        if (real == null) real = new RealImage(file);   // lazy: pehli zaroorat pe
        real.display();
    }
}

class AccessProxy implements Image {              // protection proxy
    private final Image target; private final String role;
    AccessProxy(Image t, String role) { target = t; this.role = role; }
    public void display() {
        if (!role.equals("ADMIN")) { System.out.println("Access denied for " + role); return; }
        target.display();
    }
}

Image img = new ProxyImage("photo.png");
System.out.println("Proxy created, nothing loaded yet");
img.display();
img.display();                                    // dobara load nahi
new AccessProxy(new ProxyImage("secret.png"), "USER").display();`,
        title: "Proxy: lazy loading + access control",
        cx: "O(1) extra.",
        mistakes: ["Proxy vs Decorator: Proxy **access control** karta hai (aksar khud object banata hai), Decorator **feature jodta** hai (bahar se object milta hai)."],
        remember: "**\"Celebrity ka manager: milna hai to pehle manager se baat karo.\"**",
      },
    ],
  },

  // ------------------------------------------------------------------ s9
  {
    title: "SOLID principles",
    blocks: [
      { t: "table", rows: [
        ["Letter", "Principle", "Ek line", "Yaad rakhne ka trick"],
        ["S", "Single Responsibility", "Ek class, ek kaam (badalne ki ek hi wajah)", "Darzi silai kare, delivery nahi"],
        ["O", "Open/Closed", "Naya feature: naya code jodo, purana mat chhedo", "Mobile mein app install karo, phone ka circuit nahi kholte"],
        ["L", "Liskov Substitution", "Child, parent ki jagah bina tode chal jaye", "Nakli batakh (battery wali) asli ki jagah nahi chalti"],
        ["I", "Interface Segregation", "Chhote interface, zabardasti ke methods nahi", "Restaurant menu: veg wale ko non-veg page zaroori nahi"],
        ["D", "Dependency Inversion", "Interface pe depend karo, concrete class pe nahi", "Charger USB-C port pe depend kare, kisi ek phone pe nahi"],
      ] },
      { t: "remember", x: "**\"S-O-L-I-D: Single kaam, Open jodne ke liye, Liskov = beta baap ki jagah, Interface chhote, Dependency interface pe.\"** Har principle ke saath bad -> good ka example bolo." },
    ],
    topics: [
      {
        name: "Single Responsibility (S)", star: true,
        idea: ["Class ke badalne ki **ek hi wajah** honi chahiye. Invoice calculate, print, aur DB save sab ek class mein = teen wajah."],
        steps: ["1. Kaam pehchano (calculate, print, save).", "2. Har kaam alag class.", "3. Main flow un classes ko use kare."],
        code: j`// BAD: ek class, teen kaam
class InvoiceBad {
    int amount = 1000;
    int total() { return amount + amount * 18 / 100; }
    void print() { System.out.println("Invoice: " + total()); }
    void saveToDb() { System.out.println("INSERT INTO invoice..."); }
}

// GOOD: har class ek kaam
class Invoice {
    final int amount;
    Invoice(int amount) { this.amount = amount; }
    int total() { return amount + amount * 18 / 100; }          // sirf calculation
}
class InvoicePrinter {
    void print(Invoice i) { System.out.println("Invoice total: " + i.total()); }
}
class InvoiceRepository {
    void save(Invoice i) { System.out.println("Saved invoice of " + i.total()); }
}

Invoice inv = new Invoice(1000);
new InvoicePrinter().print(inv);
new InvoiceRepository().save(inv);`,
        title: "SRP: split invoice",
        cx: "",
        mistakes: ["SRP ka matlab \"ek method\" nahi: ek **responsibility** (ek actor ki zaroorat)."],
        remember: "**\"Darzi silai kare, delivery boy delivery.\"** Badalne ki ek wajah.",
      },
      {
        name: "Open/Closed (O)", star: true,
        idea: ["Extension ke liye open, modification ke liye closed. Naya discount type aaye to `if-else` mein nayi line mat jodo; nayi class banao jo interface implement kare."],
        steps: ["1. Badalne wala hissa interface banao.", "2. Har variant ek class.", "3. Purana code interface pe kaam kare."],
        code: j`// BAD: har naye type pe yeh method badalna padega
class DiscountBad {
    double apply(String type, double amt) {
        if (type.equals("FESTIVE")) return amt * 0.8;
        else if (type.equals("STUDENT")) return amt * 0.9;
        return amt;                                  // naya type = yahan edit
    }
}

// GOOD: naya type = nayi class, purana code untouched
interface Discount { double apply(double amt); }
class FestiveDiscount implements Discount { public double apply(double a) { return a * 0.8; } }
class StudentDiscount implements Discount { public double apply(double a) { return a * 0.9; } }
class BlackFridayDiscount implements Discount { public double apply(double a) { return a * 0.5; } }  // naya, kuch nahi badla

class Billing {
    double finalPrice(double amt, Discount d) { return d.apply(amt); }
}

Billing b = new Billing();
for (Discount d : List.of(new FestiveDiscount(), new StudentDiscount(), new BlackFridayDiscount()))
    System.out.println(d.getClass().getSimpleName() + " -> " + b.finalPrice(1000, d));`,
        title: "OCP: discounts",
        cx: "",
        mistakes: ["Har jagah interface bana dena (over-engineering). Jo cheez sach mein badalti hai, wahan lagao."],
        remember: "**\"Phone mein naya app install karo, phone ka circuit mat kholo.\"**",
      },
      {
        name: "Liskov Substitution (L)",
        idea: [
          "Jahan parent chalta hai, wahan child bhi **bina surprise** ke chalna chahiye.",
          "Classic: `Penguin extends Bird` aur `fly()` exception phenke = LSP toot gaya. Fix: `FlyingBird` alag.",
        ],
        steps: ["1. Child parent ka contract (behaviour) na tode: exception na phenke, kam kaam na kare.", "2. Toot raha hai to hierarchy galat hai: chhote interfaces banao."],
        code: j`// BAD: Penguin parent ki jagah nahi chal sakta
class BirdBad { void fly() { System.out.println("flying"); } }
class PenguinBad extends BirdBad {
    @Override void fly() { throw new UnsupportedOperationException("Penguins can't fly"); }
}

// GOOD: sirf udne wale FlyingBird hain
abstract class Bird { abstract String name(); void eat() { System.out.println(name() + " eats"); } }
abstract class FlyingBird extends Bird { void fly() { System.out.println(name() + " flies"); } }
class Sparrow extends FlyingBird { String name() { return "Sparrow"; } }
class Penguin extends Bird { String name() { return "Penguin"; } }

static void makeItFly(BirdBad b) { b.fly(); }

try { makeItFly(new PenguinBad()); }
catch (UnsupportedOperationException e) { System.out.println("LSP broken: " + e.getMessage()); }

List<Bird> birds = List.of(new Sparrow(), new Penguin());
birds.forEach(Bird::eat);                       // sab Bird ki jagah chal gaye
List<FlyingBird> flyers = List.of(new Sparrow());
flyers.forEach(FlyingBird::fly);`,
        title: "LSP: birds",
        cx: "",
        mistakes: ["Square extends Rectangle (setWidth se height bhi badle): parent ka behaviour toot gaya, LSP ka doosra famous example."],
        remember: "**\"Beta baap ki jagah duty kare to kaam na ruke.\"** Child method `UnsupportedOperationException` phenke = warning sign.",
      },
      {
        name: "Interface Segregation (I)",
        idea: ["Mota interface (`Worker { work(); eat(); }`) mat banao jisme kuch classes ko faltu methods implement karne padein. Chhote-chhote interfaces."],
        steps: ["1. Mota interface todo (`Workable`, `Eatable`).", "2. Har class sirf jo chahiye woh implement kare."],
        code: j`// BAD: Robot ko eat() zabardasti likhna pada
interface WorkerBad { void work(); void eat(); }

// GOOD: chhote interfaces
interface Workable { void work(); }
interface Eatable { void eat(); }

class Human implements Workable, Eatable {
    public void work() { System.out.println("Human works"); }
    public void eat() { System.out.println("Human eats lunch"); }
}
class Robot implements Workable {                 // sirf work, eat nahi
    public void work() { System.out.println("Robot works 24x7"); }
}

List<Workable> team = List.of(new Human(), new Robot());
team.forEach(Workable::work);
new Human().eat();`,
        title: "ISP: workers",
        cx: "",
        mistakes: ["Khaali implementation `public void eat() {}` ya exception: ISP toot raha hai."],
        remember: "**\"Menu card: veg wale ko non-veg page dene ki zaroorat nahi.\"**",
      },
      {
        name: "Dependency Inversion (D)", star: true,
        idea: [
          "High-level class (business logic) low-level class (MySQL, Email) pe seedha depend na kare. **Dono interface pe depend karein.**",
          "Dependency bahar se do (constructor injection). Spring ka DI/IoC isi pe chalta hai.",
        ],
        steps: ["1. Interface `MessageSender`.", "2. `EmailSender`, `SmsSender` implement karein.", "3. `NotificationService` constructor mein interface le (`new` andar nahi)."],
        code: j`// BAD: service khud EmailSender bana raha hai (tight coupling)
class EmailSenderBad { void send(String m) { System.out.println("Email: " + m); } }
class NotificationServiceBad {
    private final EmailSenderBad sender = new EmailSenderBad();   // SMS chahiye to class badlo
    void notifyUser(String m) { sender.send(m); }
}

// GOOD: interface pe depend + constructor injection
interface MessageSender { void send(String msg); }
class EmailSender implements MessageSender { public void send(String m) { System.out.println("Email: " + m); } }
class SmsSender implements MessageSender { public void send(String m) { System.out.println("SMS: " + m); } }

class NotificationService {
    private final MessageSender sender;
    NotificationService(MessageSender sender) { this.sender = sender; }   // bahar se do
    void notifyUser(String m) { sender.send(m); }
}

new NotificationService(new EmailSender()).notifyUser("Welcome!");
new NotificationService(new SmsSender()).notifyUser("OTP is 1234");
new NotificationService(m -> System.out.println("Test fake: " + m)).notifyUser("unit test");   // testing aasan`,
        title: "DIP: constructor injection",
        cx: "",
        mistakes: ["DIP (principle) aur DI (technique: constructor/setter injection) aur IoC (container control kare) ko ek hi samajhna. Teeno jude hain par alag."],
        remember: "**\"Charger USB-C port pe depend kare, kisi ek phone model pe nahi.\"** `new` andar nahi, constructor se bahar se.",
      },
    ],
  },

  // ------------------------------------------------------------------ s10
  {
    title: "Baaki patterns (sirf definition) + last-day revision",
    blocks: [
      { t: "sub", x: "Baaki patterns: definition kaafi hai" },
      { t: "table", rows: [
        ["Pattern", "Definition", "Example", "Yaad kaise rakhein"],
        ["Abstract Factory", "Related objects ki family banana (factory of factories)", "WindowsFactory -> WinButton + WinCheckbox; MacFactory -> MacButton + MacCheckbox", "\"Furniture set: ek style ka sofa + table + chair saath\""],
        ["Prototype", "Object ko clone karke naya banana (naya banana mehenga ho tab)", "Object.clone(), copy constructor", "\"Photocopy: original se copy\""],
        ["Facade", "Complex system ke aage ek simple interface", "OrderFacade.placeOrder() andar inventory + payment + shipping", "\"Hotel reception: ek jagah bolo, andar sab ho jaata hai\""],
        ["Template Method", "Steps parent mein fix, detail child mein", "AbstractList, HttpServlet.service() -> doGet/doPost", "\"Recipe fixed (ubaalo, masala, serve), masala har ghar ka alag\""],
        ["Chain of Responsibility", "Request ek handler se agle tak jaye jab tak koi handle na kare", "Servlet filters, Spring Security filter chain, logging levels", "\"Complaint: clerk -> manager -> director\""],
      ] },
      { t: "remember", x: "In paanch ke liye code nahi poocha jaata. **Ek line definition + ek Java example** bol do, kaafi hai." },
      { t: "sub", x: "Template Method aur Chain of Responsibility: chhota code (optional)" },
      { t: "code", kind: "run", title: "Template Method + Chain of Responsibility", x: j`abstract class DataExporter {                     // Template Method
    final void export() {                         // steps fixed (final: koi badal na sake)
        System.out.println("Read data");
        System.out.println(format());             // detail child mein
        System.out.println("Write file");
    }
    abstract String format();
}
class CsvExporter extends DataExporter { String format() { return "Format as CSV"; } }

abstract class Handler {                          // Chain of Responsibility
    private Handler next;
    Handler setNext(Handler n) { next = n; return n; }
    void handle(int amount) {
        if (canHandle(amount)) System.out.println(getClass().getSimpleName() + " approved " + amount);
        else if (next != null) next.handle(amount);
        else System.out.println("Nobody can approve " + amount);
    }
    abstract boolean canHandle(int amount);
}
class TeamLead extends Handler { boolean canHandle(int a) { return a <= 1000; } }
class Manager extends Handler { boolean canHandle(int a) { return a <= 10000; } }
class Director extends Handler { boolean canHandle(int a) { return a <= 100000; } }

new CsvExporter().export();
Handler chain = new TeamLead();
chain.setNext(new Manager()).setNext(new Director());
for (int amt : new int[]{500, 5000, 50000, 500000}) chain.handle(amt);` },
      { t: "sub", x: "Last-day revision: ⭐ topics ek line mein" },
      { t: "table", rows: [
        ["Topic", "Core idea / trick", "Complexity"],
        ["Immutable class", "Final Private, Setter Nahi, Copy Andar, Copy Bahar", "-"],
        ["Singleton", "Private constructor + V-2-S (volatile, 2 check, synchronized), best = enum", "O(1)"],
        ["equals / hashCode", "Equal -> same hash. same? null? class? fields?", "-"],
        ["Comparable / Comparator", "able = andar (compareTo), ator = bahar (compare)", "O(n log n)"],
        ["Reverse string", "Do pointer, beech mein milo, swap", "O(n)"],
        ["Palindrome", "Reverse mat banao, dono taraf se milao", "O(n)"],
        ["Char count", "int[26] ya merge(ch, 1, Integer::sum)", "O(n)"],
        ["First non-repeating", "Pehle gino, phir string ke order mein dhundho", "O(n)"],
        ["Second largest", "Bada aaya to purana neeche khisko", "O(n)"],
        ["Remove duplicates", "k = likhne ki jagah, i = padhne ki", "O(n)"],
        ["Two Sum", "target - x pehle dekha? Nahi to map mein daalo", "O(n)"],
        ["Fibonacci", "a, b = b, a + b", "O(n)"],
        ["Prime", "√n tak dhundo", "O(√n)"],
        ["Streams: even / freq / group", "filter; groupingBy(identity, counting); groupingBy(dept, downstream)", "O(n)"],
        ["Second highest salary", "map, distinct, sorted reverse, skip 1, findFirst", "O(n log n)"],
        ["Reverse linked list", "Bachao, palto, badho, badho", "O(n)"],
        ["Balanced brackets", "Khula daalo, band milao, aakhir mein khaali", "O(n)"],
        ["Factory / Builder / Strategy", "Dukaan / Subway sandwich / Google Maps raasta", "-"],
        ["SRP / OCP / DIP", "Darzi / naya app install / USB-C port", "-"],
      ] },
      { t: "sub", x: "Common follow-up sawaal (ek-ek line mein jawab taiyaar rakho)" },
      { t: "ul", items: [
        "**String immutable kyun?** String pool (memory share), security (URL, password), thread-safe, hashCode cache.",
        "**HashMap andar se kaise kaam karta hai?** `hashCode` -> bucket index, collision pe linked list, 8 se zyada pe red-black tree (Java 8). Load factor 0.75 pe resize (double).",
        "**`==` vs `equals`?** Reference vs content.",
        "**ArrayList vs LinkedList?** Random access O(1) vs O(n); beech mein insert O(n) vs O(1) (node mil gaya ho to).",
        "**`final`, `finally`, `finalize`?** Constant/no-override/no-subclass; try ke baad hamesha chalta hai; GC se pehle (deprecated).",
        "**Checked vs unchecked exception?** Compile-time force vs runtime.",
        "**`synchronized` vs `volatile`?** Atomicity + visibility vs sirf visibility.",
        "**`Runnable` vs `Callable`?** `Callable` value return karta hai aur checked exception phenk sakta hai.",
        "**`map` vs `flatMap`?** Ek-to-ek vs ek-to-many (flat).",
        "**Fail-fast vs fail-safe iterator?** Loop ke beech list badli to `ConcurrentModificationException` (ArrayList) vs copy pe chalta hai (CopyOnWriteArrayList).",
      ] },
      { t: "remember", x: "Interview se ek din pehle: is table ko padho, phir har ⭐ topic ka code **From memory** se ek baar likho. Jo atka, sirf wahi dohrao." },
    ],
  },
];
