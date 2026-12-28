// Part 20: Multithreading. Sections 5-10 (wait/notify, executors, futures, virtual threads, atomics, collections).
import * as D from "./diagrams.mjs";
import { L, T, j } from "./lang.mjs";

const W = T("WAIT / NOTIFY"), E = T("EXECUTORS"), F = T("FUTURES"), V = T("VIRTUAL THREADS"), A = T("ATOMICS"), C = T("COLLECTIONS");

export const sections = [
  // ------------------------------------------------------------ s5
  {
    title: "wait(), notify() and producer-consumer",
    blocks: [D.monitor],
    topics: [
      W("How do wait(), notify() and notifyAll() work?", { star: true,
        pts: [
          L("`wait()`: lock **chhodta hai** aur so jaata hai jab tak koi signal na de.", "`wait()`: **releases** the lock and sleeps until it gets a signal."),
          L("`notify()`: us object pe wait karta **koi ek** thread jagata hai (kaunsa, aap nahi chun sakte).", "`notify()`: wakes **any one** thread waiting on that object (you cannot choose which)."),
          L("`notifyAll()`: us object ke **saare** waiting threads.", "`notifyAll()`: wakes **all** threads waiting on that object."),
        ],
        a: L("Ek thread ko doosre ke kaam ka intezaar karna ho to loop mein check karna (busy waiting) CPU waste karta hai. `wait()` / `notify()` bolta hai: so jao, kuch badle to jaga dunga.",
          "When a thread must wait for another one's work, checking in a loop (busy waiting) wastes CPU. `wait()` / `notify()` says: sleep, I will wake you when something changes."),
        code: j`synchronized (lock) {
    while (!condition) {      // while, never if
        lock.wait();          // releases the lock while waiting
    }
    // condition is true here, and we hold the lock
}`,
        ct: "The standard wait pattern (learn by heart)",
        say: L("'wait lock chhod ke wait set mein jaata hai, notify ek ko, notifyAll sabko jagata hai. Teeno ko synchronized ke andar, usi object pe call karna padta hai.'", "'wait releases the lock and joins the wait set, notify wakes one, notifyAll wakes all. All three must be called inside synchronized, on the same object.'") }),
      W("sleep() vs wait()?", { star: true,
        table: [
          ["Point", "sleep()", "wait()"],
          ["Class", "Thread (static)", "Object"],
          ["Releases the lock", "No", "Yes"],
          ["Needs synchronized", "No", "Yes"],
          ["Wakes up on", "Time over or interrupt", "notify, notifyAll, timeout or interrupt"],
          ["Used for", "A pause", "Waiting for a condition"],
        ],
        say: L("'Sabse bada fark: wait lock release karta hai, sleep nahi.'", "'The biggest difference: wait releases the lock, sleep does not.'") }),
      W("Why are wait() and notify() in Object, and why inside synchronized?", { star: true,
        pts: [
          L("**Object mein kyun:** lock object ka hota hai, thread ka nahi. Koi bhi object lock ban sakta hai, isliye yeh methods har object mein hain.", "**Why in Object:** the lock belongs to an object, not to a thread. Any object can be a lock, so every object has these methods."),
          L("**synchronized mein kyun:** `wait()` lock chhodta hai, to pehle lock hona chahiye. Nahi to `IllegalMonitorStateException`.", "**Why in synchronized:** `wait()` releases the lock, so you must have it first. Otherwise: `IllegalMonitorStateException`."),
          L("Isse **lost wake-up** bhi rukta hai: condition check aur `wait()` ke beech mein notify aa ke gum nahi ho sakta.", "It also prevents a **lost wake-up**: a notify cannot arrive and get lost between checking the condition and calling `wait()`."),
        ],
        say: L("'Kyunki woh object ke monitor pe kaam karte hain. Lock ke bina call karo to IllegalMonitorStateException, aur lost wake-up ka risk.'", "'Because they work on the object's monitor. Without the lock you get IllegalMonitorStateException and the risk of a lost wake-up.'") }),
      W("Why call wait() in a while loop and not an if?", { star: true,
        a: L("Do wajah: (1) jaagne ke baad lock milne tak **koi aur thread condition badal** chuka ho sakta hai; (2) **spurious wakeup**: Java bina notify ke bhi thread jaga sakti hai. `while` condition dobara check karta hai, `if` nahi.",
          "Two reasons: (1) by the time the woken thread gets the lock, **another thread may have changed the condition**; (2) **spurious wakeups**: Java may wake a thread with no notify. `while` checks the condition again, `if` does not."),
        say: L("'Jaagne ka matlab yeh nahi ki condition true hai. Spurious wakeup aur doosre threads ki wajah se dobara check zaroori hai.'", "'Waking up does not mean the condition is true. Because of spurious wakeups and other threads, it must be checked again.'") }),
      W("notify() vs notifyAll()?", {
        a: L("`notify()` ek random thread jagata hai. Producer aur consumer same object pe wait kar rahe hon to galat wala jaag sakta hai aur sab hamesha ke liye so sakte hain. **Default `notifyAll()`**; `notify()` tabhi jab saare waiters same cheez ka wait kar rahe hon aur koi ek kaafi ho.",
          "`notify()` wakes one random thread. If producers and consumers wait on the same object, the wrong one may wake up and everybody may sleep forever. **Use `notifyAll()` by default**; `notify()` only when all waiters wait for the same thing and any one of them is enough."),
        say: L("'notifyAll safe hai, notify mein galat thread jaagne ka risk hai. Precise signal chahiye to Lock ke saath alag Conditions.'", "'notifyAll is safe; with notify the wrong thread may wake up. For a precise signal I use separate Conditions with a Lock.'") }),
      W("Solve producer-consumer with wait() / notifyAll().", { star: true,
        a: L("Buffer full: producer wait kare. Buffer empty: consumer wait kare. Har change ke baad `notifyAll()`.", "Buffer full: the producer waits. Buffer empty: the consumer waits. After every change call `notifyAll()`."),
        run: j`class Kitchen {
    private final Queue<Integer> dishes = new LinkedList<>();
    private final int capacity = 3;

    synchronized void put(int d) throws InterruptedException {
        while (dishes.size() == capacity) wait();     // full: chef waits
        dishes.add(d);
        notifyAll();
    }
    synchronized int take() throws InterruptedException {
        while (dishes.isEmpty()) wait();              // empty: waiter waits
        int d = dishes.poll();
        notifyAll();
        return d;
    }
}

Kitchen k = new Kitchen();
Thread chef = new Thread(() -> {
    try { for (int i = 1; i <= 10; i++) k.put(i); } catch (InterruptedException e) { }
});
List<Integer> served = new ArrayList<>();
Thread waiter = new Thread(() -> {
    try { for (int i = 1; i <= 10; i++) served.add(k.take()); } catch (InterruptedException e) { }
});
chef.start(); waiter.start(); chef.join(); waiter.join();
System.out.println("served " + served);`,
        rt: "Producer-consumer: wait / notifyAll",
        say: L("'while loop mein wait, change ke baad notifyAll. Production mein main khud nahi likhunga, BlockingQueue use karunga.'", "'wait in a while loop, notifyAll after a change. In production I would not write this myself, I would use a BlockingQueue.'") }),
      W("What is a Condition? Producer-consumer with Lock and Condition.", {
        a: L("`Condition` ek `Lock` ke liye **alag waiting rooms** deta hai: `await()` = wait, `signal()` = notify, `signalAll()` = notifyAll. Producers `notFull` mein, consumers `notEmpty` mein wait karte hain, isliye `signal()` hamesha sahi thread ko jagata hai.",
          "A `Condition` gives a `Lock` **separate waiting rooms**: `await()` = wait, `signal()` = notify, `signalAll()` = notifyAll. Producers wait in `notFull` and consumers in `notEmpty`, so `signal()` always wakes the right kind of thread."),
        run: j`import java.util.concurrent.locks.*;

class BoundedBuffer<T> {
    private final Queue<T> q = new LinkedList<>();
    private final int cap;
    private final Lock lock = new ReentrantLock();
    private final Condition notFull = lock.newCondition(), notEmpty = lock.newCondition();
    BoundedBuffer(int cap) { this.cap = cap; }

    void put(T x) throws InterruptedException {
        lock.lock();
        try {
            while (q.size() == cap) notFull.await();
            q.add(x);
            notEmpty.signal();                 // wake one consumer
        } finally { lock.unlock(); }
    }
    T take() throws InterruptedException {
        lock.lock();
        try {
            while (q.isEmpty()) notEmpty.await();
            T x = q.poll();
            notFull.signal();                  // wake one producer
            return x;
        } finally { lock.unlock(); }
    }
}

BoundedBuffer<String> buf = new BoundedBuffer<>(2);
Thread producer = new Thread(() -> {
    try { for (int i = 1; i <= 5; i++) buf.put("item-" + i); } catch (InterruptedException e) { }
});
producer.start();
for (int i = 0; i < 5; i++) System.out.println("took " + buf.take());
producer.join();`,
        rt: "Bounded buffer: Lock + 2 Conditions",
        say: L("'Ek lock pe kai Conditions: notFull aur notEmpty. Isse signal exact sahi group ko jaata hai.'", "'Several Conditions on one lock: notFull and notEmpty. So the signal goes to exactly the right group.'") }),
      W("What is a BlockingQueue? Name some implementations.", { star: true,
        a: L("Queue jiska `put()` full hone pe aur `take()` empty hone pe **khud wait karta hai**. Real projects mein producer-consumer isi se banta hai. `ThreadPoolExecutor` bhi andar yahi use karta hai.",
          "A queue whose `put()` **waits by itself** when it is full, and `take()` when it is empty. In real projects producer-consumer is built with it. `ThreadPoolExecutor` also uses it inside."),
        table: [
          ["Methods", "If full / empty"],
          ["put() / take()", "Waits"],
          ["offer() / poll()", "Returns false / null at once"],
          ["offer(e, t, unit) / poll(t, unit)", "Waits up to the limit"],
          ["add() / remove()", "Throws an exception"],
        ],
        pts: [
          L("`ArrayBlockingQueue`: bounded, ek lock.", "`ArrayBlockingQueue`: bounded, one lock."),
          L("`LinkedBlockingQueue`: optionally bounded (limit na do to practically unbounded), put aur take ke alag locks.", "`LinkedBlockingQueue`: optionally bounded (practically unbounded if you give no limit), separate locks for put and take."),
          L("`PriorityBlockingQueue`: priority order. `DelayQueue`: delay ke baad hi milta hai.", "`PriorityBlockingQueue`: priority order. `DelayQueue`: elements are available only after a delay."),
          L("`SynchronousQueue`: capacity 0, seedha hand-off (cached pool yahi use karta hai).", "`SynchronousQueue`: capacity 0, a direct hand-off (the cached pool uses it)."),
        ],
        say: L("'BlockingQueue wait / notify ka kaam khud karti hai. Hamesha bounded rakhta hoon taaki backpressure mile aur memory na bhare.'", "'A BlockingQueue does the wait / notify work for you. I always keep it bounded, for backpressure and so memory does not fill up.'") }),
    ],
  },
  // ------------------------------------------------------------ s6
  {
    title: "Executors and thread pools",
    blocks: [D.poolFlow],
    topics: [
      E("What is a thread pool and why use it?", { star: true,
        a: L("Pehle se bane threads ka group jo queue se tasks utha ke chalata hai aur **reuse** hota hai. Example: call center ke 10 log, har call ke liye naya insaan hire nahi karte.",
          "A group of ready threads that take tasks from a queue and are **reused**. Example: 10 people in a call center; nobody is hired for each call."),
        pts: [
          L("Thread banana mehnga hai (stack memory + OS ka kaam): reuse se bachta hai.", "Creating a thread is expensive (stack memory + OS work): reuse saves that."),
          L("**Limit** lagti hai: 10,000 requests pe 10,000 threads nahi bante.", "It sets a **limit**: 10,000 requests do not create 10,000 threads."),
          L("Result (`Future`), error handling aur shutdown aasaan.", "Results (`Future`), error handling and shutdown become easy."),
        ],
        run: j`import java.util.concurrent.*;

ExecutorService pool = Executors.newFixedThreadPool(3);
Set<String> names = ConcurrentHashMap.newKeySet();
CountDownLatch allThreeBusy = new CountDownLatch(3);
for (int i = 1; i <= 10; i++) {
    pool.submit(() -> {
        names.add(Thread.currentThread().getName());
        allThreeBusy.countDown();
        allThreeBusy.await();              // so that all 3 threads get a task
        return null;
    });
}
pool.shutdown();                           // no new tasks, finish the submitted ones
pool.awaitTermination(5, TimeUnit.SECONDS);
System.out.println("10 tasks ran on " + names.size() + " threads: " + new TreeSet<>(names));`,
        rt: "10 tasks, 3 reused threads",
        say: L("'Thread pool threads reuse karta hai, concurrency limit karta hai aur lifecycle manage karta hai. Isliye har request pe new Thread() nahi banate.'", "'A thread pool reuses threads, limits concurrency and manages their lifecycle. That is why we do not create a new Thread() per request.'") }),
      E("What types of thread pools does Executors give?", { star: true,
        table: [
          ["Factory method", "What it creates", "Good for"],
          ["newFixedThreadPool(n)", "n threads, unbounded queue", "Steady load"],
          ["newCachedThreadPool()", "Threads as needed, no limit, idle 60 s removed", "Many short tasks"],
          ["newSingleThreadExecutor()", "One thread, tasks in order", "Sequential work"],
          ["newScheduledThreadPool(n)", "Runs after a delay or repeatedly", "Timers, periodic jobs"],
          ["newWorkStealingPool()", "A ForkJoinPool", "Many small CPU tasks"],
          ["newVirtualThreadPerTaskExecutor()", "A new virtual thread per task (Java 21)", "Blocking I/O tasks"],
        ],
        say: L("'Fixed, cached, single, scheduled, work-stealing, aur Java 21 mein virtual-thread-per-task. Production mein main ThreadPoolExecutor ko bounded queue ke saath khud banata hoon.'", "'Fixed, cached, single, scheduled, work-stealing, and in Java 21 virtual-thread-per-task. In production I build a ThreadPoolExecutor with a bounded queue myself.'") }),
      E("Explain the parameters of ThreadPoolExecutor. How is a new task handled?", { star: true,
        pts: [
          L("`corePoolSize`: hamesha rehne wale threads. `maximumPoolSize`: zyada se zyada.", "`corePoolSize`: threads that always stay. `maximumPoolSize`: the upper limit."),
          L("`keepAliveTime` + unit: extra threads itni der idle rahe to hata do.", "`keepAliveTime` + unit: remove extra threads that are idle for this long."),
          L("`workQueue`: tasks ki line (bounded rakho). `threadFactory`: threads ke naam. `handler`: sab full ho to kya karein.", "`workQueue`: the line of tasks (keep it bounded). `threadFactory`: names for the threads. `handler`: what to do when everything is full."),
        ],
        run: j`import java.util.concurrent.*;

ThreadPoolExecutor pool = new ThreadPoolExecutor(
    2,                                      // corePoolSize
    4,                                      // maximumPoolSize
    30, TimeUnit.SECONDS,                   // keepAliveTime of extra threads
    new ArrayBlockingQueue<>(2),            // bounded queue
    new ThreadPoolExecutor.AbortPolicy());  // when everything is full

CountDownLatch release = new CountDownLatch(1);
Runnable busy = () -> { try { release.await(); } catch (InterruptedException e) { } };
for (int i = 1; i <= 7; i++) {
    try {
        pool.execute(busy);
        System.out.println("task " + i + ": threads=" + pool.getPoolSize() + " queue=" + pool.getQueue().size());
    } catch (RejectedExecutionException e) {
        System.out.println("task " + i + ": REJECTED");
    }
}
release.countDown();
pool.shutdown();
pool.awaitTermination(5, TimeUnit.SECONDS);`,
        rt: "core, then queue, then max, then reject",
        say: L("'Pehle core threads, phir queue, queue full ho to max tak extra threads, phir rejection. Yaani extra threads queue bharne ke baad hi bante hain.'", "'First core threads, then the queue, then extra threads up to max when the queue is full, then rejection. So extra threads appear only after the queue is full.'") }),
      E("What are the rejection policies?", {
        table: [
          ["Policy", "What it does"],
          ["AbortPolicy (default)", "Throws RejectedExecutionException"],
          ["CallerRunsPolicy", "The submitting thread runs the task itself: slows down the producer"],
          ["DiscardPolicy", "Drops the task silently"],
          ["DiscardOldestPolicy", "Drops the oldest queued task and retries"],
        ],
        say: L("'Default Abort hai. CallerRuns achha hai kyunki natural backpressure deta hai: submit karne wala thread khud kaam karta hai to slow ho jaata hai.'", "'The default is Abort. CallerRuns is useful because it gives natural backpressure: the submitting thread does the work itself, so it slows down.'") }),
      E("Why can Executors.newFixedThreadPool be dangerous in production?", { star: true,
        a: L("Uski queue **unbounded** hai: tasks processing se tez aaye to queue badhti jaati hai aur `OutOfMemoryError`. `newCachedThreadPool` mein ulta: **threads ki limit nahi**. Fix: `ThreadPoolExecutor` + bounded queue + rejection policy.",
          "Its queue is **unbounded**: if tasks arrive faster than they are processed, the queue keeps growing until `OutOfMemoryError`. `newCachedThreadPool` has the opposite problem: **no limit on threads**. Fix: `ThreadPoolExecutor` + a bounded queue + a rejection policy."),
        say: L("'Unbounded queue OOM kar sakti hai. Isliye bounded queue, named threads aur CallerRunsPolicy ke saath ThreadPoolExecutor. Spring mein ThreadPoolTaskExecutor pe queueCapacity set karta hoon.'", "'An unbounded queue can cause an OOM. So I use a ThreadPoolExecutor with a bounded queue, named threads and CallerRunsPolicy. In Spring I set queueCapacity on ThreadPoolTaskExecutor.'") }),
      E("execute() vs submit()?", { star: true,
        a: L("`execute()` ek `Runnable` leta hai, kuch return nahi karta; exception thread ke uncaught-exception handler ko jaati hai. `submit()` `Future` deta hai, aur **exception uske andar chhup jaati hai** jab tak `get()` na karo.",
          "`execute()` takes a `Runnable` and returns nothing; an exception goes to the thread's uncaught-exception handler. `submit()` returns a `Future`, and **the exception hides inside it** until you call `get()`."),
        run: j`import java.util.concurrent.*;

ExecutorService pool = Executors.newSingleThreadExecutor();
Future<?> f = pool.submit(() -> { throw new IllegalStateException("payment failed"); });
Thread.sleep(100);
System.out.println("nothing printed so far: the exception is silent");
try {
    f.get();
} catch (ExecutionException e) {
    System.out.println("get() says: " + e.getCause());
}
pool.shutdown();`,
        rt: "The silent exception of submit()",
        say: L("'submit ke saath exception silent hoti hai. Isliye ya get call karta hoon, ya task ke andar try-catch aur log.'", "'With submit the exception is silent. So I either call get, or use try-catch and logging inside the task.'") }),
      E("shutdown() vs shutdownNow()? How do you shut down a pool properly?", {
        pts: [
          L("`shutdown()`: naye tasks band, submitted tasks poore karo.", "`shutdown()`: no new tasks, finish the submitted ones."),
          L("`shutdownNow()`: chal rahe tasks ko **interrupt**, jo shuru nahi hue unki list return.", "`shutdownNow()`: **interrupts** running tasks and returns the list of tasks that never started."),
          L("Pool threads daemon nahi hote: shutdown bhoole to program kabhi exit nahi karega. Java 19+ mein executor `AutoCloseable` hai, try-with-resources chalta hai.", "Pool threads are not daemon: if you forget to shut down, the program never exits. In Java 19+ an executor is `AutoCloseable`, so try-with-resources works."),
        ],
        code: j`pool.shutdown();
try {
    if (!pool.awaitTermination(60, TimeUnit.SECONDS)) pool.shutdownNow();
} catch (InterruptedException e) {
    pool.shutdownNow();
    Thread.currentThread().interrupt();
}`,
        ct: "Graceful shutdown",
        say: L("'shutdown, phir awaitTermination, time over ho to shutdownNow.'", "'shutdown, then awaitTermination, and shutdownNow if the time runs out.'") }),
      E("How do you choose the pool size?", { star: true,
        pts: [
          L("**CPU-bound** (calculation): lagbhag cores jitne, `Runtime.getRuntime().availableProcessors()`.", "**CPU-bound** (calculations): about the number of cores, `Runtime.getRuntime().availableProcessors()`."),
          L("**I/O-bound** (DB, HTTP): cores x (1 + wait time / compute time). Example: 8 cores, 90 ms wait, 10 ms compute: 8 x 10 = **80**.", "**I/O-bound** (DB, HTTP): cores x (1 + wait time / compute time). Example: 8 cores, 90 ms wait, 10 ms compute: 8 x 10 = **80**."),
          L("Yeh starting point hai. Load test karo, aur dekho ki DB connection pool usse chhota to nahi.", "This is a starting point. Load test it, and check that the DB connection pool is not smaller than that."),
        ],
        say: L("'CPU-bound ke liye cores, I/O-bound ke liye cores into 1 plus wait by compute. Phir measure karke adjust.'", "'Cores for CPU-bound; cores times 1 plus wait over compute for I/O-bound. Then measure and adjust.'") }),
      E("scheduleAtFixedRate vs scheduleWithFixedDelay?", {
        pts: [
          L("**Fixed rate:** har N seconds pe start. Task lamba chala to agla late hota hai, par overlap nahi hota.", "**Fixed rate:** starts every N seconds. If a run takes longer, the next one is late, but they never overlap."),
          L("**Fixed delay:** pichhla **khatam** hone ke N seconds baad.", "**Fixed delay:** N seconds after the previous run **ends**."),
          L("**Trap:** periodic task ne exception throw ki to aage ke saare runs **chupchaap cancel**. Andar try-catch lagao.", "**Trap:** if a periodic task throws an exception, all future runs are **silently cancelled**. Put a try-catch inside."),
        ],
        say: L("'Rate start se start ginta hai, delay end se start. Aur task ke andar exception zaroor pakadta hoon, warna schedule band ho jaata hai.'", "'Rate counts from start to start, delay from end to start. And I always catch exceptions inside the task, otherwise the schedule stops.'") }),
      E("What is ForkJoinPool and work stealing?", {
        a: L("Divide-and-conquer ke liye pool: bada task todo (`fork`), parallel solve karo, jodo (`join`). Har thread ki apni deque hoti hai; khaali thread busy thread se task **chura** leta hai. `RecursiveTask` value deta hai, `RecursiveAction` nahi. Parallel streams aur `CompletableFuture` default mein iska common pool use karte hain.",
          "A pool for divide-and-conquer: split a big task (`fork`), solve in parallel, combine (`join`). Each thread has its own deque; an idle thread **steals** tasks from a busy one. `RecursiveTask` returns a value, `RecursiveAction` does not. Parallel streams and `CompletableFuture` use its common pool by default."),
        run: j`import java.util.concurrent.*;

class SumTask extends RecursiveTask<Long> {
    final int[] a; final int from, to;
    SumTask(int[] a, int from, int to) { this.a = a; this.from = from; this.to = to; }

    protected Long compute() {
        if (to - from <= 1000) {                       // small enough: do it directly
            long s = 0;
            for (int i = from; i < to; i++) s += a[i];
            return s;
        }
        int mid = (from + to) / 2;
        SumTask left = new SumTask(a, from, mid), right = new SumTask(a, mid, to);
        left.fork();                                   // left half: another thread
        return right.compute() + left.join();          // right half: this thread
    }
}

int[] a = new int[100_000];
Arrays.fill(a, 1);
ForkJoinPool pool = new ForkJoinPool(4);
System.out.println("sum = " + pool.invoke(new SumTask(a, 0, a.length)));
pool.shutdown();`,
        rt: "Parallel sum with RecursiveTask",
        say: L("'Recursive CPU tasks ke liye. Idle threads busy threads ki deque se kaam churate hain, isliye saare cores busy rehte hain.'", "'For recursive CPU tasks. Idle threads steal work from the deques of busy threads, so all cores stay busy.'") }),
    ],
  },
  // ------------------------------------------------------------ s7
  {
    title: "Callable, Future and CompletableFuture",
    topics: [
      F("What is a Future? What are its limitations?", { star: true,
        a: L("`Future` async task ke result ka **token** hai (food court jaisa). `get()` result tak wait karta hai. Task fail hua to `ExecutionException`, asli error `getCause()` mein.",
          "A `Future` is a **token** for the result of an async task (like in a food court). `get()` waits for the result. If the task failed you get an `ExecutionException`, and the real error is in `getCause()`."),
        pts: [
          L("**Limitations:** `get()` block karta hai; steps chain nahi kar sakte; do futures combine karna mushkil; error recovery nahi. Isliye `CompletableFuture` aaya.", "**Limitations:** `get()` blocks; you cannot chain steps; combining two futures is hard; no error recovery. That is why `CompletableFuture` was added."),
          L("Hamesha **timeout** do: `get(3, TimeUnit.SECONDS)`. `cancel(true)` chal rahe task ko interrupt karta hai.", "Always give a **timeout**: `get(3, TimeUnit.SECONDS)`. `cancel(true)` interrupts a running task."),
          L("`invokeAll(tasks)`: sab khatam hone tak wait. `invokeAny(tasks)`: pehla successful result.", "`invokeAll(tasks)`: waits for all. `invokeAny(tasks)`: the first successful result."),
        ],
        run: j`import java.util.concurrent.*;

ExecutorService pool = Executors.newFixedThreadPool(2);
Future<Integer> ok = pool.submit(() -> 10 * 10);
System.out.println("result = " + ok.get());

Future<String> slow = pool.submit(() -> { Thread.sleep(5000); return "late"; });
try {
    slow.get(100, TimeUnit.MILLISECONDS);
} catch (TimeoutException e) {
    slow.cancel(true);                              // interrupt it
    System.out.println("timeout, cancelled = " + slow.isCancelled());
}

List<Callable<Integer>> tasks = List.of(() -> 1, () -> 2, () -> 3);
int sum = 0;
for (Future<Integer> f : pool.invokeAll(tasks)) sum += f.get();
System.out.println("invokeAll sum = " + sum);
pool.shutdown();`,
        rt: "Future: get, timeout, invokeAll",
        say: L("'Future async result ka handle hai, par get blocking hai aur chaining nahi hoti. Isliye pipelines ke liye CompletableFuture.'", "'A Future is a handle to an async result, but get blocks and there is no chaining. So for pipelines I use CompletableFuture.'") }),
      F("What is CompletableFuture? Explain its main methods.", { star: true, fig: D.cfPipeline,
        a: L("Aisa `Future` jise bina block kiye **chain** aur **combine** kar sakte ho, aur errors handle kar sakte ho.", "A `Future` that you can **chain** and **combine** without blocking, and that can handle errors."),
        table: [
          ["Method", "Input", "Output", "Like"],
          ["thenApply", "result", "new value", "map"],
          ["thenAccept", "result", "nothing", "forEach"],
          ["thenRun", "nothing", "nothing", "then do this"],
          ["thenCompose", "result", "another CompletableFuture, flattened", "flatMap"],
          ["thenCombine", "two results", "one combined value", "zip"],
          ["allOf / anyOf", "many futures", "wait for all / the first one", ""],
        ],
        run: j`import java.util.concurrent.*;

CompletableFuture.supplyAsync(() -> "rahul")
    .thenApply(String::toUpperCase)
    .thenApply(n -> "Welcome, " + n)
    .thenAccept(System.out::println)
    .join();

CompletableFuture<Double> price = CompletableFuture.supplyAsync(() -> 500.0);
CompletableFuture<Double> tax = CompletableFuture.supplyAsync(() -> 0.18);
System.out.println("total = " + price.thenCombine(tax, (p, t) -> p + p * t).join());

List<CompletableFuture<String>> fs = new ArrayList<>();
for (int id = 1; id <= 3; id++) {
    int n = id;
    fs.add(CompletableFuture.supplyAsync(() -> "user" + n));
}
CompletableFuture.allOf(fs.toArray(new CompletableFuture[0])).join();   // wait for all
System.out.println(fs.stream().map(CompletableFuture::join).collect(Collectors.toList()));`,
        rt: "Chain, combine, allOf",
        say: L("'supplyAsync se start, thenApply transform, thenCompose dependent async call, thenCombine do independent results, allOf sabka wait, exceptionally fallback.'", "'supplyAsync to start, thenApply to transform, thenCompose for a dependent async call, thenCombine for two independent results, allOf to wait for all, exceptionally for a fallback.'") }),
      F("thenApply vs thenCompose?", { star: true,
        a: L("Function normal value deta hai to `thenApply` (map). Function khud `CompletableFuture` deta hai to `thenCompose` (flatMap), warna nested `CompletableFuture<CompletableFuture<T>>` milega.",
          "If the function returns a normal value, use `thenApply` (map). If the function itself returns a `CompletableFuture`, use `thenCompose` (flatMap); otherwise you get a nested `CompletableFuture<CompletableFuture<T>>`."),
        code: j`CompletableFuture<User> getUser(int id) { ... }
CompletableFuture<List<Order>> getOrders(User u) { ... }

getUser(1).thenApply(u -> u.getName());        // CompletableFuture<String>
getUser(1).thenCompose(u -> getOrders(u));     // CompletableFuture<List<Order>>, flat`,
        ct: "map vs flatMap",
        say: L("'thenApply map hai, thenCompose flatMap. Agla step bhi async ho to thenCompose.'", "'thenApply is map, thenCompose is flatMap. If the next step is also async, thenCompose.'") }),
      F("How do you handle errors and timeouts in CompletableFuture?", { star: true,
        table: [
          ["Method", "Runs when", "Can change the result"],
          ["exceptionally(ex -> ...)", "Only on error", "Yes, a fallback value"],
          ["handle((res, ex) -> ...)", "Always", "Yes"],
          ["whenComplete((res, ex) -> ...)", "Always", "No, only observe (logging)"],
        ],
        a: L("Error aaye to beech ke `thenApply` skip ho jaate hain aur seedha handler chalta hai. Downstream stage mein exception `CompletionException` mein **wrap** hoti hai, asli `getCause()` mein. Timeout (Java 9+): `orTimeout` fail karta hai, `completeOnTimeout` default value deta hai.",
          "On an error the `thenApply` steps in between are skipped and the handler runs. In a downstream stage the exception is **wrapped** in a `CompletionException`, and the real one is in `getCause()`. Timeouts (Java 9+): `orTimeout` fails, `completeOnTimeout` gives a default value."),
        run: j`import java.util.concurrent.*;

int r = CompletableFuture.<Integer>supplyAsync(() -> { throw new RuntimeException("Server down"); })
    .thenApply(x -> x * 2)                              // skipped
    .exceptionally(ex -> {
        System.out.println(ex.getClass().getSimpleName() + ", cause: " + ex.getCause().getMessage());
        return 0;                                       // fallback
    })
    .join();
System.out.println("result = " + r);

String s = CompletableFuture.supplyAsync(() -> {
        try { Thread.sleep(1000); } catch (InterruptedException e) { }
        return "fresh price";
    })
    .completeOnTimeout("cached price", 100, TimeUnit.MILLISECONDS)
    .join();
System.out.println(s);`,
        rt: "Fallback and timeout",
        say: L("'exceptionally se fallback, handle se dono cases, whenComplete sirf logging. External calls pe orTimeout zaroor.'", "'exceptionally for a fallback, handle for both cases, whenComplete only for logging. And always orTimeout on external calls.'") }),
      F("get() vs join()? Which thread runs the next step?", {
        pts: [
          L("`get()` checked `ExecutionException` / `InterruptedException` deta hai; `join()` unchecked `CompletionException`, isliye lambda / stream mein aasaan.", "`get()` throws the checked `ExecutionException` / `InterruptedException`; `join()` throws the unchecked `CompletionException`, so it is easy in lambdas and streams."),
          L("`thenApply` us thread pe chalta hai jisne pichhla step complete kiya (ya caller pe, agar pehle hi complete tha). `thenApplyAsync` hamesha pool thread pe.", "`thenApply` runs on the thread that completed the previous step (or on the caller, if it was already complete). `thenApplyAsync` always runs on a pool thread."),
          L("**Blocking kaam ke liye apna executor do.** Default common pool chhota hai (lagbhag cores - 1) aur poori app share karti hai.", "**Pass your own executor for blocking work.** The default common pool is small (about cores - 1) and shared by the whole app."),
        ],
        code: j`CompletableFuture.supplyAsync(() -> callPaymentApi(), ioExecutor)   // your own pool
    .orTimeout(2, TimeUnit.SECONDS)
    .exceptionally(ex -> fallback());`,
        ct: "Own executor + timeout + fallback",
        say: L("'join unchecked exception deta hai. DB ya HTTP calls ke liye hamesha dedicated executor, warna common pool block ho jaata hai aur parallel streams bhi ruk jaate hain.'", "'join throws an unchecked exception. For DB or HTTP calls I always use a dedicated executor; otherwise the common pool gets blocked, and parallel streams stop too.'") }),
    ],
  },
  // ------------------------------------------------------------ s8
  {
    title: "Virtual threads (Java 21+)",
    blocks: [D.virtual,
      { t: "p", x: L("Site ka runner Java 17 hai, isliye yahan ka code copy karke apne Java 21 project mein chalao.", "The runner on this site is Java 17, so copy this code and run it in your own Java 21 project.") }],
    topics: [
      V("What are virtual threads? How are they different from platform threads?", { star: true,
        a: L("**JVM ke manage kiye halke threads** (OS ke nahi). Blocking I/O pe JVM virtual thread ko uske **carrier thread** se utaar deti hai (unmount) aur carrier doosra virtual thread chalata hai. Isliye simple blocking code likh ke bhi lakhon concurrent tasks sambhal sakte ho.",
          "**Light threads managed by the JVM** (not by the OS). On blocking I/O the JVM removes the virtual thread from its **carrier thread** (unmount), and the carrier runs another virtual thread. So even with simple blocking code you can handle hundreds of thousands of concurrent tasks."),
        table: [
          ["Point", "Platform thread", "Virtual thread"],
          ["Managed by", "Operating system", "JVM"],
          ["Memory", "About 1 MB stack reserved", "A few KB, grows as needed"],
          ["How many", "Thousands", "Millions"],
          ["Pool them?", "Yes", "No, one per task"],
          ["Best for", "CPU-heavy work", "Blocking I/O"],
          ["Daemon", "Optional", "Always"],
        ],
        code: j`Thread.startVirtualThread(() -> System.out.println("Hello"));

Thread vt = Thread.ofVirtual().name("vt-1").start(() -> System.out.println("Hi"));
vt.join();

try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
    for (int i = 0; i < 100_000; i++) {
        executor.submit(() -> { Thread.sleep(1000); return "done"; });
    }
}   // close() waits for all of them: a few seconds, not 100,000`,
        ct: "3 ways to create them (Java 21)",
        say: L("'Virtual threads JVM-managed hain, blocking pe carrier free ho jaata hai. I/O-bound services ke liye thread-per-request model scale ho jaata hai. Spring Boot 3.2+ mein spring.threads.virtual.enabled=true.'",
          "'Virtual threads are managed by the JVM and free their carrier when they block. For I/O-bound services the thread-per-request model scales. In Spring Boot 3.2+ it is spring.threads.virtual.enabled=true.'") }),
      V("Do virtual threads make CPU-heavy code faster? What should you watch out for?", { star: true,
        pts: [
          L("**Nahi.** CPU kaam cores se limited hai. Fayda sirf tab jab tasks zyada time **wait** karte hain.", "**No.** CPU work is limited by the cores. They help only when tasks spend most of their time **waiting**."),
          L("Threads saste hue, **safe nahi**: race conditions aur locks waise hi.", "Threads become cheap, **not safe**: race conditions and locks work the same."),
          L("**Pool mat karo.** DB jaisa limited resource bachane ke liye `Semaphore` use karo.", "**Do not pool them.** To protect a limited resource such as a DB, use a `Semaphore`."),
          L("**Pinning:** Java 21 se 23 mein `synchronized` ke andar block hone pe virtual thread carrier se chipka rehta hai. Java 24 ne yeh fix kiya. Java 21 pe lambi blocking calls ke liye `ReentrantLock`.", "**Pinning:** in Java 21 to 23 a virtual thread that blocks inside `synchronized` stays stuck to its carrier. Java 24 fixed this. On Java 21 use `ReentrantLock` around long blocking calls."),
          L("Millions of threads mein bade objects `ThreadLocal` mein mat rakho.", "Do not keep large objects in a `ThreadLocal` when you have millions of threads."),
        ],
        say: L("'Woh throughput badhate hain, single task ki speed nahi. Dhyan: pooling nahi, Semaphore se limit, aur Java 21 mein synchronized pinning.'", "'They raise throughput, not the speed of one task. Watch out for: no pooling, limit with a Semaphore, and synchronized pinning on Java 21.'") }),
    ],
  },
  // ------------------------------------------------------------ s9
  {
    title: "Atomic variables and CAS",
    blocks: [D.cas],
    topics: [
      A("What is CAS? How does AtomicInteger work without a lock?", { star: true,
        a: L("**Compare-and-swap** ek CPU instruction hai: 'value abhi bhi X hai to Y kar do, warna batao fail hua'. Ek hi atomic step. `AtomicInteger` ise **retry loop** mein use karta hai: koi thread block nahi hota, fail hua to dobara try.",
          "**Compare-and-swap** is a CPU instruction: 'if the value is still X, make it Y, otherwise tell me it failed'. It is one atomic step. `AtomicInteger` uses it in a **retry loop**: no thread blocks, and on failure it tries again."),
        run: j`import java.util.concurrent.atomic.*;

static int myIncrement(AtomicInteger v) {           // what incrementAndGet() does, roughly
    while (true) {
        int current = v.get();
        if (v.compareAndSet(current, current + 1)) return current + 1;
    }                                               // failed: someone changed it, retry
}

AtomicInteger n = new AtomicInteger();
Runnable job = () -> { for (int i = 0; i < 10_000; i++) myIncrement(n); };
Thread a = new Thread(job), b = new Thread(job);
a.start(); b.start(); a.join(); b.join();
System.out.println("n = " + n.get());

System.out.println(n.compareAndSet(5, 99) + " " + n.get());        // not 5: no change
System.out.println(n.updateAndGet(x -> x / 2));
System.out.println(n.accumulateAndGet(50, Math::max));`,
        rt: "Write your own incrementAndGet()",
        say: L("'CAS value tabhi badalta hai jab woh expected ke barabar ho, ek atomic CPU instruction mein. Atomic classes ise loop mein chalati hain: lock-free aur optimistic.'", "'CAS changes a value only if it equals the expected one, in one atomic CPU instruction. Atomic classes run it in a loop: lock-free and optimistic.'") }),
      A("Which atomic classes are there? When are atomics not enough?", {
        table: [
          ["Class", "Use for"],
          ["AtomicInteger, AtomicLong", "Counters, IDs"],
          ["AtomicBoolean", "Run-only-once flags"],
          ["AtomicReference<T>", "Swap an object reference"],
          ["AtomicIntegerArray", "Arrays with atomic elements"],
          ["AtomicStampedReference<T>", "Reference + version, solves ABA"],
          ["LongAdder", "Counters with very high contention"],
        ],
        note: L("Atomics **ek variable** ko bachate hain. Do variables saath badalne hon (account A se B mein paisa) to lock chahiye.", "Atomics protect **one variable**. If two variables must change together (money from account A to B), you need a lock."),
        code: j`AtomicBoolean started = new AtomicBoolean(false);
if (started.compareAndSet(false, true)) {
    init();          // only one thread ever gets here
}`,
        ct: "Run only once",
        say: L("'Single variable ke liye atomics, multiple variables ke invariant ke liye lock.'", "'Atomics for a single variable, a lock for an invariant over several variables.'") }),
      A("What is the ABA problem?", {
        a: L("CAS sirf dekhta hai 'value abhi bhi A hai?'. Beech mein kisi ne A → B → A kar diya to CAS ko **pata nahi chalta**. Lock-free stack / list mein yeh bug bana sakta hai. Fix: value ke saath version, `AtomicStampedReference`.",
          "CAS only asks 'is the value still A?'. If someone did A → B → A in between, CAS **cannot tell**. In a lock-free stack or list this can cause a bug. Fix: keep a version with the value, `AtomicStampedReference`."),
        run: j`import java.util.concurrent.atomic.*;

AtomicReference<String> plain = new AtomicReference<>("A");
String seen = plain.get();
plain.set("B"); plain.set("A");                              // another thread: A -> B -> A
System.out.println("plain CAS:   " + plain.compareAndSet(seen, "C") + "  (did not notice)");

AtomicStampedReference<String> ref = new AtomicStampedReference<>("A", 0);
int stamp = ref.getStamp();
ref.compareAndSet("A", "B", 0, 1); ref.compareAndSet("B", "A", 1, 2);
System.out.println("stamped CAS: " + ref.compareAndSet("A", "C", stamp, stamp + 1) + " (version is now " + ref.getStamp() + ")");`,
        rt: "ABA and the fix",
        say: L("'Value wapas A ho gayi to CAS sochta hai kuch nahi badla. AtomicStampedReference version check karke pakad leta hai.'", "'If the value is A again, CAS thinks nothing changed. AtomicStampedReference catches it by checking the version.'") }),
      A("AtomicLong vs LongAdder?", {
        a: L("`AtomicLong` ek hi value pe CAS karta hai: bahut threads hon to CAS baar-baar fail. `LongAdder` updates ko **kai cells** mein baant deta hai aur `sum()` pe jodta hai: writes tez, par `sum()` chalte updates ke beech exact snapshot nahi. Metrics ke liye `LongAdder`, unique IDs ke liye `AtomicLong`.",
          "`AtomicLong` does CAS on one value: with many threads the CAS keeps failing. `LongAdder` spreads updates over **several cells** and adds them up in `sum()`: writes are fast, but `sum()` is not an exact snapshot while updates are running. `LongAdder` for metrics, `AtomicLong` for unique IDs."),
        say: L("'High contention counter ke liye LongAdder, jab har increment ki exact value chahiye to AtomicLong.'", "'LongAdder for a high-contention counter; AtomicLong when I need the exact value after each increment.'") }),
    ],
  },
  // ------------------------------------------------------------ s10
  {
    title: "Concurrent collections",
    blocks: [D.chm],
    topics: [
      C("How does ConcurrentHashMap work internally?", { star: true,
        pts: [
          L("**Read:** koi lock nahi (node ki values `volatile` hain).", "**Read:** no lock (the node values are `volatile`)."),
          L("**Write, bucket khaali:** CAS se pehla node.", "**Write, empty bucket:** the first node goes in with a CAS."),
          L("**Write, bucket bhara:** sirf us bucket ke **pehle node** pe `synchronized`. Baaki buckets free.", "**Write, bucket in use:** `synchronized` only on the **first node** of that bucket. The other buckets stay free."),
          L("Bada bucket (8+ nodes, table size 64+) red-black tree ban jaata hai.", "A large bucket (8+ nodes, table size 64+) becomes a red-black tree."),
          L("**Java 7** mein segments the (default 16). Java 8 ne yeh hata diya.", "**Java 7** had segments (16 by default). Java 8 removed them."),
          L("Iterator **weakly consistent**: `ConcurrentModificationException` kabhi nahi.", "The iterator is **weakly consistent**: never a `ConcurrentModificationException`."),
        ],
        say: L("'Java 8 mein reads lock-free, khaali bucket pe CAS, warna sirf us bucket ke head node pe synchronized. Isliye alag keys ke writers aksar block nahi hote.'", "'In Java 8 reads are lock-free, an empty bucket uses CAS, otherwise it synchronizes only on the head node of that bucket. So writers of different keys rarely block each other.'") }),
      C("HashMap vs Hashtable vs synchronizedMap vs ConcurrentHashMap?", { star: true,
        table: [
          ["Point", "HashMap", "Hashtable", "synchronizedMap", "ConcurrentHashMap"],
          ["Thread-safe", "No", "Yes", "Yes", "Yes"],
          ["Locking", "None", "Whole map", "Whole map", "Per bucket / CAS"],
          ["null key / value", "Allowed", "No", "Depends on the inner map", "No"],
          ["Iterator", "Fail-fast", "Fail-fast", "Fail-fast, lock it yourself", "Weakly consistent"],
          ["Many threads", "Unsafe", "Slow", "Slow", "Fast"],
        ],
        say: L("'Hashtable aur synchronizedMap poora map lock karte hain, ConcurrentHashMap sirf bucket. Concurrent code mein default ConcurrentHashMap.'", "'Hashtable and synchronizedMap lock the whole map, ConcurrentHashMap only a bucket. In concurrent code my default is ConcurrentHashMap.'") }),
      C("Is map.get() followed by map.put() safe on a ConcurrentHashMap?", { star: true,
        a: L("**Nahi.** Dono calls alag-alag safe hain, par jodi **check-then-act race** hai: do threads same purani value padh sakte hain. Atomic methods use karo: `merge`, `compute`, `computeIfAbsent`, `putIfAbsent`.",
          "**No.** Each call is safe alone, but the pair is a **check-then-act race**: two threads can read the same old value. Use the atomic methods: `merge`, `compute`, `computeIfAbsent`, `putIfAbsent`."),
        run: j`import java.util.concurrent.*;

ConcurrentHashMap<String, Integer> hits = new ConcurrentHashMap<>();
Runnable job = () -> {
    for (int i = 0; i < 5000; i++) hits.merge("home", 1, Integer::sum);   // one atomic step
    // WRONG: Integer old = hits.get("home"); hits.put("home", old == null ? 1 : old + 1);
};
Thread a = new Thread(job), b = new Thread(job);
a.start(); b.start(); a.join(); b.join();
System.out.println(hits);

ConcurrentHashMap<String, List<String>> byCity = new ConcurrentHashMap<>();
byCity.computeIfAbsent("Delhi", k -> new CopyOnWriteArrayList<>()).add("Rahul");
byCity.computeIfAbsent("Delhi", k -> new CopyOnWriteArrayList<>()).add("Asha");
System.out.println(byCity);`,
        rt: "merge and computeIfAbsent",
        bad: [L("`compute` ke function mein slow kaam karna ya wahi map badalna: bucket lock mein hota hai.", "Doing slow work or changing the same map inside the `compute` function: it runs while the bucket is locked.")],
        say: L("'Thread-safe collection compound action ko safe nahi banati. Count ke liye merge, cache ke liye computeIfAbsent.'", "'A thread-safe collection does not make a compound action safe. merge for counting, computeIfAbsent for a cache.'") }),
      C("Why doesn't ConcurrentHashMap allow null?", {
        a: L("`get(key)` se `null` aaya to matlab key nahi hai, ya value null hai? `HashMap` mein `containsKey()` se check kar lete ho, par concurrent map mein dono calls ke beech jawab **badal** sakta hai. Isliye null ban hai.",
          "If `get(key)` returns `null`, is the key missing or is the value null? In a `HashMap` you can check with `containsKey()`, but in a concurrent map the answer can **change** between the two calls. So null is not allowed."),
        say: L("'Ambiguity ki wajah se: null matlab missing ya null value, concurrent map mein yeh safely check nahi ho sakta.'", "'Because of ambiguity: null could mean missing or a null value, and in a concurrent map you cannot check that safely.'") }),
      C("What is CopyOnWriteArrayList? Fail-fast vs weakly consistent iterators?", { star: true,
        a: L("Har write pe **poora array copy** hota hai, isliye reads aur iteration bina lock ke. Tab use karo jab reads bahut zyada, writes bahut kam hon (listeners). **Fail-fast** (`ArrayList`, `HashMap`) iteration ke beech change pe `ConcurrentModificationException` dete hain, single thread mein bhi. Concurrent collections nahi dete.",
          "Every write **copies the whole array**, so reads and iteration need no lock. Use it when reads are many and writes are very few (listeners). **Fail-fast** iterators (`ArrayList`, `HashMap`) throw `ConcurrentModificationException` on a change during iteration, even in a single thread. Concurrent collections do not."),
        run: j`import java.util.concurrent.*;

List<Integer> normal = new ArrayList<>(List.of(1, 2, 3));
try {
    for (Integer i : normal) if (i == 1) normal.remove(i);
} catch (ConcurrentModificationException e) {
    System.out.println("ArrayList: " + e.getClass().getSimpleName());
}

List<Integer> cow = new CopyOnWriteArrayList<>(List.of(1, 2, 3));
int seen = 0;
for (Integer i : cow) { cow.add(i * 10); seen++; }        // iterates over the old snapshot
System.out.println("CopyOnWriteArrayList: saw " + seen + ", now " + cow);`,
        rt: "Fail-fast vs snapshot",
        say: L("'CopyOnWriteArrayList snapshot pe iterate karti hai. Read-heavy listeners list ke liye best, write-heavy mein bahut mehngi.'", "'CopyOnWriteArrayList iterates over a snapshot. It is best for a read-heavy listener list and very expensive when writes are frequent.'") }),
    ],
  },
];
