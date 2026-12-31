// Part 21: Interview Q&A. Cards: Java 8+ features. Q(id): topic.question, as in questions.json.
import * as D from "./diagrams.mjs";
import { virtual } from "../part20/diagrams.mjs";
import { L, Q, F, j } from "./lang.mjs";

export const cards = [
      Q("4.10", {
        a: L("**Functional interface:** jisme exactly **ek abstract method** ho (default / static kitne bhi). **Lambda:** us ek method ka chhota code, bina naam aur bina class ke.",
          "**Functional interface:** one with exactly **one abstract method** (any number of default / static ones). **Lambda:** short code for that one method, without a name or a class."),
        fig: D.lambdaParts,
        table: [
          ["Interface", "Method", "Use"],
          ["Predicate<T>", "boolean test(T)", "filter"],
          ["Function<T, R>", "R apply(T)", "map"],
          ["Consumer<T>", "void accept(T)", "forEach"],
          ["Supplier<T>", "T get()", "orElseGet, lazy values"],
          ["UnaryOperator<T> / BinaryOperator<T>", "T apply(T) / T apply(T, T)", "replaceAll / reduce"],
          ["BiFunction<T, U, R>", "R apply(T, U)", "Map.compute"],
          ["Runnable, Callable, Comparator", "Older ones that also qualify", "Threads, sorting"],
        ],
        run: j`@FunctionalInterface interface Discount {
    double apply(double price);                                          // the only abstract method
    default Discount then(Discount next) { return p -> next.apply(apply(p)); }
}
Discount old = new Discount() {                                          // before Java 8
    public double apply(double price) { return price * 0.9; }
};
Discount tenPercent = price -> price * 0.9;                              // the same, as a lambda
System.out.println(old.apply(500) + " " + tenPercent.then(p -> p - 50).apply(500));

Predicate<String> empty = String::isEmpty;
Predicate<String> longWord = s -> s.length() > 4;
Function<String, Integer> len = String::length;
Supplier<List<String>> maker = ArrayList::new;

List<String> out = maker.get();
Stream.of("pen", "", "notebook", "table").filter(empty.negate().and(longWord)).forEach(out::add);
System.out.println(out + " " + out.stream().map(len).toList());`,
        rt: "Your own and the built-in functional interfaces",
        after: F(
          ["**`@FunctionalInterface` zaroori hai?** Nahi, par doosra abstract method add hua to compiler error deta hai. Lagana achha hai.", "**Is `@FunctionalInterface` required?** No, but the compiler reports an error if someone adds a second abstract method. It is good to use."],
          ["**Lambda bahar ka variable badal sakta hai?** Nahi, local variable **effectively final** hona chahiye. Kyunki lambda baad mein ya doosre thread mein chal sakta hai.", "**Can a lambda change an outside variable?** No, a local variable must be **effectively final**, because the lambda may run later or in another thread."],
          ["**Comparator mein `equals` bhi abstract hai, phir bhi functional?** Haan, `Object` ke methods ginti mein nahi aate.", "**Comparator also declares `equals`, is it still functional?** Yes, methods of `Object` do not count."],
        ),
        say: L("'Functional interface mein ek hi abstract method hota hai, jaise Predicate, Function, Consumer, Supplier. Lambda usi method ka concise implementation hai, jise hum variable mein rakh sakte hain ya method ko pass kar sakte hain. Streams, Comparator aur executor tasks mein roz use karta hoon.'", "'A functional interface has exactly one abstract method, like Predicate, Function, Consumer and Supplier. A lambda is a concise implementation of that method, which we can keep in a variable or pass to a method. I use them daily in streams, comparators and executor tasks.'") }),

      Q("4.3", {
        a: L("Compiler **target type** dekh ke lambda ko functional interface se jodta hai. Andar anonymous class file nahi banti: `invokedynamic` runtime pe object banata hai. **Method reference** tab, jab lambda **sirf ek existing method ko call** kar raha ho, same arguments ke saath.",
          "The compiler uses the **target type** to match a lambda with a functional interface. There is no anonymous class file: `invokedynamic` creates the object at runtime. Use a **method reference** when the lambda **only calls one existing method** with the same arguments."),
        table: [
          ["Kind", "Method reference", "Same lambda"],
          ["Static method", "Integer::parseInt", "s -> Integer.parseInt(s)"],
          ["Method of one given object", "System.out::println", "x -> System.out.println(x)"],
          ["Method of the argument itself", "String::toUpperCase", "s -> s.toUpperCase()"],
          ["Constructor", "ArrayList::new", "() -> new ArrayList<>()"],
        ],
        run: j`record User(String name) { }

System.out.println(Stream.of("3", "1", "2").map(Integer::parseInt).sorted().toList());       // static
System.out.println(Stream.of("asha", "ravi").map(String::toUpperCase).toList());             // of the argument
System.out.println(Stream.of("asha", "ravi").map(User::new).toList());                       // constructor
String[] arr = Stream.of("b", "a").sorted(String::compareTo).toArray(String[]::new);         // 2 arguments: a.compareTo(b)
System.out.println(arr.length + " " + arr[0]);

class Counter {
    int n = 0;
    Runnable lambda()    { return () -> n++; }                 // 'this' = the Counter
    Runnable anonymous() { return new Runnable() {
        int n = 100;
        public void run() { n++; }                             // 'this' = the anonymous object
    }; }
}
Counter c = new Counter();
c.lambda().run();
c.anonymous().run();
System.out.println("counter " + c.n);`,
        rt: "Four kinds of method reference, and 'this' in a lambda",
        after: F(
          ["**Kab method reference nahi?** Extra argument, calculation ya do steps ho: `x -> save(x, true)`. Aur jahan naam se samajh na aaye.", "**When not?** With an extra argument, a calculation or two steps: `x -> save(x, true)`. And when the name does not make it clear."],
          ["**Lambda vs anonymous class?** Lambda mein `this` bahar wali class hai, sirf functional interface ke liye, aur alag `.class` file nahi. Anonymous class ki apni state ho sakti hai.", "**Lambda vs anonymous class?** In a lambda `this` is the outer class, it works only for functional interfaces, and there is no extra `.class` file. An anonymous class can have its own state."],
          ["**`obj::method` mein obj null ho to?** Reference bante hi `NullPointerException`; lambda mein call karne pe.", "**What if obj is null in `obj::method`?** `NullPointerException` at once, when the reference is created; with a lambda, only when it is called."],
        ),
        say: L("'Compiler target functional interface se lambda ka type nikalta hai aur invokedynamic se runtime pe implementation banti hai. Method reference lambda ka short form hai jab sirf ek existing method call karna ho. Chaar types: static, specific object, argument ka instance method, aur constructor.'", "'The compiler gets the type of the lambda from the target functional interface, and invokedynamic creates the implementation at runtime. A method reference is a short form for a lambda that only calls one existing method. There are four kinds: static, a specific object, an instance method of the argument, and a constructor.'") }),

      Q("4.12", {
        a: L("**Functional:** ek abstract method, **behaviour** pass karne ke liye. **Marker:** zero methods, sirf ek **label**: 'is class ko yeh permission / property hai'. JVM ya library `instanceof` se check karti hai.",
          "**Functional:** one abstract method, to pass **behaviour**. **Marker:** no methods, only a **label**: 'this class has this permission / property'. The JVM or a library checks it with `instanceof`."),
        table: [
          ["Point", "Functional interface", "Marker interface"],
          ["Abstract methods", "Exactly 1", "0"],
          ["Purpose", "Behaviour (lambda)", "A tag"],
          ["Lambda", "Yes", "No"],
          ["Examples", "Runnable, Comparator, Predicate", "Serializable, Cloneable, RandomAccess"],
          ["Modern alternative", "-", "Annotations such as @Entity"],
        ],
        run: j`interface Auditable { }                                  // our own marker
record Payment(int amt) implements Auditable { }
record Ping() { }

static void save(Object o) {
    System.out.println(o + (o instanceof Auditable ? "  -> audit log written" : "  -> no audit"));
}
save(new Payment(500));
save(new Ping());

System.out.println("ArrayList is RandomAccess:  " + (new ArrayList<>() instanceof RandomAccess));
System.out.println("LinkedList is RandomAccess: " + ((Object) new LinkedList<>() instanceof RandomAccess));`,
        rt: "A marker changes what the code does",
        codes: [{ t: "The JVM checks a marker too", x: j`class Point { Object copy() throws CloneNotSupportedException { return super.clone(); } }
new Point().copy();                    // CloneNotSupportedException: Point does not implement Cloneable` }],
        after: F(
          ["**Annotation ya marker interface?** Marker ek **type** hai: compile time pe check (`void log(Auditable a)`). Annotation mein extra data de sakte ho aur method / field pe bhi lagti hai.", "**An annotation or a marker interface?** A marker is a **type**: it is checked at compile time (`void log(Auditable a)`). An annotation can carry extra data and also works on methods / fields."],
        ),
        say: L("'Functional interface mein ek abstract method hota hai aur lambda se implement hota hai. Marker interface khaali hota hai, jaise Serializable, aur class ko tag karta hai taaki JVM ya framework usse alag treat kare. Aaj marker ki jagah aksar annotations use hoti hain.'", "'A functional interface has one abstract method and is implemented with a lambda. A marker interface is empty, like Serializable, and tags a class so that the JVM or a framework treats it differently. Today annotations are often used instead of markers.'") }),

      Q("4.11", {
        a: L("Chaar kism, har ek alag wajah se aayi. Fields hamesha `public static final` hote hain.", "Four kinds, each added for its own reason. Fields are always `public static final`."),
        table: [
          ["Kind", "Since", "Why", "Can the class override it?"],
          ["abstract", "Always", "The contract", "Must implement it"],
          ["default", "Java 8", "Add a method without breaking old classes", "Yes, optional"],
          ["static", "Java 8", "Helpers and factories: Comparator.comparing()", "No, not inherited"],
          ["private / private static", "Java 9", "Share code between default / static methods", "No, invisible"],
        ],
        run: j`interface PriceRule {
    double GST = 0.18;                                             // public static final
    double base(int qty);                                          // abstract
    default double total(int qty)   { return round(base(qty) * (1 + GST)); }
    default double preview(int qty) { return round(base(qty)); }
    private double round(double x)  { return Math.round(x * 100) / 100.0; }   // shared, hidden
    static PriceRule flat(double each) { return q -> each * q; }   // factory
}
class Bulk implements PriceRule {
    public double base(int qty) { return qty * 9.99; }
    @Override public double total(int qty) {                       // default can be overridden
        double t = PriceRule.super.total(qty);
        return qty > 100 ? t - 50 : t;
    }
}
System.out.println("flat:  " + PriceRule.flat(10).total(3));
System.out.println("bulk:  " + new Bulk().preview(3) + " / " + new Bulk().total(3));
System.out.println("bulk:  " + new Bulk().total(200));`,
        rt: "All four kinds in one interface",
        after: F(
          ["**Default method `equals()` ya `toString()` de sakta hai?** Nahi, compile error: class wala hamesha jeetta.", "**Can a default method define `equals()` or `toString()`?** No, a compile error: the one from the class would always win."],
          ["**Interface mein protected ya final method?** Nahi.", "**A protected or final method in an interface?** No."],
          ["**Ab abstract class ki zaroorat kyun?** State (instance fields), constructor aur protected members sirf wahan.", "**Then why do we still need abstract classes?** Only they have state (instance fields), constructors and protected members."],
        ),
        say: L("'Abstract methods contract hain. Java 8 se default methods, jinhe class override kar sakti hai, aur static methods, jo interface ke naam se call hote hain aur override nahi hote. Java 9 se private methods, default methods ka common code share karne ke liye. State interface mein nahi hoti.'", "'Abstract methods are the contract. Since Java 8 there are default methods, which a class can override, and static methods, which are called on the interface name and cannot be overridden. Since Java 9, private methods share common code between default methods. An interface has no state.'") }),

      Q("4.6", {
        a: L("**Compile error:** `class inherits unrelated defaults for start() from types Camera and Phone`. Fix: class khud method **override** kare, aur chahe to `Camera.super.start()` se ek ko chune.",
          "**A compile error:** `class inherits unrelated defaults for start() from types Camera and Phone`. The fix: the class **overrides** the method, and can pick one with `Camera.super.start()`."),
        fig: D.conflictRules,
        run: j`interface Camera { default String start() { return "camera"; } }
interface Phone  { default String start() { return "phone"; } }
class SmartPhone implements Camera, Phone {
    @Override public String start() { return Camera.super.start() + "+" + Phone.super.start(); }   // the fix
}

interface A { default String hi() { return "A"; } }
interface B extends A { default String hi() { return "B"; } }        // more specific than A
class Child implements A, B { }                                      // no error: B wins

class Base { public String hi() { return "Base"; } }
class Both extends Base implements B { }                             // no error: the class wins

System.out.println("rule 3, override:       " + new SmartPhone().start());
System.out.println("rule 2, more specific:  " + new Child().hi());
System.out.println("rule 1, class wins:     " + new Both().hi());`,
        rt: "The three rules",
        after: F(
          ["**Ek mein default, doosre mein abstract?** Phir bhi compile error, class ko implement karna padega.", "**One default, the other abstract?** Still a compile error, the class must implement it."],
          ["**Static methods clash karein to?** Koi problem nahi, woh inherit nahi hote.", "**What if static methods clash?** No problem, they are not inherited."],
          ["**Class diamond aur interface diamond mein farak?** Classes mein state (fields) bhi do baar aati, isliye Java ne mana kiya. Interface mein state nahi, sirf behaviour ka clash.", "**How is the class diamond different?** With classes state (fields) would also come twice, so Java forbids it. Interfaces have no state, only a clash of behaviour."],
        ),
        say: L("'Compiler error deta hai, kyunki use nahi pata kaunsa default lena hai. Class method override karti hai aur InterfaceName.super.method() se ek choose kar sakti hai. Rules: class ka method hamesha jeetta hai, phir zyada specific interface, warna override karna zaroori hai.'", "'The compiler gives an error because it does not know which default to use. The class overrides the method and can choose one with InterfaceName.super.method(). The rules: a class method always wins, then the more specific interface, otherwise you must override.'") }),
      Q("4.8", {
        a: L("`filter` **chunta** hai: element rahega ya jaayega. `map` **badalta** hai: har element ki jagah naya.", "`filter` **selects**: an element stays or goes. `map` **transforms**: every element is replaced by a new one."),
        table: [
          ["Point", "filter", "map"],
          ["Takes", "Predicate<T>", "Function<T, R>"],
          ["Number of elements", "Same or fewer", "Same"],
          ["Type", "Stays T", "Can change: T to R"],
          ["SQL", "WHERE", "The SELECT columns"],
        ],
        run: j`record Emp(String name, int salary) { }
List<Emp> emps = List.of(new Emp("Asha", 90), new Emp("Ravi", 40), new Emp("Neha", 70));

System.out.println("filter: " + emps.stream().filter(e -> e.salary() > 50).count() + " of 3 stay");
System.out.println("map:    " + emps.stream().map(Emp::name).toList());
System.out.println("both:   " + emps.stream().filter(e -> e.salary() > 50).map(Emp::name).toList());
System.out.println("trap:   " + emps.stream().map(e -> e.salary() > 50).toList());      // map with a condition: booleans
System.out.println("sum:    " + emps.stream().mapToInt(Emp::salary).sum());             // no boxing`,
        rt: "WHERE and SELECT, in Java",
        after: F(
          ["**Pehle filter ya map?** Aam taur pe filter: kam elements pe map chalega.", "**Which goes first?** Usually filter: map then runs on fewer elements."],
          ["**`map` mein null return?** Allowed, null stream mein jaata hai. `filter(Objects::nonNull)` lagao.", "**Returning null from `map`?** Allowed, the null goes on in the stream. Add `filter(Objects::nonNull)`."],
        ),
        say: L("'filter Predicate leta hai aur elements chunta hai, type same rehta hai. map Function leta hai aur har element ko transform karta hai, count same rehta hai par type badal sakta hai. Dono lazy intermediate operations hain.'", "'filter takes a Predicate and selects elements; the type stays the same. map takes a Function and transforms each element; the count stays the same but the type can change. Both are lazy intermediate operations.'") }),

      Q("4.5", {
        a: L("`map`: ek element → **ek** result. `flatMap`: ek element → **ek stream** (0, 1 ya kai), aur saari streams ek mein **mil** jaati hain. Nested list dikhe to flatMap socho.",
          "`map`: one element → **one** result. `flatMap`: one element → **a stream** (0, 1 or many), and all the streams are **merged** into one. When you see a nested list, think of flatMap."),
        fig: D.mapFlat,
        run: j`record Order(int id, List<String> items) { }
List<Order> orders = List.of(new Order(1, List.of("pen", "book")), new Order(2, List.of("bag", "pen")), new Order(3, List.of()));

System.out.println("map:      " + orders.stream().map(Order::items).toList());
System.out.println("flatMap:  " + orders.stream().flatMap(o -> o.items().stream()).distinct().toList());

System.out.println("words:    " + Stream.of("hello world", "hello java")
    .flatMap(line -> Arrays.stream(line.split(" ")))
    .collect(Collectors.groupingBy(w -> w, TreeMap::new, Collectors.counting())));

System.out.println("pairs:    " + Stream.of(1, 2).flatMap(a -> Stream.of("x", "y").map(b -> a + b)).toList());

Optional<String> email = Optional.of("asha").flatMap(n -> n.equals("asha") ? Optional.of("asha@x.com") : Optional.empty());
System.out.println("Optional: " + email.get());`,
        rt: "Nested lists, word count, pairs, Optional",
        after: F(
          ["**Optional mein farak?** Function khud `Optional` deta ho to `flatMap`, warna `Optional<Optional<T>>` banega.", "**In Optional?** If the function itself returns an `Optional`, use `flatMap`, otherwise you get `Optional<Optional<T>>`."],
          ["**CompletableFuture mein?** `thenApply` = map, `thenCompose` = flatMap.", "**In CompletableFuture?** `thenApply` = map, `thenCompose` = flatMap."],
          ["**Order 3 ki khaali list?** flatMap mein gayab; map mein `[]` dikhti hai.", "**The empty list of order 3?** It disappears with flatMap; with map you see `[]`."],
        ),
        say: L("'map one-to-one transformation hai. flatMap one-to-many: har element se stream banti hai aur sab ek stream mein flatten hoti hain. Jaise saare orders ke items ki ek list: orders.stream().flatMap(o -> o.getItems().stream()).'", "'map is a one-to-one transformation. flatMap is one-to-many: each element gives a stream and all of them are flattened into one. For example, one list of the items of all orders: orders.stream().flatMap(o -> o.getItems().stream()).'") }),

      Q("4.7", {
        a: L("Pehle khud output likho, phir Run karo. Teen rules: **lazy**, **ek-ek element** poori pipeline se, aur **stream ek hi baar**.",
          "Write the output yourself first, then press Run. Three rules: **lazy**, **one element at a time** through the whole pipeline, and **a stream works only once**."),
        fig: D.pullOrder,
        run: j`System.out.print("1. ");
Stream.of(1, 2, 3, 4).filter(n -> { System.out.print("f" + n + " "); return n % 2 == 0; })
    .map(n -> { System.out.print("m" + n + " "); return n * 10; })
    .findFirst().ifPresent(System.out::println);

System.out.print("2. ");
Stream.of(3, 1, 2).peek(n -> System.out.print("p" + n + " ")).sorted().limit(1).forEach(System.out::println);

System.out.print("3. ");
Stream.of("a", "b").peek(System.out::print);                 // no terminal operation
System.out.println("|");

System.out.print("4. ");
System.out.println(List.of(1, 2, 3).stream().peek(System.out::print).count());

System.out.println("5. " + Stream.iterate(1, n -> n * 2).limit(5).reduce(0, Integer::sum));

System.out.println("6. " + Stream.of(5, 3, 5, 1).distinct().sorted(Comparator.reverseOrder()).toList());

List<Integer> src = new ArrayList<>(List.of(1, 2));
Stream<Integer> later = src.stream();
src.add(3);                                                  // before the terminal operation
System.out.println("7. " + later.toList());

System.out.println("8. " + Stream.<Integer>empty().allMatch(n -> n > 100) + " " + Stream.<Integer>empty().anyMatch(n -> true));`,
        rt: "8 predictions: write your answers, then Run",
        after: [
          { t: "table", rows: [
            ["No.", "Output", "Why"],
            ["1", "f1 f2 m2 20", "One element at a time, stops at the first match"],
            ["2", "p3 p1 p2 1", "sorted() must see all elements before limit"],
            ["3", "|", "Lazy: no terminal operation, nothing runs"],
            ["4", "3", "Java 9+: count() knows the size, so peek is skipped"],
            ["5", "31", "1 + 2 + 4 + 8 + 16"],
            ["6", "[5, 3, 1]", "distinct, then descending"],
            ["7", "[1, 2, 3]", "The source is read only when the terminal operation starts"],
            ["8", "true false", "Empty stream: allMatch is true, anyMatch is false"],
          ] },
        ],
        bad: [L("`peek()` ko business logic ke liye use karna. Number 4 dekho: kabhi chalta hi nahi. Sirf debugging ke liye.", "Using `peek()` for business logic. See number 4: sometimes it does not run at all. It is only for debugging.")],
        say: L("'Main pehle terminal operation dhundhta hoon; nahi hai to kuch print nahi hoga. Phir har element ko poori pipeline se guzaarta hoon. sorted aur distinct jaise stateful operations yaad rakhta hoon: sorted ko saare elements chahiye. Short-circuit operations jaldi rok dete hain.'", "'I first look for the terminal operation; without one nothing is printed. Then I take each element through the whole pipeline. I remember stateful operations such as sorted, which needs all elements. Short-circuit operations stop early.'") }),

      Q("4.9", {
        a: L("Pipeline **turant ruk jaati hai**, exception terminal operation ke caller ko milta hai, aur koi partial result nahi milta. Jo side effects ho chuke (DB save) woh **wapas nahi** hote. Checked exception to lambda mein compile hi nahi hota.",
          "The pipeline **stops at once**, the exception goes to the caller of the terminal operation, and there is no partial result. Side effects that already happened (a DB save) are **not undone**. A checked exception does not even compile in a lambda."),
        table: [
          ["I want", "How"],
          ["One bad row fails everything", "Let it throw, catch around the terminal operation"],
          ["Skip bad rows", "try-catch inside, return Optional or an empty stream"],
          ["Good and bad rows both", "Map to a Result record, then partitioningBy"],
          ["Use a method with a checked exception", "Wrap it: UncheckedIOException, or your own wrapper"],
        ],
        run: j`List<String> rows = List.of("10", "x7", "30");

List<Integer> saved = new ArrayList<>();
try {                                                               // 1. fail everything
    rows.stream().map(Integer::parseInt).forEach(saved::add);
} catch (NumberFormatException e) {
    System.out.println("stopped: " + e.getMessage() + ", already saved " + saved);
}

record Result(String row, Integer value, String error) {            // 2. keep both
    static Result parse(String s) {
        try { return new Result(s, Integer.parseInt(s), null); }
        catch (NumberFormatException e) { return new Result(s, null, "not a number"); }
    }
}
Map<Boolean, List<Result>> parts = rows.stream().map(Result::parse).collect(Collectors.partitioningBy(r -> r.error() == null));
System.out.println("good: " + parts.get(true).stream().map(Result::value).toList());
System.out.println("bad:  " + parts.get(false).stream().map(Result::row).toList());

interface IoFunction<T, R> { R apply(T t) throws IOException; }     // 3. a checked exception
class Io {
    static <T, R> Function<T, R> wrap(IoFunction<T, R> f) {
        return t -> { try { return f.apply(t); } catch (IOException e) { throw new UncheckedIOException(e); } };
    }
    static String read(String f) throws IOException { throw new FileNotFoundException(f); }
}
try { Stream.of("a.txt").map(Io.wrap(Io::read)).toList(); }
catch (UncheckedIOException e) { System.out.println("cause: " + e.getCause()); }`,
        rt: "Fail, collect the bad rows, wrap a checked exception",
        after: F(
          ["**parallelStream mein?** Exception caller ko milta hai, par doosre threads kuch aur elements process kar chuke hote hain.", "**In a parallelStream?** The caller gets the exception, but other threads may already have processed more elements."],
          ["**Stream dobara use kar sakte hain?** Nahi, source se naya stream banao.", "**Can you use the stream again?** No, create a new one from the source."],
          ["**Exception line pe kab aata hai?** Terminal operation pe, `map()` likhne ki line pe nahi: lazy hai.", "**At which line does it occur?** At the terminal operation, not where you wrote `map()`: it is lazy."],
        ),
        say: L("'Unchecked exception pipeline ko rok deta hai aur terminal operation ke caller tak jaata hai, koi partial result nahi milta. Checked exceptions ke liye functional interface allow nahi karta, isliye wrap karta hoon. Bulk import mein ek bad row poora job na roke, isliye har row ko Result object mein map karke good aur bad alag karta hoon.'", "'An unchecked exception stops the pipeline and goes to the caller of the terminal operation, with no partial result. The standard functional interfaces do not allow checked exceptions, so I wrap them. In a bulk import one bad row should not stop the job, so I map each row to a Result object and separate good from bad.'") }),

      Q("4.4", {
        a: L("Har version se **2-3 feature aur ek use** bolo. Poori list mat sunao.", "For each version give **2 or 3 features and one use**. Do not recite the whole list."),
        fig: D.versions,
        table: [
          ["Feature", "Final in", "What for"],
          ["HttpClient, isBlank(), strip(), lines()", "11", "HTTP/2 client, String helpers"],
          ["Switch expressions", "14", "switch that returns a value"],
          ["Text blocks", "15", "SQL and JSON over several lines"],
          ["Records, instanceof pattern", "16", "DTOs, no cast after instanceof"],
          ["Sealed classes", "17", "A fixed list of subtypes"],
          ["Pattern matching for switch, record patterns", "21", "Handle each type, checked by the compiler"],
          ["Virtual threads", "21", "Many blocking I/O tasks"],
          ["Sequenced collections", "21", "getFirst(), getLast(), reversed()"],
        ],
        run: j`sealed interface Payment permits Upi, Card { }                      // 17: only these two
record Upi(String vpa) implements Payment { }                       // 16: constructor, getters, equals, toString
record Card(String number, boolean credit) implements Payment {
    Card { if (number.length() < 4) throw new IllegalArgumentException("card number"); }   // validation
    String last4() { return number.substring(number.length() - 4); }
}
static String describe(Payment p) {
    if (p instanceof Upi u) return "UPI " + u.vpa();                // pattern matching: no cast
    if (p instanceof Card c && c.credit()) return "credit card " + c.last4();
    return "debit card";
}
for (Payment p : List.of(new Upi("asha@bank"), new Card("41111234", true), new Card("99995678", false)))
    System.out.println(describe(p));
System.out.println(new Upi("a@b").equals(new Upi("a@b")) + " " + new Upi("a@b"));

var day = "SAT";                                                    // 10: var
int hours = switch (day) { case "SAT", "SUN" -> 0; default -> 8; }; // 14
System.out.println("hours " + hours);
String json = """
    {"name": "Asha"}
    """.strip();                                                    // 15
System.out.println(json + " " + "  ".isBlank() + " " + "ab".repeat(2));   // 11`,
        rt: "Java 17 features in one program",
        code: j`// The compiler knows all subtypes (sealed), so no default is needed.
// Add a new payment type, and every such switch fails to compile until you handle it.
String text = switch (payment) {
    case Upi(String vpa)              -> "UPI " + vpa;             // record pattern
    case Card c when c.credit()       -> "credit " + c.last4();    // guard
    case Card c                       -> "debit " + c.last4();
};

try (var executor = Executors.newVirtualThreadPerTaskExecutor()) { // one virtual thread per task
    urls.forEach(u -> executor.submit(() -> fetch(u)));
}                                                                  // close() waits for all tasks`,
        ct: "Java 21 (run it in your IDE)",
        after: F(
          ["**Record JPA entity ban sakta hai?** Nahi: final hai aur no-arg constructor nahi. DTO, projection aur `@Embeddable` (Hibernate 6.2+) ke liye theek hai.", "**Can a record be a JPA entity?** No: it is final and has no no-arg constructor. It is fine for DTOs, projections and as an `@Embeddable` (Hibernate 6.2+)."],
          ["**Sealed ka asli fayda?** Exhaustive switch: naya type add karo to compiler har jagah yaad dilata hai.", "**The real benefit of sealed?** An exhaustive switch: when you add a type, the compiler points to every place to change."],
          ["**`var` kya dynamic typing hai?** Nahi, compile time pe type fix hota hai. Sirf local variables ke liye.", "**Is `var` dynamic typing?** No, the type is fixed at compile time. Only for local variables."],
          ["**8 se 17 migrate karte waqt kya toota?** `javax` → `jakarta` (Spring Boot 3), JAXB hat gaya, internal APIs pe reflection band.", "**What breaks when moving from 8 to 17?** `javax` → `jakarta` (Spring Boot 3), JAXB was removed, reflection on internal APIs is blocked."],
        ),
        say: L("'Java 11 mein naya HttpClient aur String methods. 17 mein records, jo main DTOs ke liye use karta hoon, sealed classes jo subtypes limit karti hain, text blocks aur instanceof pattern matching. 21 mein virtual threads blocking I/O scale karne ke liye, aur switch mein pattern matching. Spring Boot 3 ke liye kam se kam Java 17 chahiye.'", "'Java 11 brought the new HttpClient and String methods. By 17 we have records, which I use for DTOs, sealed classes that limit the subtypes, text blocks and pattern matching for instanceof. 21 adds virtual threads to scale blocking I/O, and pattern matching in switch. Spring Boot 3 needs at least Java 17.'") }),

      Q("4.13", {
        a: L("**Platform thread** = ek OS thread, mehenga (~1 MB stack tak). **Virtual thread** = JVM ka halka thread, lakhon bana sakte ho. I/O pe wait karte waqt woh apna carrier (OS) thread **chhod deta hai**. Yeh code ko **fast nahi**, zyada **concurrent** banata hai.",
          "**Platform thread** = one OS thread, expensive (up to ~1 MB of stack). **Virtual thread** = a light thread of the JVM, you can create hundreds of thousands. While waiting for I/O it **leaves** its carrier (OS) thread. It does not make code **faster**, it allows more **concurrency**."),
        fig: virtual,
        table: [
          ["Point", "Platform thread", "Virtual thread (Java 21+)"],
          ["Managed by", "The OS", "The JVM, on a few carrier threads"],
          ["Memory", "Large, reserved stack", "Small, grows on the heap"],
          ["How many", "Thousands", "Hundreds of thousands or more"],
          ["Pool them?", "Yes", "No: a new one per task"],
          ["Good for", "CPU-bound work", "Blocking I/O: HTTP, DB, files"],
        ],
        code: j`// 10,000 tasks that each wait 1 second: about 1 to 2 seconds in total.
// With newFixedThreadPool(200) the same takes about 50 seconds.
try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
    for (int i = 0; i < 10_000; i++)
        executor.submit(() -> { Thread.sleep(1000); return "ok"; });
}

// Spring Boot 3.2+ with Java 21: every request runs in a virtual thread
// application.properties:  spring.threads.virtual.enabled=true

// The database still has 20 connections: limit the access yourself
private final Semaphore dbLimit = new Semaphore(20);

Order load(long id) throws InterruptedException {
    dbLimit.acquire();
    try { return repo.find(id); }
    finally { dbLimit.release(); }
}`,
        ct: "Java 21: usage, Spring Boot, limiting access",
        run: j`static int seconds(int tasks, int threads) {      // each task waits 1 second
    return (int) Math.ceil((double) tasks / threads);
}
System.out.println("10,000 tasks, each waits 1 s for I/O");
System.out.println("  200 platform threads:  about " + seconds(10_000, 200) + " s");
System.out.println("  10,000 virtual threads: about " + seconds(10_000, 10_000) + " s");
System.out.println("The same, but every task needs one of 20 DB connections");
System.out.println("  10,000 virtual threads: about " + seconds(10_000, 20) + " s   <- the DB is the limit now");`,
        rt: "The arithmetic: why they help, and when they do not",
        after: F(
          ["**CPU-bound kaam mein?** Koi fayda nahi: cores utne hi hain.", "**For CPU-bound work?** No benefit: the number of cores is the same."],
          ["**Pinning kya hai?** Java 21-23 mein `synchronized` ke andar block hone pe virtual thread carrier ko nahi chhodta. `ReentrantLock` use karo; Java 24 mein `synchronized` wala issue fix hai. Native calls mein abhi bhi hota hai.", "**What is pinning?** In Java 21 to 23, a virtual thread that blocks inside `synchronized` does not leave its carrier. Use `ReentrantLock`; Java 24 fixed this for `synchronized`. It still happens in native calls."],
          ["**ThreadLocal?** Chalta hai, par lakhon threads mein bade objects rakhe to memory bharegi. Java 25 mein scoped values.", "**ThreadLocal?** It works, but large objects in hundreds of thousands of threads fill the memory. Java 25 has scoped values."],
          ["**WebFlux ki zaroorat khatam?** Simple blocking style mein waisi scalability mil jaati hai; streaming aur back-pressure ke liye reactive ab bhi useful.", "**Is WebFlux no longer needed?** You get similar scalability with simple blocking code; reactive is still useful for streaming and back-pressure."],
        ),
        bad: [L("'Virtual threads code ko fast karte hain' bolna. Ek request utna hi time leti hai; **ek saath zyada** requests handle hoti hain.", "Saying 'virtual threads make code faster'. One request takes the same time; you handle **more at the same time**.")],
        say: L("'Platform thread OS thread se one-to-one hota hai aur mehenga hai. Virtual threads JVM manage karta hai aur blocking I/O pe carrier thread free ho jaata hai, isliye thread-per-request model lakhon tasks tak scale karta hai. CPU-bound kaam mein fayda nahi. Unhe pool nahi karte, DB jaise limited resource ke liye Semaphore, aur Java 24 se pehle synchronized pinning ka dhyan rakhte hain.'", "'A platform thread maps one-to-one to an OS thread and is expensive. Virtual threads are managed by the JVM and free their carrier thread on blocking I/O, so the thread-per-request model scales to hundreds of thousands of tasks. There is no benefit for CPU-bound work. We do not pool them, we use a Semaphore for limited resources such as the DB, and before Java 24 we watch out for synchronized pinning.'") }),
];
