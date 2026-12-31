// Part 21: Interview Q&A. Cards: Multithreading & concurrency. Q(id): topic.question, as in questions.json.
import * as D from "./diagrams.mjs";
import { lifecycle, happensBefore, cfPipeline } from "../part20/diagrams.mjs";
import { L, Q, F, j } from "./lang.mjs";

export const cards = [
      Q("3.10", {
        a: L("Chaar tareeke bolo, phir turant yeh: **production mein raw thread nahi, executor**. `Runnable` / `Callable` asal mein **task** hain; chalata unhe thread hi hai.",
          "Name the four ways, then add at once: **in production an executor, not raw threads**. `Runnable` / `Callable` are really **tasks**; a thread runs them."),
        table: [
          ["Way", "Result", "Use"],
          ["extends Thread", "No", "Almost never: uses up inheritance"],
          ["implements Runnable / lambda", "No", "A simple task"],
          ["Callable + ExecutorService", "Yes, through a Future", "A task that returns a value"],
          ["CompletableFuture.supplyAsync", "Yes, can be chained", "Combining async calls"],
          ["Thread.ofVirtual() (Java 21+)", "No", "Many blocking I/O tasks"],
        ],
        run: j`import java.util.concurrent.*;

class Mail extends Thread {
    public void run() { System.out.println("1. extends Thread"); }
}
Thread a = new Mail();
a.start(); a.join();

Thread b = new Thread(() -> System.out.println("2. Runnable in " + Thread.currentThread().getName()), "mail-1");
b.start(); b.join();

ExecutorService pool = Executors.newFixedThreadPool(2);
Future<Integer> f = pool.submit(() -> 20 + 22);                 // a lambda with a value = Callable
System.out.println("3. Callable result " + f.get());

String s = CompletableFuture.supplyAsync(() -> "asha", pool).thenApply(String::toUpperCase).join();
System.out.println("4. CompletableFuture " + s);
pool.shutdown();`,
        rt: "Four ways, one program",
        after: F(
          ["**Runnable Thread se behtar kyun?** Task aur thread alag, inheritance free, aur wahi task pool mein bhi chalta hai.", "**Why is Runnable better than Thread?** The task is separate from the thread, inheritance stays free, and the same task also runs in a pool."],
          ["**Executor kyun?** Threads reuse hote hain, unki ginti limit mein rehti hai, aur result / exception handle hota hai.", "**Why an executor?** Threads are reused, their number is limited, and results / exceptions are handled."],
          ["**Spring mein?** `@Async` + `ThreadPoolTaskExecutor`.", "**In Spring?** `@Async` + `ThreadPoolTaskExecutor`."],
        ),
        say: L("'Thread extend karke, Runnable implement karke, Callable ko ExecutorService mein submit karke, ya CompletableFuture se. Production mein main executor use karta hoon kyunki threads reuse aur limited hote hain. Java 21 mein blocking I/O ke liye virtual threads bhi hain.'",
          "'By extending Thread, implementing Runnable, submitting a Callable to an ExecutorService, or with CompletableFuture. In production I use an executor because threads are reused and limited. Java 21 also has virtual threads for blocking I/O.'") }),

      Q("3.8", {
        a: L("`run()` seedha call kiya to **koi naya thread nahi banta**: code current thread mein normal method ki tarah chalta hai. `start()` naya thread banata hai, aur woh thread `run()` call karta hai.",
          "If you call `run()` directly, **no new thread is created**: the code runs in the current thread like a normal method. `start()` creates a new thread, and that thread calls `run()`."),
        fig: D.startRun,
        run: j`Runnable task = () -> System.out.println("  running in " + Thread.currentThread().getName());
Thread t = new Thread(task, "worker-1");

System.out.println("run():");
t.run();
t.run();                                    // allowed: it is only a method
System.out.println("start():");
t.start();
t.join();
try {
    t.start();                              // a thread starts only once
} catch (IllegalThreadStateException e) {
    System.out.println("start() again: IllegalThreadStateException");
}`,
        rt: "Look at the thread name",
        after: F(
          ["**Do baar start?** `IllegalThreadStateException`, thread khatam hone ke baad bhi. Naya Thread object banao.", "**Starting twice?** `IllegalThreadStateException`, even after the thread has finished. Create a new Thread object."],
          ["**run() mein exception aaye to?** `start()` wale case mein sirf woh thread marta hai, main chalta rehta hai. `run()` seedha call kiya to exception caller ko milta hai.", "**What if run() throws?** With `start()` only that thread dies and main continues. If you called `run()` directly, the caller gets the exception."],
        ),
        say: L("'run directly call karne pe naya thread nahi banta, current thread hi use chalata hai, isliye concurrency nahi milti. start JVM se naya thread banwata hai jo run call karta hai. start do baar nahi ho sakta.'", "'Calling run directly creates no new thread; the current thread runs it, so there is no concurrency. start asks the JVM for a new thread that calls run. start cannot be called twice.'") }),

      Q("3.12", {
        a: L("Chhe states: **NEW, RUNNABLE, BLOCKED, WAITING, TIMED_WAITING, TERMINATED**. Java mein alag RUNNING state nahi hai.",
          "Six states: **NEW, RUNNABLE, BLOCKED, WAITING, TIMED_WAITING, TERMINATED**. Java has no separate RUNNING state."),
        fig: lifecycle,
        table: [
          ["State", "How it gets there", "How it leaves"],
          ["NEW", "new Thread(...)", "start()"],
          ["RUNNABLE", "start(), or woken up", "Blocks, waits or finishes"],
          ["BLOCKED", "Wants a synchronized lock that is taken", "Gets the lock"],
          ["WAITING", "wait(), join(), LockSupport.park()", "notify(), the thread ends, unpark()"],
          ["TIMED_WAITING", "sleep(ms), wait(ms), join(ms)", "The time is over, or a signal"],
          ["TERMINATED", "run() ends, normally or with an exception", "Never"],
        ],
        code: j`Thread t = new Thread(() -> {
    try { Thread.sleep(200); } catch (InterruptedException e) { }
});
System.out.println(t.getState());      // NEW
t.start();
Thread.sleep(50);
System.out.println(t.getState());      // TIMED_WAITING
t.join();
System.out.println(t.getState());      // TERMINATED`,
        ct: "See the states (run it in your IDE)",
        after: F(
          ["**Thread dump mein bahut saare BLOCKED?** Ek lock pe bheed hai: dump mein dekho lock kiske paas hai.", "**Many BLOCKED threads in a thread dump?** They compete for one lock: the dump shows who holds it."],
          ["**Pool ke threads WAITING hain, problem hai?** Nahi, woh queue se task ka wait kar rahe hain. Normal hai.", "**Pool threads are WAITING, is that a problem?** No, they wait for a task from the queue. That is normal."],
          ["**Slow DB call mein thread ka state?** Aksar RUNNABLE dikhta hai, kyunki native socket read mein hai.", "**The state during a slow DB call?** Often RUNNABLE, because it is in a native socket read."],
        ),
        say: L("'NEW, start ke baad RUNNABLE, jisme ready aur running dono hain. synchronized lock ke liye BLOCKED, wait ya join pe WAITING, sleep pe TIMED_WAITING, aur end mein TERMINATED. Production mein yeh states main thread dump mein dekhta hoon.'", "'NEW, then RUNNABLE after start, which covers ready and running. BLOCKED for a synchronized lock, WAITING on wait or join, TIMED_WAITING on sleep, and finally TERMINATED. In production I look at these states in a thread dump.'") }),

      Q("3.18", {
        a: L("`Runnable` = kaam karo, kuch wapas nahi. `Callable` = kaam karo aur **result ya exception** do. `Future` us result ki **receipt** hai: pizza ka token, baad mein dikha ke pizza lo.",
          "`Runnable` = do the work, return nothing. `Callable` = do the work and give a **result or an exception**. `Future` is the **receipt** for that result: like a pizza token you show later."),
        table: [
          ["Point", "Runnable", "Callable<V>"],
          ["Method", "void run()", "V call() throws Exception"],
          ["Result", "None", "Through a Future"],
          ["Checked exception", "Must be caught inside", "Can be thrown"],
          ["Run with", "Thread, execute, submit", "submit, invokeAll, invokeAny"],
        ],
        run: j`import java.util.concurrent.*;

ExecutorService pool = Executors.newFixedThreadPool(2);

Future<Integer> ok = pool.submit(() -> 6 * 7);
System.out.println("result: " + ok.get(1, TimeUnit.SECONDS));        // always use a timeout

Future<Integer> bad = pool.submit(() -> { if (true) throw new java.io.IOException("disk full"); return 1; });
try {
    bad.get();
} catch (ExecutionException e) {                                     // the real error is the cause
    System.out.println("task failed: " + e.getCause());
}

CountDownLatch never = new CountDownLatch(1);
Future<?> slow = pool.submit(() -> { never.await(); return null; });
try {
    slow.get(50, TimeUnit.MILLISECONDS);
} catch (TimeoutException e) {
    slow.cancel(true);                                               // true = interrupt the thread
    System.out.println("timeout, cancelled: " + slow.isCancelled());
}

List<Callable<String>> tasks = List.of(() -> "user", () -> "orders", () -> "offers");
for (Future<String> f : pool.invokeAll(tasks)) System.out.print(f.get() + " ");   // same order as the tasks
System.out.println();
pool.shutdown();`,
        rt: "Result, exception, timeout, invokeAll",
        after: F(
          ["**`submit` mein exception dikha hi nahi?** Woh Future mein band hai. `get()` karo ya task ke andar log karo.", "**An exception in `submit` never showed up?** It is stored in the Future. Call `get()` or log inside the task."],
          ["**invokeAll vs invokeAny?** Sabka result vs sabse pehla successful result.", "**invokeAll vs invokeAny?** All results vs the first successful one."],
        ),
        say: L("'Runnable ka run kuch return nahi karta aur checked exception throw nahi kar sakta; Callable ka call dono karta hai. submit karne pe Future milta hai, get blocking hai isliye timeout ke saath use karta hoon, aur task ka exception ExecutionException ke cause mein milta hai.'", "'run in Runnable returns nothing and cannot throw a checked exception; call in Callable does both. submit gives a Future; get is blocking, so I use it with a timeout, and the exception of the task is the cause of an ExecutionException.'") }),

      Q("3.14", {
        a: L("Method poore method ko lock karta hai, `this` pe (static ho to `Class` object pe). Block sirf **zaroori lines** ko, aur lock object tum chunte ho. Isliye block zyada concurrency deta hai.",
          "A method locks the whole method, on `this` (on the `Class` object if static). A block locks only the **necessary lines**, and you choose the lock object. So a block allows more concurrency."),
        fig: D.whichLock,
        run: j`class Cart {
    private final Object lock = new Object();
    synchronized void method()            { show("synchronized method"); }
    static synchronized void staticOne()  { System.out.println("static: holds Cart.class = " + Thread.holdsLock(Cart.class)); }
    void block() {
        String slow = "prepare data here, no lock needed";
        synchronized (lock) { show("synchronized block "); }
    }
    private void show(String s) {
        System.out.println(s + ": this = " + Thread.holdsLock(this) + ", private lock = " + Thread.holdsLock(lock));
    }
}
Cart c = new Cart();
c.method();
c.block();
Cart.staticOne();`,
        rt: "Which lock do I hold? Thread.holdsLock() tells",
        after: F(
          ["**Ek thread static synchronized mein, doosra instance synchronized mein?** Dono saath chalenge: locks alag hain. Shared static data ho to yeh bug hai.", "**One thread in a static synchronized method, another in an instance one?** Both run together: the locks differ. With shared static data this is a bug."],
          ["**Same object ke do synchronized methods?** Ek saath nahi, dono ka lock `this` hai.", "**Two synchronized methods of the same object?** Not together, both lock `this`."],
          ["**`private final Object lock` kyun?** Bahar ka code `this` pe lock leke tumhe block nahi kar sakta. `String` ya boxed `Integer` pe kabhi lock mat lo: woh shared hote hain.", "**Why `private final Object lock`?** Outside code cannot lock `this` and block you. Never lock on a `String` or a boxed `Integer`: they are shared."],
          ["**Reentrant hai?** Haan, wahi thread wahi lock dobara le sakta hai.", "**Is it reentrant?** Yes, the same thread can take the same lock again."],
        ),
        say: L("'Synchronized method poore method pe this ka lock leta hai, static ho to Class object ka. Block sirf critical section lock karta hai aur lock object apna chun sakte hain. Main private final lock ke saath block prefer karta hoon, taaki lock kam der rahe.'", "'A synchronized method locks this for the whole method, or the Class object if it is static. A block locks only the critical section, with a lock object of your choice. I prefer a block with a private final lock, so the lock is held for less time.'") }),

      Q("3.5", {
        a: L("`synchronized` simple hai: lock khud chhoot jaata hai. `ReentrantLock` extra power deta hai (`tryLock`, timeout, interrupt, fairness, kai conditions), par **`unlock()` tumhari zimmedari** hai. Rule: `synchronized` se shuru karo, zaroorat pade to upgrade.",
          "`synchronized` is simple: the lock is released automatically. `ReentrantLock` gives more power (`tryLock`, timeout, interrupt, fairness, several conditions), but **`unlock()` is your job**. The rule: start with `synchronized`, upgrade when you need to."),
        table: [
          ["Point", "synchronized", "ReentrantLock"],
          ["Release", "Automatic", "unlock() in finally"],
          ["Try / timeout", "No", "tryLock(), tryLock(time)"],
          ["Interrupt while waiting", "No", "lockInterruptibly()"],
          ["Fair order", "No", "new ReentrantLock(true), slower"],
          ["Wait sets", "One: wait / notify", "Many: newCondition()"],
          ["Reentrant", "Yes", "Yes"],
        ],
        run: j`import java.util.concurrent.*;
import java.util.concurrent.locks.*;

ReentrantLock lock = new ReentrantLock();
CountDownLatch locked = new CountDownLatch(1), release = new CountDownLatch(1);
Thread owner = new Thread(() -> {
    lock.lock();
    try { locked.countDown(); release.await(); }
    catch (InterruptedException e) { }
    finally { lock.unlock(); }                         // always in finally
});
owner.start();
locked.await();
System.out.println("tryLock while busy: " + lock.tryLock(50, TimeUnit.MILLISECONDS) + ", so do something else");
release.countDown();
owner.join();
System.out.println("tryLock when free:  " + lock.tryLock());
lock.lock();
System.out.println("reentrant, holds:   " + lock.getHoldCount());
lock.unlock(); lock.unlock();

ReadWriteLock rw = new ReentrantReadWriteLock();       // many readers, one writer
rw.readLock().lock();
Boolean second = CompletableFuture.supplyAsync(() -> rw.readLock().tryLock()).join();
Boolean writer = CompletableFuture.supplyAsync(() -> rw.writeLock().tryLock()).join();
System.out.println("second reader: " + second + ", writer: " + writer);`,
        rt: "tryLock, reentrancy, read-write lock",
        after: [
          { t: "table", rows: [
            ["Other locks", "Use it for"],
            ["ReentrantReadWriteLock", "Many reads, few writes, reads that take some time"],
            ["StampedLock", "Very fast optimistic reads; not reentrant"],
            ["Semaphore", "At most N threads: calls to an API, DB connections"],
            ["Redis / DB lock", "Several servers"],
          ] },
          ...F(
            ["**Performance kiski behtar?** Aaj ke JVM mein lagbhag barabar. Feature dekh ke chuno, speed nahi.", "**Which one is faster?** About equal on today's JVMs. Choose by features, not speed."],
            ["**Virtual threads mein?** Java 21-23 mein `synchronized` ke andar block hone se carrier thread bhi atakta tha (pinning), isliye ReentrantLock behtar tha. Java 24 mein yeh theek ho gaya.", "**With virtual threads?** In Java 21 to 23, blocking inside `synchronized` also blocked the carrier thread (pinning), so ReentrantLock was better. Java 24 fixed this."],
          ),
        ],
        bad: [L("`lock()` ko `try` ke andar likhna ya `unlock()` finally mein na likhna: exception pe lock hamesha ke liye atak jaata hai.", "Putting `lock()` inside the `try`, or not putting `unlock()` in finally: after an exception the lock is stuck forever.")],
        say: L("'Dono reentrant mutual exclusion dete hain. synchronized simple hai aur lock khud release hota hai. ReentrantLock tab leta hoon jab tryLock with timeout, interruptible lock, fairness ya multiple conditions chahiye, aur unlock hamesha finally mein. Read-heavy case mein ReadWriteLock, aur ek saath N access limit karne ke liye Semaphore.'", "'Both give reentrant mutual exclusion. synchronized is simple and releases the lock itself. I use ReentrantLock when I need tryLock with a timeout, an interruptible lock, fairness or several conditions, and unlock is always in finally. For read-heavy cases a ReadWriteLock, and a Semaphore to limit access to N at a time.'") }),

      Q("3.13", {
        a: L("`volatile` do cheezein deta hai: **visibility** (ek thread ka write baaki ko turant dikhe) aur **ordering** (write se pehle ka sab kuch bhi dikhe). **Atomicity nahi deta.** Isliye jahan nayi value purani value pe depend kare, wahan mat use karo.",
          "`volatile` gives two things: **visibility** (other threads see a write at once) and **ordering** (they also see everything written before it). It does **not give atomicity**. So avoid it when the new value depends on the old one."),
        fig: happensBefore,
        table: [
          ["Situation", "volatile?", "Instead"],
          ["A stop / ready flag", "Yes", "-"],
          ["Replacing an immutable config object", "Yes", "-"],
          ["Double-checked locking singleton", "Yes, required", "or an enum / holder class"],
          ["count++", "No", "AtomicInteger, LongAdder"],
          ["if (x == null) x = ...", "No", "synchronized, computeIfAbsent"],
          ["Two fields that must match", "No", "A lock, or one immutable object"],
        ],
        run: j`import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

class Config {
    static final AtomicInteger created = new AtomicInteger();
    private static volatile Config instance;             // needed: others must not see a half-built object
    private Config() { created.incrementAndGet(); }
    static Config get() {
        Config c = instance;
        if (c == null) {                                 // fast path, no lock
            synchronized (Config.class) {
                c = instance;
                if (c == null) instance = c = new Config();
            }
        }
        return c;
    }
}
ExecutorService pool = Executors.newFixedThreadPool(8);
Set<Object> seen = ConcurrentHashMap.newKeySet();
pool.invokeAll(Collections.nCopies(50, () -> seen.add(Config.get())));
pool.shutdown();
System.out.println("50 calls, objects created: " + Config.created + ", seen: " + seen.size());

int count = 5;                       // why volatile count++ is wrong: the steps of two threads, one by one
int t1 = count;                      // T1 reads 5
int t2 = count;                      // T2 reads 5 (volatile gives the latest value, still 5)
count = t1 + 1;                      // T1 writes 6
count = t2 + 1;                      // T2 writes 6: one update is lost
System.out.println("two increments of 5 gave " + count);`,
        rt: "A correct use, and the lost update",
        after: F(
          ["**`volatile int[] arr` mein elements volatile hain?** Nahi, sirf reference. `AtomicIntegerArray` use karo.", "**Are the elements of a `volatile int[] arr` volatile?** No, only the reference. Use `AtomicIntegerArray`."],
          ["**Slow hai?** Normal field se thoda, kyunki CPU / compiler reorder nahi kar sakte. Lock se sasta.", "**Is it slow?** A little slower than a normal field, because the CPU / compiler cannot reorder it. Cheaper than a lock."],
        ),
        say: L("'volatile visibility aur ordering guarantee karta hai, happens-before ke through, par atomicity nahi. Flag ya immutable reference publish karne ke liye use karta hoon. count++ ya check-then-act mein avoid karta hoon, wahan Atomic class ya lock.'", "'volatile guarantees visibility and ordering through happens-before, but not atomicity. I use it for a flag or to publish an immutable reference. I avoid it for count++ or check-then-act; there I use an Atomic class or a lock.'") }),

      Q("3.19", {
        a: L("Dono field ke keywords hain, bas itni hi samaanta hai. **`volatile` threads ke liye, `transient` serialization ke liye.** Interviewer yeh confuse karne ke liye poochta hai.",
          "Both are keywords for fields, and that is all they share. **`volatile` is for threads, `transient` is for serialization.** Interviewers ask this to confuse you."),
        table: [
          ["Point", "volatile", "transient", "Lock"],
          ["Problem it solves", "Visibility between threads", "Do not save this field", "Only one thread at a time"],
          ["Used on", "Field", "Field", "Method or block"],
          ["Atomic updates", "No", "Not related", "Yes"],
          ["Serialized", "Yes", "No", "Not related"],
          ["Blocks threads", "No", "No", "Yes"],
        ],
        run: j`class Session implements Serializable {
    private static final long serialVersionUID = 1L;
    volatile int hits = 3;                          // saved
    transient String token = "secret";              // not saved
    transient volatile boolean open = true;         // both together are legal
}
ByteArrayOutputStream bytes = new ByteArrayOutputStream();
new ObjectOutputStream(bytes).writeObject(new Session());
Session s = (Session) new ObjectInputStream(new ByteArrayInputStream(bytes.toByteArray())).readObject();
System.out.println("hits=" + s.hits + ", token=" + s.token + ", open=" + s.open);`,
        rt: "After serialization: which fields survive?",
        after: F(
          ["**`transient final` field?** Wapas aane pe default value (compile-time constant ko chhod ke), aur final hone se set karna mushkil. Avoid karo.", "**A `transient final` field?** It comes back with the default value (except a compile-time constant) and is hard to set because it is final. Avoid it."],
          ["**Kya volatile lock ki jagah le sakta hai?** Sirf jab ek hi thread likhe aur baaki padhein, ya nayi value purani pe depend na kare.", "**Can volatile replace a lock?** Only if one thread writes and the others read, or if the new value does not depend on the old one."],
          ["**JSON mein transient?** Jackson default mein transient field ko getter ho to phir bhi likh sakta hai; `@JsonIgnore` use karo.", "**transient in JSON?** By default Jackson can still write a transient field if it has a getter; use `@JsonIgnore`."],
        ),
        say: L("'Dono ka koi rishta nahi. volatile multithreading mein visibility deta hai, transient field ko Java serialization se bahar rakhta hai. Locking mutual exclusion aur visibility dono deta hai, jo volatile nahi deta.'", "'They are unrelated. volatile gives visibility in multithreading; transient keeps a field out of Java serialization. Locking gives both mutual exclusion and visibility, which volatile does not.'") }),
      Q("3.11", {
        a: L("Ek line: **`sleep()` lock nahi chhodta, `wait()` chhod deta hai.** sleep time ke liye rukna hai, wait kisi **condition** ke liye.",
          "In one line: **`sleep()` keeps the lock, `wait()` releases it.** sleep is a pause for some time, wait is for a **condition**."),
        fig: D.waitSleep,
        table: [
          ["Point", "wait()", "sleep()"],
          ["Class", "Object", "Thread (static)"],
          ["Lock", "Releases it", "Keeps it"],
          ["Needs synchronized", "Yes, else IllegalMonitorStateException", "No"],
          ["Wakes up", "notify, notifyAll, timeout, interrupt", "Time is over, interrupt"],
          ["State", "WAITING (or TIMED_WAITING)", "TIMED_WAITING"],
          ["Use", "Threads working together", "A pause, a retry delay"],
        ],
        run: j`import java.util.concurrent.*;

class Box { boolean ready; }
Box box = new Box();

CountDownLatch in1 = new CountDownLatch(1);
Thread sleeper = new Thread(() -> {
    synchronized (box) {
        in1.countDown();
        try { Thread.sleep(80); } catch (InterruptedException e) { }
        System.out.println("sleeper: done, lock released now");
    }
});
sleeper.start(); in1.await();
synchronized (box) { System.out.println("main: got the lock only after sleep"); }

CountDownLatch in2 = new CountDownLatch(1);
Thread waiter = new Thread(() -> {
    synchronized (box) {
        in2.countDown();
        try { while (!box.ready) box.wait(); } catch (InterruptedException e) { }   // while, not if
        System.out.println("waiter: woke up");
    }
});
waiter.start(); in2.await();
synchronized (box) {
    System.out.println("main: got the lock while the other one waits");
    box.ready = true;
    box.notifyAll();
}
waiter.join();`,
        rt: "Who gets the lock, and when",
        after: F(
          ["**wait() `while` mein kyun?** Spurious wakeup ho sakta hai, ya doosra thread pehle condition badal de. Jaagne ke baad dobara check karo.", "**Why wait() in a `while`?** A spurious wakeup can happen, or another thread may change the condition first. Check again after waking up."],
          ["**wait() Object class mein kyun?** Lock har object ka hota hai, thread ka nahi.", "**Why is wait() in Object?** Every object has a lock, the lock does not belong to the thread."],
          ["**notify vs notifyAll?** Ek random thread vs sab. Alag conditions wale threads hon to `notifyAll`.", "**notify vs notifyAll?** One arbitrary thread vs all. If threads wait for different conditions, use `notifyAll`."],
        ),
        say: L("'wait Object ka method hai, synchronized ke andar call hota hai aur lock release karta hai jab tak notify na mile. sleep Thread ka static method hai, lock pakde rakhta hai aur time ke baad uthta hai. wait hamesha while loop mein condition ke saath.'", "'wait is a method of Object, called inside synchronized, and it releases the lock until a notify. sleep is a static method of Thread, keeps the lock and wakes up after the time. wait always goes in a while loop with its condition.'") }),

      Q("3.6", {
        a: L("Producer cheez banata hai, consumer use karta hai, beech mein **limited buffer**. Full ho to producer ruke, empty ho to consumer. Interview mein pehle `BlockingQueue` wala do, phir poochein to `wait/notify` se likho.",
          "The producer makes items, the consumer uses them, with a **limited buffer** in between. If it is full the producer waits, if it is empty the consumer waits. In the interview give the `BlockingQueue` version first, then `wait/notify` if they ask."),
        fig: D.buffer,
        run: j`class Buffer {                                          // version 1: wait / notifyAll
    private final Queue<Integer> q = new ArrayDeque<>();
    private final int max;
    int biggest = 0;
    Buffer(int max) { this.max = max; }
    synchronized void put(int x) throws InterruptedException {
        while (q.size() == max) wait();                 // full
        q.add(x);
        biggest = Math.max(biggest, q.size());
        notifyAll();
    }
    synchronized int take() throws InterruptedException {
        while (q.isEmpty()) wait();                     // empty
        int x = q.remove();
        notifyAll();
        return x;
    }
}
Buffer buf = new Buffer(3);
List<Integer> got = new ArrayList<>();
Thread producer = new Thread(() -> {
    try { for (int i = 1; i <= 10; i++) buf.put(i); buf.put(-1); }       // -1 = no more (poison pill)
    catch (InterruptedException e) { Thread.currentThread().interrupt(); }
});
Thread consumer = new Thread(() -> {
    try { for (int x; (x = buf.take()) != -1; ) got.add(x); }
    catch (InterruptedException e) { Thread.currentThread().interrupt(); }
});
producer.start(); consumer.start();
producer.join(); consumer.join();
System.out.println("consumed " + got);
System.out.println("buffer never above 3: " + (buf.biggest <= 3));`,
        rt: "Version 1: wait / notifyAll",
        after: [
          { t: "code", kind: "run", title: "Version 2: BlockingQueue (use this in real code)", x: j`import java.util.concurrent.*;

BlockingQueue<String> queue = new ArrayBlockingQueue<>(3);          // put() and take() do the waiting
Thread producer = new Thread(() -> {
    try {
        for (int i = 1; i <= 5; i++) queue.put("order-" + i);
        queue.put("STOP");
    } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
});
producer.start();
for (String s; !(s = queue.take()).equals("STOP"); ) System.out.println("processed " + s);
producer.join();` },
          ...F(
            ["**Kai consumers hon to band kaise karein?** Har consumer ke liye ek poison pill, ya `ExecutorService` ka `shutdown`.", "**How do you stop several consumers?** One poison pill per consumer, or `shutdown` of an `ExecutorService`."],
            ["**Unbounded queue mein problem?** Producer tez hua to memory bhar jaayegi.", "**What is wrong with an unbounded queue?** If the producer is faster, memory fills up."],
            ["**Kai servers mein yahi pattern?** Kafka / RabbitMQ.", "**The same pattern across servers?** Kafka / RabbitMQ."],
          ),
        ],
        bad: [L("`while` ki jagah `if`, ya kai producers aur consumers ke saath `notify()`: galat thread jaag sakta hai aur sab atak jaate hain.", "`if` instead of `while`, or `notify()` with several producers and consumers: the wrong thread may wake up and everything gets stuck.")],
        say: L("'Shared bounded buffer hota hai. put full hone pe wait karta hai, take empty hone pe, aur dono ke baad notifyAll. Condition while loop mein check hoti hai. Real code mein main ArrayBlockingQueue use karta hoon, jiska put aur take yeh sab khud karta hai, aur bounded hone se back-pressure milta hai.'", "'There is a shared bounded buffer. put waits when it is full, take waits when it is empty, and both call notifyAll afterwards. The condition is checked in a while loop. In real code I use ArrayBlockingQueue, whose put and take do all this, and the bound gives back-pressure.'") }),

      Q("3.16", {
        a: L("Do threads ko **baari-baari** chalana hai. Shared number hi batata hai kiski baari hai. Do solutions seekho: `wait/notifyAll` (sabse zyada poocha jaata hai) aur `Semaphore` (chhota aur saaf).",
          "Two threads must take **turns**. The shared number itself tells whose turn it is. Learn two solutions: `wait/notifyAll` (asked most) and `Semaphore` (short and clean)."),
        fig: D.pingPong,
        run: j`class Printer {
    private final int max;
    private int number = 1;
    final StringBuilder out = new StringBuilder();
    Printer(int max) { this.max = max; }

    synchronized void print(int remainder) {              // 1 = odd thread, 0 = even thread
        try {
            while (number <= max) {
                while (number <= max && number % 2 != remainder) wait();   // not my turn
                if (number > max) break;
                out.append(Thread.currentThread().getName()).append(':').append(number).append(' ');
                number++;
                notifyAll();
            }
        } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }
}
Printer p = new Printer(10);
Thread odd = new Thread(() -> p.print(1), "odd");
Thread even = new Thread(() -> p.print(0), "even");
even.start(); odd.start();                                // the start order does not matter
odd.join(); even.join();
System.out.println(p.out);`,
        rt: "Solution 1: wait / notifyAll",
        after: [
          { t: "code", kind: "run", title: "Solution 2: Semaphore", x: j`import java.util.concurrent.*;

Semaphore oddTurn = new Semaphore(1), evenTurn = new Semaphore(0);     // odd goes first
StringBuffer out = new StringBuffer();
Thread odd = new Thread(() -> {
    for (int i = 1; i <= 10; i += 2) { oddTurn.acquireUninterruptibly(); out.append(i).append(' '); evenTurn.release(); }
});
Thread even = new Thread(() -> {
    for (int i = 2; i <= 10; i += 2) { evenTurn.acquireUninterruptibly(); out.append(i).append(' '); oddTurn.release(); }
});
odd.start(); even.start();
odd.join(); even.join();
System.out.println(out);` },
          ...F(
            ["**3 threads se 1, 2, 3, 1, 2, 3?** `number % 3 == myTurn`, baaki code same. Semaphore mein 3 semaphores ka circle.", "**3 threads printing 1, 2, 3, 1, 2, 3?** `number % 3 == myTurn`, the rest is the same. With semaphores, a circle of 3."],
            ["**Program khatam nahi ho raha?** Aakhri number ke baad doosra thread `wait()` mein phasa hai: `notifyAll()` aur `number > max` check zaroori hai.", "**The program does not end?** After the last number the other thread is stuck in `wait()`: you need `notifyAll()` and the `number > max` check."],
          ),
        ],
        bad: [L("`Thread.sleep()` se order banane ki koshish. Kabhi chalega, kabhi nahi.", "Trying to get the order with `Thread.sleep()`. It works sometimes, and sometimes not.")],
        say: L("'Shared lock pe ek number rakhta hoon. Har thread while loop mein check karta hai ki number ka parity uska hai ya nahi; nahi to wait. Print karke number badhata hai aur notifyAll. Alternative do semaphores hain, ek 1 se aur ek 0 se shuru, jo ek doosre ko release karte hain.'", "'I keep a number on a shared lock. Each thread checks in a while loop whether the parity is its own; if not, it waits. After printing it increments the number and calls notifyAll. The alternative is two semaphores, one starting at 1 and one at 0, which release each other.'") }),

      Q("3.17", {
        a: L("Kya hai tumhare paas, usse chuno: khud ke threads → `join`; ginti ke events → `CountDownLatch`; pool ke tasks → `invokeAll`; async results → `allOf`.",
          "Choose by what you have: your own threads → `join`; a count of events → `CountDownLatch`; pool tasks → `invokeAll`; async results → `allOf`."),
        table: [
          ["Tool", "Waits for", "Reusable", "Good to know"],
          ["thread.join()", "One thread to end", "No", "Not possible with pool threads"],
          ["CountDownLatch(n)", "n countDown() calls", "No", "countDown() in finally"],
          ["CyclicBarrier(n)", "n threads to meet", "Yes", "Threads wait for each other, in rounds"],
          ["invokeAll(tasks)", "All tasks", "-", "Returns a list of Futures"],
          ["CompletableFuture.allOf", "All futures", "-", "Non-blocking, can be chained"],
        ],
        run: j`import java.util.concurrent.*;

int[] part = new int[2];                                     // 1. join
Thread a = new Thread(() -> part[0] = 40), b = new Thread(() -> part[1] = 60);
a.start(); b.start();
a.join(); b.join();
System.out.println("join:           " + (part[0] + part[1]));

ExecutorService pool = Executors.newFixedThreadPool(3);
CountDownLatch latch = new CountDownLatch(3);                // 2. CountDownLatch
Set<String> up = new ConcurrentSkipListSet<>();
for (String s : List.of("db", "cache", "kafka"))
    pool.submit(() -> { try { up.add(s); } finally { latch.countDown(); } });
boolean inTime = latch.await(2, TimeUnit.SECONDS);           // always with a timeout
System.out.println("CountDownLatch: " + up + " ready in time: " + inTime);

List<CompletableFuture<Integer>> prices = Stream.of(100, 200, 300)          // 3. allOf
    .map(x -> CompletableFuture.supplyAsync(() -> x * 2, pool)).toList();
int total = CompletableFuture.allOf(prices.toArray(new CompletableFuture[0]))
    .thenApply(v -> prices.stream().mapToInt(CompletableFuture::join).sum())   // all done: join does not wait
    .join();
System.out.println("allOf:          " + total);
pool.shutdown();`,
        rt: "Three ways to wait",
        after: F(
          ["**allOf `Void` deta hai, results kaise?** Futures ki list rakho aur `thenApply` mein `join()` karo.", "**allOf returns `Void`, how do you get the results?** Keep the list of futures and `join()` them in `thenApply`."],
          ["**Ek task fail hua to?** Latch: `countDown` finally mein na ho to hamesha wait. allOf: baaki poore hote hain, phir `join` pe `CompletionException`.", "**What if one task fails?** Latch: without `countDown` in finally you wait forever. allOf: the others finish, then `join` throws a `CompletionException`."],
          ["**CountDownLatch vs CyclicBarrier?** Latch ek baar, ek thread baakiyon ka wait. Barrier baar-baar, sab ek doosre ka wait.", "**CountDownLatch vs CyclicBarrier?** A latch works once, one thread waits for the others. A barrier repeats, all wait for each other."],
        ),
        say: L("'Raw threads ho to join. Pool mein n events ka wait karna ho to CountDownLatch, countDown finally mein aur await timeout ke saath. Async results combine karne ho to CompletableFuture.allOf, phir thenApply mein results join karta hoon. Rounds mein milna ho to CyclicBarrier.'", "'For raw threads, join. To wait for n events in a pool, a CountDownLatch, with countDown in finally and await with a timeout. To combine async results, CompletableFuture.allOf, and then I join the results in thenApply. For repeated meeting points, a CyclicBarrier.'") }),

      Q("3.15", {
        a: L("`Future` sirf ek token hai: result ke liye **khade rehna padta hai** (`get()` blocking). `CompletableFuture` bolta hai 'ho jaaye to yeh kar dena': callbacks, chaining, combining, error handling.",
          "A `Future` is only a token: you must **stand and wait** for the result (`get()` blocks). `CompletableFuture` says 'when it is done, do this': callbacks, chaining, combining, error handling."),
        table: [
          ["Drawback of Future", "Fix in CompletableFuture"],
          ["get() blocks", "thenAccept(), thenApply(): callbacks"],
          ["Cannot chain", "thenCompose()"],
          ["Cannot combine", "thenCombine(), allOf(), anyOf()"],
          ["No error handling", "exceptionally(), handle()"],
          ["Cannot be completed by hand", "complete(value), completeExceptionally(ex)"],
          ["Timeout only on get()", "orTimeout(), completeOnTimeout() (Java 9)"],
        ],
        run: j`import java.util.concurrent.*;

ExecutorService pool = Executors.newFixedThreadPool(2);

Future<String> user = pool.submit(() -> "asha");                 // Future: wait, then do the next step yourself
Future<String> greeting = pool.submit(() -> "Hello " + user.get());   // one thread blocks for the other
System.out.println("Future:             " + greeting.get());

String r = CompletableFuture.supplyAsync(() -> "asha", pool)     // CompletableFuture: describe the steps
    .thenApply(n -> "Hello " + n)
    .thenApply(s -> { if (s.length() > 5) throw new IllegalStateException("mail server down"); return s; })
    .exceptionally(e -> "fallback (" + e.getCause().getMessage() + ")")
    .join();
System.out.println("CompletableFuture:  " + r);

CompletableFuture<String> manual = new CompletableFuture<>();    // e.g. completed by a Kafka reply
String late = manual.completeOnTimeout("default", 50, TimeUnit.MILLISECONDS).join();
System.out.println("timeout value:      " + late);
pool.shutdown();`,
        rt: "The same job with both",
        after: F(
          ["**`user.get()` pool ke andar risky kyun?** Pool chhota ho to saare threads ek doosre ke wait mein: **thread pool deadlock**.", "**Why is `user.get()` inside the pool risky?** With a small pool all threads wait for each other: a **thread pool deadlock**."],
          ["**CompletableFuture `cancel(true)` thread ko interrupt karta hai?** Nahi, sirf future cancel hota hai; kaam chalta rehta hai.", "**Does `cancel(true)` on a CompletableFuture interrupt the thread?** No, only the future is cancelled; the work goes on."],
        ),
        say: L("'Future mein get blocking hai, chaining, combining aur callback nahi hain, aur exception sirf get pe milta hai. CompletableFuture in sab ko theek karta hai: thenApply, thenCompose, thenCombine, exceptionally, aur manually complete bhi kar sakte hain.'", "'With Future, get blocks, there is no chaining, combining or callback, and you see an exception only on get. CompletableFuture fixes all of this: thenApply, thenCompose, thenCombine, exceptionally, and you can also complete it by hand.'") }),

      Q("3.7", {
        a: L("Yeh muqabla nahi, **saathi** hain. `ExecutorService` = **kaun** kaam karega (threads). `CompletableFuture` = kaam **kis order mein** hoga (workflow). CompletableFuture andar executor pe hi chalta hai.",
          "They are not rivals but **partners**. `ExecutorService` = **who** does the work (threads). `CompletableFuture` = **in what order** the work happens (workflow). A CompletableFuture runs on an executor."),
        table: [
          ["Point", "ExecutorService", "CompletableFuture"],
          ["Is", "A thread pool with a queue", "A result that will come + next steps"],
          ["You get", "Future: get() blocks", "Callbacks, chaining"],
          ["Combine results", "By hand", "thenCombine, allOf"],
          ["Errors", "ExecutionException on get()", "exceptionally, handle"],
          ["Lifecycle", "shutdown() is needed", "Nothing to close"],
          ["Use it for", "Independent jobs, limiting threads", "Calling 3 services and merging"],
        ],
        run: j`import java.util.concurrent.*;

ExecutorService pool = Executors.newFixedThreadPool(3, r -> new Thread(r, "io-pool"));

for (Future<String> f : pool.invokeAll(List.<Callable<String>>of(() -> "invoice-1", () -> "invoice-2")))
    System.out.println("independent job: " + f.get());               // ExecutorService alone is enough

CompletableFuture<String> user = CompletableFuture.supplyAsync(() -> "Asha", pool);
CompletableFuture<Integer> orders = CompletableFuture.supplyAsync(() -> 3, pool);
System.out.println(user.thenCombine(orders, (u, o) -> u + " has " + o + " orders").join());

System.out.println("runs in: " + CompletableFuture.supplyAsync(() -> Thread.currentThread().getName(), pool).join());
pool.shutdown();`,
        rt: "Jobs with the pool, a workflow with both",
        after: F(
          ["**Executor na do to?** `ForkJoinPool.commonPool()` use hota hai, jo poore JVM mein shared hai. DB / HTTP calls ke liye hamesha **apna pool** do.", "**What if you pass no executor?** It uses `ForkJoinPool.commonPool()`, shared by the whole JVM. For DB / HTTP calls always pass **your own pool**."],
          ["**thenApply vs thenApplyAsync?** Pehla usi thread mein chalta hai jisne pichla step poora kiya (ya caller mein); Async wala executor mein naya task deta hai.", "**thenApply vs thenApplyAsync?** The first runs in the thread that completed the previous step (or in the caller); the Async one submits a new task to the executor."],
        ),
        say: L("'ExecutorService thread pool manage karta hai aur tasks chalata hai; CompletableFuture async steps ko chain, combine aur error handle karta hai. Dono saath use karta hoon: supplyAsync mein apna executor deta hoon taaki common pool block na ho. Independent jobs ke liye sirf executor kaafi hai.'", "'ExecutorService manages a thread pool and runs tasks; CompletableFuture chains and combines async steps and handles errors. I use them together: I pass my own executor to supplyAsync so the common pool is not blocked. For independent jobs the executor alone is enough.'") }),

      Q("3.9", {
        a: L("Yaad rakhne ka tareeka: **shuru karo → badlo → jodo → sambhalo**.", "How to remember them: **start → transform → combine → handle errors**."),
        fig: cfPipeline,
        table: [
          ["Method", "Does", "Like"],
          ["supplyAsync / runAsync", "Starts a task with / without a result", "start"],
          ["thenApply", "Changes the value: T to U", "map"],
          ["thenCompose", "Next async call that needs the value", "flatMap"],
          ["thenCombine", "Merges two independent results", "zip"],
          ["thenAccept", "Uses the value, returns nothing", "forEach"],
          ["allOf / anyOf", "Waits for all / the first", "-"],
          ["exceptionally", "Fallback value on an error", "catch"],
          ["handle / whenComplete", "Sees the result and the error", "finally"],
          ["orTimeout (Java 9)", "Fails after a time", "-"],
        ],
        run: j`import java.util.concurrent.*;

class Api {                                               // stands in for 4 remote services
    static ExecutorService io = Executors.newFixedThreadPool(4);
    static CompletableFuture<String> user(int id)          { return CompletableFuture.supplyAsync(() -> "asha", io); }
    static CompletableFuture<Integer> orders(String user)  { return CompletableFuture.supplyAsync(() -> user.length(), io); }
    static CompletableFuture<Integer> points(int id)       { return CompletableFuture.supplyAsync(() -> 120, io); }
    static CompletableFuture<String> offers(int id) {
        return CompletableFuture.supplyAsync(() -> { throw new IllegalStateException("offers service down"); }, io);
    }
}
CompletableFuture<Integer> orders = Api.user(7).thenCompose(Api::orders);     // depends on the user
CompletableFuture<Integer> points = Api.points(7);                            // independent, runs in parallel
CompletableFuture<String> offers = Api.offers(7)
    .exceptionally(e -> "no offers");                                         // one failure must not break the page

String page = orders.thenCombine(points, (o, p) -> o + " orders, " + p + " points")
    .thenCombine(offers, (x, y) -> x + ", " + y)
    .thenApply(s -> "[" + s + "]")
    .orTimeout(2, TimeUnit.SECONDS)
    .join();
System.out.println(page);

String h = Api.offers(7).handle((v, ex) -> ex == null ? v : "error: " + ex.getCause().getMessage()).join();
System.out.println(h);
Api.io.shutdown();`,
        rt: "A dashboard page built from 4 services",
        code: j`@Service
@RequiredArgsConstructor
public class DashboardService {
    private final UserClient users; private final OrderClient orders; private final OfferClient offers;
    private final Executor ioExecutor;                       // your own ThreadPoolTaskExecutor bean

    public Dashboard load(Long id) {
        var user  = CompletableFuture.supplyAsync(() -> users.get(id), ioExecutor);
        var order = CompletableFuture.supplyAsync(() -> orders.recent(id), ioExecutor);
        var offer = CompletableFuture.supplyAsync(() -> offers.forUser(id), ioExecutor)
                        .completeOnTimeout(List.of(), 500, TimeUnit.MILLISECONDS)
                        .exceptionally(e -> List.of());
        return CompletableFuture.allOf(user, order, offer)
            .thenApply(v -> new Dashboard(user.join(), order.join(), offer.join()))
            .orTimeout(3, TimeUnit.SECONDS)
            .join();
    }
}`,
        ct: "The same idea in Spring Boot",
        after: F(
          ["**thenApply vs thenCompose?** Function normal value de to `thenApply`; function khud `CompletableFuture` de to `thenCompose`, warna `CompletableFuture<CompletableFuture<T>>` ban jaata hai.", "**thenApply vs thenCompose?** If the function returns a plain value, `thenApply`; if it returns a `CompletableFuture`, `thenCompose`, otherwise you get a `CompletableFuture<CompletableFuture<T>>`."],
          ["**get vs join?** `get` checked exceptions deta hai (`ExecutionException`), `join` unchecked `CompletionException`.", "**get vs join?** `get` throws checked exceptions (`ExecutionException`), `join` throws the unchecked `CompletionException`."],
          ["**SecurityContext / MDC naye thread mein nahi milta?** Woh ThreadLocal mein hai. `DelegatingSecurityContextExecutor` ya `TaskDecorator` use karo.", "**SecurityContext / MDC missing in the new thread?** They are in a ThreadLocal. Use `DelegatingSecurityContextExecutor` or a `TaskDecorator`."],
        ),
        bad: [L("`supplyAsync(...).join()` ek-ek karke loop mein: sab sequential ho jaata hai. Pehle saare start karo, phir join.", "Calling `supplyAsync(...).join()` one by one in a loop: everything becomes sequential. Start them all first, then join.")],
        say: L("'supplyAsync se start, thenApply se value transform, thenCompose se dependent async call, thenCombine ya allOf se independent results merge, exceptionally ya handle se fallback. Real use: dashboard API mein user, orders aur offers services parallel call karke merge karta hoon, apne executor aur timeout ke saath, taaki total time sabse slow call jitna ho.'", "'supplyAsync starts, thenApply transforms the value, thenCompose makes a dependent async call, thenCombine or allOf merges independent results, exceptionally or handle gives a fallback. A real use: in a dashboard API I call the user, orders and offers services in parallel and merge them, with my own executor and a timeout, so the total time is that of the slowest call.'") }),
];
