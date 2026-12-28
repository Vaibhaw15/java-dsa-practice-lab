// Part 20 diagrams (multithreading).
import { svg, text, box, arrow, num, seq } from "../svg.mjs";
import { L } from "./lang.mjs";

const img = (s, cap) => ({ t: "img", svg: s, cap });
const frame = (x, y, w, h, cls = "dash") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" class="bx ${cls}"/>`;

export const memory = img(
  svg(920, 290,
    frame(20, 15, 880, 260),
    text(460, 40, "One Java process (JVM)", "h"),
    box(50, 60, 820, 70, ["HEAP (shared by all threads)", "objects, instance fields, static fields: race conditions happen here"], { cls: "bad" }),
    [0, 1, 2].map((i) => [
      box(50 + i * 280, 180, 260, 78, [["main", "Thread-0", "Thread-1"][i], "own stack: local variables, calls", "own program counter"], { cls: "good" }),
      arrow([[180 + i * 280, 180], [180 + i * 280, 132]], { both: true }),
    ]),
  ),
  L("Heap sab threads share karte hain, stack har thread ka apna hota hai: isliye local variables safe hain, shared objects nahi",
    "All threads share the heap, each thread has its own stack: so local variables are safe, shared objects are not")
);

export const lifecycle = img(
  svg(920, 330,
    box(20, 135, 120, 56, ["NEW", "object created"]),
    box(330, 125, 230, 76, ["RUNNABLE", "running, or ready and", "waiting for a CPU core"], { cls: "good" }),
    box(760, 135, 140, 56, ["TERMINATED", "run() finished"], { cls: "acc" }),
    arrow([[140, 163], [330, 163]], { label: "start()" }),
    arrow([[560, 163], [760, 163]], { label: "run() ends / exception" }),
    box(40, 255, 240, 60, ["BLOCKED", "wants a synchronized lock"], { cls: "bad" }),
    box(340, 255, 240, 60, ["WAITING", "wait(), join(), park()"], { cls: "teal" }),
    box(640, 255, 250, 60, ["TIMED_WAITING", "sleep(ms), wait(ms), join(ms)"], { cls: "teal" }),
    arrow([[350, 201], [200, 255]], { both: true }),
    arrow([[445, 201], [445, 255]], { both: true }),
    arrow([[540, 201], [720, 255]], { both: true }),
    text(460, 40, "6 states of Thread.State", "h"),
    text(460, 66, "Java has no separate RUNNING state: it is part of RUNNABLE"),
    text(460, 88, "Waiting for a ReentrantLock shows as WAITING, not BLOCKED"),
  ),
  L("Thread lifecycle: 6 states. BLOCKED sirf `synchronized` ke lock ke liye hota hai", "Thread lifecycle: 6 states. BLOCKED is only for a `synchronized` lock")
);

export const race = img(
  seq({
    title: "count++ from two threads: one update is lost",
    actors: ["Thread 1", ["count", "in memory = 5"], "Thread 2"],
    msgs: [
      { from: 0, to: 1, label: "READ 5" },
      { from: 2, to: 1, label: "READ 5 (before T1 writes)", cls: "bad" },
      { from: 0, to: 1, label: "ADD, then WRITE 6" },
      { from: 2, to: 1, label: "ADD, then WRITE 6", cls: "bad" },
      { note: "count = 6, but it should be 7", from: 0, to: 2, cls: "bad" },
    ],
  }),
  L("`count++` teen steps hai (read, add, write). Beech mein doosra thread ghusa to update lost", "`count++` is three steps (read, add, write). If another thread gets in between, an update is lost")
);

export const happensBefore = img(
  svg(920, 250,
    box(40, 40, 330, 180, [["Thread A", "h"], ["data = 42;", "m"], ["ready = true;   // volatile write", "m"], "everything written before", "the volatile write is published"], { cls: "acc" }),
    box(550, 40, 330, 180, [["Thread B", "h"], ["if (ready)     // volatile read", "m"], ["    print(data);   // 42", "m"], "sees ready = true, so it", "must also see data = 42"], { cls: "good" }),
    arrow([[370, 130], [550, 130]], { cls: "good", label: "happens-before" }),
  ),
  L("happens-before: volatile write se pehle ka sab kuch, us write ko read karne wale thread ko dikhega", "happens-before: everything before a volatile write is visible to the thread that reads that write")
);

