// Part 20: Multithreading. Sections 0-4 (basics, lifecycle, race conditions + JMM, synchronized, locks).
import * as D from "./diagrams.mjs";
import { L, T, j } from "./lang.mjs";

const B = T("BASICS"), Y = T("LIFECYCLE"), M = T("MEMORY MODEL"), S = T("SYNCHRONIZED"), K = T("LOCKS");

export const intro = {
  num: 20,
  title: "MULTITHREADING INTERVIEW PREP",
  subtitle: L("Java multithreading aur concurrency, basics se advanced tak: threads, race condition, locks, executors, CompletableFuture, virtual threads, atomics, deadlock. Har sawaal ka jawab + interview mein bolne wali line",
    "Java multithreading and concurrency, from basics to advanced: threads, race conditions, locks, executors, CompletableFuture, virtual threads, atomics, deadlock. An answer to every question + the line to say in the interview"),
  intro: [
    L("Basics: thread vs process, thread banane ke tareeke, start() vs run(), lifecycle, interrupt, daemon", "Basics: thread vs process, ways to create a thread, start() vs run(), lifecycle, interrupt, daemon"),
    L("Race condition, volatile, Java Memory Model, synchronized aur har type ka lock", "Race conditions, volatile, the Java Memory Model, synchronized and every type of lock"),
    "wait / notify, producer-consumer, thread pools, Future, CompletableFuture, virtual threads",
    "Atomics + CAS, ConcurrentHashMap, CountDownLatch, CyclicBarrier, deadlock, ThreadLocal",
    L("10 coding problems jo interview mein likhwaye jaate hain (sab runnable)", "10 coding problems you are asked to write in interviews (all runnable)"),
    L("Last-day revision: kaunsa tool kab, lock comparison, key differences, golden rules", "Last-day revision: which tool when, lock comparison, key differences, golden rules"),
  ],
};

