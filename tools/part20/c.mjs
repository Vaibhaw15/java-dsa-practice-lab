// Part 20: Multithreading. Sections 11-15 (synchronizers, deadlock, ThreadLocal + best practices, coding problems, revision).
import * as D from "./diagrams.mjs";
import { L, T, j } from "./lang.mjs";

const Z = T("SYNCHRONIZERS"), X = T("DEADLOCK"), P = T("BEST PRACTICES"), Q = T("CODING");

export const sections = [
  // ------------------------------------------------------------ s11
  {
    title: "Synchronizers: CountDownLatch, CyclicBarrier, Phaser",
    topics: [
      Z("CountDownLatch vs CyclicBarrier?", { star: true,
        a: L("**Latch:** kuch threads N events ka wait karte hain (rocket launch: fuel, engine, navigation ready). **Barrier:** N threads **ek doosre ka** wait karte hain (doston ka checkpoint pe milna), phir sab aage.",
          "**Latch:** some threads wait for N events (rocket launch: fuel, engine, navigation ready). **Barrier:** N threads wait for **each other** (friends meeting at a checkpoint), then all go on."),
        table: [
          ["Point", "CountDownLatch", "CyclicBarrier"],
          ["Who waits", "Threads that call await()", "All the threads, for each other"],
          ["Count goes down by", "countDown(), any thread", "Each thread calling await()"],
          ["Reusable", "No", "Yes, resets after each round"],
          ["Action at the end", "No", "Optional barrier action"],
        ],
        run: j`import java.util.concurrent.*;

CountDownLatch ready = new CountDownLatch(3);
for (String s : new String[]{"Fuel", "Engine", "Navigation"}) {
    new Thread(() -> ready.countDown()).start();        // s is ready
}
ready.await();                                          // waits until the count is 0
System.out.println("Launch! count = " + ready.getCount());

CyclicBarrier barrier = new CyclicBarrier(3, () -> System.out.println("--- all 3 arrived ---"));
List<Thread> friends = new ArrayList<>();
for (int i = 1; i <= 3; i++) {
    Thread t = new Thread(() -> {
        try {
            for (int round = 1; round <= 2; round++) barrier.await();    // reused for round 2
        } catch (Exception e) { Thread.currentThread().interrupt(); }
    });
    friends.add(t);
    t.start();
}
for (Thread t : friends) t.join();
System.out.println("trip over");`,
        rt: "Latch once, barrier twice",
        bad: [L("`countDown()` ko `finally` mein na rakhna: task fail hua to `await()` hamesha atka. `await` ko timeout bhi do.", "Not putting `countDown()` in `finally`: if the task fails, `await()` hangs forever. Give `await` a timeout too.")],
        say: L("'Latch one-time hai: threads events ka wait karte hain. Barrier reusable hai: threads ek doosre ka wait karte hain.'", "'A latch is one-time: threads wait for events. A barrier is reusable: threads wait for each other.'") }),
      Z("What are Phaser and Exchanger?", {
        pts: [
          L("`Phaser`: reusable barrier jisme parties **beech mein badal** sakti hain (`register()`, `arriveAndDeregister()`). Multi-phase kaam ke liye.", "`Phaser`: a reusable barrier where the parties can **change along the way** (`register()`, `arriveAndDeregister()`). For multi-phase work."),
          L("`Exchanger`: do threads ek point pe milke objects **swap** karte hain. Rarely used.", "`Exchanger`: two threads meet at a point and **swap** objects. Rarely used."),
        ],
        run: j`import java.util.concurrent.*;

Phaser phaser = new Phaser(1);                      // main is registered
int[] workers = {3, 2};                             // phase 0: 3 workers, phase 1: 2 workers
for (int count : workers) {
    for (int i = 0; i < count; i++) {
        phaser.register();
        new Thread(phaser::arriveAndDeregister).start();
    }
    int phase = phaser.arriveAndAwaitAdvance();     // main waits for this phase
    System.out.println(count + " workers done, next phase = " + phase);
}
phaser.arriveAndDeregister();
System.out.println("terminated = " + phaser.isTerminated());`,
        rt: "Phaser: the number of workers changes",
        say: L("'Phaser CyclicBarrier jaisa hai, par parties dynamic hain.'", "'A Phaser is like a CyclicBarrier, but the parties are dynamic.'") }),
    ],
  },
  // ------------------------------------------------------------ s12
  {
    title: "Deadlock, livelock and starvation",
    blocks: [D.deadlock],
    topics: [
      X("What is a deadlock? What are the four conditions?", { star: true,
        a: L("Do ya zyada threads **hamesha ke liye** ek doosre ke locks ka wait karte hain. Crash nahi hota, program bas atak jaata hai. Deadlock ke liye **chaaron** conditions ek saath chahiye; ek bhi todo to deadlock impossible.",
          "Two or more threads wait **forever** for each other's locks. Nothing crashes, the program just hangs. A deadlock needs **all four** conditions together; break any one and it is impossible."),
        how: [
          L("**Mutual exclusion:** resource ek time pe ek hi thread ke paas.", "**Mutual exclusion:** only one thread can hold the resource at a time."),
          L("**Hold and wait:** ek pakda hua hai, doosre ka wait.", "**Hold and wait:** holding one resource while waiting for another."),
          L("**No preemption:** zabardasti cheen nahi sakte.", "**No preemption:** it cannot be taken away by force."),
          L("**Circular wait:** A ko B ka chahiye, B ko A ka.", "**Circular wait:** A needs B's lock and B needs A's."),
        ],
        say: L("'Mutual exclusion, hold and wait, no preemption, circular wait. Practical fix circular wait todna hai: locks hamesha same order mein lo.'", "'Mutual exclusion, hold and wait, no preemption, circular wait. The practical fix is to break circular wait: always take locks in the same order.'") }),
      X("How do you prevent deadlock?", { star: true,
        pts: [
          L("**Lock ordering:** hamesha same global order (jaise chhota account id pehle). Sabse common jawab.", "**Lock ordering:** always the same global order (for example, the smaller account id first). The most common answer."),
          L("**`tryLock()` + timeout:** doosra lock na mile to pehla chhod do, random back-off ke baad retry.", "**`tryLock()` + timeout:** if you cannot get the second lock, release the first and retry after a random back-off."),
          L("**Nested locks se bacho**, critical section chhota rakho, lock pakad ke callback mat chalao.", "**Avoid nested locks**, keep critical sections small, and do not run callbacks while holding a lock."),
          L("High-level tools use karo: `ConcurrentHashMap`, `BlockingQueue`, atomics.", "Use high-level tools: `ConcurrentHashMap`, `BlockingQueue`, atomics."),
        ],
        note: L("Lock ordering wala code neeche Coding section mein hai. Yeh `tryLock` wala tareeka hai.", "The lock-ordering code is in the Coding section below. This is the `tryLock` way."),
        run: j`import java.util.concurrent.*;
import java.util.concurrent.locks.*;

class Account {
    final Lock lock = new ReentrantLock();
    int balance;
    Account(int b) { balance = b; }
}

static void transfer(Account from, Account to, int amt) throws InterruptedException {
    while (true) {
        if (from.lock.tryLock(50, TimeUnit.MILLISECONDS)) {
            try {
                if (to.lock.tryLock(50, TimeUnit.MILLISECONDS)) {
                    try { from.balance -= amt; to.balance += amt; return; }
                    finally { to.lock.unlock(); }
                }
            } finally { from.lock.unlock(); }          // no second lock: give up the first
        }
        Thread.sleep((long) (Math.random() * 20));     // random back-off avoids livelock
    }
}

Account a = new Account(1000), b = new Account(1000);
Thread t1 = new Thread(() -> { try { for (int i = 0; i < 100; i++) transfer(a, b, 5); } catch (InterruptedException e) { } });
Thread t2 = new Thread(() -> { try { for (int i = 0; i < 100; i++) transfer(b, a, 3); } catch (InterruptedException e) { } });
t1.start(); t2.start(); t1.join(); t2.join();
System.out.println("a = " + a.balance + ", b = " + b.balance);`,
        rt: "Transfer in both directions with tryLock",
        say: L("'Fixed lock ordering meri pehli choice hai, phir tryLock with timeout. Database mein bhi same: rows hamesha same order mein update karo.'", "'A fixed lock order is my first choice, then tryLock with a timeout. The same holds in a database: always update rows in the same order.'") }),
      X("How do you detect a deadlock in production?", { star: true,
        a: L("**Thread dump** lo: saare threads, unke state aur stack trace ka snapshot. JVM khud likh deti hai 'Found one Java-level deadlock'. Thread dump se stuck threads aur high CPU bhi dhoondhte hain.",
          "Take a **thread dump**: a snapshot of all threads, their states and stack traces. The JVM itself prints 'Found one Java-level deadlock'. Thread dumps also help to find stuck threads and high CPU usage."),
        code: j`jps                        # list Java processes
jstack <pid>               # thread dump
jcmd <pid> Thread.print    # the same with jcmd

// from code
long[] ids = ManagementFactory.getThreadMXBean().findDeadlockedThreads();   // null if none`,
        ct: "Take a thread dump",
        say: L("'jstack ya jcmd se thread dump, kuch seconds ke gap pe 2-3 dumps leta hoon aur BLOCKED threads dekhta hoon. Kubernetes mein kubectl exec se jcmd chalta hai.'", "'I take a thread dump with jstack or jcmd, 2-3 dumps a few seconds apart, and look at the BLOCKED threads. In Kubernetes I run jcmd through kubectl exec.'") }),
      X("Deadlock vs livelock vs starvation?", {
        table: [
          ["Problem", "What happens", "Example", "Fix"],
          ["Deadlock", "Threads are stuck, doing nothing", "Two cars face to face on a one-lane bridge", "Lock ordering, tryLock"],
          ["Livelock", "Threads are busy reacting, but no progress", "Two people stepping aside the same way", "Random back-off"],
          ["Starvation", "One thread never gets its turn", "A quiet customer at a busy counter", "Fair lock, short critical sections"],
        ],
        say: L("'Deadlock mein ruke hue, livelock mein busy par progress zero, starvation mein ek thread ko baari nahi milti.'", "'In a deadlock they are stuck, in a livelock they are busy with zero progress, in starvation one thread never gets its turn.'") }),
    ],
  },
  // ------------------------------------------------------------ s13
  {
    title: "ThreadLocal, immutability and best practices",
    topics: [
      P("What is ThreadLocal? Why can it leak memory?", { star: true,
        a: [
          L("Har thread ko variable ki **apni alag copy** deta hai: sharing nahi, to race nahi. Use: per-request user / tenant id, transaction, `SimpleDateFormat`. Spring Security ka `SecurityContextHolder` bhi default mein yahi use karta hai.",
            "It gives each thread its **own copy** of a variable: no sharing, so no race. Uses: per-request user / tenant id, transactions, `SimpleDateFormat`. Spring Security's `SecurityContextHolder` also uses it by default."),
          L("**Danger:** pool threads marte nahi. `remove()` na kiya to agle request ko **pichhle user ka data** dikh sakta hai, aur memory leak.",
            "**Danger:** pool threads do not die. Without `remove()`, the next request may see **the previous user's data**, and memory leaks."),
        ],
        run: j`import java.util.concurrent.*;

static final ThreadLocal<String> USER = new ThreadLocal<>();

ExecutorService pool = Executors.newFixedThreadPool(1);       // same thread for every task
pool.submit(() -> USER.set("rahul")).get();                   // forgot remove()
System.out.println("next request sees: " + pool.submit(() -> USER.get()).get());

pool.submit(() -> {
    USER.set("asha");
    try { /* handle request */ } finally { USER.remove(); }   // correct
}).get();
System.out.println("next request sees: " + pool.submit(() -> USER.get()).get());
pool.shutdown();`,
        rt: "The leaked user, and the fix",
        say: L("'ThreadLocal per-thread copy deta hai. Pool ke saath finally mein remove zaroori hai, warna data leak. Java 25 mein ScopedValue iska safer, immutable alternative hai.'", "'ThreadLocal gives a copy per thread. With a pool, remove in finally is a must, otherwise data leaks. In Java 25 ScopedValue is a safer, immutable alternative.'") }),
      P("Why are immutable objects thread-safe? How do you make a class immutable?", { star: true,
        a: L("Banne ke baad state badalti hi nahi, to race ke liye kuch hai hi nahi. Examples: `String`, `Integer`, `LocalDate`, records (agar fields bhi immutable hon).",
          "The state never changes after construction, so there is nothing to race on. Examples: `String`, `Integer`, `LocalDate`, records (if their fields are immutable too)."),
        pts: [
          L("Class `final`, saare fields `private final`, setters nahi.", "The class is `final`, all fields are `private final`, no setters."),
          L("Mutable fields (List, Date) ki **defensive copy**: constructor aur getter dono mein.", "A **defensive copy** of mutable fields (List, Date), both in the constructor and in the getter."),
          L("Change chahiye to **naya object** return karo.", "To change something, return a **new object**."),
        ],
        code: j`public final class Money {
    private final String currency;
    private final long amount;
    public Money(String currency, long amount) { this.currency = currency; this.amount = amount; }
    public long amount() { return amount; }
    public Money add(long more) { return new Money(currency, amount + more); }   // new object
}`,
        ct: "Immutable class",
        say: L("'State change nahi hoti to synchronization ki zaroorat nahi. Final class, private final fields, no setters, defensive copies.'", "'The state does not change, so no synchronization is needed. A final class, private final fields, no setters, defensive copies.'") }),
      P("How would you make a class thread-safe?", { star: true,
        how: [
          L("**Share mat karo:** local variables, stateless service, `ThreadLocal` (thread confinement).", "**Do not share:** local variables, a stateless service, `ThreadLocal` (thread confinement)."),
          L("**Change mat karo:** immutable objects, `final` fields.", "**Do not change:** immutable objects, `final` fields."),
          L("**Coordinate karo:** same lock se har read / write, ya atomics aur concurrent collections. Compound actions atomic banao.", "**Coordinate:** the same lock for every read / write, or atomics and concurrent collections. Make compound actions atomic."),
        ],
        after: [{ t: "p", x: L("**Spring wala follow-up:** singleton beans kai request threads share karte hain, isliye unme **mutable instance field mat rakho**. Service stateless ho to thread-safe hai.", "**The Spring follow-up:** singleton beans are shared by many request threads, so **do not keep mutable instance fields** in them. A stateless service is thread-safe.") }],
        say: L("'Pehle sharing avoid, phir immutability, phir synchronization, isi order mein. Spring services ko stateless rakhta hoon.'", "'First avoid sharing, then immutability, then synchronization, in that order. I keep Spring services stateless.'") }),
      P("What are the best practices for multithreaded code?", {
        pts: [
          L("Raw `Thread` ki jagah executors; `wait()` / `notify()` ki jagah `BlockingQueue`, `CompletableFuture`.", "Executors instead of a raw `Thread`; `BlockingQueue` and `CompletableFuture` instead of `wait()` / `notify()`."),
          L("Critical section chhota; lock pakad ke slow I/O nahi.", "Small critical sections; no slow I/O while holding a lock."),
          L("`unlock()` hamesha `finally` mein; executors hamesha shut down.", "Always `unlock()` in `finally`; always shut down executors."),
          L("Threads ko **naam do** (`payment-worker-1`): thread dump padhna aasaan.", "**Name your threads** (`payment-worker-1`): thread dumps become readable."),
          L("Production pools mein **bounded queue**.", "A **bounded queue** in production pools."),
          L("Comment likho ki kaunsa lock kaunse data ko guard karta hai, aur zyada threads ke saath load test karo.", "Write a comment saying which lock guards which data, and load test with many threads."),
        ],
        say: L("'High-level tools, chhote critical sections, bounded pools, named threads, aur load testing.'", "'High-level tools, small critical sections, bounded pools, named threads, and load testing.'") }),
    ],
  },
  // ------------------------------------------------------------ s14
  {
    title: "10 coding problems interviewers ask",
    blocks: [
      { t: "p", x: L("Pehle idea bolo, phir code likho. **From memory** button se code chhupa ke khud likhne ki practice karo.", "Say the idea first, then write the code. Use the **From memory** button to hide the code and practise writing it yourself.") },
    ],
    topics: [
      Q("Problem 1: Print odd and even numbers with two threads", { star: true,
        a: L("**Idea:** shared number + ek lock. Meri baari nahi to `wait()`, print karke `notifyAll()`.", "**Idea:** a shared number + one lock. If it is not my turn, `wait()`; after printing, `notifyAll()`."),
        run: j`class OddEven {
    private int n = 1;
    private final int max = 10;

    synchronized void print(int remainder) throws InterruptedException {
        while (n <= max) {
            while (n <= max && n % 2 != remainder) wait();      // not my turn
            if (n <= max) {
                System.out.println(Thread.currentThread().getName() + ": " + n++);
                notifyAll();
            }
        }
    }
}

OddEven p = new OddEven();
Thread odd = new Thread(() -> { try { p.print(1); } catch (InterruptedException e) { } }, "Odd");
Thread even = new Thread(() -> { try { p.print(0); } catch (InterruptedException e) { } }, "Even");
odd.start(); even.start(); odd.join(); even.join();`,
        rt: "Odd-even printer" }),
      Q("Problem 2: Three threads print 1 to 15 in sequence", { star: true,
        a: L("**Idea:** `(number - 1) % 3` batata hai kiski baari. Har thread ka apna `Condition`, isliye exactly agla thread jaagta hai.", "**Idea:** `(number - 1) % 3` tells whose turn it is. Each thread has its own `Condition`, so exactly the next thread wakes up."),
        run: j`import java.util.concurrent.locks.*;

class SequencePrinter {
    private final int threads = 3, max = 15;
    private int number = 1;
    private final Lock lock = new ReentrantLock();
    private final Condition[] turn = new Condition[threads];
    SequencePrinter() { for (int i = 0; i < threads; i++) turn[i] = lock.newCondition(); }

    void print(int id) {
        lock.lock();
        try {
            while (true) {
                while (number <= max && (number - 1) % threads != id) turn[id].await();
                if (number > max) break;
                System.out.println("T" + (id + 1) + ": " + number++);
                turn[(id + 1) % threads].signal();        // wake exactly the next one
            }
            turn[(id + 1) % threads].signal();            // let the next one finish too
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } finally { lock.unlock(); }
    }
}

SequencePrinter p = new SequencePrinter();
List<Thread> ts = new ArrayList<>();
for (int i = 0; i < 3; i++) {
    int id = i;
    Thread t = new Thread(() -> p.print(id));
    ts.add(t);
    t.start();
}
for (Thread t : ts) t.join();`,
        rt: "T1, T2, T3 in order" }),
      Q("Problem 3: Ping-pong with semaphores", { star: true,
        a: L("**Idea:** do semaphores = baton. Ping 1 permit se shuru, pong 0 se. Kaam karke doosre ka permit release.", "**Idea:** two semaphores = a baton. Ping starts with 1 permit, pong with 0. After your work, release the other one's permit."),
        run: j`import java.util.concurrent.*;

Semaphore pingTurn = new Semaphore(1), pongTurn = new Semaphore(0);
Thread ping = new Thread(() -> {
    try {
        for (int i = 0; i < 3; i++) { pingTurn.acquire(); System.out.println("Ping"); pongTurn.release(); }
    } catch (InterruptedException e) { }
});
Thread pong = new Thread(() -> {
    try {
        for (int i = 0; i < 3; i++) { pongTurn.acquire(); System.out.println("Pong"); pingTurn.release(); }
    } catch (InterruptedException e) { }
});
ping.start(); pong.start(); ping.join(); pong.join();`,
        rt: "Ping-pong" }),
      Q("Problem 4: Producer-consumer with BlockingQueue and a poison pill", { star: true,
        a: L("**Idea:** `put()` / `take()` khud wait karte hain. End mein ek special value (**poison pill**) bhejo taaki consumer ruk jaaye. Kai consumers hon to har ek ke liye ek pill.", "**Idea:** `put()` / `take()` wait by themselves. At the end send a special value (a **poison pill**) so the consumer stops. With several consumers, send one pill for each."),
        run: j`import java.util.concurrent.*;

final String POISON = "STOP";
BlockingQueue<String> queue = new ArrayBlockingQueue<>(2);
Thread producer = new Thread(() -> {
    try {
        for (int i = 1; i <= 5; i++) queue.put("Item-" + i);     // waits if full
        queue.put(POISON);
    } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
});
Thread consumer = new Thread(() -> {
    try {
        String item;
        while (!(item = queue.take()).equals(POISON)) System.out.println("Consumed " + item);
        System.out.println("Got the poison pill, stopping");
    } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
});
producer.start(); consumer.start(); producer.join(); consumer.join();`,
        rt: "BlockingQueue + poison pill" }),
      Q("Problem 5: Thread-safe singleton (3 ways)", { star: true,
        a: L("**Idea:** simple `if (instance == null)` check-then-act race hai. Double-checked locking mein `volatile` **zaroori** hai: `new` teen steps hai (memory, constructor, reference), reorder hua to doosra thread **half-built object** dekh sakta hai.",
          "**Idea:** a simple `if (instance == null)` is a check-then-act race. Double-checked locking **needs** `volatile`: `new` is three steps (memory, constructor, reference), and with reordering another thread could see a **half-built object**."),
        run: j`class DclSingleton {                                  // 1. double-checked locking
    private static volatile DclSingleton instance;
    private DclSingleton() { }
    static DclSingleton get() {
        if (instance == null) {                          // fast path, no lock
            synchronized (DclSingleton.class) {
                if (instance == null) instance = new DclSingleton();
            }
        }
        return instance;
    }
}
class HolderSingleton {                                // 2. holder: lazy, no lock
    private HolderSingleton() { }
    private static class Holder { static final HolderSingleton I = new HolderSingleton(); }
    static HolderSingleton get() { return Holder.I; }
}
enum EnumSingleton { INSTANCE }                        // 3. enum: safe from reflection + serialization

System.out.println(DclSingleton.get() == DclSingleton.get());
System.out.println(HolderSingleton.get() == HolderSingleton.get());
System.out.println(EnumSingleton.INSTANCE == EnumSingleton.valueOf("INSTANCE"));`,
        rt: "Double-checked, holder, enum",
        say: L("'Holder idiom simple aur lazy hai kyunki class initialization thread-safe hai. Enum sabse safe. DCL poocha jaaye to volatile ka reason batata hoon.'", "'The holder idiom is simple and lazy because class initialization is thread-safe. An enum is the safest. If asked about DCL, I explain why volatile is needed.'") }),
      Q("Problem 6: Parallel sum with Callable and Future", {
        a: L("**Idea:** range ko parts mein todo, har part ek `Callable`, phir `Future.get()` se jodo. Shared variable nahi, to lock bhi nahi.", "**Idea:** split the range into parts, make each part a `Callable`, then add up with `Future.get()`. No shared variable, so no lock."),
        run: j`import java.util.concurrent.*;

int n = 1_000_000, parts = 4, chunk = n / parts;
ExecutorService pool = Executors.newFixedThreadPool(parts);
List<Future<Long>> futures = new ArrayList<>();
for (int p = 0; p < parts; p++) {
    long start = (long) p * chunk + 1;
    long end = (p == parts - 1) ? n : start + chunk - 1;
    futures.add(pool.submit(() -> {
        long sum = 0;
        for (long i = start; i <= end; i++) sum += i;
        return sum;
    }));
}
long total = 0;
for (Future<Long> f : futures) total += f.get();
pool.shutdown();
System.out.println("Total = " + total);`,
        rt: "Sum 1 to 1,000,000 in 4 parts" }),
      Q("Problem 7: Create a deadlock, detect it, then fix it", { star: true,
        a: L("**Idea:** do threads do locks **ulte order** mein lein. Fix: dono same order mein. Yahan threads daemon hain aur `ThreadMXBean` deadlock pakadta hai, isliye program atakta nahi.", "**Idea:** two threads take two locks in the **opposite order**. Fix: both take them in the same order. Here the threads are daemon and `ThreadMXBean` finds the deadlock, so the program does not hang."),
        code: j`Object A = new Object(), B = new Object();
CountDownLatch bothHoldOne = new CountDownLatch(2);

Runnable ab = () -> lockBoth(A, B, bothHoldOne);
Runnable ba = () -> lockBoth(B, A, bothHoldOne);     // opposite order: deadlock
// lockBoth: synchronized (first) { latch.countDown(); latch.await(); synchronized (second) { } }

Thread t1 = new Thread(ab), t2 = new Thread(ba);
t1.setDaemon(true); t2.setDaemon(true);
t1.start(); t2.start();
Thread.sleep(200);
long[] ids = ManagementFactory.getThreadMXBean().findDeadlockedThreads();
System.out.println("deadlocked threads: " + (ids == null ? 0 : ids.length));   // 2`,
        ct: "Create and detect (run it in your IDE)",
        run: j`class Account {
    final int id;
    int balance;
    Account(int id, int balance) { this.id = id; this.balance = balance; }
}

static void transfer(Account from, Account to, int amt) {
    Account first = from.id < to.id ? from : to;        // FIX: smaller id is always locked first
    Account second = from.id < to.id ? to : from;
    synchronized (first) {
        synchronized (second) {
            from.balance -= amt;
            to.balance += amt;
        }
    }
}

Account a = new Account(1, 1000), b = new Account(2, 1000);
Thread t1 = new Thread(() -> { for (int i = 0; i < 1000; i++) transfer(a, b, 2); });
Thread t2 = new Thread(() -> { for (int i = 0; i < 1000; i++) transfer(b, a, 1); });
t1.start(); t2.start(); t1.join(); t2.join();
System.out.println("a = " + a.balance + ", b = " + b.balance + " (no deadlock)");`,
        rt: "The fix: lock ordering" }),
      Q("Problem 8: Build your own thread pool", { star: true,
        a: L("**Idea:** ek `BlockingQueue` + N worker threads jo loop mein task uthate hain. `RuntimeException` pakdo, warna worker mar jaayega.", "**Idea:** a `BlockingQueue` + N worker threads that take tasks in a loop. Catch `RuntimeException`, otherwise the worker dies."),
        run: j`import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

class SimplePool {
    private final BlockingQueue<Runnable> queue;
    private final List<Thread> workers = new ArrayList<>();
    private volatile boolean shutdown = false;

    SimplePool(int threads, int queueSize) {
        queue = new ArrayBlockingQueue<>(queueSize);
        for (int i = 0; i < threads; i++) {
            Thread w = new Thread(this::work, "my-pool-" + i);
            workers.add(w);
            w.start();
        }
    }
    private void work() {
        while (!shutdown || !queue.isEmpty()) {              // drain the queue before stopping
            try {
                Runnable task = queue.poll(50, TimeUnit.MILLISECONDS);
                if (task != null) task.run();
            } catch (InterruptedException e) {
                return;
            } catch (RuntimeException e) {
                System.out.println("task failed: " + e.getMessage());   // worker stays alive
            }
        }
    }
    void submit(Runnable r) throws InterruptedException {
        if (shutdown) throw new IllegalStateException("pool is shut down");
        queue.put(r);                                        // waits if the queue is full
    }
    void shutdownAndWait() throws InterruptedException {
        shutdown = true;
        for (Thread w : workers) w.join();
    }
}

SimplePool pool = new SimplePool(3, 10);
AtomicInteger done = new AtomicInteger();
for (int i = 1; i <= 6; i++) pool.submit(done::incrementAndGet);
pool.submit(() -> { throw new RuntimeException("bad task"); });
pool.shutdownAndWait();
System.out.println("tasks done = " + done.get());`,
        rt: "Custom thread pool",
        say: L("'Queue aur workers. Workers poll karte hain, exception pakad ke zinda rehte hain, shutdown pe queue khaali karke rukte hain. Queue bounded hai to submit pe backpressure.'", "'A queue and workers. Workers poll, survive exceptions, and on shutdown drain the queue before stopping. The queue is bounded, so submit gives backpressure.'") }),
      Q("Problem 9: Thread-safe counter in four ways", {
        a: L("**Idea:** `synchronized`, `ReentrantLock`, `AtomicInteger`, `LongAdder`. Zyada contention mein aam taur pe `LongAdder` sabse tez, phir atomic, phir locks.", "**Idea:** `synchronized`, `ReentrantLock`, `AtomicInteger`, `LongAdder`. Under high contention `LongAdder` is usually the fastest, then the atomic, then the locks."),
        run: j`import java.util.concurrent.atomic.*;
import java.util.concurrent.locks.*;

class Counters {
    int a, b;
    final Lock lock = new ReentrantLock();
    final AtomicInteger c = new AtomicInteger();
    final LongAdder d = new LongAdder();

    synchronized void sync() { a++; }
    void locked() { lock.lock(); try { b++; } finally { lock.unlock(); } }
    void atomic() { c.incrementAndGet(); }
    void adder() { d.increment(); }
}

Counters x = new Counters();
List<Thread> ts = new ArrayList<>();
for (int i = 0; i < 4; i++) {
    Thread t = new Thread(() -> {
        for (int k = 0; k < 2500; k++) { x.sync(); x.locked(); x.atomic(); x.adder(); }
    });
    ts.add(t);
    t.start();
}
for (Thread t : ts) t.join();
System.out.println(x.a + " " + x.b + " " + x.c.get() + " " + x.d.sum());`,
        rt: "4 safe counters" }),
      Q("Problem 10: Call 3 services in parallel and combine the results", { star: true,
        a: L("**Idea:** har call `supplyAsync` + apna pool, `thenCombine` se jodo, ek fail ho to `exceptionally` fallback. Total time = sabse slow call.", "**Idea:** each call is a `supplyAsync` + your own pool, join them with `thenCombine`, and use an `exceptionally` fallback if one fails. Total time = the slowest call."),
        run: j`import java.util.concurrent.*;

static String call(String value, long ms) {
    try { Thread.sleep(ms); } catch (InterruptedException e) { throw new RuntimeException(e); }
    if (value == null) throw new RuntimeException("service down");
    return value;
}

ExecutorService pool = Executors.newFixedThreadPool(3);
long start = System.currentTimeMillis();
CompletableFuture<String> details = CompletableFuture.supplyAsync(() -> call("Phone", 200), pool);
CompletableFuture<String> reviews = CompletableFuture.supplyAsync(() -> call("4.6 stars", 300), pool);
CompletableFuture<String> stock = CompletableFuture.supplyAsync(() -> call(null, 100), pool)
    .exceptionally(ex -> "stock unavailable");                       // fallback
String page = details.thenCombine(reviews, (d, r) -> d + " | " + r)
    .thenCombine(stock, (dr, s) -> dr + " | " + s)
    .join();
long took = System.currentTimeMillis() - start;
pool.shutdown();
System.out.println(page);
System.out.println("waited for the slowest call: " + (took >= 290));    // about 300 ms, not 600`,
        rt: "Product page: details + reviews + stock",
        say: L("'Independent calls parallel, dedicated executor, har call pe timeout aur fallback. Response time sum nahi, max ho jaata hai.'", "'Independent calls in parallel, a dedicated executor, a timeout and a fallback on each call. The response time becomes the max, not the sum.'") }),
    ],
  },
  // ------------------------------------------------------------ s15
  {
    title: "Last-day revision: cheat sheet",
    blocks: [
      { t: "p", x: L("Interview se ek raat pehle sirf yeh page padho.", "The night before the interview, read only this page.") },
      { t: "sub", x: "Which tool should I use?" },
      { t: "table", rows: [
        ["Situation", "Use"],
        ["Run tasks in the background", "ExecutorService"],
        ["Thousands of blocking I/O tasks", "Virtual threads (Java 21+)"],
        ["Get a result back", "Callable + Future"],
        ["Chain or combine async results", "CompletableFuture"],
        ["Divide-and-conquer CPU work", "ForkJoinPool / parallel streams"],
        ["A shared counter", "AtomicInteger / LongAdder"],
        ["A run-once flag", "AtomicBoolean.compareAndSet"],
        ["A stop flag", "volatile boolean"],
        ["Several variables updated together", "synchronized or ReentrantLock"],
        ["tryLock, timeout or fairness", "ReentrantLock"],
        ["Many reads, few writes", "ReentrantReadWriteLock / StampedLock"],
        ["A shared map", "ConcurrentHashMap + merge / compute"],
        ["A list read often, changed rarely", "CopyOnWriteArrayList"],
        ["Producer-consumer", "BlockingQueue"],
        ["Wait until N tasks finish", "CountDownLatch / invokeAll / allOf"],
        ["Threads wait for each other in rounds", "CyclicBarrier / Phaser"],
        ["Limit access to N threads", "Semaphore"],
        ["Per-thread data", "ThreadLocal, with remove()"],
        ["A lock across servers", "Redis / ZooKeeper / DB lock"],
      ] },
      { t: "sub", x: "Lock comparison" },
      { t: "table", rows: [
        ["Lock", "Reentrant", "Fair option", "tryLock / timeout", "Shared reads", "Conditions"],
        ["synchronized", "Yes", "No", "No", "No", "1 (wait / notify)"],
        ["ReentrantLock", "Yes", "Yes", "Yes", "No", "Many"],
        ["ReentrantReadWriteLock", "Yes", "Yes", "Yes", "Yes", "Write lock only"],
        ["StampedLock", "No", "No", "Yes", "Yes + optimistic", "No"],
        ["Semaphore", "No", "Yes", "Yes", "N permits", "No"],
      ] },
      { t: "sub", x: "Key differences at a glance" },
      { t: "table", rows: [
        ["Pair", "Main difference"],
        ["start() vs run()", "New thread vs normal method call"],
        ["sleep() vs wait()", "Keeps the lock vs releases the lock"],
        ["notify() vs notifyAll()", "One thread vs all threads"],
        ["volatile vs synchronized", "Visibility only vs visibility + atomicity"],
        ["Runnable vs Callable", "No result vs result + checked exceptions"],
        ["execute() vs submit()", "No Future vs returns a Future"],
        ["shutdown() vs shutdownNow()", "Finish tasks vs interrupt tasks"],
        ["get() vs join()", "Checked vs unchecked exceptions"],
        ["thenApply vs thenCompose", "map vs flatMap"],
        ["CountDownLatch vs CyclicBarrier", "Single use vs reusable"],
        ["HashMap vs ConcurrentHashMap", "Not safe vs safe with fine locking"],
        ["Fair vs unfair lock", "Queue order vs higher throughput"],
        ["Platform vs virtual thread", "OS thread vs light JVM thread"],
      ] },
      { t: "sub", x: "Golden rules" },
      { t: "ol", items: [
        L("Ho sake to mutable data share hi mat karo.", "If you can, do not share mutable data at all."),
        L("Share kiya to har read aur write **same lock** se.", "If you share it, guard every read and write with the **same lock**."),
        L("Check-then-act aur read-modify-write ko atomic banao.", "Make check-then-act and read-modify-write atomic."),
        L("Raw threads aur `wait()` / `notify()` ki jagah high-level tools.", "Use high-level tools instead of raw threads and `wait()` / `notify()`."),
        L("`unlock()` `finally` mein; executors hamesha shut down.", "`unlock()` in `finally`; always shut down executors."),
        L("Kai locks hamesha same order mein lo.", "Always take several locks in the same order."),
        L("`InterruptedException` kabhi swallow mat karo.", "Never swallow `InterruptedException`."),
        L("Threads ko naam do aur thread dump padhna seekho.", "Name your threads and learn to read a thread dump."),
      ] },
    ],
  },
];
