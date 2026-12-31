// Part 21: Interview Q&A. Cards: Exception handling. Q(id): topic.question, as in questions.json.
import * as D from "./diagrams.mjs";
import { L, Q, F, j } from "./lang.mjs";

export const cards = [
  Q("5.1", {
    r: ["Checked vs unchecked", "Compiler forces you (outside world failed) vs RuntimeException (usually a bug)"],
    a: L("**Checked:** bahar ki duniya fail ho sakti hai (file, network, DB), isliye compiler bolta hai handle karo ya `throws` likho. **Unchecked:** `RuntimeException` aur uske bachche, aksar code ki galti, compiler kuch nahi bolta.",
      "**Checked:** the outside world can fail (file, network, DB), so the compiler says handle it or write `throws`. **Unchecked:** `RuntimeException` and its children, usually a mistake in the code; the compiler says nothing."),
    fig: D.exceptionTree,
    table: [
      ["Point", "Checked", "Unchecked"],
      ["Parent", "Exception (not RuntimeException)", "RuntimeException (and Error)"],
      ["Compiler check", "Yes: try-catch or throws", "No"],
      ["Examples", "IOException, SQLException, ClassNotFoundException", "NullPointerException, IllegalArgumentException"],
      ["Meaning", "The caller can recover", "A bug or a wrong input"],
      ["@Transactional rollback", "No, by default", "Yes"],
    ],
    run: j`static void readFile(String name) throws IOException {        // checked: must be declared
    throw new FileNotFoundException(name + " not found");
}
static int length(String s) { return s.length(); }            // unchecked: nothing to declare

try { readFile("data.csv"); }
catch (IOException e) { System.out.println("checked:   " + e.getMessage() + ", use a default file"); }

try { length(null); }
catch (NullPointerException e) { System.out.println("unchecked: NullPointerException, fix the code"); }

System.out.println(new IOException() instanceof Exception);
System.out.println((Object) new IOException() instanceof RuntimeException);`,
    rt: "Both kinds",
    after: F(
      ["**'Compile-time exception' naam sahi hai?** Nahi, dono runtime pe hi aate hain. Compile time pe sirf **check** hota hai.", "**Is the name 'compile-time exception' correct?** No, both happen at runtime. Only the **check** happens at compile time."],
      ["**Spring unchecked kyun pasand karta hai?** Har layer pe `throws` likhna nahi padta, aur rollback default milta hai. `SQLException` ko woh `DataAccessException` mein badal deta hai.", "**Why does Spring prefer unchecked?** You do not write `throws` in every layer, and rollback works by default. It turns `SQLException` into `DataAccessException`."],
    ),
    say: L("'Checked exceptions compiler check karta hai kyunki woh expected bahari failures hain, jaise IOException, jinse caller recover kar sakta hai. Unchecked RuntimeException ke subclasses hain, mostly programming errors. Business errors ke liye main custom unchecked exceptions use karta hoon.'",
      "'The compiler checks checked exceptions because they are expected outside failures, such as IOException, from which the caller can recover. Unchecked ones are subclasses of RuntimeException, mostly programming errors. For business errors I use custom unchecked exceptions.'") }),

  Q("5.2", {
    r: ["try / catch / finally, throw vs throws", "throw raises one now; throws declares what may come"],
    a: L("Error aane pe program ko crash hone ke bajay **control mein** rakhna. `try` = risky code, `catch` = plan B, `finally` = safai jo hamesha hoti hai.",
      "Keeping the program **under control** instead of letting it crash on an error. `try` = risky code, `catch` = plan B, `finally` = cleanup that always happens."),
    table: [
      ["Point", "throw", "throws"],
      ["What", "Raises an exception now", "Declares what the method may throw"],
      ["Where", "Inside the method", "In the method signature"],
      ["Followed by", "One exception object", "One or more classes"],
    ],
    run: j`static void withdraw(int balance, int amount) throws IOException {   // throws: a warning for the caller
    if (amount > balance) throw new IllegalStateException("low balance");  // throw: raise it now
    if (amount == 13) throw new IOException("bank server down");
    System.out.println("  paid " + amount);
}
for (int amount : new int[] {50, 500, 13}) {
    try {
        withdraw(100, amount);
    } catch (IllegalStateException | IllegalArgumentException e) {       // multi-catch
        System.out.println("  business error: " + e.getMessage());
    } catch (IOException e) {                                            // specific first, general last
        System.out.println("  technical error: " + e.getMessage());
    } finally {
        System.out.println("  finally for " + amount);
    }
}`,
    rt: "Three calls, three paths",
    after: F(
      ["**catch ka order?** Pehle child, phir parent. Ulta likha to compile error.", "**The order of catch blocks?** Child first, then parent. The other way is a compile error."],
      ["**try bina catch ke?** Haan, `finally` ke saath ya try-with-resources mein.", "**try without catch?** Yes, with `finally` or as try-with-resources."],
    ),
    bad: [L("Khaali catch block: error chhup jaata hai. Kam se kam log karo, ya cause ke saath aage bhejo: `throw new AppException(\"msg\", e)`.", "An empty catch block hides the error. At least log it, or pass it on with the cause: `throw new AppException(\"msg\", e)`.")],
    say: L("'Risky code try mein, specific handling catch mein, cleanup finally mein. throw se exception object phenkte hain, throws method signature mein batata hai ki kaunse exceptions aa sakte hain.'", "'Risky code goes in try, specific handling in catch, cleanup in finally. throw raises an exception object; throws in the method signature says which exceptions may come.'") }),

  Q("5.3", {
    r: ["Custom exception", "Extend RuntimeException for business errors; keep the cause and an error code"],
    a: L("`RuntimeException` (ya `Exception`) extend karo, message aur **cause** wale constructors do. Rule: caller **turant kuch alag kar sakta hai** to checked, warna unchecked. Spring apps mein lagbhag hamesha unchecked.",
      "Extend `RuntimeException` (or `Exception`) and give constructors with a message and a **cause**. The rule: checked if the caller **can really do something else**, otherwise unchecked. In Spring apps almost always unchecked."),
    run: j`class OrderException extends RuntimeException {
    private final String code;
    OrderException(String code, String message, Throwable cause) { super(message, cause); this.code = code; }
    String code() { return code; }
}
static void placeOrder(String qty) {
    try {
        Integer.parseInt(qty);
    } catch (NumberFormatException e) {
        throw new OrderException("INVALID_QTY", "Quantity '" + qty + "' is not a number", e);   // keep the cause
    }
}
try { placeOrder("two"); }
catch (OrderException e) {
    System.out.println(e.code() + ": " + e.getMessage());
    System.out.println("cause: " + e.getCause().getClass().getSimpleName());
}`,
    rt: "A business exception with a code and a cause",
    after: F(
      ["**Spring mein yeh client tak kaise pahunchta hai?** `@RestControllerAdvice` isse status + error code mein badalta hai (**Q8.1**).", "**How does it reach the client in Spring?** `@RestControllerAdvice` turns it into a status + error code (**Q8.1**)."],
      ["**Har error ke liye nayi class?** Nahi. Jise alag handle karna ho uske liye; baaki ke liye ek class + error code.", "**A new class for every error?** No. Only when you handle it differently; for the rest one class + an error code."],
    ),
    say: L("'RuntimeException extend karke message, cause aur error code rakhta hoon. Unchecked choose karta hoon taaki har layer mein throws na likhna pade aur transaction rollback ho. Checked tab jab caller genuinely recover kar sakta ho.'", "'I extend RuntimeException and keep a message, the cause and an error code. I choose unchecked so that no layer needs throws and the transaction rolls back. Checked only when the caller can really recover.'") }),

  Q("5.4", {
    r: ["Output: collections + exceptions", "return is evaluated before finally; removing in for-each fails"],
    a: L("Do rules yaad rakho: **`return` ki value finally se pehle tay ho jaati hai**, aur for-each ke andar `list.remove()` se `ConcurrentModificationException`. Pehle khud output likho.",
      "Two rules: **the `return` value is fixed before finally runs**, and `list.remove()` inside a for-each causes a `ConcurrentModificationException`. Write the output yourself first."),
    run: j`static int a() { int x = 1; try { return x; } finally { x = 2; } }
static List<Integer> b() { List<Integer> l = new ArrayList<>(); try { l.add(1); return l; } finally { l.add(2); } }
static int c() { try { throw new RuntimeException("lost"); } finally { return 3; } }

System.out.println("1. " + a());
System.out.println("2. " + b());
System.out.println("3. " + c());

List<String> names = new ArrayList<>(List.of("a", "b", "c", "d"));
try { for (String n : names) if (n.equals("a")) names.remove(n); }
catch (ConcurrentModificationException e) { System.out.println("4. CME, list is " + names); }

names.removeIf(n -> n.equals("b"));                                  // the fix
System.out.println("5. " + names);

try { List.of(1, 2).add(3); }
catch (UnsupportedOperationException e) { System.out.println("6. UnsupportedOperationException"); }

List<Integer> nums = new ArrayList<>(List.of(5, 6, 7));
nums.remove(1);                                                      // index 1, not the value 1
System.out.println("7. " + nums);`,
    rt: "7 predictions: write your answers, then Run",
    after: [{ t: "table", rows: [
      ["No.", "Output", "Why"],
      ["1", "1", "The value 1 was already copied for the return"],
      ["2", "[1, 2]", "The reference was copied; the list itself changes"],
      ["3", "3", "A return in finally swallows the exception"],
      ["4", "CME, [b, c, d]", "The list changed while the iterator was running"],
      ["5", "[c, d]", "removeIf is safe"],
      ["6", "UnsupportedOperationException", "List.of() is immutable"],
      ["7", "[5, 7]", "remove(int) = by index; use remove(Integer.valueOf(1)) for the value"],
    ] }],
    bad: [L("finally mein `return` likhna: asli exception hamesha ke liye gayab.", "Writing `return` in finally: the real exception is gone forever.")],
    say: L("'finally hamesha chalta hai par return ki primitive value pehle hi copy ho chuki hoti hai; object ho to uske andar ka change dikhta hai. finally mein return kabhi nahi, kyunki woh exception ko dabaa deta hai.'", "'finally always runs, but a primitive return value is copied before it; for an object, changes inside it are visible. Never return in finally, because it swallows the exception.'") }),

  Q("5.5", {
    r: ["When finally does not run", "System.exit, JVM crash or kill -9, infinite loop, daemon thread at exit"],
    a: L("finally sirf tab nahi chalta jab **JVM ya thread hi na bache**. Normal return, break ya exception mein hamesha chalta hai.", "finally is skipped only when **the JVM or the thread itself does not survive**. After a normal return, break or exception it always runs."),
    pts: [
      L("`System.exit()` try ke andar.", "`System.exit()` inside try."),
      L("JVM crash, `kill -9`, power cut, container ka OOM kill.", "A JVM crash, `kill -9`, a power cut, an OOM kill of the container."),
      L("try mein infinite loop ya deadlock: finally tak pahuncha hi nahi.", "An infinite loop or a deadlock in try: finally is never reached."),
      L("Daemon thread: saare normal threads khatam hue to JVM use beech mein band kar deta hai.", "A daemon thread: when all normal threads end, the JVM stops it in the middle."),
    ],
    run: j`static String f() {
    try { return "from try"; }
    finally { System.out.println("finally runs even with return"); }
}
System.out.println(f());
for (int i = 0; i < 2; i++) {
    try { if (i == 0) continue; System.out.println("i = " + i); }
    finally { System.out.println("finally " + i); }
}
// try { System.exit(0); } finally { ... }   <- this finally never runs`,
    rt: "return and continue do not skip finally",
    after: F(["**To production mein cleanup ka bharosa?** Zaroori kaam sirf finally pe mat chhodo: DB transaction khud rollback hota hai, lock pe TTL rakho.", "**So can you trust it for cleanup in production?** Do not rely only on finally for critical work: a DB transaction rolls back by itself, give locks a TTL."]),
    say: L("'finally tab nahi chalta jab JVM hi band ho jaaye: System.exit, crash, kill -9, ya try block kabhi khatam na ho. Isliye distributed lock jaisi cheezon pe TTL bhi rakhta hoon.'", "'finally does not run when the JVM itself stops: System.exit, a crash, kill -9, or when the try block never ends. That is why I also put a TTL on things like distributed locks.'") }),

  Q("5.6", {
    r: ["try-with-resources", "Closes AutoCloseable in reverse order; close() errors are suppressed"],
    a: L("`try ( ... )` ke bracket mein khola gaya resource block khatam hote hi **apne aap `close()`** ho jaata hai, exception aaye tab bhi. Shart: class `AutoCloseable` implement kare.",
      "A resource opened in the brackets of `try ( ... )` has its **`close()` called automatically** when the block ends, also after an exception. The condition: the class implements `AutoCloseable`."),
    run: j`class Conn implements AutoCloseable {
    private final String name;
    Conn(String name) { this.name = name; System.out.println("open " + name); }
    void query() { throw new IllegalStateException("query failed"); }
    @Override public void close() {                                  // no 'throws Exception': easier for the caller
        System.out.println("close " + name);
        if (name.equals("db")) throw new RuntimeException("close failed");
    }
}
try (Conn db = new Conn("db"); Conn file = new Conn("file")) {
    db.query();
} catch (IllegalStateException e) {
    System.out.println("caught: " + e.getMessage());                 // the first, real error
    System.out.println("suppressed: " + e.getSuppressed()[0].getMessage());
}`,
    rt: "Your own resource: order of closing and suppressed errors",
    after: F(
      ["**Close ka order?** Ulta: jo baad mein khula, woh pehle band. catch block se **pehle** close hota hai.", "**The closing order?** Reversed: opened last, closed first. It closes **before** the catch block runs."],
      ["**finally se behtar kyun?** finally mein `close()` ka exception asli exception ko kha jaata tha; yahan woh `getSuppressed()` mein milta hai.", "**Why better than finally?** In finally an exception from `close()` replaced the real one; here you find it in `getSuppressed()`."],
      ["**Closeable vs AutoCloseable?** `Closeable` IO ke liye hai: sirf `IOException`, aur do baar close karna safe hona chahiye.", "**Closeable vs AutoCloseable?** `Closeable` is for IO: only `IOException`, and closing twice must be safe."],
    ),
    say: L("'Try ke bracket mein declare kiye AutoCloseable resources block ke end pe reverse order mein close hote hain. try aur close dono fail hon to asli exception milta hai aur close wala suppressed hota hai. Apne resource ke liye AutoCloseable implement karke close likhta hoon.'", "'AutoCloseable resources declared in the try brackets are closed in reverse order at the end of the block. If both the body and close fail, you get the real exception and the one from close is suppressed. For my own resource I implement AutoCloseable and write close.'") }),
];