export const monitor = img(
  svg(920, 280,
    box(20, 90, 210, 100, ["Entry set", "threads that want the lock", "state: BLOCKED"], { cls: "bad" }),
    box(350, 80, 220, 120, ["Owner (only 1 thread)", "inside synchronized (lock)"], { cls: "good" }),
    box(690, 90, 210, 100, ["Wait set", "threads that called wait()", "state: WAITING"], { cls: "teal" }),
    arrow([[230, 140], [350, 140]], { label: "gets lock" }),
    arrow([[570, 115], [690, 115]], { label: "wait()" }),
    text(630, 135, "releases lock"),
    arrow([[795, 190], [795, 245], [125, 245], [125, 190]], { cls: "acc" }),
    text(460, 235, "notify() / notifyAll(): woken threads must win the lock again", "t"),
    text(460, 40, "Monitor of one object", "h"),
  ),
  L("wait() lock chhod ke wait set mein jaata hai; notify ke baad thread seedha run nahi karta, lock dobara lena padta hai",
    "wait() releases the lock and joins the wait set; after a notify the thread does not run at once, it must get the lock again")
);

export const poolFlow = img(
  svg(920, 260,
    box(15, 95, 120, 60, ["New task", "execute()"], { cls: "acc" }),
    [["threads < core?", "create a core thread"], ["space in queue?", "put it in the queue"], ["threads < max?", "create an extra thread"]].map(([q, a], i) => [
      box(180 + i * 195, 95, 160, 60, [`${i + 1}. ${q}`]),
      arrow([[i ? 145 + i * 195 : 135, 125], [180 + i * 195, 125]], i ? { label: "no", cls: "bad" } : {}),
      arrow([[260 + i * 195, 155], [260 + i * 195, 195]], { cls: "good", label: "yes", lx: 280 + i * 195, ly: 180 }),
      box(180 + i * 195, 195, 160, 46, [[a, "s"]], { cls: "good" }),
    ]),
    arrow([[730, 125], [770, 125]], { cls: "bad", label: "no" }),
    box(770, 95, 135, 60, ["4. REJECT", "rejection policy"], { cls: "bad" }),
    text(460, 36, "ThreadPoolExecutor: core, then queue, then max, then reject", "h"),
    text(460, 62, "Extra threads (above core) are created only when the queue is full"),
  ),
  L("Interview ka favourite trap: max threads queue bharne ke baad bante hain, pehle nahi", "The favourite interview trap: threads up to max are created after the queue is full, not before")
);

export const virtual = img(
  svg(920, 250,
    text(460, 26, "Many virtual threads share a few carrier threads", "h"),
    Array.from({ length: 8 }, (_, i) => box(20 + i * 112, 45, 100, 44, [`VT-${i + 1}`, i === 2 || i === 5 ? "running" : "waiting I/O"], { cls: i === 2 || i === 5 ? "good" : "dash" })),
    box(180, 140, 220, 44, ["Carrier thread 1"], { cls: "acc" }),
    box(520, 140, 220, 44, ["Carrier thread 2"], { cls: "acc" }),
    arrow([[294, 89], [290, 140]], { cls: "good", label: "mounted", lx: 335, ly: 120 }),
    arrow([[630, 89], [630, 140]], { cls: "good", label: "mounted", lx: 675, ly: 120 }),
    text(460, 215, "Blocked on I/O: the JVM unmounts it, and the carrier runs another virtual thread", "t"),
    text(460, 236, "Carrier threads are platform (OS) threads, about one per CPU core"),
  ),
  L("Virtual thread wait kare to carrier free ho jaata hai: isliye lakhon blocking tasks sasti hain", "When a virtual thread waits, its carrier becomes free: so hundreds of thousands of blocking tasks are cheap")
);

