// Part 21: Interview Q&A. Cards: Core Java & OOP. Q(id): topic.question, as in questions.json.
import * as D from "./diagrams.mjs";
import { L, Q, F, j } from "./lang.mjs";

export const cards = [
      Q("1.16", {
        a: L("Java ek object-oriented, statically typed language hai. Code compile hoke machine code nahi, **bytecode** (`.class`) banta hai. Yeh bytecode kisi bhi OS ke **JVM** pe chalta hai: Write Once, Run Anywhere.",
          "Java is an object-oriented, statically typed language. The code compiles not to machine code but to **bytecode** (`.class`). That bytecode runs on the **JVM** of any OS: Write Once, Run Anywhere."),
        fig: D.platform,
        table: [
          ["Term", "What it is", "Contains"],
          ["JVM", "Runs bytecode", "Class loader, interpreter, JIT, GC"],
          ["JRE", "Enough to run Java programs", "JVM + core libraries"],
          ["JDK", "Everything to build Java programs", "JRE + javac, jar, jcmd, jstack ..."],
        ],
        after: F(
          ["**JIT kya hai?** Just-In-Time compiler: baar-baar chalne wale (hot) methods ko machine code mein badal deta hai, isliye app warm-up ke baad fast hoti hai.", "**What is the JIT?** The Just-In-Time compiler turns methods that run often (hot) into machine code, so an app gets faster after warm-up."],
          ["**Java 100% object-oriented hai?** Nahi, 8 primitive types objects nahi hain.", "**Is Java 100% object-oriented?** No, the 8 primitive types are not objects."],
          ["**JRE alag se milta hai?** Java 11 se Oracle / OpenJDK alag JRE nahi dete; `jlink` se chhota runtime bana sakte ho.", "**Is there a separate JRE?** Since Java 11 Oracle / OpenJDK do not ship one; you can build a small runtime with `jlink`."],
        ),
        bad: [L("'JVM platform-independent hai' bolna. Bytecode hai, JVM nahi.", "Saying 'the JVM is platform-independent'. The bytecode is, the JVM is not.")],
        say: L("'Java code bytecode mein compile hota hai, jo kisi bhi platform ke JVM pe chalta hai, isliye platform-independent hai. JVM bytecode chalata hai, JRE mein JVM aur libraries hain, JDK mein JRE ke saath compiler aur tools. JVM khud har OS ke liye alag hota hai.'",
          "'Java code compiles to bytecode, which runs on the JVM of any platform, so it is platform-independent. The JVM runs bytecode, the JRE is the JVM plus libraries, and the JDK is the JRE plus the compiler and tools. The JVM itself is different for each OS.'") }),

      Q("1.2", {
        a: L("Chaaron ko ek hi example se samjhao: **payment system**. Alag-alag 'Animal, Dog' se behtar lagta hai.", "Explain all four with one example: a **payment system**. It sounds better than separate 'Animal, Dog' examples."),
        fig: D.pillars,
        pts: [
          L("**Encapsulation:** data `private`, badlav sirf methods se. `balance` ko koi seedha -500 nahi kar sakta.", "**Encapsulation:** data is `private` and changes only through methods. Nobody can set `balance` to -500 directly."),
          L("**Abstraction:** caller sirf `pay()` jaanta hai, andar gateway ka kaam nahi. Interface / abstract class se.", "**Abstraction:** the caller knows only `pay()`, not the gateway work inside. Done with an interface / abstract class."),
          L("**Inheritance:** common code parent mein, child reuse karta hai (**is-a**).", "**Inheritance:** common code is in the parent and the child reuses it (**is-a**)."),
          L("**Polymorphism:** same `pay()` call, UPI aur Card mein alag behaviour.", "**Polymorphism:** the same `pay()` call behaves differently for UPI and Card."),
        ],
        run: j`class Wallet {                                         // Encapsulation
    private int balance = 1000;
    void withdraw(int amt) {
        if (amt <= 0 || amt > balance) throw new IllegalArgumentException("invalid amount " + amt);
        balance -= amt;
    }
    int getBalance() { return balance; }
}
abstract class Payment {                               // Abstraction: what, not how
    abstract String pay(int amt);
    String receipt(int amt) { return "Receipt: " + pay(amt); }
}
class UpiPayment extends Payment {                     // Inheritance: gets receipt() for free
    String pay(int amt) { return "UPI Rs " + amt; }
}
class CardPayment extends Payment {
    String pay(int amt) { return "Card Rs " + amt + " + 2% fee"; }
}
Wallet w = new Wallet();
w.withdraw(300);
System.out.println("balance " + w.getBalance());
try { w.withdraw(5000); } catch (IllegalArgumentException e) { System.out.println(e.getMessage()); }

for (Payment p : List.of(new UpiPayment(), new CardPayment()))   // Polymorphism
    System.out.println(p.receipt(500));`,
        rt: "All four pillars in one payment example",
        after: F(
          ["**Abstraction vs encapsulation?** Abstraction complexity chhupata hai (design), encapsulation data chhupata aur bachata hai (implementation).", "**Abstraction vs encapsulation?** Abstraction hides complexity (design), encapsulation hides and protects data (implementation)."],
          ["**Composition vs inheritance?** 'is-a' ho to inheritance, 'has-a' ho to composition. Composition loosely coupled hai, isliye zyada tar wahi prefer hota hai.", "**Composition vs inheritance?** Inheritance for 'is-a', composition for 'has-a'. Composition is more loosely coupled, so it is usually preferred."],
          ["**Spring mein kahan dikhta hai?** Service interface inject karna: abstraction + polymorphism.", "**Where do you see it in Spring?** Injecting a service interface: abstraction + polymorphism."],
        ),
        say: L("'Encapsulation: private data aur controlled methods. Abstraction: sirf zaroori interface dikhana. Inheritance: parent ka code reuse. Polymorphism: same method call, object ke hisaab se alag behaviour. Mere project mein PaymentService interface tha jiske alag implementations the: caller ko farak nahi padta kaunsa gateway hai.'",
          "'Encapsulation: private data with controlled methods. Abstraction: show only the necessary interface. Inheritance: reuse the parent's code. Polymorphism: the same call behaves differently depending on the object. For example, a PaymentService interface with different implementations: the caller does not care which gateway it is.'") }),

      Q("1.3", {
        a: L("**Overloading:** same naam, alag parameters, aam taur pe same class mein. **Overriding:** child parent ke method ko **same signature** ke saath dobara likhta hai.",
          "**Overloading:** same name, different parameters, usually in the same class. **Overriding:** the child rewrites the parent's method with the **same signature**."),
        fig: D.dispatch,
        table: [
          ["Point", "Overloading", "Overriding"],
          ["Parameters", "Must be different", "Must be the same"],
          ["Return type", "Can be anything", "Same or a subtype (covariant)"],
          ["Decided by", "Compiler, from argument types", "JVM, from the real object"],
          ["Access", "Any", "Cannot be more restrictive"],
          ["Checked exceptions", "Any", "Not new or broader ones"],
          ["static, private, final", "Can be overloaded", "Cannot be overridden"],
        ],
        run: j`class Printer {
    void print(int n)     { System.out.println("int"); }        // overloading
    void print(double n)  { System.out.println("double"); }
    void print(Object o)  { System.out.println("Object"); }
}
class Animal { Animal self() { return this; }  String sound() { return "..."; } }
class Dog extends Animal {
    @Override Dog self() { return this; }                        // covariant return type
    @Override String sound() { return "Woof"; }                  // overriding
}
Printer p = new Printer();
p.print(5);
p.print(5L);          // no long version: widened to double
p.print("hi");

Animal a = new Dog();
System.out.println(a.sound() + " " + a.self().getClass().getSimpleName());`,
        rt: "Compiler picks the overload, JVM picks the override",
        after: F(
          ["**Sirf return type badal ke overload?** Nahi, compile error: call se pata nahi chalega kaunsa chahiye.", "**Overload by changing only the return type?** No, a compile error: the call does not show which one you want."],
          ["**@Override kyun lagayein?** Signature galat hua to compiler bata deta hai, warna chupke se overload ban jaata hai.", "**Why use @Override?** The compiler tells you if the signature is wrong; otherwise it silently becomes an overload."],
        ),
        say: L("'Overloading mein same naam aur alag parameters, compiler argument types se decide karta hai, isliye compile-time polymorphism. Overriding mein child same signature ka method deta hai, JVM actual object dekh ke runtime pe decide karta hai. static, private aur final methods override nahi hote.'",
          "'Overloading is the same name with different parameters; the compiler decides from the argument types, so it is compile-time polymorphism. In overriding the child provides a method with the same signature, and the JVM decides at runtime from the actual object. static, private and final methods cannot be overridden.'") }),

      Q("1.11", {
        a: L("Pehle khud output likho, phir Run karo. Chaar rules se lagbhag har trap solve hota hai.", "Write down the output yourself first, then press Run. Four rules solve almost every trap."),
        pts: [
          L("**Instance method:** object ka type dekho (`new Child()`).", "**Instance method:** look at the type of the object (`new Child()`)."),
          L("**Field aur static method:** reference ka type dekho (`Parent p`).", "**Field and static method:** look at the type of the reference (`Parent p`)."),
          L("**Overload:** compiler reference type se chunta hai. Order: exact → widening → boxing → varargs. `null` pe sabse specific type.", "**Overload:** the compiler chooses from the reference type. Order: exact → widening → boxing → varargs. For `null` the most specific type."),
          L("**Constructor se overridden method:** child ka method chalta hai, par child ke fields abhi default (0 / null) hain.", "**Overridden method called from a constructor:** the child's method runs, but the child's fields still have default values (0 / null)."),
        ],
        run: j`class Parent {
    String name = "parent field";
    Parent() { show(); }                                  // calls Child.show()
    void show() { System.out.println("Parent.show"); }
    static void hello() { System.out.println("Parent.hello"); }
}
class Child extends Parent {
    String name = "child field";
    int x = 10;
    @Override void show() { System.out.println("Child.show x=" + x); }
    static void hello() { System.out.println("Child.hello"); }
}
static void test(Object o)   { System.out.println("Object"); }
static void test(String s)   { System.out.println("String"); }
static void num(long n)      { System.out.println("long"); }
static void num(Integer n)   { System.out.println("Integer"); }
static void num(int... n)    { System.out.println("varargs"); }

Parent p = new Child();         // 1
p.show();                       // 2
System.out.println(p.name);     // 3
p.hello();                      // 4
test(null);                     // 5
Object o = "text";
test(o);                        // 6
num(5);                         // 7`,
        rt: "7 predictions: write your answers, then Run",
        after: [
          { t: "table", rows: [
            ["Line", "Output", "Why"],
            ["1", "Child.show x=0", "The parent constructor runs before x = 10"],
            ["2", "Child.show x=10", "Method: the real object decides"],
            ["3", "parent field", "Field: the reference type decides"],
            ["4", "Parent.hello", "Static: the reference type decides (hiding)"],
            ["5", "String", "null: String is more specific than Object"],
            ["6", "Object", "Overload: the compiler sees only Object"],
            ["7", "long", "Widening comes before boxing and varargs"],
          ] },
        ],
        bad: [L("Constructor se overridable method call karna real code mein bhi bug hai: child abhi poora bana nahi hota.", "Calling an overridable method from a constructor is a bug in real code too: the child is not fully built yet.")],
        say: L("'Main pehle dekhta hoon: instance method hai to object type, field ya static hai to reference type. Overload compile time pe reference type se choose hota hai. Constructor mein overridden method child ka chalta hai par fields default hote hain.'",
          "'I first check: for an instance method, the object type; for a field or static method, the reference type. An overload is chosen at compile time from the reference type. In a constructor the child's overridden method runs, but its fields have default values.'") }),

      Q("1.15", {
        a: L("**Nahi.** Static method class ka hota hai, object ka nahi, aur overriding object dekh ke hoti hai. Child mein same signature ka static method likha to use **method hiding** kehte hain.",
          "**No.** A static method belongs to the class, not to an object, and overriding depends on the object. If the child has a static method with the same signature, that is called **method hiding**."),
        run: j`class Bank {
    static String type() { return "Bank"; }
    String rate() { return "6%"; }
}
class Sbi extends Bank {
    static String type() { return "SBI"; }        // hides, does not override
    @Override String rate() { return "7%"; }      // overrides
}
Bank b = new Sbi();
System.out.println(b.type() + " (static: reference type)");
System.out.println(b.rate() + " (instance: real object)");
System.out.println(Sbi.type() + " (call static methods on the class)");`,
        rt: "Hiding vs overriding",
        after: F(
          ["**@Override static pe?** Compile error.", "**@Override on a static method?** A compile error."],
          ["**Static method overload ho sakta hai?** Haan.", "**Can a static method be overloaded?** Yes."],
          ["**Parent static, child non-static?** Compile error, ulta bhi.", "**Static in the parent, non-static in the child?** A compile error, and the other way round too."],
        ),
        say: L("'Nahi, static method class se juda hai aur compile time pe reference type se resolve hota hai. Child mein same method likhna method hiding hai, overriding nahi.'", "'No, a static method belongs to the class and is resolved at compile time from the reference type. Writing the same method in the child is method hiding, not overriding.'") }),

      Q("1.17", {
        a: L("**Ambiguity** se bachne ke liye: do parents mein same method ho to child kaunsa le? Isko **diamond problem** kehte hain. Constructors aur fields (state) bhi do jagah se aate. Java mein ek class ek hi class extend karti hai, par **kai interfaces** implement kar sakti hai.",
          "To avoid **ambiguity**: if two parents have the same method, which one does the child get? This is the **diamond problem**. Constructors and fields (state) would also come from two places. In Java a class extends only one class, but it can implement **many interfaces**."),
        fig: D.diamond,
        run: j`interface Camera { default String start() { return "camera on"; } }
interface Phone  { default String start() { return "phone on"; } }

class SmartPhone implements Camera, Phone {
    public String start() {                       // without this: compile error
        return Camera.super.start() + " + " + Phone.super.start();
    }
}
System.out.println(new SmartPhone().start());`,
        rt: "Two interfaces with the same default method",
        after: F(
          ["**Interfaces mein default methods clash karein to?** Compiler force karta hai ki class khud override kare; `Camera.super.start()` se ek choose kar sakte ho.", "**What if default methods of interfaces clash?** The compiler forces the class to override it; you can choose one with `Camera.super.start()`."],
          ["**Class aur interface mein same method?** Class hamesha jeetti hai.", "**The same method in a class and an interface?** The class always wins."],
        ),
        say: L("'Diamond problem ki wajah se: do parent classes mein same method ho to ambiguity. Interfaces se multiple inheritance of type milta hai, aur default method clash ho to class ko override karna padta hai.'", "'Because of the diamond problem: if two parent classes have the same method, it is ambiguous. Interfaces give multiple inheritance of type, and if default methods clash, the class must override them.'") }),

      Q("1.9", {
        a: L("**Interface** = kya kar sakta hai (contract). **Abstract class** = related classes ka common base, state ke saath. Interface ke **default** methods override ho sakte hain; **static** nahi, woh inherit hi nahi hote.",
          "**Interface** = what something can do (a contract). **Abstract class** = a common base for related classes, with state. **Default** interface methods can be overridden; **static** ones cannot, they are not even inherited."),
        table: [
          ["Point", "Abstract class", "Interface"],
          ["Inheritance", "extends one", "implements many"],
          ["Fields", "Any, with state", "Only public static final constants"],
          ["Constructor", "Yes", "No"],
          ["Methods", "Any kind", "abstract, default, static (Java 8), private (Java 9)"],
          ["Relationship", "is-a, shares code", "can-do, a contract"],
          ["Example", "HttpServlet, AbstractList", "Comparable, Runnable, JpaRepository"],
        ],
        run: j`interface Notifier {
    void send(String msg);
    default void sendAll(List<String> msgs) { msgs.forEach(this::send); }   // can be overridden
    static Notifier console() { return m -> System.out.println("console: " + m); }
}
abstract class BaseNotifier implements Notifier {
    private int count = 0;                                                  // state
    protected void sent() { count++; }
    int getCount() { return count; }
}
class SmsNotifier extends BaseNotifier {
    public void send(String msg) { System.out.println("sms: " + msg); sent(); }
    @Override public void sendAll(List<String> msgs) { send(String.join(", ", msgs)); }   // one SMS is cheaper
}
SmsNotifier sms = new SmsNotifier();
sms.sendAll(List.of("A", "B"));
System.out.println("sms sent: " + sms.getCount());
Notifier.console().sendAll(List.of("A", "B"));     // static: only through the interface name`,
        rt: "Default overridden, static called on the interface",
        after: F(
          ["**Default methods kyun aaye?** Purane interfaces mein naye methods jodne ke liye, bina implementations tode. Jaise `List.sort()`, `Collection.stream()`.", "**Why were default methods added?** To add methods to existing interfaces without breaking implementations, such as `List.sort()` and `Collection.stream()`."],
          ["**Kab kya?** Shared state ya constructor chahiye to abstract class; warna interface.", "**When to use which?** An abstract class if you need shared state or a constructor; otherwise an interface."],
        ),
        bad: [L("'Interface mein sirf abstract methods hote hain' bolna: Java 8 ke baad sach nahi.", "Saying 'an interface has only abstract methods': not true since Java 8.")],
        say: L("'Interface contract hai aur ek class kai implement kar sakti hai; abstract class mein state, constructor aur shared code hota hai, par ek hi extend hoti hai. Java 8 se interface mein default aur static methods hain. Default override ho sakta hai, static nahi, use interface ke naam se call karte hain.'",
          "'An interface is a contract and a class can implement many; an abstract class has state, a constructor and shared code, but you can extend only one. Since Java 8 interfaces have default and static methods. A default method can be overridden, a static one cannot, it is called with the interface name.'") }),

      Q("1.14", {
        a: L("`this` = **current object**. `super` = usi object ka **parent wala hissa**.", "`this` = the **current object**. `super` = the **parent part** of the same object."),
        table: [
          ["Use", "this", "super"],
          ["Field", "this.name: my field", "super.name: the parent's hidden field"],
          ["Method", "this.save()", "super.save(): the parent's version"],
          ["Constructor", "this(...): another constructor of this class", "super(...): the parent's constructor"],
          ["In a static method", "Not allowed", "Not allowed"],
        ],
        run: j`class Employee {
    String name;
    Employee(String name) { this.name = name; }          // field = parameter
    String info() { return name; }
}
class Manager extends Employee {
    int team;
    Manager(String name) { this(name, 5); }              // another constructor
    Manager(String name, int team) { super(name); this.team = team; }
    @Override String info() { return super.info() + ", team of " + team; }
}
System.out.println(new Manager("Asha").info());`,
        rt: "All uses in one example",
        after: F(
          ["**`this()` aur `super()` dono ek constructor mein?** Nahi, ek hi explicit call allowed hai.", "**Both `this()` and `super()` in one constructor?** No, only one explicit call is allowed."],
          ["**Pehli line hona zaroori?** Java 24 tak haan. Java 25 mein usse pehle aise statements likh sakte ho jo object ko use na karein.", "**Must it be the first line?** Yes, up to Java 24. Java 25 allows statements before it that do not use the object."],
        ),
        say: L("'this current object hai, super usi object ka parent part. this() same class ka doosra constructor aur super() parent ka constructor call karta hai. Dono static context mein use nahi hote.'", "'this is the current object, super is its parent part. this() calls another constructor of the same class and super() the parent's constructor. Neither works in a static context.'") }),

      Q("1.19", {
        a: L("Haan, alag parameters ke saath: **constructor overloading**. Ek constructor se doosre ko `this(...)` ya parent ko `super(...)` se call karna **chaining** hai. Fayda: assignment aur validation ek hi jagah.",
          "Yes, with different parameters: **constructor overloading**. Calling one constructor from another with `this(...)`, or the parent's with `super(...)`, is **chaining**. The benefit: assignment and validation stay in one place."),
        run: j`class Base { Base() { System.out.println("1. Base()"); } }

class Connection extends Base {
    final String host; final int port;
    Connection()                      { this("localhost"); System.out.println("4. Connection()"); }
    Connection(String host)           { this(host, 5432);  System.out.println("3. Connection(host)"); }
    Connection(String host, int port) {                    // the main one: super() is added by the compiler
        if (port <= 0) throw new IllegalArgumentException("port");
        this.host = host; this.port = port;
        System.out.println("2. Connection(host, port)");
    }
}
Connection c = new Connection();
System.out.println(c.host + ":" + c.port);`,
        rt: "Chaining order: parent first",
        after: F(
          ["**Default constructor kab milta hai?** Sirf jab koi constructor na likho. Ek bhi likha to compiler nahi deta; JPA entity ko no-arg constructor chahiye, isliye khud likho.", "**When do you get a default constructor?** Only if you write no constructor. Once you write one the compiler adds none; a JPA entity needs a no-arg constructor, so write it yourself."],
          ["**Constructor override / inherit hota hai?** Nahi. **Private ho sakta hai?** Haan: singleton, factory, utility class.", "**Are constructors inherited or overridden?** No. **Can one be private?** Yes: singleton, factory, utility class."],
          ["**Bahut saare parameters?** Builder pattern (`@Builder`).", "**Too many parameters?** The builder pattern (`@Builder`)."],
        ),
        say: L("'Haan, constructor overloading possible hai. this() se same class ke constructor aur super() se parent ke constructor chain hote hain, aur parent ka constructor hamesha pehle poora hota hai. Main sab ko ek main constructor pe le jaata hoon jahan validation hoti hai.'", "'Yes, constructors can be overloaded. this() chains to a constructor of the same class and super() to the parent's, and the parent's constructor always completes first. I route them all to one main constructor that does the validation.'") }),

      Q("1.20", {
        a: L("**Overload: haan. Override: nahi**, kyunki static hai (sirf hide hota hai). JVM sirf `public static void main(String[] args)` call karta hai; baaki `main` tumhe khud call karne padte hain.",
          "**Overload: yes. Override: no**, because it is static (it can only be hidden). The JVM calls only `public static void main(String[] args)`; you must call the other `main` methods yourself."),
        run: j`public class Main {
    public static void main(String[] args) {          // the JVM calls this one
        System.out.println("main(String[]) called by the JVM");
        main(42);
    }
    static void main(int n) {                         // overloaded: called by us
        System.out.println("main(int) called by me: " + n);
    }
}`,
        rt: "Overloaded main()",
        after: F(
          ["**public static kyun?** JVM class ke bahar se, bina object banaye call karta hai.", "**Why public static?** The JVM calls it from outside the class, without creating an object."],
          ["**`String... args` chalega?** Haan, compile hoke `String[]` hi hai.", "**Does `String... args` work?** Yes, it compiles to `String[]`."],
          ["**Naye Java mein?** Java 25 mein simple `void main()` bhi chalta hai (instance main methods), par classic form interview mein pehle bolo.", "**In newer Java?** Java 25 also accepts a simple `void main()` (instance main methods), but give the classic form first in an interview."],
        ),
        say: L("'main overload ho sakta hai, par JVM sirf String array wala call karta hai. Override nahi hota kyunki static hai, child mein likhna hiding hai.'", "'main can be overloaded, but the JVM calls only the one with a String array. It cannot be overridden because it is static; writing it in the child is hiding.'") }),
      Q("1.7", {
        a: L("**Immutable object:** banne ke baad uski state kabhi nahi badalti. String pe `toUpperCase()`, `concat()`, `replace()` **naya String** dete hain (jab kuch badalta hai), purana waisa hi rehta hai.",
          "**Immutable object:** its state never changes after it is created. On a String, `toUpperCase()`, `concat()` and `replace()` return a **new String** (when something changes), and the old one stays the same."),
        pts: [
          L("**String pool:** kai variables ek hi object share karte hain. Badal sakta to ek ka change sabko dikhta.", "**String pool:** many variables share one object. If it could change, one change would show everywhere."),
          L("**Security:** file path, DB URL, class name check hone ke baad badla nahi ja sakta.", "**Security:** a file path, DB URL or class name cannot change after it was checked."),
          L("**Thread safety:** bina lock ke threads mein share karo.", "**Thread safety:** share it between threads without locks."),
          L("**HashMap key:** `hashCode()` cache hota hai aur kabhi badalta nahi.", "**HashMap key:** the `hashCode()` is cached and never changes."),
        ],
        run: j`String s = "java";
s.concat(" 17");                       // the result is thrown away
System.out.println(s);
String t = s;
s = s.concat(" 17");                   // the variable points to a new object
System.out.println(s + " | " + t);

Map<Object, Integer> map = new HashMap<>();
List<String> listKey = new ArrayList<>(List.of("a"));
map.put("a", 1);
map.put(listKey, 2);
listKey.add("b");                      // a mutable key: its hashCode changed
System.out.println("String key: " + map.get("a") + ", changed List key: " + map.get(listKey));`,
        rt: "The variable changes, the object does not",
        after: F(
          ["**Aur immutable classes?** Wrapper classes (`Integer`), `BigDecimal`, `LocalDate`, `List.of()`.", "**Other immutable classes?** The wrapper classes (`Integer`), `BigDecimal`, `LocalDate`, `List.of()`."],
          ["**`final String` aur immutable mein farak?** `final` variable ko dobara assign hone se rokta hai; immutable object ko badalne se.", "**`final String` vs immutable?** `final` stops the variable from being reassigned; immutable stops the object from changing."],
          ["**Password `char[]` mein kyun?** String memory mein GC tak rehta hai aur mitaya nahi ja sakta; `char[]` ko use ke baad overwrite kar sakte ho.", "**Why keep a password in a `char[]`?** A String stays in memory until GC and cannot be wiped; you can overwrite a `char[]` after use."],
        ),
        say: L("'Immutable object ki state banne ke baad nahi badalti. String immutable hai taaki pool mein safely share ho, security bani rahe, thread-safe ho, aur hashCode cache ho sake jo HashMap key ke liye achha hai. Badlav wale methods naya String dete hain.'", "'The state of an immutable object does not change after creation. String is immutable so it can be shared safely in the pool, for security, for thread safety, and so its hashCode can be cached, which is good for HashMap keys. Methods that change it return a new String.'") }),

      Q("1.8", {
        a: L("**String pool** heap ka ek special hissa hai jahan har literal ki **ek hi copy** rehti hai. `\"java\"` likha to JVM pehle pool mein dekhta hai. `new String(\"java\")` hamesha **naya object** banata hai. `intern()` pool wali copy ka reference deta hai (na ho to daal deta hai).",
          "The **String pool** is a special part of the heap that keeps **one copy** of each literal. When you write `\"java\"`, the JVM looks in the pool first. `new String(\"java\")` always makes a **new object**. `intern()` returns the reference of the pooled copy (and adds it if missing)."),
        fig: D.stringPool,
        run: j`String a = "java", b = "java";
String c = new String("java");
System.out.println("a == b          " + (a == b));
System.out.println("a == c          " + (a == c));
System.out.println("a == c.intern() " + (a == c.intern()));`,
        rt: "Literal, new and intern()",
        after: F(
          ["**`new String(\"java\")` se kitne objects?** 1 ya 2: ek heap mein hamesha, aur ek pool mein agar literal pehle se nahi tha.", "**How many objects does `new String(\"java\")` create?** 1 or 2: always one on the heap, plus one in the pool if the literal was not there."],
          ["**Pool kahan hai?** Java 7 se heap mein (pehle PermGen), isliye unused strings GC ho sakte hain.", "**Where is the pool?** On the heap since Java 7 (PermGen before), so unused strings can be garbage collected."],
          ["**intern() kab?** Lakhon repeated strings (city, status) mein memory bachane ke liye; zaroorat measure karke.", "**When to use intern()?** To save memory with millions of repeated strings (city, status), after measuring the need."],
        ),
        say: L("'Pool heap mein hota hai aur har literal ki ek copy rakhta hai, isliye do same literals == se bhi true hain. new String alag object banata hai. intern pool wala reference return karta hai.'", "'The pool is on the heap and keeps one copy of each literal, so two equal literals are true even with ==. new String makes a separate object. intern returns the pooled reference.'") }),

      Q("1.10", {
        a: L("Rule: `==` **reference** compare karta hai, `equals()` **content**. Phir ek sawaal poocho: yeh string **compile time** pe bani ya **runtime** pe? Compile-time constant pool mein jaata hai.",
          "The rule: `==` compares **references**, `equals()` compares **content**. Then ask one question: was this string made at **compile time** or at **runtime**? A compile-time constant goes to the pool."),
        run: j`String a = "java";
String c = new String("java");
String d = "ja" + "va";            // the compiler joins it: "java"
String part = "ja";
String e = part + "va";            // runtime: new object
final String fixed = "ja";
String f = fixed + "va";           // final constant: joined by the compiler

System.out.println("1. " + (a == c));
System.out.println("2. " + a.equals(c));
System.out.println("3. " + (a == d));
System.out.println("4. " + (a == e));
System.out.println("5. " + (a == f));
System.out.println("6. " + (a == e.intern()));
System.out.println("7. " + a == "7. java");      // + runs before ==`,
        rt: "7 predictions: write your answers, then Run",
        after: [{ t: "table", rows: [
          ["Line", "Output", "Why"],
          ["1", "false", "new String is a separate object"],
          ["2", "true", "Same content"],
          ["3", "true", "Constant expression, same pooled object"],
          ["4", "false", "part is a variable: joined at runtime"],
          ["5", "true", "A final constant is known to the compiler"],
          ["6", "true", "intern() returns the pooled one"],
          ["7", "false (without '7. ')", "(\"7. \" + a) == \"7. java\": a runtime string vs a literal"],
        ] }],
        bad: [L("Real code mein String ko `==` se compare karna. Hamesha `equals()`, ya null-safe `Objects.equals(a, b)`.", "Comparing Strings with `==` in real code. Always use `equals()`, or the null-safe `Objects.equals(a, b)`.")],
        say: L("'== reference check karta hai, equals content. Literals aur compile-time constants pool mein same object hain; new String aur runtime concatenation naya object dete hain, isliye == false.'", "'== checks the reference, equals the content. Literals and compile-time constants are the same object in the pool; new String and runtime concatenation give a new object, so == is false.'") }),

      Q("1.5", {
        a: L("Text badalna nahi hai to `String`. Baar-baar jodna hai to `StringBuilder`. `StringBuffer` wahi kaam **synchronized** methods se karta hai, isliye slow; aaj rarely chahiye.",
          "If the text does not change, `String`. If you append many times, `StringBuilder`. `StringBuffer` does the same with **synchronized** methods, so it is slower; you rarely need it today."),
        table: [
          ["Point", "String", "StringBuilder", "StringBuffer"],
          ["Mutable", "No", "Yes", "Yes"],
          ["Thread-safe", "Yes (immutable)", "No", "Yes (synchronized)"],
          ["Speed in a loop", "Slow, O(n^2) copying", "Fastest", "Slower than StringBuilder"],
          ["equals() compares content", "Yes", "No (reference)", "No (reference)"],
          ["Use", "Constants, keys", "Building text in one thread", "Old code, a shared buffer"],
        ],
        run: j`String s = "";
int copied = 0;
for (int i = 0; i < 1000; i++) { copied += s.length(); s += "x"; }    // copies the old text each time
System.out.println("String +=      copied " + copied + " characters");

StringBuilder sb = new StringBuilder();
StringBuilder same = sb.append("a").append("b").insert(0, "[").append("]").reverse();
System.out.println("StringBuilder  " + sb + ", same object: " + (sb == same));

StringBuffer buf = new StringBuffer();
Runnable r = () -> { for (int i = 0; i < 1000; i++) buf.append('x'); };
Thread t1 = new Thread(r), t2 = new Thread(r);
t1.start(); t2.start(); t1.join(); t2.join();
System.out.println("StringBuffer   length from 2 threads: " + buf.length());`,
        rt: "Copying cost, chaining, thread safety",
        after: F(
          ["**`a + b + c` slow hai?** Ek line mein nahi, compiler optimize karta hai. **Loop** mein problem hai.", "**Is `a + b + c` slow?** Not on one line, the compiler optimises it. The problem is in a **loop**."],
          ["**Default capacity?** 16; bhar jaaye to lagbhag double + 2. Size pata ho to `new StringBuilder(n)`.", "**Default capacity?** 16; when full it grows to about double + 2. If you know the size, `new StringBuilder(n)`."],
        ),
        say: L("'String immutable hai. StringBuilder mutable aur fast hai par thread-safe nahi. StringBuffer mutable aur synchronized hai isliye slow. Loop mein concatenation ke liye main StringBuilder use karta hoon.'", "'String is immutable. StringBuilder is mutable and fast but not thread-safe. StringBuffer is mutable and synchronized, so it is slower. For concatenation in a loop I use StringBuilder.'") }),

      Q("1.6", {
        a: L("Paanch rules. Aakhri do hi interview ka asli sawaal hain.", "Five rules. The last two are the real interview question."),
        fig: D.defensive,
        how: [
          L("Class `final` (koi subclass behaviour na badle).", "Make the class `final` (no subclass can change the behaviour)."),
          L("Saare fields `private final`.", "All fields `private final`."),
          L("Setters nahi; badlav chahiye to naya object do (`withPrice(...)`).", "No setters; for a change return a new object (`withPrice(...)`)."),
          L("Constructor mein mutable field ki **copy** rakho.", "In the constructor keep a **copy** of a mutable field."),
          L("Getter se copy ya unmodifiable view do.", "Return a copy or an unmodifiable view from the getter."),
        ],
        run: j`final class Order {
    private final String id;
    private final List<String> items;
    private final Date created;                          // Date is mutable

    Order(String id, List<String> items, Date created) {
        this.id = id;
        this.items = List.copyOf(items);                 // copy in, already unmodifiable
        this.created = new Date(created.getTime());      // copy in
    }
    List<String> getItems() { return items; }
    Date getCreated() { return new Date(created.getTime()); }   // copy out
    Order withId(String newId) { return new Order(newId, items, created); }
    public String toString() { return id + " " + items + " " + created.getTime(); }
}
record Tag(List<String> names) {                         // a record is final, but only shallowly immutable
    Tag { names = List.copyOf(names); }
}
List<String> list = new ArrayList<>(List.of("pen"));
Date d = new Date(1000);
Order o = new Order("o1", list, d);
list.add("hacked");                                      // attack 1: through the constructor argument
d.setTime(0);
o.getCreated().setTime(0);                               // attack 2: through the getter
try { o.getItems().add("hacked"); } catch (UnsupportedOperationException e) { System.out.println("list is read-only"); }
System.out.println(o);
System.out.println(o.withId("o2"));
System.out.println(new Tag(list));`,
        rt: "Try to break it: the object does not change",
        after: F(
          ["**Record immutable hai?** Shallow: fields final hain, par list bahar se badal sakti hai. Compact constructor mein `List.copyOf` karo.", "**Is a record immutable?** Shallowly: its fields are final, but a list can be changed from outside. Use `List.copyOf` in the compact constructor."],
          ["**`List.copyOf` deep copy hai?** Nahi. Elements mutable hain to unki bhi copy chahiye.", "**Is `List.copyOf` a deep copy?** No. If the elements are mutable, copy them too."],
          ["**`Collections.unmodifiableList` se farak?** Woh view hai: original badla to view bhi badla dikhega.", "**How is `Collections.unmodifiableList` different?** It is a view: if the original changes, the view shows it."],
        ),
        bad: [L("Sirf `final` field likh ke rukna: `final List` mein `add()` phir bhi hota hai.", "Stopping at `final` fields: you can still call `add()` on a `final List`.")],
        say: L("'Class final, fields private final, setters nahi. Mutable fields ki constructor mein defensive copy aur getter se bhi copy ya unmodifiable collection. Java 17 mein record use karta hoon, aur list ho to compact constructor mein List.copyOf.'", "'The class is final, fields are private final, there are no setters. For mutable fields I take a defensive copy in the constructor and return a copy or an unmodifiable collection from the getter. In Java 17 I use a record, with List.copyOf in the compact constructor for a list.'") }),

      Q("1.21", {
        a: L("**Shallow:** naya object, par andar ke objects **wahi** (reference copy). **Deep:** andar ke objects bhi naye. Ghar ki chaabi ki copy = shallow (ghar ek hi). Naya ghar banana = deep.",
          "**Shallow:** a new object, but the **same** inner objects (references are copied). **Deep:** the inner objects are new too. Copying a house key = shallow (still one house). Building a new house = deep."),
        fig: D.copies,
        run: j`class Address { String city; Address(String city) { this.city = city; } }
class User {
    String name; Address address;
    User(String name, Address address) { this.name = name; this.address = address; }
    User shallow() { return new User(name, address); }
    User deep()    { return new User(name, new Address(address.city)); }   // copy the inner object too
}
User original = new User("Asha", new Address("Pune"));
User shallow = original.shallow();
User deep = original.deep();
original.address.city = "Delhi";
System.out.println("shallow: " + shallow.address.city);
System.out.println("deep:    " + deep.address.city);`,
        rt: "Change the original, look at both copies",
        after: F(
          ["**`clone()` kaunsa hai?** Default shallow, aur `Cloneable` chahiye. Copy constructor behtar hai.", "**Which one is `clone()`?** Shallow by default, and it needs `Cloneable`. A copy constructor is better."],
          ["**`new ArrayList<>(list)`?** Shallow: list nayi, elements wahi.", "**`new ArrayList<>(list)`?** Shallow: a new list, the same elements."],
          ["**Bade object ka deep copy?** Copy constructors, MapStruct, ya JSON serialize / deserialize (slow).", "**Deep copy of a large object?** Copy constructors, MapStruct, or JSON serialise / deserialise (slow)."],
        ),
        say: L("'Shallow copy mein nested objects shared rehte hain, deep copy mein unki bhi copy banti hai. Object.clone default shallow hai. Main copy constructor prefer karta hoon. Sab fields immutable hon to shallow hi kaafi hai.'", "'In a shallow copy nested objects are shared; in a deep copy they are copied too. Object.clone is shallow by default. I prefer a copy constructor. If all fields are immutable, a shallow copy is enough.'") }),
      Q("1.13", {
        a: L("Do hisson mein yaad rakho: **shared** (heap, metaspace) aur **per thread** (stack, PC register, native stack).", "Remember two groups: **shared** (heap, metaspace) and **per thread** (stack, PC register, native stack)."),
        fig: D.jvmMemory,
        run: j`class User { String name; User(String name) { this.name = name; } }

static void rename(User u, int age) {     // new frame: copies of the reference and of the int
    u.name = "Ravi";                      // same heap object: the caller sees it
    u = new User("Neha");                 // only this frame's reference changes
    age = 99;                             // only this frame's int changes
}
User u = new User("Asha");                // u: on the stack, the User object: on the heap
int age = 25;                             // on the stack
rename(u, age);
System.out.println(u.name + " " + age);`,
        rt: "Stack frames and heap objects: predict the output",
        table: [
          ["Option", "Sets"],
          ["-Xms / -Xmx", "Initial / maximum heap"],
          ["-Xss", "Stack size per thread"],
          ["-XX:MaxMetaspaceSize", "Metaspace limit (unlimited by default)"],
          ["-XX:MaxRAMPercentage=75", "Heap as a share of container memory"],
        ],
        after: F(
          ["**Java pass by value hai ya reference?** Hamesha **by value**; object ke case mein reference ki value copy hoti hai.", "**Is Java pass by value or by reference?** Always **by value**; for an object the value of the reference is copied."],
          ["**Static variable kahan?** Java 8 se heap mein, class ke `Class` object ke saath. Class metadata metaspace mein.", "**Where are static variables?** On the heap since Java 8, with the `Class` object. Class metadata is in metaspace."],
          ["**PermGen vs Metaspace?** PermGen (Java 7 tak) fixed size JVM memory; Metaspace (Java 8+) native memory, khud badhta hai.", "**PermGen vs Metaspace?** PermGen (up to Java 7) had a fixed size inside the JVM; Metaspace (Java 8+) is native memory and grows by itself."],
          ["**StackOverflowError vs OutOfMemoryError?** Pehla: recursion bahut gehri. Doosra: heap ya metaspace bhar gaya.", "**StackOverflowError vs OutOfMemoryError?** The first: recursion too deep. The second: the heap or metaspace is full."],
        ),
        say: L("'Heap mein objects, sab threads share karte hain aur GC yahin chalta hai. Metaspace mein class metadata, native memory mein. Har thread ka apna stack hota hai jisme method frames, local variables aur references, aur PC register jo current instruction batata hai.'", "'The heap has objects, is shared by all threads, and is where GC works. Metaspace holds class metadata in native memory. Each thread has its own stack with method frames, local variables and references, and a PC register that points to the current instruction.'") }),

      Q("1.1", {
        a: L("GC un objects ki memory wapas leta hai jin tak **GC roots** se koi raasta nahi. Roots: chalte methods ke local variables, static fields, live threads. **Stop-the-world (STW):** GC ka kuch kaam karte waqt saare app threads rukte hain; collector ka goal yeh pause chhota rakhna hai.",
          "GC frees the memory of objects that **cannot be reached from GC roots**. Roots: local variables of running methods, static fields, live threads. **Stop-the-world (STW):** all app threads stop while GC does some of its work; a collector tries to keep this pause short."),
        fig: [D.reachable, D.generations],
        table: [
          ["Point", "G1 (default since Java 9)", "ZGC"],
          ["Idea", "Heap in equal regions, collects the fullest garbage first", "Almost all work runs together with the app"],
          ["Pauses", "Goal 200 ms by default, usually tens of ms", "Under 1 ms, even with a very large heap"],
          ["Cost", "Balanced", "More CPU and memory headroom"],
          ["Use it for", "Most Spring Boot services", "Latency-critical apps, big heaps"],
          ["Turn on", "Nothing to do", "-XX:+UseZGC (Java 21: add -XX:+ZGenerational)"],
        ],
        note: L("Aur collectors: **Serial** (chhoti app, 1 CPU), **Parallel** (batch jobs, max throughput). CMS Java 14 mein hata diya gaya.", "Other collectors: **Serial** (small apps, 1 CPU), **Parallel** (batch jobs, best throughput). CMS was removed in Java 14."),
        how: [
          L("**Measure:** GC log on karo: pause time, frequency, GC ke baad heap kitni bachi.", "**Measure:** turn on the GC log: pause time, frequency, heap used after GC."),
          L("**Heap size:** pehla tuning yahi hai. GC ke baad ka live data ka 2-3 guna achha start hai.", "**Heap size:** the first thing to tune. 2 to 3 times the live data after GC is a good start."),
          L("**Allocation kam karo:** badi lists, loop mein String, unnecessary boxing.", "**Allocate less:** large lists, String building in loops, needless boxing."),
          L("**Phir flags:** `-XX:MaxGCPauseMillis`, ya collector badlo.", "**Then flags:** `-XX:MaxGCPauseMillis`, or change the collector."),
        ],
        code: j`java -Xms2g -Xmx2g \
     -XX:+UseG1GC -XX:MaxGCPauseMillis=200 \
     -Xlog:gc*:file=/var/log/app/gc.log:time,uptime:filecount=5,filesize=20m \
     -XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/var/log/app \
     -jar app.jar

jstat -gcutil <pid> 1000        # live view: E, S, O = % used; YGC, FGC = number of collections`,
        ct: "Production flags and a live check",
        after: F(
          ["**Memory leak Java mein kaise?** Object ki zaroorat nahi par reference bacha hai: static map, `ThreadLocal`, listeners, bina limit ka cache.", "**How can Java leak memory?** The object is not needed but a reference remains: a static map, a `ThreadLocal`, listeners, an unlimited cache."],
          ["**`System.gc()`?** Sirf request hai, guarantee nahi. Production code mein mat likho.", "**`System.gc()`?** Only a request, not a guarantee. Do not use it in production code."],
          ["**Minor vs Full GC?** Minor sirf young generation, fast. Full poori heap, lamba pause: baar-baar ho to leak ya chhoti heap.", "**Minor vs full GC?** Minor covers only the young generation and is fast. Full covers the whole heap with a long pause: if it repeats, there is a leak or the heap is too small."],
          ["**Weak / Soft reference?** `WeakReference` agle GC mein ja sakta hai; `SoftReference` memory kam hone pe.", "**Weak / soft references?** A `WeakReference` can go at the next GC; a `SoftReference` when memory is low."],
        ),
        bad: [L("'Object null karte hi delete ho jaata hai' bolna. Woh sirf eligible hota hai; GC kab chalega JVM decide karta hai.", "Saying 'an object is deleted as soon as you set it to null'. It only becomes eligible; the JVM decides when GC runs.")],
        say: L("'GC roots se jo objects reachable nahi, woh collect hote hain, circular references bhi. Heap young aur old generation mein hai kyunki zyada tar objects jaldi marte hain. G1 default hai, region based, pause goal ke saath. ZGC lagbhag sab kaam concurrently karta hai, pause 1 ms se kam, par CPU zyada. Tuning mein pehle GC logs, phir heap size, allocation kam, aur aakhir mein flags.'",
          "'Objects that are not reachable from GC roots are collected, including circular references. The heap has a young and an old generation because most objects die early. G1 is the default, region-based, with a pause goal. ZGC does almost all work concurrently with pauses under 1 ms, but uses more CPU. For tuning: GC logs first, then heap size, less allocation, and flags last.'") }),

      Q("1.22", {
        a: L("ClassLoader `.class` ko memory mein laata hai, tab jab class **pehli baar chahiye** (lazy). Teen built-in hain, aur rule hai **parent delegation**: pehle parent se poocho.",
          "A ClassLoader brings a `.class` into memory when the class is **first needed** (lazily). There are three built-in ones, and the rule is **parent delegation**: ask the parent first."),
        fig: D.loaders,
        how: [
          L("**Loading:** bytecode padho, `Class` object banao.", "**Loading:** read the bytecode, create the `Class` object."),
          L("**Linking:** verify (bytecode safe hai?), prepare (static fields default value), resolve (references).", "**Linking:** verify (is the bytecode safe?), prepare (static fields get default values), resolve (references)."),
          L("**Initialization:** static fields aur `static` blocks chalte hain, ek hi baar.", "**Initialization:** static fields and `static` blocks run, only once."),
        ],
        run: j`class Config {
    static { System.out.println("  Config initialized"); }
    static final int MAX = 10;               // compile-time constant
    static String env = "prod";
}
class MyLoader extends ClassLoader {
    MyLoader(ClassLoader parent) { super(parent); }
    protected Class<?> findClass(String name) throws ClassNotFoundException {   // only if the parents fail
        System.out.println("  parents did not find " + name + ", my turn");
        throw new ClassNotFoundException(name);
    }
}
System.out.println("String is loaded by: " + String.class.getClassLoader() + " (null = bootstrap)");

System.out.println("Constant: " + Config.MAX);        // does not initialize the class
System.out.println("Static field:");
System.out.println("  " + Config.env);                // initializes it

MyLoader loader = new MyLoader(ClassLoader.getSystemClassLoader());
System.out.println("Load String: same class = " + (loader.loadClass("java.lang.String") == String.class));
try {
    loader.loadClass("com.shop.Missing");
} catch (ClassNotFoundException e) {
    System.out.println("  ClassNotFoundException: " + e.getMessage());
}`,
        rt: "Lazy initialization and parent delegation",
        after: F(
          ["**ClassNotFoundException vs NoClassDefFoundError?** Pehla checked exception: `Class.forName()` ko naam nahi mila. Doosra Error: compile ke waqt class thi, runtime pe nahi (missing jar).", "**ClassNotFoundException vs NoClassDefFoundError?** The first is a checked exception: `Class.forName()` did not find the name. The second is an Error: the class was there at compile time but not at runtime (a missing jar)."],
          ["**Custom ClassLoader kahan?** Tomcat (har app alag), plugins, hot reload.", "**Where are custom ClassLoaders used?** Tomcat (each app is separate), plugins, hot reload."],
          ["**Same class do loaders se?** JVM ke liye alag classes hain: `ClassCastException` aa sakta hai.", "**The same class from two loaders?** The JVM treats them as different classes: you can get a `ClassCastException`."],
          ["**Extension ClassLoader?** Java 8 tak ka naam; Java 9 se Platform ClassLoader.", "**The Extension ClassLoader?** The name up to Java 8; since Java 9 it is the Platform ClassLoader."],
        ),
        say: L("'Bootstrap core JDK classes, Platform baaki JDK modules, aur Application classpath ki classes load karta hai. Parent delegation mein request pehle parent ko jaati hai, isse core classes safe rehti hain aur duplicate load nahi hoti. Phases: loading, linking, initialization, aur yeh lazy hota hai.'", "'Bootstrap loads core JDK classes, Platform loads other JDK modules, and Application loads classes on the classpath. With parent delegation the request goes to the parent first, which protects core classes and avoids loading twice. The phases are loading, linking and initialization, and it is lazy.'") }),

      Q("1.12", {
        a: L("Naam milte hain, kaam alag. Sirf yaad rakho: **keyword, block, method**.", "Similar names, different jobs. Just remember: **keyword, block, method**."),
        table: [
          ["Word", "What", "Purpose"],
          ["final", "Keyword", "Variable: assigned once. Method: not overridden. Class: not extended"],
          ["finally", "Block after try", "Cleanup, runs with or without an exception"],
          ["finalize()", "Method of Object", "Called before GC, maybe. Deprecated since Java 9: do not use"],
        ],
        run: j`static int tricky() {
    int x = 1;
    try { return x; }                       // the value 1 is saved here
    finally { x = 2; System.out.println("finally runs after return"); }
}
class Resource implements AutoCloseable {
    public void close() { System.out.println("closed automatically"); }
}
System.out.println("tricky() = " + tricky());

try (Resource r = new Resource()) {         // better than finally for closing
    throw new IllegalStateException("boom");
} catch (IllegalStateException e) {
    System.out.println("caught " + e.getMessage());
} finally {
    System.out.println("finally");
}

final List<String> list = new ArrayList<>();
list.add("ok");                             // the object can change, the variable cannot
System.out.println(list);`,
        rt: "return + finally, try-with-resources, final list",
        after: F(
          ["**finally kab nahi chalta?** `System.exit()`, JVM crash / kill, ya try mein infinite loop.", "**When does finally not run?** `System.exit()`, a JVM crash / kill, or an infinite loop in try."],
          ["**finally mein return?** Exception aur try ka return dono chhup jaate hain. Kabhi mat likho.", "**A return in finally?** It hides both the exception and the return of try. Never write it."],
          ["**finalize ki jagah?** `AutoCloseable` + try-with-resources, ya `Cleaner`.", "**What replaces finalize?** `AutoCloseable` + try-with-resources, or `Cleaner`."],
        ),
        say: L("'final keyword hai: variable, method, class pe. finally block hai jo cleanup ke liye almost hamesha chalta hai. finalize GC se pehle call hone wala method tha, deprecated hai; ab try-with-resources use karte hain.'", "'final is a keyword for variables, methods and classes. finally is a block for cleanup that almost always runs. finalize was a method called before GC and is deprecated; now we use try-with-resources.'") }),

      Q("1.4", {
        a: L("**Serialization** = object ko bytes mein badalna (file, network, cache). **Deserialization** = wapas object. `Serializable` marker interface hai (koi method nahi), JVM sab karta hai. `Externalizable` mein tum khud likhte ho kya save hoga.",
          "**Serialization** = turning an object into bytes (file, network, cache). **Deserialization** = back to an object. `Serializable` is a marker interface (no methods), the JVM does everything. With `Externalizable` you write what to save yourself."),
        table: [
          ["Point", "Serializable", "Externalizable"],
          ["Methods", "None (marker)", "writeExternal, readExternal"],
          ["Who does the work", "JVM, by reflection", "You"],
          ["Constructor on read", "Not called for this class", "Public no-arg constructor is required"],
          ["Size and speed", "Bigger, slower", "Smaller, faster if written well"],
          ["transient", "Skips the field", "Has no meaning"],
        ],
        pts: [
          L("**`serialVersionUID`:** class ka version number. Na likho to compiler class se nikalta hai; class badli to purana data `InvalidClassException` deta hai. Khud `1L` likho.", "**`serialVersionUID`:** the version number of the class. If you do not write it, it is computed from the class; after a change old data fails with `InvalidClassException`. Write `1L` yourself."),
          L("**`transient`:** field save nahi hota (password, connection). Wapas aane pe `null` / `0`.", "**`transient`:** the field is not saved (password, connection). When read back it is `null` / `0`."),
          L("**`static`:** save nahi hota, class ka hai.", "**`static`:** not saved, it belongs to the class."),
        ],
        run: j`import java.nio.charset.StandardCharsets;

class Person { String country = "India"; }                 // the parent is NOT Serializable

class User extends Person implements Serializable {
    private static final long serialVersionUID = 1L;
    String name; transient String password; static int count = 7;
    User(String name, String password) { this.name = name; this.password = password; country = "Nepal"; }
}
class Cart implements Serializable { Object item = new Object(); }   // a field that is not Serializable

static byte[] write(Object o) throws IOException {
    ByteArrayOutputStream bytes = new ByteArrayOutputStream();
    try (ObjectOutputStream out = new ObjectOutputStream(bytes)) { out.writeObject(o); }
    return bytes.toByteArray();
}
byte[] data = write(new User("Asha", "secret"));
System.out.println("password in the bytes: " + new String(data, StandardCharsets.ISO_8859_1).contains("secret"));

User u = (User) new ObjectInputStream(new ByteArrayInputStream(data)).readObject();
System.out.println("name=" + u.name + ", password=" + u.password);
System.out.println("country=" + u.country + "  (the parent constructor ran again)");

try { write(new Cart()); }
catch (NotSerializableException e) { System.out.println("NotSerializableException: " + e.getMessage()); }`,
        rt: "transient, non-serializable parent and field",
        after: F(
          ["**Security risk?** Untrusted bytes deserialize karna remote code execution tak ja sakta hai. `ObjectInputFilter` lagao, ya JSON / Protobuf use karo.", "**A security risk?** Deserializing untrusted bytes can lead to remote code execution. Use an `ObjectInputFilter`, or JSON / Protobuf instead."],
          ["**Singleton serialize kiya to?** Do objects ban jaate hain. `readResolve()` ya enum singleton.", "**What about a serialized singleton?** You get two objects. Use `readResolve()` or an enum singleton."],
          ["**Aaj kahan dikhta hai?** HTTP session replication, Redis ka default JDK serializer. REST aur Kafka mein JSON / Avro.", "**Where do you still see it?** HTTP session replication, the default JDK serializer for Redis. REST and Kafka use JSON / Avro."],
        ),
        say: L("'Serialization object ko byte stream banata hai. Serializable marker hai aur JVM handle karta hai; Externalizable mein full control aur public no-arg constructor chahiye. serialVersionUID version compatibility ke liye, transient sensitive fields skip karne ke liye. Untrusted data deserialize nahi karta; services ke beech JSON ya Avro use karta hoon.'",
          "'Serialization turns an object into a byte stream. Serializable is a marker handled by the JVM; Externalizable gives full control and needs a public no-arg constructor. serialVersionUID is for version compatibility, transient skips sensitive fields. I never deserialize untrusted data; between services I use JSON or Avro.'") }),

      Q("1.18", {
        a: L("Rule: **poori file memory mein mat lao**. `Files.readAllLines()` 10 GB pe `OutOfMemoryError` dega. Line by line padho aur **batch** mein process karo.",
          "The rule: **do not load the whole file into memory**. `Files.readAllLines()` on 10 GB gives an `OutOfMemoryError`. Read line by line and process in **batches**."),
        fig: D.bigFile,
        table: [
          ["Way", "Memory", "Use it for"],
          ["Files.readAllLines / readString", "Whole file", "Small files only"],
          ["BufferedReader.readLine", "One line + buffer", "Text and CSV, the safe default"],
          ["Files.lines (Stream)", "One line + buffer", "filter / map style; close it"],
          ["InputStream + byte[] buffer", "The buffer", "Binary files, copying"],
          ["FileChannel / MappedByteBuffer", "OS page cache", "Random access, very large files"],
          ["Spring Batch", "One chunk", "Production jobs: restart, skip, retry"],
        ],
        run: j`static int saved = 0, batches = 0, bad = 0;
static void saveBatch(List<Integer> batch) { saved += batch.size(); batches++; }

static void process(Reader source) throws IOException {
    List<Integer> batch = new ArrayList<>(1000);
    try (BufferedReader br = new BufferedReader(source)) {
        String line;
        while ((line = br.readLine()) != null) {          // one line in memory
            try {
                batch.add(Integer.parseInt(line.split(",")[1]));
            } catch (RuntimeException e) { bad++; continue; }   // one bad row must not stop the job
            if (batch.size() == 1000) { saveBatch(batch); batch.clear(); }
        }
        if (!batch.isEmpty()) saveBatch(batch);           // the last, smaller batch
    }
}
StringBuilder csv = new StringBuilder();                  // stands in for a file
for (int i = 1; i <= 2500; i++) csv.append(i).append(',').append(i % 1000 == 0 ? "oops" : i * 2).append('\n');
process(new StringReader(csv.toString()));
System.out.println("saved " + saved + " rows in " + batches + " batches, bad rows " + bad);`,
        rt: "Line by line, in batches, with bad rows skipped",
        code: j`// A real file
process(Files.newBufferedReader(Path.of("orders.csv")));          // UTF-8

// Stream version: try-with-resources, because the stream holds the file open
try (Stream<String> lines = Files.lines(Path.of("app.log"))) {
    long errors = lines.filter(l -> l.contains("ERROR")).count();
}

// Upload in Spring Boot: stream it, do not call file.getBytes()
@PostMapping("/import")
public void upload(@RequestParam MultipartFile file) throws IOException {
    process(new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8));
}`,
        ct: "The same code with real files",
        after: F(
          ["**Aur tez?** Ek thread padhe, bounded queue se worker threads process karein; DB mein JDBC batch insert (`hibernate.jdbc.batch_size`) ya PostgreSQL `COPY`.", "**Faster still?** One thread reads and worker threads process through a bounded queue; for the DB use JDBC batch inserts (`hibernate.jdbc.batch_size`) or PostgreSQL `COPY`."],
          ["**Beech mein crash hua?** Last processed line / chunk save karo aur wahin se restart. Spring Batch yeh khud karta hai.", "**It crashed halfway?** Save the last processed line / chunk and restart from there. Spring Batch does this for you."],
          ["**10 GB file sort karni ho?** External sort: chunks sort karke temp files, phir `PriorityQueue` se merge.", "**Sort a 10 GB file?** External sort: sort chunks into temp files, then merge them with a `PriorityQueue`."],
          ["**10 GB ki ek hi line ho?** `readLine()` bhi fail hoga; fixed size buffer se padho.", "**What if 10 GB is a single line?** `readLine()` fails too; read with a fixed-size buffer."],
        ),
        bad: [L("Entities ko ek hi transaction / persistence context mein jodte jaana: memory phir bhi bhar jaati hai. Har batch ke baad `flush()` + `clear()`.", "Adding all entities to one transaction / persistence context: memory still fills up. Call `flush()` + `clear()` after each batch.")],
        say: L("'File ko poora memory mein nahi laata. BufferedReader ya Files.lines se line by line, try-with-resources ke saath, aur 1000 ka batch bana ke DB mein. Bad rows log karke skip. CPU heavy processing ho to bounded queue ke saath worker threads. Production import ke liye Spring Batch, kyunki restart aur retry milta hai.'",
          "'I never load the whole file into memory. I read line by line with BufferedReader or Files.lines in try-with-resources, and save to the DB in batches of 1000. Bad rows are logged and skipped. For CPU-heavy processing, worker threads with a bounded queue. For production imports Spring Batch, because it gives restart and retry.'") }),
];