export const sections = [
  // ------------------------------------------------------------ s0
  {
    title: "Basics: threads, processes, creating a thread",
    blocks: [
      { t: "p", x: L("Multithreading ke lagbhag saare sawaal ek hi baat se nikalte hain: **threads heap share karte hain**. Isi se speed milti hai, aur isi se bugs aate hain. Yeh diagram yaad rakho.",
        "Almost every multithreading question comes from one fact: **threads share the heap**. That gives you the speed, and it also gives you the bugs. Remember this diagram.") },
      D.memory,
    ],
    topics: [
      B("What is a thread? How is it different from a process?", { star: true,
        a: L("**Thread process ke andar execution ka sabse chhota unit hai.** Process ek chalta hua program hai jiski apni memory hoti hai; uske andar kai threads ho sakte hain jo wahi memory share karte hain. Example: kitchen (process) mein 3 chefs (threads) ek hi saaman (heap) use karte hain.",
          "**A thread is the smallest unit of execution inside a process.** A process is a running program with its own memory; it can have many threads that share that memory. Example: in a kitchen (process), 3 chefs (threads) use the same ingredients (heap)."),
        table: [
          ["Point", "Process", "Thread"],
          ["Memory", "Own separate memory", "Shares the heap, has its own stack"],
          ["Creation and switching", "Heavy", "Light"],
          ["Communication", "IPC: sockets, files, pipes", "Directly through shared objects"],
          ["Failure", "One crash does not affect other processes", "One thread can corrupt data used by others"],
        ],
        say: L("'Process apni memory wala running program hai, thread uske andar execution ka unit. Threads heap share karte hain par har ek ka apna stack aur program counter hota hai. Isliye threads halke hain, par shared data ko synchronize karna padta hai.'",
          "'A process is a running program with its own memory; a thread is a unit of execution inside it. Threads share the heap, but each has its own stack and program counter. So threads are lighter, but shared data must be synchronized.'") }),
      B("Concurrency vs parallelism? What is context switching?", { star: true,
        pts: [
          L("**Concurrency:** kai tasks ek saath **in progress** hain; ek core pe bhi possible hai (baari-baari). Ek cook, teen pans.", "**Concurrency:** many tasks are **in progress** together; possible even on one core (taking turns). One cook, three pans."),
          L("**Parallelism:** kai tasks **ek hi pal** mein chal rahe hain; multiple cores chahiye. Teen cooks, teen pans.", "**Parallelism:** many tasks run at **the same instant**; needs multiple cores. Three cooks, three pans."),
          L("**Context switch:** core ek thread ka state save karke doosre ka load karta hai. Isme time lagta hai, isliye bahut zyada threads program ko **slow** kar dete hain.", "**Context switch:** the core saves one thread's state and loads another's. It costs time, so too many threads make a program **slower**."),
        ],
        say: L("'Concurrency matlab kai tasks ko manage karna, parallelism matlab unhe ek hi instant pe multiple cores pe chalana. Threads badhane se hamesha speed nahi badhti, context switching ka cost hota hai.'",
          "'Concurrency is dealing with many tasks, parallelism is executing them at the same instant on multiple cores. More threads do not always mean more speed, because context switching has a cost.'") }),
      B("What are the ways to create a thread?", { star: true,
        a: L("Seedha thread banane ke liye: `Thread` extend karo ya `Runnable` do (class ya lambda). Result chahiye to `Callable` + `ExecutorService`. **Real projects mein hum raw thread nahi banate, executor use karte hain.** Java 21+ mein `Thread.ofVirtual()` bhi hai.",
          "To create a thread directly: extend `Thread` or pass a `Runnable` (a class or a lambda). If you need a result, use `Callable` + `ExecutorService`. **In real projects we do not create raw threads, we use an executor.** Java 21+ also has `Thread.ofVirtual()`."),
        run: j`import java.util.concurrent.*;

class MyThread extends Thread {                       // 1. extend Thread
    public void run() { System.out.println("1. extends Thread"); }
}
class MyTask implements Runnable {                    // 2. implement Runnable (better)
    public void run() { System.out.println("2. implements Runnable"); }
}

Thread t1 = new MyThread();
t1.start(); t1.join();                                // join: keeps the output in order

Thread t2 = new Thread(new MyTask(), "Worker-1");
t2.start(); t2.join();

Thread t3 = new Thread(() -> System.out.println("3. lambda Runnable"));
t3.start(); t3.join();

ExecutorService pool = Executors.newFixedThreadPool(2);   // 4. executor + Callable
Future<String> f = pool.submit(() -> "4. Callable result");
System.out.println(f.get());
pool.shutdown();`,
        rt: "4 ways to run code in another thread",
        say: L("'Thread extend karke, Runnable implement karke ya lambda se, aur Callable ko executor mein submit karke. Main executor prefer karta hoon kyunki threads reuse hote hain aur result Future se milta hai.'",
          "'By extending Thread, implementing Runnable or using a lambda, and by submitting a Callable to an executor. I prefer an executor because threads are reused and the result comes through a Future.'") }),
      B("Why is implementing Runnable better than extending Thread?", {
        pts: [
          L("Java mein ek hi parent class ho sakti hai: `Thread` extend kiya to aur kuch extend nahi kar sakte.", "Java allows only one parent class: if you extend `Thread` you cannot extend anything else."),
          L("**Task** (kya karna hai) aur **thread** (kaun karega) alag rehte hain.", "The **task** (what to do) stays separate from the **thread** (who does it)."),
          L("Wahi `Runnable` thread, thread pool ya `CompletableFuture` mein use ho sakta hai.", "The same `Runnable` works with a thread, a thread pool or a `CompletableFuture`."),
        ],
        say: L("'Runnable task ko thread se alag karta hai, inheritance free rehti hai, aur wahi task pool mein bhi chal jaata hai.'", "'Runnable separates the task from the thread, leaves inheritance free, and the same task can also run in a pool.'") }),
      B("start() vs run()? Can you start a thread twice?", { star: true,
        a: L("`start()` **naya thread** banata hai jo phir `run()` call karta hai. `run()` ko seedha call kiya to woh **normal method call** hai, current thread pe hi chalega. Ek thread do baar start nahi ho sakta: `IllegalThreadStateException`.",
          "`start()` creates a **new thread**, which then calls `run()`. Calling `run()` directly is a **normal method call** on the current thread. A thread cannot be started twice: `IllegalThreadStateException`."),
        run: j`Thread t = new Thread(() -> System.out.println("running in: " + Thread.currentThread().getName()), "worker");

t.run();          // normal method call: main thread
t.start();        // new thread
t.join();

try {
    t.start();    // second start
} catch (IllegalThreadStateException e) {
    System.out.println("second start(): " + e.getClass().getSimpleName());
}`,
        rt: "start() vs run()",
        say: L("'start naya thread banata hai, run sirf method call hai. Dobara start karne pe IllegalThreadStateException aata hai, thread terminate hone ke baad bhi.'", "'start creates a new thread, run is only a method call. Starting it again throws IllegalThreadStateException, even after the thread has terminated.'") }),
      B("Runnable vs Callable?", { star: true,
        table: [
          ["Point", "Runnable", "Callable<V>"],
          ["Method", "void run()", "V call() throws Exception"],
          ["Returns a value", "No", "Yes"],
          ["Checked exceptions", "Cannot throw", "Can throw"],
          ["Used with", "Thread, execute(), submit()", "submit(), invokeAll(): gives a Future"],
        ],
        say: L("'Runnable kuch return nahi karta aur checked exception throw nahi kar sakta. Callable dono karta hai, aur submit karne pe Future milta hai.'", "'Runnable returns nothing and cannot throw checked exceptions. Callable does both, and submitting it gives you a Future.'") }),
    ],
  },
  // ------------------------------------------------------------ s1
  {
    title: "Thread lifecycle and thread methods",
    blocks: [D.lifecycle],
    topics: [
      Y("What are the thread states?", { star: true,
        a: L("Chhe states hain: **NEW, RUNNABLE, BLOCKED, WAITING, TIMED_WAITING, TERMINATED**. Trap: Java mein alag RUNNING state **nahi** hai, woh RUNNABLE mein hi aata hai.",
          "There are six states: **NEW, RUNNABLE, BLOCKED, WAITING, TIMED_WAITING, TERMINATED**. Trap: Java has **no** separate RUNNING state, it is part of RUNNABLE."),
        code: j`Object lock = new Object();
Thread blocked = new Thread(() -> { synchronized (lock) { } });
Thread timed = new Thread(() -> {
    try { Thread.sleep(300); } catch (InterruptedException e) { }
});
Thread waiting = new Thread(() -> {
    try { timed.join(); } catch (InterruptedException e) { }
});

System.out.println("before start: " + blocked.getState());
System.out.println("main itself:  " + Thread.currentThread().getState());

timed.start();
waiting.start();
synchronized (lock) {                 // main holds the lock
    blocked.start();
    Thread.sleep(100);                // give all three time to reach their state
    System.out.println("wants lock:   " + blocked.getState());
    System.out.println("in sleep():   " + timed.getState());
    System.out.println("in join():    " + waiting.getState());
}
blocked.join(); timed.join(); waiting.join();
System.out.println("after end:    " + blocked.getState());`,
        ct: "See all 6 states (run it in your IDE)",
        after: [
          { t: "out", x: "before start: NEW\nmain itself:  RUNNABLE\nwants lock:   BLOCKED\nin sleep():   TIMED_WAITING\nin join():    WAITING\nafter end:    TERMINATED" },
          { t: "p", x: L("Yeh demo yahan Run button ke bina hai, kyunki browser wala Java `getState()` ki sahi value nahi deta. IDE mein yahi output aayega.", "This demo has no Run button here, because the Java in the browser does not report `getState()` correctly. In your IDE you get this output.") },
        ],
        say: L("'NEW, RUNNABLE, BLOCKED, WAITING, TIMED_WAITING, TERMINATED. RUNNABLE mein running aur ready dono aate hain.'", "'NEW, RUNNABLE, BLOCKED, WAITING, TIMED_WAITING, TERMINATED. RUNNABLE covers both running and ready.'") }),
      Y("BLOCKED vs WAITING?", {
        pts: [
          L("**BLOCKED:** `synchronized` mein ghusna chahta hai par lock kisi aur ke paas hai.", "**BLOCKED:** it wants to enter `synchronized` but another thread holds the lock."),
          L("**WAITING:** khud ruka hai (`wait()`, `join()`, `LockSupport.park()`) aur kisi doosre thread ke signal ka intezaar hai.", "**WAITING:** it chose to stop (`wait()`, `join()`, `LockSupport.park()`) and waits for a signal from another thread."),
          L("`ReentrantLock` ka wait **WAITING** dikhta hai, BLOCKED nahi, kyunki woh andar `park()` use karta hai.", "Waiting for a `ReentrantLock` shows as **WAITING**, not BLOCKED, because it uses `park()` internally."),
        ],
        say: L("'BLOCKED monitor lock ka intezaar hai, WAITING doosre thread ke signal ka.'", "'BLOCKED is waiting for a monitor lock, WAITING is waiting for a signal from another thread.'") }),
      Y("What do sleep(), join() and yield() do?", { star: true,
        pts: [
          L("`Thread.sleep(ms)`: **current thread** ko rokta hai. Static hai, aur **lock release nahi karta**.", "`Thread.sleep(ms)`: pauses the **current thread**. It is static, and it **does not release locks**."),
          L("`t.join()`: current thread tab tak rukta hai jab tak `t` khatam na ho. `join(1000)`: zyada se zyada 1 second.", "`t.join()`: the current thread waits until `t` finishes. `join(1000)`: at most 1 second."),
          L("`Thread.yield()`: scheduler ko sirf **hint** ki CPU chhodne ko taiyaar hoon. Rarely used.", "`Thread.yield()`: only a **hint** to the scheduler that this thread is willing to give up the CPU. Rarely used."),
          L("`setPriority(1..10)`: yeh bhi hint hai. Priority se order **guarantee nahi** hota.", "`setPriority(1..10)`: also a hint. Priority does **not guarantee** order."),
        ],
        run: j`int[] sizes = new int[2];
Thread a = new Thread(() -> sizes[0] = 40);
Thread b = new Thread(() -> sizes[1] = 60);
a.start(); b.start();
a.join();                         // main waits for both
b.join();
System.out.println("Both parts downloaded, total = " + (sizes[0] + sizes[1]) + " MB");`,
        rt: "join(): wait, then merge",
        say: L("'sleep current thread ko pause karta hai aur lock nahi chhodta; join doosre thread ke khatam hone ka wait karta hai; yield aur priority sirf hints hain.'", "'sleep pauses the current thread and keeps its locks; join waits for another thread to finish; yield and priority are only hints.'") }),
      Y("How do you stop a thread? How do you handle InterruptedException?", { star: true,
        a: [
          L("`stop()` use nahi karte: unsafe tha (objects half-updated reh jaate), aur Java 20 se woh `UnsupportedOperationException` deta hai. **Sahi tareeka: `interrupt()` se request karo**, thread khud check karke ruke. Simple loop ke liye `volatile boolean` flag bhi chalta hai, par flag `sleep()` mein soye thread ko nahi jagata.",
            "We do not use `stop()`: it was unsafe (objects could be left half-updated), and since Java 20 it throws `UnsupportedOperationException`. **The right way is to ask with `interrupt()`**, and the thread checks and stops itself. For a simple loop a `volatile boolean` flag also works, but a flag does not wake a thread that is in `sleep()`."),
          L("Thread `sleep()` / `wait()` / `join()` mein ho to turant jaag ke `InterruptedException` deta hai, aur **interrupted flag clear ho jaata hai**. Isliye catch mein ya to exception aage throw karo, ya flag wapas set karo.",
            "If the thread is in `sleep()` / `wait()` / `join()`, it wakes at once with `InterruptedException`, and **the interrupted flag is cleared**. So in the catch, either rethrow it or set the flag again."),
        ],
        run: j`Thread worker = new Thread(() -> {
    while (!Thread.currentThread().isInterrupted()) {
        try {
            Thread.sleep(5000);                       // long work
        } catch (InterruptedException e) {
            System.out.println("flag inside catch: " + Thread.currentThread().isInterrupted());
            Thread.currentThread().interrupt();       // restore the flag, so the loop ends
        }
    }
    System.out.println("cleaned up, stopping");
});
worker.start();
Thread.sleep(100);
worker.interrupt();                                   // polite request
worker.join();
System.out.println("worker: " + worker.getState());`,
        rt: "Stop a thread with interrupt()",
        table: [
          ["Method", "What it does"],
          ["t.interrupt()", "Sets the flag of t (and wakes it from sleep, wait, join)"],
          ["t.isInterrupted()", "Reads the flag, does not change it"],
          ["Thread.interrupted()", "Static: reads the flag of the current thread and clears it"],
        ],
        bad: [L("Khaali catch: `catch (InterruptedException e) { }`. Stop request gum ho jaati hai.", "An empty catch: `catch (InterruptedException e) { }`. The stop request is lost.")],
        say: L("'Java mein thread ko force se nahi rokte, interrupt se request karte hain. InterruptedException ko kabhi swallow nahi karta: ya rethrow, ya Thread.currentThread().interrupt() se flag restore.'",
          "'In Java you do not force a thread to stop, you ask it with interrupt. I never swallow InterruptedException: I rethrow it or restore the flag with Thread.currentThread().interrupt().'") }),
      Y("What is a daemon thread?", {
        a: L("Background thread jo JVM ko exit hone se **nahi rokta**. Saare user threads khatam hote hi JVM band ho jaati hai aur daemon beech mein hi ruk jaata hai. `setDaemon(true)` ko `start()` se **pehle** call karna padta hai. Example: garbage collector. Virtual threads hamesha daemon hote hain.",
          "A background thread that does **not stop** the JVM from exiting. When all user threads end, the JVM exits and the daemon is cut off in the middle. You must call `setDaemon(true)` **before** `start()`. Example: the garbage collector. Virtual threads are always daemon."),
        bad: [L("File save ya payment jaisa zaroori kaam daemon thread mein karna: adhoora reh sakta hai, `finally` bhi guarantee nahi.", "Doing important work such as saving a file or a payment in a daemon thread: it may stay half done, and even `finally` is not guaranteed.")],
        say: L("'Daemon background helper hai, JVM uska wait nahi karti. Zaroori kaam usme nahi daalna chahiye.'", "'A daemon is a background helper that the JVM does not wait for. Important work should not go in it.'") }),
      Y("What happens to an uncaught exception in a thread?", {
        a: L("Sirf **wahi thread** terminate hota hai, baaki chalte rehte hain. Exception `UncaughtExceptionHandler` ko jaati hai (default: console pe stack trace). `start()` ke aas-paas ka try-catch use **nahi** pakad sakta, kyunki woh doosre stack pe hai.",
          "Only **that thread** terminates, the others continue. The exception goes to its `UncaughtExceptionHandler` (default: a stack trace on the console). A try-catch around `start()` **cannot** catch it, because it is on another stack."),
        run: j`Thread t = new Thread(() -> { throw new IllegalStateException("DB down"); }, "payment-1");
t.setUncaughtExceptionHandler((th, ex) ->
    System.out.println("handler: " + th.getName() + " died: " + ex.getMessage()));
try {
    t.start();
    t.join();
} catch (IllegalStateException e) {
    System.out.println("never printed");
}
System.out.println("main continues");`,
        rt: "UncaughtExceptionHandler",
        say: L("'Thread mar jaata hai aur exception uske UncaughtExceptionHandler ko jaati hai; main thread pe asar nahi. Pool mein submit kiya ho to exception Future ke andar rehti hai.'", "'The thread dies and the exception goes to its UncaughtExceptionHandler; the main thread is not affected. With submit on a pool, the exception stays inside the Future.'") }),
    ],
  },
  // ------------------------------------------------------------ s2
  {
    title: "Race conditions, volatile and the Java Memory Model",
    blocks: [
      { t: "p", x: L("Concurrency ki teen problems hain. Koi bhi bug in teeno mein se ek hoga: pehle problem ka naam lo, phir fix bolo.", "Concurrency has three problems. Any bug is one of these three: name the problem first, then give the fix.") },
      { t: "table", rows: [
        ["Problem", "What goes wrong", "Fix"],
        ["Atomicity", "Steps of two threads mix, so updates are lost", "synchronized, Lock, atomic classes"],
        ["Visibility", "One thread does not see another thread's change", "volatile, synchronized, Lock"],
        ["Ordering", "Compiler or CPU reorders instructions", "volatile, synchronized, Lock"],
      ] },
    ],
    topics: [
      M("What is a race condition? Show an example.", { star: true, fig: D.race,
        a: L("Jab result threads ki **timing** pe depend kare. Teen cheezein ek saath chahiye: (1) shared data, (2) kam se kam ek thread **write** kare, (3) koi coordination na ho. Ek bhi hata do to problem khatam: isliye local variables aur immutable objects safe hain.",
          "When the result depends on the **timing** of threads. It needs three things together: (1) shared data, (2) at least one thread that **writes**, (3) no coordination. Remove any one and the problem is gone: that is why local variables and immutable objects are safe."),
        note: L("Normal race har run mein alag output deta hai. Neeche `CyclicBarrier` se zabardasti woh bura timing banaya hai, taaki lost update har baar dikhe.", "A normal race prints something different each run. Below, a `CyclicBarrier` forces the bad timing, so you see the lost update every time."),
        run: j`import java.util.concurrent.*;

class Counter { int count = 5; }

Counter c = new Counter();
CyclicBarrier bothHaveRead = new CyclicBarrier(2);
Runnable increment = () -> {
    try {
        int old = c.count;             // 1. READ
        bothHaveRead.await();          //    the other thread reads now too
        c.count = old + 1;             // 2. ADD  3. WRITE
    } catch (Exception e) { }
};
Thread t1 = new Thread(increment), t2 = new Thread(increment);
t1.start(); t2.start(); t1.join(); t2.join();
System.out.println("expected 7, got " + c.count);`,
        rt: "A lost update, every time",
        table: [
          ["Term", "Meaning"],
          ["Critical section", "Code that touches shared data; only one thread at a time should run it"],
          ["Atomic operation", "Happens completely or not at all"],
          ["Check-then-act", "if (x == null) x = new X(): another thread can act in between"],
          ["Read-modify-write", "count++, balance = balance + amount"],
        ],
        say: L("'Race condition matlab output threads ki timing pe depend karta hai. count++ read, add, write hai; do threads same value read kar lein to ek update lost. Fix: synchronized ya AtomicInteger.'",
          "'A race condition means the output depends on the timing of threads. count++ is read, add, write; if two threads read the same value, one update is lost. Fix: synchronized or AtomicInteger.'") }),
      M("What does volatile do? What does it not do?", { star: true,
        a: L("`volatile` do cheezein deta hai: **visibility** (har read latest write dekhta hai) aur **ordering** (uske aas-paas harmful reordering nahi). **Atomicity nahi deta**: `volatile int count; count++` ab bhi race condition hai.",
          "`volatile` gives two things: **visibility** (every read sees the latest write) and **ordering** (no harmful reordering around it). It does **not give atomicity**: `volatile int count; count++` is still a race condition."),
        run: j`class Server {
    volatile boolean running = true;       // without volatile the worker may never stop
    void run() {
        while (running) Thread.yield();
        System.out.println("worker saw running = false");
    }
}

Server s = new Server();
Thread worker = new Thread(s::run);
worker.start();
Thread.sleep(100);
s.running = false;
worker.join();
System.out.println("stopped");`,
        rt: "volatile stop flag",
        table: [
          ["Use volatile for", "Do not use volatile for"],
          ["A stop / ready flag (one writer, many readers)", "Counters (count++)"],
          ["Publishing a fully built object", "Check-then-act logic"],
          ["Double-checked locking", "Two variables that must change together"],
        ],
        say: L("'volatile visibility aur ordering deta hai, atomicity nahi. Flag ke liye perfect hai, counter ke liye AtomicInteger.'", "'volatile gives visibility and ordering, not atomicity. It is perfect for a flag; for a counter use AtomicInteger.'") }),
      M("volatile vs synchronized?", { star: true,
        table: [
          ["Point", "volatile", "synchronized"],
          ["Applies to", "One field", "A block or method"],
          ["Visibility and ordering", "Yes", "Yes"],
          ["Atomicity", "Only a single read or write", "The whole block"],
          ["Can threads block?", "No", "Yes"],
        ],
        say: L("'volatile ek variable ki visibility ke liye, bina lock. synchronized poore block ko atomic banata hai, par threads block ho sakte hain.'", "'volatile is for the visibility of one variable, without a lock. synchronized makes a whole block atomic, but threads may block.'") }),
      M("What is the Java Memory Model? What is happens-before?", { star: true, fig: D.happensBefore,
        a: L("**JMM** woh rules hain jo batate hain ki ek thread ka write doosre thread ko **kab dikhega**. Iska core idea **happens-before** hai: A happens-before B, to B ko A ke saare effects dikhenge. Yeh rule na bane to koi guarantee nahi, kyunki registers, CPU caches aur JIT ki wajah se purani value dikh sakti hai.",
          "The **JMM** is the set of rules that say **when** a write by one thread is visible to another. Its core idea is **happens-before**: if A happens-before B, B sees all effects of A. Without that relation there is no guarantee, because registers, CPU caches and the JIT can make a thread see an old value."),
        table: [
          ["Rule", "Meaning"],
          ["Program order", "Inside one thread, each action happens-before the next"],
          ["Monitor lock", "Unlock happens-before every later lock of the same lock"],
          ["Volatile", "A write happens-before every later read of that variable"],
          ["Thread start", "t.start() happens-before everything inside t"],
          ["Thread join", "Everything inside t happens-before join() returns"],
          ["Transitivity", "A before B and B before C means A before C"],
        ],
        say: L("'JMM define karta hai ki ek thread ka write doosre ko kab visible hoga, happens-before ke through. Unlock-lock, volatile write-read, start aur join yeh relation banate hain.'",
          "'The JMM defines when one thread's write becomes visible to another, through happens-before. Unlock-lock, volatile write-read, start and join create that relation.'") }),
      M("Is i++ atomic? Is reading a long atomic?", {
        pts: [
          L("`i++` **kabhi atomic nahi** (read, add, write), `volatile` ke saath bhi nahi.", "`i++` is **never atomic** (read, add, write), not even with `volatile`."),
          L("`int`, `boolean` aur references ka single read / write atomic hai.", "A single read / write of an `int`, `boolean` or reference is atomic."),
          L("Plain `long` / `double` ka read / write spec ke hisaab se do 32-bit hisson mein ho sakta hai. `volatile` ya `AtomicLong` lagao to atomic.", "By the spec, a plain `long` / `double` read / write may happen in two 32-bit halves. With `volatile` or `AtomicLong` it is atomic."),
        ],
        say: L("'i++ teen steps hai, atomic nahi. Non-volatile long aur double ka read-write bhi spec mein atomic guaranteed nahi hai.'", "'i++ is three steps, not atomic. The spec also does not guarantee atomic reads and writes for a non-volatile long or double.'") }),
    ],
  },
  // ------------------------------------------------------------ s3
  {
    title: "The synchronized keyword",
    topics: [
      S("What does synchronized do?", { star: true,
        a: [
          L("Har Java object ke paas ek built-in lock hota hai (**monitor**). `synchronized` us lock ko leta hai: **ek time pe ek hi thread** andar. Lock block khatam hote hi **apne aap** chhoot jaata hai, exception aaye tab bhi. Example: ek chaabi wala bathroom.",
            "Every Java object has a built-in lock (a **monitor**). `synchronized` takes that lock: **only one thread at a time** inside. The lock is released **automatically** when the block ends, even on an exception. Example: a bathroom with one key."),
          L("Yeh teeno problems solve karta hai: atomicity, visibility aur ordering. **Rule:** shared variable ka har read aur har write **same lock** se guard karo, isliye `get()` bhi synchronized hai.",
            "It solves all three problems: atomicity, visibility and ordering. **Rule:** guard every read and every write of a shared variable with the **same lock**; that is why `get()` is synchronized too."),
        ],
        run: j`class Counter {
    private int count = 0;
    synchronized void inc() { count++; }        // locks 'this'
    synchronized int get() { return count; }    // reads need the same lock
}

Counter c = new Counter();
Runnable job = () -> { for (int i = 0; i < 10_000; i++) c.inc(); };
Thread t1 = new Thread(job), t2 = new Thread(job);
t1.start(); t2.start(); t1.join(); t2.join();
System.out.println("count = " + c.get());      // always 20000`,
        rt: "Safe counter",
        say: L("'synchronized object ka monitor lock leta hai, ek time pe ek thread. Mutual exclusion ke saath visibility bhi deta hai: unlock se pehle ke changes agle lock lene wale ko dikhte hain.'",
          "'synchronized takes the object's monitor lock, one thread at a time. Along with mutual exclusion it gives visibility: changes made before the unlock are seen by the next thread that takes the lock.'") }),
      S("Synchronized method vs synchronized block?", { star: true,
        a: L("Method poore method ko `this` pe lock karta hai (static ho to class pe). Block sirf zaroori hissa lock karta hai aur **lock object aap chunte ho**. Slow kaam lock ke bahar rakho.",
          "A method locks the whole method on `this` (on the class if static). A block locks only the part that needs it, and **you choose the lock object**. Keep slow work outside the lock."),
        code: j`class OrderService {
    private int totalOrders = 0;
    private final Object lock = new Object();    // private final lock object

    void placeOrder(String item) {
        String receipt = generateReceipt(item);  // slow, no shared data: outside the lock
        synchronized (lock) {
            totalOrders++;                       // only this needs the lock
        }
    }
}`,
        ct: "Small critical section, private lock",
        why: L("Private lock object isliye: `this` pe bahar ka koi bhi code `synchronized (yourObject)` likh ke aapka lock hold kar sakta hai.", "Why a private lock object: any outside code can write `synchronized (yourObject)` and hold your lock if you lock on `this`."),
        say: L("'Block prefer karta hoon: critical section chhota rehta hai aur private final lock object bahar se koi chhoo nahi sakta.'", "'I prefer a block: the critical section stays small, and nobody outside can touch a private final lock object.'") }),
      S("Object lock vs class lock?", { star: true,
        table: [
          ["Point", "Object lock", "Class lock"],
          ["Taken by", "synchronized method, synchronized(this)", "static synchronized, synchronized(X.class)"],
          ["How many", "One per object", "One per class"],
          ["Protects", "Instance fields", "Static fields"],
        ],
        a: L("Dono **alag locks** hain, isliye ek doosre ko block nahi karte: ek thread `static synchronized` method mein aur doosra instance `synchronized` method mein **ek saath** ho sakte hain.",
          "They are **different locks**, so they do not block each other: one thread can be in a `static synchronized` method while another is in an instance `synchronized` method **at the same time**."),
        bad: [L("Static field ko instance lock se protect karna: do objects = do locks, race condition wapas.", "Protecting a static field with an instance lock: two objects = two locks, and the race condition is back.")],
        say: L("'Object lock har instance ka apna, class lock Class object ka. Independent hain. Static data ke liye class lock chahiye.'", "'Each instance has its own object lock, the class lock belongs to the Class object. They are independent. Static data needs the class lock.'") }),
      S("What is reentrancy?", {
        a: L("Jis thread ke paas lock hai woh **wahi lock dobara** le sakta hai bina atke. Java ek **hold count** rakhta hai; count 0 hone pe hi lock chhoot-ta hai. Yeh na hota to ek synchronized method se doosra call karte hi thread khud se deadlock ho jaata.",
          "A thread that holds a lock can take **the same lock again** without getting stuck. Java keeps a **hold count**, and the lock is released only when it reaches 0. Without this, calling one synchronized method from another would deadlock the thread with itself."),
        run: j`import java.util.concurrent.locks.*;

ReentrantLock lock = new ReentrantLock();
lock.lock();
System.out.println("hold count = " + lock.getHoldCount());
lock.lock();                              // same thread again: no waiting
System.out.println("hold count = " + lock.getHoldCount());
lock.unlock();
System.out.println("still locked? " + lock.isLocked());
lock.unlock();
System.out.println("still locked? " + lock.isLocked());`,
        rt: "Hold count",
        say: L("'Same thread same lock dobara le sakta hai; hold count zero hone pe release hota hai. synchronized aur ReentrantLock dono reentrant hain.'", "'The same thread can take the same lock again; it is released when the hold count is zero. synchronized and ReentrantLock are both reentrant.'") }),
      S("Which objects should you not lock on? What are the limits of synchronized?", {
        pts: [
          L("**String literal ya Integer pe mat karo:** yeh poori JVM mein shared hote hain, unrelated code wahi lock le sakta hai.", "**Do not lock on a String literal or an Integer:** they are shared across the JVM, so unrelated code may take the same lock."),
          L("Lock field ko `final` rakho: reassign hua to do threads do alag locks pe honge.", "Keep the lock field `final`: if it is reassigned, two threads use two different locks."),
          L("Primitive pe nahi ho sakta; constructor `synchronized` nahi ho sakta.", "You cannot lock on a primitive, and a constructor cannot be `synchronized`."),
          L("**Limits:** wait karta thread interrupt nahi hota, timeout nahi, try-lock nahi, fairness nahi. Yeh chahiye to `ReentrantLock`.", "**Limits:** a waiting thread cannot be interrupted, and there is no timeout, no try-lock and no fairness. If you need those, use `ReentrantLock`."),
        ],
        say: L("'private final Object lock use karta hoon. String literals aur boxed values JVM mein shared hote hain, isliye unpe lock risky hai.'", "'I use a private final Object as the lock. String literals and boxed values are shared in the JVM, so locking on them is risky.'") }),
      S("How does the JVM implement synchronized internally?", {
        pts: [
          L("Object header ke **mark word** mein lock ka state hota hai.", "The **mark word** in the object header records the lock state."),
          L("**Lightweight lock:** competition na ho to sirf ek sasta CAS, OS call nahi.", "**Lightweight lock:** with no competition it is only a cheap CAS, no OS call."),
          L("**Heavyweight (inflated) lock:** threads compete karein to full monitor banta hai aur waiting threads park hote hain. Park karne se pehle JVM thoda **spin** karti hai.", "**Heavyweight (inflated) lock:** when threads compete, it becomes a full monitor and waiting threads are parked. Before parking, the JVM **spins** briefly."),
          L("**Biased locking** Java 15 se default off hua aur baad mein hata diya gaya: purane blogs mein milega.", "**Biased locking** was turned off by default in Java 15 and later removed: you will still find it in old blogs."),
          L("JIT **lock elision** (jo object thread se bahar nahi jaata uska lock hata do) aur **lock coarsening** (chhote locks ko jod do) bhi karta hai.", "The JIT also does **lock elision** (remove the lock of an object that never leaves its thread) and **lock coarsening** (merge small locks)."),
        ],
        say: L("'Uncontended case mein header pe CAS wala lightweight lock, contention mein inflate hoke monitor. Isliye modern Java mein synchronized slow nahi hai.'", "'Without contention it is a lightweight lock with a CAS on the header; under contention it inflates to a monitor. So synchronized is not slow in modern Java.'") }),
    ],
  },
  // ------------------------------------------------------------ s4
  {
    title: "All types of locks in Java",
    blocks: [
      { t: "table", rows: [
        ["Lock", "Class / keyword", "Main idea"],
        ["Intrinsic (monitor)", "synchronized", "Built in, automatic unlock"],
        ["Reentrant", "ReentrantLock", "tryLock, timeout, interruptible, fairness"],
        ["Fair / unfair", "new ReentrantLock(true / false)", "Queue order vs higher throughput"],
        ["Read-write", "ReentrantReadWriteLock", "Many readers or one writer"],
        ["Stamped", "StampedLock", "Read-write + optimistic reading"],
        ["Counting", "Semaphore", "N threads at once"],
        ["Spin", "AtomicBoolean loop", "Keep trying instead of sleeping"],
        ["Striped", "ConcurrentHashMap idea", "Many small locks instead of one big lock"],
        ["Distributed", "Redis, ZooKeeper, DB", "A lock across many servers"],
      ] },
    ],
    topics: [
      K("synchronized vs ReentrantLock?", { star: true,
        table: [
          ["Feature", "synchronized", "ReentrantLock"],
          ["Unlock", "Automatic", "Manual, in finally"],
          ["Try without waiting", "No", "tryLock()"],
          ["Timeout", "No", "tryLock(time, unit)"],
          ["Interruptible wait", "No", "lockInterruptibly()"],
          ["Fairness", "Never fair", "Optional"],
          ["Wait conditions", "One per object", "Many Condition objects"],
        ],
        run: j`import java.util.concurrent.*;
import java.util.concurrent.locks.*;

ReentrantLock printer = new ReentrantLock();
printer.lock();                                   // main is using the printer
Thread t = new Thread(() -> {
    try {
        if (printer.tryLock(100, TimeUnit.MILLISECONDS)) {
            try { System.out.println("got the printer"); }
            finally { printer.unlock(); }
        } else {
            System.out.println("printer busy, doing something else");
        }
    } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
});
t.start();
t.join();
printer.unlock();
System.out.println("free now? " + printer.tryLock());`,
        rt: "tryLock with a timeout",
        bad: [L("`unlock()` ko `finally` mein na rakhna: exception aayi to lock hamesha ke liye atka.", "Not putting `unlock()` in `finally`: on an exception the lock stays held forever."),
          L("`lock()` ko `try` ke andar likhna: lock mila hi nahi to bhi `unlock()` chalega aur `IllegalMonitorStateException` aayega.", "Writing `lock()` inside the `try`: `unlock()` runs even if the lock was never taken, and throws `IllegalMonitorStateException`.")],
        say: L("'Default synchronized, kyunki simple hai aur unlock automatic. ReentrantLock tab jab tryLock, timeout, interruptible wait, fairness ya multiple conditions chahiye.'",
          "'synchronized by default, because it is simple and unlocks automatically. ReentrantLock when I need tryLock, a timeout, an interruptible wait, fairness or multiple conditions.'") }),
      K("What is a fair lock?", {
        a: L("Fair lock sabse **der se wait karne wale** thread ko pehle milta hai: `new ReentrantLock(true)`. Starvation nahi hoti, par throughput kam hota hai (zyada thread switching). Default **unfair** hai: naya aaya thread line tod sakta hai. `synchronized` kabhi fair nahi.",
          "A fair lock goes to the thread that has **waited the longest**: `new ReentrantLock(true)`. No starvation, but lower throughput (more thread switching). The default is **unfair**: a newly arrived thread can jump the queue. `synchronized` is never fair."),
        say: L("'Fair lock FIFO order deta hai aur starvation rokta hai, par slow hai. Sirf tab use karta hoon jab starvation real problem ho.'", "'A fair lock gives FIFO order and prevents starvation, but it is slower. I use it only when starvation is a real problem.'") }),
      K("What is a ReadWriteLock? Can you upgrade a read lock to a write lock?", { star: true,
        a: [
          L("Do locks: **read lock shared** (kai readers ek saath), **write lock exclusive** (ek writer, koi reader nahi). Use tab jab reads bahut zyada aur writes kam hon, jaise cache ya config.",
            "Two locks: the **read lock is shared** (many readers together), the **write lock is exclusive** (one writer, no readers). Use it when reads are many and writes are few, such as a cache or config."),
          L("**Downgrade allowed:** write lock pakde hue read lock lo, phir write chhodo. **Upgrade not allowed:** read lock pakde hue write lock maanga to thread khud se deadlock ho jaata hai.",
            "**Downgrading is allowed:** take the read lock while holding the write lock, then release the write lock. **Upgrading is not:** asking for the write lock while holding the read lock deadlocks the thread with itself."),
        ],
        run: j`import java.util.concurrent.locks.*;

class Cache {
    private final Map<String, String> map = new HashMap<>();
    private final ReentrantReadWriteLock rw = new ReentrantReadWriteLock();

    String get(String k) {
        rw.readLock().lock();                 // many readers together
        try { return map.get(k); } finally { rw.readLock().unlock(); }
    }
    void put(String k, String v) {
        rw.writeLock().lock();                // one writer, no readers
        try { map.put(k, v); } finally { rw.writeLock().unlock(); }
    }
}

Cache cache = new Cache();
cache.put("city", "Delhi");
System.out.println(cache.get("city"));

ReentrantReadWriteLock rw = new ReentrantReadWriteLock();
rw.readLock().lock();
System.out.println("upgrade read -> write: " + rw.writeLock().tryLock());    // lock() would hang here
rw.readLock().unlock();
rw.writeLock().lock();
System.out.println("downgrade write -> read: " + rw.readLock().tryLock());`,
        rt: "Read-write lock cache",
        say: L("'Read-heavy data ke liye ReadWriteLock: readers parallel, writer exclusive. Downgrade ho sakta hai, upgrade nahi, woh self-deadlock hai.'", "'For read-heavy data I use a ReadWriteLock: readers in parallel, writer exclusive. You can downgrade but not upgrade; upgrading is a self-deadlock.'") }),
      K("What is StampedLock?", {
        a: L("Java 8 ka lock jisme teen modes hain: write, read, aur **optimistic read**. Optimistic read koi lock nahi leta: stamp lo, values padho, `validate(stamp)` karo; beech mein write hua to normal read lock pe fall back. **Reentrant nahi hai** aur `Condition` support nahi.",
          "A Java 8 lock with three modes: write, read and **optimistic read**. An optimistic read takes no lock: get a stamp, read the values, call `validate(stamp)`; if a write happened in between, fall back to a normal read lock. It is **not reentrant** and has no `Condition` support."),
        run: j`import java.util.concurrent.locks.*;

class Point {
    private double x, y;
    private final StampedLock sl = new StampedLock();

    void move(double dx, double dy) {
        long stamp = sl.writeLock();
        try { x += dx; y += dy; } finally { sl.unlockWrite(stamp); }
    }
    double distance() {
        long stamp = sl.tryOptimisticRead();      // no lock, only a stamp
        double cx = x, cy = y;
        if (!sl.validate(stamp)) {                // did a writer come in between?
            stamp = sl.readLock();                // yes: use a real read lock
            try { cx = x; cy = y; } finally { sl.unlockRead(stamp); }
        }
        return Math.sqrt(cx * cx + cy * cy);
    }
}

Point p = new Point();
p.move(3, 4);
System.out.println("distance = " + p.distance());`,
        rt: "Optimistic read",
        say: L("'StampedLock optimistic reading deta hai: bina lock padho, phir validate karo. Read-heavy, performance-critical code ke liye; reentrant nahi hai.'", "'StampedLock gives optimistic reading: read without a lock, then validate. It is for read-heavy, performance-critical code, and it is not reentrant.'") }),
      K("What is a Semaphore? How is it different from a lock?", { star: true,
        a: L("Semaphore ke paas **N permits** hote hain: N threads ek saath andar. Example: 3 jagah wali parking. Lock se fark: iska **koi owner nahi** (koi bhi thread `release()` kar sakta hai) aur reentrant nahi. Use: DB connections ya external API calls limit karna.",
          "A semaphore has **N permits**: N threads inside at once. Example: a parking lot with 3 spaces. Unlike a lock it has **no owner** (any thread can call `release()`) and is not reentrant. Use: limit DB connections or calls to an external API."),
        run: j`import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

Semaphore parking = new Semaphore(3);
AtomicInteger inside = new AtomicInteger(), max = new AtomicInteger();
List<Thread> cars = new ArrayList<>();
for (int i = 1; i <= 8; i++) {
    Thread car = new Thread(() -> {
        try {
            parking.acquire();                             // waits if full
            try {
                max.accumulateAndGet(inside.incrementAndGet(), Math::max);
                Thread.sleep(50);
                inside.decrementAndGet();
            } finally { parking.release(); }
        } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    });
    cars.add(car);
    car.start();
}
for (Thread c : cars) c.join();
System.out.println("8 cars, most parked together = " + max.get());`,
        rt: "Parking lot with 3 spaces",
        say: L("'Semaphore N threads ko allow karta hai, lock ek ko. Main ise external API ki concurrency limit karne ke liye use karunga.'", "'A semaphore allows N threads, a lock allows one. I would use it to limit concurrency to an external API.'") }),
      K("Optimistic vs pessimistic locking?", { star: true,
        table: [
          ["Point", "Pessimistic", "Optimistic"],
          ["Assumption", "Conflicts will happen: lock first", "Conflicts are rare: check at the end"],
          ["Java", "synchronized, ReentrantLock", "CAS (AtomicInteger), StampedLock"],
          ["Database", "SELECT ... FOR UPDATE", "Version column, JPA @Version"],
          ["On conflict", "Others wait", "Fails, you retry"],
          ["Best for", "High contention", "Low contention"],
        ],
        code: j`-- optimistic: update only if nobody changed the row in between
UPDATE account SET balance = 1500, version = 6
WHERE id = 1 AND version = 5;
-- 0 rows updated? someone else changed it: read again and retry`,
        ct: "Optimistic locking in SQL",
        say: L("'Pessimistic pehle lock karta hai, optimistic end mein version check karke retry karta hai. Conflict rare ho to optimistic, JPA mein @Version.'", "'Pessimistic locks first, optimistic checks the version at the end and retries. When conflicts are rare I use optimistic, with @Version in JPA.'") }),
      K("What is a spin lock?", {
        a: L("Waiting thread sone ke bajay **loop mein check karta rehta hai**. Tabhi achha jab lock bahut thodi der ke liye ho aur kai cores hon; warna CPU waste. Khud rarely likhte hain, JVM `synchronized` mein pehle se thoda spin karti hai.",
          "The waiting thread **keeps checking in a loop** instead of sleeping. Good only when the lock is held very briefly and there are many cores; otherwise it wastes CPU. You rarely write one, the JVM already spins a little inside `synchronized`."),
        code: j`class SpinLock {
    private final AtomicBoolean locked = new AtomicBoolean(false);
    void lock() {
        while (!locked.compareAndSet(false, true)) Thread.onSpinWait();   // Java 9+
    }
    void unlock() { locked.set(false); }
}`,
        ct: "Spin lock with CAS",
        say: L("'Spin lock busy-wait karta hai, sleep-wakeup ka cost bachata hai, par lamba lock ho to CPU jalata hai.'", "'A spin lock busy-waits and saves the sleep-wakeup cost, but burns CPU if the lock is held for long.'") }),
      K("What is lock striping?", {
        a: L("Ek bade lock ki jagah **kai chhote locks**, har ek data ke ek hisse ke liye. Alag hisson pe kaam karne wale threads block nahi hote. Java 7 ke `ConcurrentHashMap` mein default 16 segments the; Java 8+ mein lock per bucket hai.",
          "**Many small locks** instead of one big lock, each guarding a part of the data. Threads working on different parts do not block each other. Java 7's `ConcurrentHashMap` had 16 segments by default; Java 8+ locks per bucket."),
        say: L("'Contention kam karne ke liye data ko parts mein baant ke har part ka alag lock.'", "'To reduce contention, split the data into parts and give each part its own lock.'") }),
      K("What is a distributed lock? When do you need one?", { star: true,
        a: L("`synchronized` sirf **ek JVM** ke andar kaam karta hai. App 3 servers pe chal rahi hai to server A ka lock server B ko nahi rokta. Tab lock aisi jagah rakho jo sab dekh sakein: Redis, ZooKeeper / etcd, ya DB row. Example: scheduled job sirf ek pod pe chale.",
          "`synchronized` works only **inside one JVM**. If the app runs on 3 servers, a lock on server A does not stop server B. Then keep the lock where everyone can see it: Redis, ZooKeeper / etcd, or a DB row. Example: a scheduled job that must run on only one pod."),
        code: j`SET lock:payout-job <unique-token> NX PX 30000
# NX: only if it does not exist    PX 30000: expires in 30 s, so a crashed server cannot hold it forever
# release: delete it only if the value is still your token (Lua script), or use Redisson`,
        ct: "Redis lock",
        bad: [L("Expiry na lagana: server crash hua to lock hamesha ke liye atka.", "No expiry: if the server crashes, the lock is stuck forever."),
          L("Token check kiye bina delete karna: aap kisi aur ka lock hata doge.", "Deleting without checking the token: you may remove someone else's lock.")],
        say: L("'Multiple instances ho to JVM lock kaafi nahi. Redis mein SET NX PX unique token ke saath, ya Redisson. Expiry zaroori hai, aur operation idempotent bhi rakhta hoon.'",
          "'With multiple instances a JVM lock is not enough. I use Redis SET NX PX with a unique token, or Redisson. An expiry is a must, and I also keep the operation idempotent.'") }),
    ],
  },
];