export const cas = img(
  svg(920, 200,
    box(20, 70, 170, 60, ["1. Read", "current = 5"], { cls: "acc" }),
    box(250, 70, 170, 60, ["2. Compute", "next = 6"]),
    box(480, 70, 200, 60, ["3. CAS(5, 6)", "is it still 5?"], { cls: "teal" }),
    box(760, 70, 140, 60, ["Done", "value = 6"], { cls: "good" }),
    arrow([[190, 100], [250, 100]]), arrow([[420, 100], [480, 100]]),
    arrow([[680, 100], [760, 100]], { cls: "good", label: "yes" }),
    arrow([[580, 130], [580, 170], [105, 170], [105, 130]], { cls: "bad" }),
    text(342, 162, "no: another thread changed it, so retry", "bd"),
    text(460, 34, "Compare-and-swap loop: no lock, no blocking", "h"),
  ),
  L("CAS: value abhi bhi wahi hai to badlo, warna dobara try karo", "CAS: change the value only if it is still the same, otherwise try again")
);

export const chm = img(
  svg(920, 240,
    text(460, 28, "ConcurrentHashMap (Java 8+): lock per bucket", "h"),
    [0, 1, 2, 3, 4].map((i) => box(60 + i * 165, 50, 140, 40, [`bucket ${i}`], { cls: i === 1 || i === 3 ? "bad" : "" })),
    box(225, 115, 140, 36, ["K1 → K7"]), box(555, 115, 140, 36, ["K4"]), box(60, 115, 140, 36, ["K9"]),
    arrow([[295, 90], [295, 115]]), arrow([[625, 90], [625, 115]]), arrow([[130, 90], [130, 115]]),
    text(295, 180, "Thread A writes K1", "t"), text(295, 200, "locks only bucket 1"),
    text(625, 180, "Thread B writes K4", "t"), text(625, 200, "locks only bucket 3"),
    text(130, 180, "Thread C reads K9", "gd"), text(130, 200, "no lock"),
    text(790, 180, "bucket 4 is empty", "t"), text(790, 200, "first insert uses CAS"),
  ),
  L("Alag bucket pe likhne wale threads ek doosre ko block nahi karte; read bina lock ke", "Threads writing to different buckets do not block each other; reads take no lock")
);

export const deadlock = img(
  svg(920, 240,
    box(60, 90, 170, 60, ["Thread 1"], { cls: "acc" }),
    box(690, 90, 170, 60, ["Thread 2"], { cls: "acc" }),
    box(375, 25, 170, 50, ["Lock A"], { cls: "good" }),
    box(375, 170, 170, 50, ["Lock B"], { cls: "good" }),
    arrow([[180, 90], [375, 50]], { cls: "good", label: "holds", lx: 250, ly: 58 }),
    arrow([[690, 100], [545, 55]], { cls: "bad", label: "waits for", lx: 660, ly: 66 }),
    arrow([[740, 150], [545, 195]], { cls: "good", label: "holds", lx: 670, ly: 190 }),
    arrow([[230, 140], [375, 190]], { cls: "bad", label: "waits for", lx: 265, ly: 180 }),
    text(460, 126, "circular wait", "bd"),
  ),
  L("Deadlock = circular wait: dono ke haath mein ek lock, dono ko doosre wala chahiye", "Deadlock = circular wait: each holds one lock and needs the other one")
);

export const cfPipeline = img(
  svg(920, 230,
    box(20, 30, 190, 54, ["supplyAsync", "details (1000 ms)"], { cls: "acc" }),
    box(20, 95, 190, 54, ["supplyAsync", "reviews (1500 ms)"], { cls: "acc" }),
    box(20, 160, 190, 54, ["supplyAsync", "stock (800 ms)"], { cls: "acc" }),
    box(330, 62, 170, 54, ["thenCombine", "details + reviews"], { cls: "teal" }),
    box(560, 95, 160, 54, ["thenCombine", "+ stock"], { cls: "teal" }),
    box(780, 95, 125, 54, ["join()", "about 1500 ms"], { cls: "good" }),
    arrow([[210, 57], [330, 80]]), arrow([[210, 122], [330, 100]]),
    arrow([[500, 89], [560, 112]]), arrow([[210, 187], [600, 187], [600, 149]]),
    arrow([[720, 122], [780, 122]], { cls: "good" }),
    text(700, 45, "Total time = slowest call, not the sum (3300 ms)", "t"),
  ),
  L("Teen independent calls parallel: total time sabse slow call jitna", "Three independent calls in parallel: the total time is that of the slowest call")
);
