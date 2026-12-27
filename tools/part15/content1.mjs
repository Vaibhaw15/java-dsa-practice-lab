// Part 15 content, sections 0-4. Prose: `code` and **bold** are converted by build-part15.mjs.
const j = String.raw;

export const intro = {
  num: 15,
  title: "INTERVIEW CODING PREP",
  subtitle: "Most-asked Java interview programs: class design, strings, arrays, numbers, streams, threads, DSA, design patterns, SOLID. Har topic: samjho, code chalao, yaad rakhne ka trick",
  intro: [
    "⭐ = sabse zyada poocha jaata hai: pehle yeh karo",
    "Har topic: idea, steps, runnable code, complexity, common mistakes, yaad kaise rakhein",
    "Class design, Strings, Arrays, Numbers, Java 8 Streams, Multithreading, DSA",
    "Design patterns, SOLID, baaki patterns ki definitions, last-day revision sheet",
  ],
};

export const sections = [
  // ------------------------------------------------------------------ s0
  {
    title: "Kaise practice karein (yaad rakhne ka system)",
    blocks: [
      { t: "p", x: "Yeh part interview ke **most-asked programs** ka collection hai. Har program ka code chalta hai, aur neeche likha output guide ka output hai. Aapka code wahi print kare to green **Matches the guide** badge aata hai." },
      { t: "sub", x: "4 step ka tareeka (har topic ke liye)" },
      { t: "ol", items: [
        "1. **Samjho:** \"Samjho (idea)\" padho. Idea ek line mein bol sako, tabhi aage badho.",
        "2. **Chalao:** Run dabao, output dekho. Ek-do cheez badal ke dobara chalao (input badlo, edge case daalo).",
        "3. **Bina dekhe likho:** `From memory` button dabao, code chhupa jayega. Khud likho aur Run karo. Output match hua to topic practiced mark ho jayega.",
        "4. **Dohrao:** Aaj, 3 din baad, 7 din baad phir `From memory` se likho (spaced repetition). Teesri baar mein code dimaag mein baith jaata hai.",
      ] },
      { t: "sub", x: "Code yaad nahi karna, pattern yaad karna hai" },
      { t: "p", x: "Zyada tar programs 6-7 patterns se bante hain. Pattern pakad liya to code khud ban jaata hai:" },
      { t: "table", rows: [
        ["Pattern", "Kab", "Example programs"],
        ["Two pointers (l, r)", "Reverse, palindrome, sorted array", "Reverse string, palindrome, merge sorted, zeros end"],
        ["Count / frequency (int[26] ya HashMap)", "\"Kitni baar\", duplicate, anagram", "Char count, first non-repeating, anagram, duplicates"],
        ["HashMap lookup (complement)", "\"Pair dhundho\" O(n) mein", "Two Sum"],
        ["Running variable (max, sum)", "Ek pass mein answer", "Second largest, Kadane, missing number"],
        ["Reverse trick", "Rotate", "Array rotate, words reverse"],
        ["Slow / fast pointer", "Linked list", "Loop detect, middle of list"],
        ["Stack", "Brackets, last-in first-out", "Balanced brackets"],
      ] },
      { t: "sub", x: "Interview mein bolne ka order" },
      { t: "ol", items: [
        "1. Question dohrao aur ek example lo (input -> output).",
        "2. Pehle brute force batao aur uski complexity.",
        "3. Phir better approach (pattern ka naam lo: \"HashMap se O(n) kar sakte hain\").",
        "4. Code likho, phir ek chhote example pe dry run karo.",
        "5. Edge cases bolo: empty, null, ek element, duplicates, negative numbers.",
      ] },
      { t: "remember", x: "⭐ wale topics pehle khatam karo: yeh lagbhag har interview mein aate hain. Baaki topics doosre round ke liye." },
    ],
  },

  // ------------------------------------------------------------------ s1
  {
    title: "Class design",
    topics: [
      {
        name: "Immutable class", star: true,
        idea: [
          "Immutable object ek baar ban gaya to uski value **kabhi nahi badalti**. `String`, `Integer`, `LocalDate` sab immutable hain.",
          "Fayde: thread-safe (lock ki zaroorat nahi), HashMap key ke liye safe, cache kar sakte hain.",
        ],
        steps: [
          "1. Class ko `final` banao (koi subclass bana ke badal na sake).",
          "2. Saare fields `private final`.",
          "3. Setter **nahi**.",
          "4. Constructor mein mutable cheez (List, Date, array) ki **copy** lo.",
          "5. Getter mein bhi copy ya unmodifiable view do. \"Badalna\" ho to naya object return karo (`withSalary()`).",
        ],
        code: j`final class Employee {
    private final String name;
    private final int salary;
    private final List<String> skills;

    Employee(String name, int salary, List<String> skills) {
        this.name = name;
        this.salary = salary;
        this.skills = List.copyOf(skills);      // defensive copy (unmodifiable)
    }

    String getName() { return name; }
    int getSalary() { return salary; }
    List<String> getSkills() { return skills; }  // already unmodifiable

    Employee withSalary(int newSalary) {         // "change" = naya object
        return new Employee(name, newSalary, skills);
    }

    public String toString() { return name + " " + salary + " " + skills; }
}

List<String> s = new ArrayList<>(List.of("Java", "SQL"));
Employee e = new Employee("Ravi", 50000, s);
s.add("Hacking");                       // bahar ki list badli
System.out.println(e);                  // object pe koi asar nahi

Employee e2 = e.withSalary(60000);
System.out.println(e + " | " + e2);

try {
    e.getSkills().add("Spring");
} catch (UnsupportedOperationException ex) {
    System.out.println("Cannot modify skills");
}`,
        title: "Immutable Employee",
        cx: "Har \"change\" naya object banata hai. Copy O(n) hai (n = list size).",
        mistakes: [
          "List seedha assign kar di (`this.skills = skills`): bahar wala list badal ke object badal sakta hai.",
          "Getter mein original mutable list return kar di.",
          "Class `final` nahi banayi: subclass method override karke mutable bana sakta hai.",
        ],
        remember: "**\"Final Private, Setter Nahi, Copy Andar, Copy Bahar.\"** Java 16+ mein `record Employee(String name, int salary) {}` bhi immutable hai (par List field ki copy phir bhi khud karni padti hai).",
      },
      {
        name: "Singleton (thread-safe + enum)", star: true,
        idea: [
          "Poore application mein class ka **sirf ek object**. Jaise: DB connection pool, logger, config.",
          "Teen tareeke yaad rakho: **double-checked locking**, **Bill Pugh holder class**, **enum** (sabse best).",
        ],
        steps: [
          "1. Constructor `private` (bahar se `new` band).",
          "2. `static` field mein ek hi instance.",
          "3. `static getInstance()` se do.",
          "4. Thread-safe: `volatile` + do baar null check + `synchronized` block. Ya holder class. Ya enum.",
        ],
        code: j`class DbConnection {                       // 1) Double-checked locking
    private static volatile DbConnection instance;
    private DbConnection() { System.out.println("DbConnection created"); }

    static DbConnection getInstance() {
        if (instance == null) {                    // check 1: har baar lock na lena pade
            synchronized (DbConnection.class) {
                if (instance == null) {            // check 2: doosra thread bana to nahi chuka?
                    instance = new DbConnection();
                }
            }
        }
        return instance;
    }
}

class Config {                                // 2) Bill Pugh holder: lazy, lock nahi
    private Config() { System.out.println("Config created"); }
    private static class Holder {
        static final Config INSTANCE = new Config();   // pehli getInstance() pe load hota hai
    }
    static Config getInstance() { return Holder.INSTANCE; }
}

enum AppLogger {                              // 3) Enum: reflection + serialization safe
    INSTANCE;
    void log(String msg) { System.out.println("LOG: " + msg); }
}

Thread t1 = new Thread(() -> DbConnection.getInstance());
Thread t2 = new Thread(() -> DbConnection.getInstance());
t1.start(); t2.start();
t1.join(); t2.join();
System.out.println(DbConnection.getInstance() == DbConnection.getInstance());
System.out.println(Config.getInstance() == Config.getInstance());
AppLogger.INSTANCE.log("app started");`,
        title: "3 thread-safe singletons",
        cx: "getInstance() O(1). Double-checked locking mein lock sirf pehli baar lagta hai.",
        mistakes: [
          "`volatile` bhool gaye: doosra thread aadha-bana (partially constructed) object dekh sakta hai.",
          "Sirf ek null check: do thread ek saath andar aake do object bana dete hain.",
          "Reflection (`setAccessible(true)`) aur serialization normal singleton tod dete hain. Enum ko nahi tod sakte.",
        ],
        remember: "**\"Private constructor, static instance, static getter.\"** Thread-safe ke liye: **\"V-2-S\"** = Volatile, 2 null check, Synchronized. Best answer: \"enum Singleton { INSTANCE; }\" (Effective Java, Joshua Bloch).",
      },
      {
        name: "equals() aur hashCode()", star: true,
        idea: [
          "`==` reference compare karta hai (same object?). `equals()` content compare karta hai (same value?).",
          "**Contract:** do object `equals` hain to unka `hashCode` **same hona hi chahiye**. Ulta zaroori nahi (same hash, alag object ho sakte hain: collision).",
          "HashMap / HashSet pehle `hashCode` se bucket dhundhte hain, phir `equals` se match. Sirf equals override kiya to HashSet duplicates rakh lega.",
        ],
        steps: [
          "1. `this == o` to true.",
          "2. `o == null` ya class alag to false.",
          "3. Cast karo aur important fields compare karo.",
          "4. `hashCode()` mein wahi fields: `Objects.hash(x, y)`.",
        ],
        code: j`class Point {
    final int x, y;
    Point(int x, int y) { this.x = x; this.y = y; }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;                          // same reference
        if (o == null || getClass() != o.getClass()) return false;
        Point p = (Point) o;
        return x == p.x && y == p.y;                         // fields compare
    }

    @Override
    public int hashCode() {
        return Objects.hash(x, y);                           // wahi fields jo equals mein
    }
}

class BadPoint {                                             // sirf equals, hashCode nahi
    final int x, y;
    BadPoint(int x, int y) { this.x = x; this.y = y; }
    @Override
    public boolean equals(Object o) {
        if (!(o instanceof BadPoint)) return false;
        BadPoint p = (BadPoint) o;
        return x == p.x && y == p.y;
    }
}

Point a = new Point(1, 2), b = new Point(1, 2);
System.out.println(a == b);               // false: alag objects
System.out.println(a.equals(b));          // true: same content

Set<Point> good = new HashSet<>(List.of(a));
good.add(b);
System.out.println("Point set size = " + good.size());

Set<BadPoint> bad = new HashSet<>();
bad.add(new BadPoint(1, 2));
bad.add(new BadPoint(1, 2));
System.out.println("BadPoint set size = " + bad.size());
System.out.println(bad.contains(new BadPoint(1, 2)));`,
        title: "equals + hashCode contract",
        cx: "Achha hashCode -> HashMap get/put O(1). Sab objects ka same hash -> O(n) (ya tree bucket mein O(log n)).",
        mistakes: [
          "`equals(Point p)` likh diya (overload ho gaya, override nahi). Parameter hamesha `Object` hota hai. `@Override` lagao, compiler pakad lega.",
          "equals mein jo field use ki, hashCode mein nahi (ya ulta).",
          "Mutable field se hash banaya aur object HashSet mein daalne ke baad field badal di: object \"kho\" jaata hai.",
        ],
        remember: "**\"equals badla to hashCode badlo: dono jodi mein aate hain.\"** Equal -> same hash (must). Same hash -> equal (zaroori nahi). Order: **same? null? class? fields?**",
      },
      {
        name: "Employee sorting (Comparable, Comparator)", star: true,
        idea: [
          "**Comparable:** class ke andar `compareTo()`. Ek hi \"natural order\" (jaise id se). `Collections.sort(list)`.",
          "**Comparator:** bahar alag object `compare(a, b)`. Kitne bhi orders (salary, name, dept). Java 8: `Comparator.comparing(...)`.",
          "Return: negative = a pehle, 0 = barabar, positive = b pehle.",
        ],
        steps: [
          "1. Natural order: `implements Comparable<Employee>` aur `compareTo` mein `Integer.compare(id, o.id)`.",
          "2. Custom: `Comparator.comparing(Employee::getName)`.",
          "3. Ulta: `.reversed()`. Tie todne ke liye: `.thenComparing(...)`.",
        ],
        code: j`class Employee implements Comparable<Employee> {
    int id; String name; String dept; int salary;
    Employee(int id, String name, String dept, int salary) {
        this.id = id; this.name = name; this.dept = dept; this.salary = salary;
    }
    String getName() { return name; }
    String getDept() { return dept; }
    int getSalary() { return salary; }

    @Override
    public int compareTo(Employee o) {          // natural order: id
        return Integer.compare(this.id, o.id);
    }
    public String toString() { return id + "-" + name + "-" + salary; }
}

List<Employee> list = new ArrayList<>(List.of(
    new Employee(3, "Ravi", "IT", 60000),
    new Employee(1, "Anita", "HR", 45000),
    new Employee(4, "Mohan", "IT", 60000),
    new Employee(2, "Zara", "Sales", 70000)));

Collections.sort(list);                                     // Comparable
System.out.println("By id:      " + list);

list.sort(Comparator.comparing(Employee::getName));          // Comparator
System.out.println("By name:    " + list);

list.sort(Comparator.comparingInt(Employee::getSalary).reversed()
        .thenComparing(Employee::getName));                 // salary desc, phir name
System.out.println("Salary desc:" + list);

list.sort(new Comparator<Employee>() {                       // purana (Java 7) tareeka
    public int compare(Employee a, Employee b) {
        return a.getDept().compareTo(b.getDept());
    }
});
System.out.println("By dept:    " + list);`,
        title: "Comparable vs Comparator",
        cx: "Sorting O(n log n). `list.sort` stable hai: barabar elements ka purana order bana rehta hai.",
        mistakes: [
          "`return a.salary - b.salary;` bade/negative numbers pe overflow ho sakta hai. `Integer.compare` use karo.",
          "`comparing(...).reversed()` lambda ke saath type nahi samajhta: `(Employee e) -> e.salary` likho ya method reference use karo.",
          "Comparable mein sirf ek order hota hai. Doosra order chahiye to Comparator.",
        ],
        remember: "**Comparable = \"able\" = khud compare karne ki ability (andar, compareTo, ek order). Comparator = \"ator\" = bahar ka operator (compare, kai orders).** Negative = pehla pehle.",
      },
      {
        name: "Custom exception",
        idea: [
          "Apni business problem ke liye apna exception: `InsufficientBalanceException`. Message saaf hota hai aur alag se catch kar sakte hain.",
          "**Checked** (`extends Exception`): compiler `throws` / `try-catch` force karta hai. Recoverable cheezon ke liye.",
          "**Unchecked** (`extends RuntimeException`): force nahi. Programming galti / invalid input ke liye.",
        ],
        steps: [
          "1. `class XyzException extends Exception` (ya RuntimeException).",
          "2. Constructor jo `super(message)` call kare (cause bhi le sakta hai: `super(msg, cause)`).",
          "3. Method mein `throw new XyzException(...)`, signature mein `throws XyzException`.",
        ],
        code: j`class InsufficientBalanceException extends Exception {      // checked
    private final double shortBy;
    InsufficientBalanceException(String msg, double shortBy) {
        super(msg);
        this.shortBy = shortBy;
    }
    double getShortBy() { return shortBy; }
}

class InvalidAmountException extends RuntimeException {        // unchecked
    InvalidAmountException(String msg) { super(msg); }
}

class Account {
    private double balance;
    Account(double balance) { this.balance = balance; }

    void withdraw(double amount) throws InsufficientBalanceException {
        if (amount <= 0) throw new InvalidAmountException("Amount must be positive: " + amount);
        if (amount > balance)
            throw new InsufficientBalanceException("Balance is " + balance, amount - balance);
        balance -= amount;
        System.out.println("Withdrawn " + amount + ", left " + balance);
    }
}

Account acc = new Account(1000);
try {
    acc.withdraw(300);
    acc.withdraw(900);
} catch (InsufficientBalanceException e) {
    System.out.println("Error: " + e.getMessage() + ", short by " + e.getShortBy());
}
try {
    acc.withdraw(-5);
} catch (InvalidAmountException | InsufficientBalanceException e) {
    System.out.println("Error: " + e.getMessage());
}`,
        title: "Checked + unchecked custom exception",
        cx: "Exception banana mehenga hai (stack trace bharna). Normal flow control ke liye exception mat use karo.",
        mistakes: [
          "`catch (Exception e) {}` khaali chhod diya: error nigal liya, debug impossible.",
          "Original exception chhupa diya. Wrap karte waqt cause pass karo: `new MyException(\"msg\", e)`.",
          "Har cheez ke liye checked exception: caller pareshan ho jaata hai.",
        ],
        remember: "**\"Exception = check karo (checked), Runtime = run pe dikhega (unchecked).\"** Recover kar sakte ho? checked. Programmer ki galti? unchecked.",
      },
      {
        name: "Builder / Factory ka code",
        idea: [
          "**Builder:** bahut saare (optional) parameters ho to constructor `new User(\"a\", null, 0, true, null)` padhna mushkil. Builder se: `User.builder(\"Ravi\").age(25).city(\"Pune\").build()`.",
          "**Static factory method:** constructor ki jagah naam wala static method: `User.guest()`, `List.of()`, `Integer.valueOf()`. Naam se matlab samajh aata hai, cache bhi kar sakte hain.",
          "Pura Factory pattern aur Builder ka detail: **Design patterns** section mein.",
        ],
        steps: [
          "1. Main class ke fields `final`, constructor `private` jo Builder leta hai.",
          "2. `static class Builder`: wahi fields, har setter `this` return kare (chaining).",
          "3. `build()` mein validation karke `new User(this)`.",
        ],
        code: j`class User {
    private final String name;      // required
    private final int age;          // optional
    private final String city;      // optional

    private User(Builder b) { this.name = b.name; this.age = b.age; this.city = b.city; }

    static Builder builder(String name) { return new Builder(name); }
    static User guest() { return builder("guest").build(); }       // static factory method

    static class Builder {
        private final String name;
        private int age;
        private String city = "Unknown";
        Builder(String name) { this.name = name; }
        Builder age(int age) { this.age = age; return this; }       // return this = chaining
        Builder city(String city) { this.city = city; return this; }
        User build() {
            if (age < 0) throw new IllegalStateException("age < 0");
            return new User(this);
        }
    }
    public String toString() { return name + "(" + age + ", " + city + ")"; }
}

User u1 = User.builder("Ravi").age(25).city("Pune").build();
User u2 = User.builder("Anita").build();
System.out.println(u1);
System.out.println(u2);
System.out.println(User.guest());`,
        title: "Builder + static factory",
        cx: "O(1). Extra Builder object banta hai, par code padhne mein bahut aasan.",
        mistakes: [
          "Builder ke setter `this` return nahi karte: chaining nahi hogi.",
          "`build()` mein validation nahi: adhoora object ban jaata hai.",
          "Main class ka public constructor bhi chhod diya: builder bypass ho jaata hai.",
        ],
        remember: "**Builder = \"order dena\": `.size().cheese().build()`.** **Factory = \"dukaan\": naam bolo, object lo.** Builder: `return this`. Factory: `static` method.",
      },
    ],
  },

  // ------------------------------------------------------------------ s2
  {
    title: "Strings",
    topics: [
      {
        name: "Reverse a string (bina reverse() ke)", star: true,
        idea: [
          "String immutable hai, isliye `char[]` banao, **do pointer** (shuru `l`, aakhir `r`) se swap karo, beech tak.",
          "Doosra tareeka: aakhir se loop chala ke `StringBuilder` mein append.",
        ],
        steps: [
          "1. `char[] c = s.toCharArray()`; `l = 0`, `r = length - 1`.",
          "2. Jab tak `l < r`: swap `c[l]`, `c[r]`; `l++`, `r--`.",
          "3. `new String(c)`.",
        ],
        code: j`static String reverse(String s) {
    char[] c = s.toCharArray();
    int l = 0, r = c.length - 1;
    while (l < r) {                    // two pointers, beech tak
        char t = c[l];
        c[l] = c[r];
        c[r] = t;
        l++; r--;
    }
    return new String(c);
}

static String reverseLoop(String s) {
    StringBuilder sb = new StringBuilder();
    for (int i = s.length() - 1; i >= 0; i--) sb.append(s.charAt(i));
    return sb.toString();
}

static String reverseRec(String s) {    // recursion (interview follow-up)
    if (s.length() <= 1) return s;
    return reverseRec(s.substring(1)) + s.charAt(0);
}

System.out.println(reverse("interview"));
System.out.println(reverseLoop("Java 17"));
System.out.println(reverseRec("abc"));
System.out.println("[" + reverse("") + "]");`,
        title: "Reverse: two pointers, loop, recursion",
        cx: "O(n) time, O(n) space (char array). Recursion O(n²) hai (har substring nayi string).",
        mistakes: [
          "Loop mein `result = result + ch` (String concat): har baar nayi string, O(n²). `StringBuilder` use karo.",
          "`i >= 0` ki jagah `i > 0`: pehla character chhoot jaata hai.",
        ],
        remember: "**\"Do pointer, beech mein milo, swap karo.\"** Yahi template palindrome, array reverse, rotate mein bhi aata hai.",
      },
      {
        name: "Palindrome", star: true,
        idea: [
          "Aage se aur peeche se same: `madam`, `racecar`, `121`.",
          "Reverse banane ki zaroorat nahi: do pointer se compare karo, pehla mismatch -> false.",
        ],
        steps: [
          "1. `l = 0`, `r = n - 1`.",
          "2. `charAt(l) != charAt(r)` -> false. Warna `l++`, `r--`.",
          "3. Sentence wala version: letter/digit ke alawa sab skip karo, lowercase mein compare karo.",
        ],
        code: j`static boolean isPalindrome(String s) {
    int l = 0, r = s.length() - 1;
    while (l < r) {
        if (s.charAt(l) != s.charAt(r)) return false;
        l++; r--;
    }
    return true;
}

// "A man, a plan, a canal: Panama" -> sirf letters/digits, case ignore
static boolean isPalindromeSentence(String s) {
    int l = 0, r = s.length() - 1;
    while (l < r) {
        while (l < r && !Character.isLetterOrDigit(s.charAt(l))) l++;
        while (l < r && !Character.isLetterOrDigit(s.charAt(r))) r--;
        if (Character.toLowerCase(s.charAt(l)) != Character.toLowerCase(s.charAt(r))) return false;
        l++; r--;
    }
    return true;
}

static boolean isPalindromeNumber(int x) {
    if (x < 0) return false;
    int orig = x, rev = 0;
    while (x > 0) { rev = rev * 10 + x % 10; x /= 10; }
    return orig == rev;
}

System.out.println(isPalindrome("madam"));
System.out.println(isPalindrome("hello"));
System.out.println(isPalindromeSentence("A man, a plan, a canal: Panama"));
System.out.println(isPalindromeNumber(12321));`,
        title: "Palindrome: string, sentence, number",
        cx: "O(n) time, O(1) extra space.",
        mistakes: [
          "`s == new StringBuilder(s).reverse().toString()`: `==` reference compare karta hai. `equals` use karo.",
          "Case ignore karna bhool gaye (`Madam`).",
          "Andar ke `while` mein `l < r` check nahi: index bahar chala jaata hai.",
        ],
        remember: "**\"Reverse mat banao, dono taraf se milao.\"** Same two-pointer template, bas swap ki jagah compare.",
      },
      {
        name: "Character count (frequency)", star: true,
        idea: [
          "Har character kitni baar aaya. Do tareeke:",
          "Sirf `a-z` ho to **`int[26]`** (index = `ch - 'a'`). Sabse tez.",
          "Koi bhi character ho to **`HashMap<Character, Integer>`**, `merge(ch, 1, Integer::sum)`. Order chahiye to `LinkedHashMap`.",
        ],
        steps: [
          "1. Har char pe loop.",
          "2. Array: `freq[ch - 'a']++`. Map: `map.merge(ch, 1, Integer::sum)`.",
          "3. Print karo jo 0 se zyada hain.",
        ],
        code: j`String s = "programming";

int[] freq = new int[26];                      // 1) array (sirf a-z)
for (char ch : s.toCharArray()) freq[ch - 'a']++;
for (int i = 0; i < 26; i++)
    if (freq[i] > 0) System.out.print((char) ('a' + i) + "=" + freq[i] + " ");
System.out.println();

Map<Character, Integer> map = new LinkedHashMap<>();   // 2) map (insertion order)
for (char ch : s.toCharArray()) map.merge(ch, 1, Integer::sum);
System.out.println(map);

Map<Character, Long> st = s.chars()                    // 3) stream
        .mapToObj(c -> (char) c)
        .collect(Collectors.groupingBy(c -> c, TreeMap::new, Collectors.counting()));
System.out.println(st);`,
        title: "Frequency: int[26], LinkedHashMap, stream",
        cx: "O(n) time. Array O(1) space (26 fixed), map O(k) (k = alag characters).",
        mistakes: [
          "Uppercase / space pe `ch - 'a'` negative ya 26+ ho jaata hai -> ArrayIndexOutOfBounds. Pehle `toLowerCase()` ya map use karo.",
          "`map.put(ch, map.get(ch) + 1)` pehli baar null deta hai -> NullPointerException. `getOrDefault(ch, 0) + 1` ya `merge`.",
        ],
        remember: "**\"Ginti = int[26] ya merge(ch, 1, Integer::sum).\"** Yeh ek counting template anagram, duplicates, first non-repeating sab mein lagta hai.",
      },
      {
        name: "First non-repeating character", star: true,
        idea: [
          "Pehla character jo sirf **ek baar** aaya. `swiss` -> `w`.",
          "**Do pass:** pehle pass mein count karo, doosre pass mein string ke order mein pehla count==1 dhundho.",
        ],
        steps: [
          "1. Pass 1: `freq[ch]++`.",
          "2. Pass 2: string pe dobara loop, pehla `freq == 1` return.",
          "3. Koi nahi mila to `'_'` ya -1.",
        ],
        code: j`static char firstUnique(String s) {
    int[] freq = new int[256];                       // ASCII
    for (char ch : s.toCharArray()) freq[ch]++;      // pass 1: count
    for (char ch : s.toCharArray())                  // pass 2: string ke order mein
        if (freq[ch] == 1) return ch;
    return '_';
}

static Character firstUniqueMap(String s) {
    Map<Character, Integer> m = new LinkedHashMap<>(); // order yaad rakhta hai
    for (char ch : s.toCharArray()) m.merge(ch, 1, Integer::sum);
    for (Map.Entry<Character, Integer> e : m.entrySet())
        if (e.getValue() == 1) return e.getKey();
    return null;
}

System.out.println(firstUnique("swiss"));
System.out.println(firstUnique("leetcode"));
System.out.println(firstUnique("aabb"));
System.out.println(firstUniqueMap("aabbcdc"));`,
        title: "First non-repeating: two passes",
        cx: "O(n) time, O(1) space (256 fixed).",
        mistakes: [
          "Doosra pass `HashMap` pe chalaya: HashMap order nahi rakhta, galat answer. String pe chalao ya `LinkedHashMap`.",
          "Ek hi pass mein answer dene ki koshish: aage aane wala duplicate abhi pata nahi.",
        ],
        remember: "**\"Pehle gino, phir string ke order mein dhundho.\"** Order chahiye = LinkedHashMap.",
      },
      {
        name: "Anagram",
        idea: [
          "Same letters, same ginti, alag order: `listen` / `silent`.",
          "Tareeka 1: dono ko sort karo, compare karo (O(n log n)).",
          "Tareeka 2 (better): `int[26]`: pehli string se `++`, doosri se `--`. Sab 0 = anagram (O(n)).",
        ],
        steps: [
          "1. Length alag -> false.",
          "2. `count[a.charAt(i) - 'a']++`, `count[b.charAt(i) - 'a']--`.",
          "3. Koi bhi count != 0 -> false.",
        ],
        code: j`static boolean isAnagram(String a, String b) {
    if (a.length() != b.length()) return false;
    int[] count = new int[26];
    for (int i = 0; i < a.length(); i++) {
        count[a.charAt(i) - 'a']++;
        count[b.charAt(i) - 'a']--;
    }
    for (int c : count) if (c != 0) return false;
    return true;
}

static boolean isAnagramSort(String a, String b) {
    char[] x = a.replace(" ", "").toLowerCase().toCharArray();
    char[] y = b.replace(" ", "").toLowerCase().toCharArray();
    Arrays.sort(x);
    Arrays.sort(y);
    return Arrays.equals(x, y);
}

System.out.println(isAnagram("listen", "silent"));
System.out.println(isAnagram("rat", "car"));
System.out.println(isAnagramSort("Dormitory", "Dirty room"));`,
        title: "Anagram: count array + sort",
        cx: "Count: O(n) time, O(1) space. Sort: O(n log n).",
        mistakes: [
          "Length check bhool gaye.",
          "Sorted arrays ko `x == y` ya `x.equals(y)` se compare kiya (reference). `Arrays.equals(x, y)` chahiye.",
        ],
        remember: "**\"Ek string se jodo (++), doosri se ghatao (--), sab zero = anagram.\"**",
      },
      {
        name: "Duplicate characters",
        idea: [
          "Kaunse characters ek se zyada baar aaye. Counting template, phir `count > 1` wale print.",
          "Sirf \"duplicate hai ya nahi\" chahiye to `HashSet`: `add()` false de to duplicate.",
        ],
        steps: [
          "1. `LinkedHashMap` mein count (space skip).",
          "2. Jinka count > 1, unhe print.",
        ],
        code: j`String s = "programming language";

Map<Character, Integer> m = new LinkedHashMap<>();
for (char ch : s.toCharArray())
    if (ch != ' ') m.merge(ch, 1, Integer::sum);
m.forEach((ch, c) -> { if (c > 1) System.out.print(ch + "=" + c + " "); });
System.out.println();

Set<Character> seen = new HashSet<>(), dup = new LinkedHashSet<>();
for (char ch : s.toCharArray())
    if (ch != ' ' && !seen.add(ch)) dup.add(ch);      // add false = pehle se tha
System.out.println("Duplicates: " + dup);`,
        title: "Duplicate characters: map + set",
        cx: "O(n) time, O(k) space.",
        mistakes: [
          "Nested loop (har char ke liye poori string): O(n²). Map/set se O(n).",
          "Space ko bhi duplicate gin liya.",
        ],
        remember: "**\"`set.add()` false = duplicate.\"** Count chahiye to map, sirf haan/na chahiye to set.",
      },
      {
        name: "Sentence ke words reverse",
        idea: [
          "`\"Java is fun\"` -> `\"fun is Java\"`. Words ka order ulta, word ke andar letters nahi.",
          "`trim().split(\"\\\\s+\")` (ek ya zyada space pe todo), phir aakhir se jodo.",
        ],
        steps: [
          "1. `String[] w = s.trim().split(\"\\\\s+\")`.",
          "2. `i = w.length - 1` se `0` tak StringBuilder mein append, beech mein space.",
          "3. Follow-up: har word ke letters reverse karo (order same).",
        ],
        code: j`static String reverseWords(String s) {
    String[] w = s.trim().split("\\s+");          // extra spaces bhi handle
    StringBuilder sb = new StringBuilder();
    for (int i = w.length - 1; i >= 0; i--) {
        sb.append(w[i]);
        if (i > 0) sb.append(' ');
    }
    return sb.toString();
}

static String reverseEachWord(String s) {          // "Java is fun" -> "avaJ si nuf"
    StringBuilder out = new StringBuilder();
    for (String w : s.split(" ")) {
        out.append(new StringBuilder(w).reverse()).append(' ');
    }
    return out.toString().trim();
}

System.out.println(reverseWords("Java is fun"));
System.out.println("[" + reverseWords("  the sky   is blue ") + "]");
System.out.println(reverseEachWord("Java is fun"));

List<String> words = Arrays.asList("I love Java".split(" "));
Collections.reverse(words);                         // short tareeka
System.out.println(String.join(" ", words));`,
        title: "Reverse words + reverse each word",
        cx: "O(n) time, O(n) space.",
        mistakes: [
          "`split(\" \")` ek se zyada space pe khaali strings deta hai. `\\\\s+` aur pehle `trim()`.",
          "Aakhir mein extra space chhoot jaata hai.",
        ],
        remember: "**\"Todo (split), ulta chalo, jodo (join).\"** Words ulte = split + ulta loop. Letters ulte = har word pe reverse.",
      },
      {
        name: "Vowels aur consonants count",
        idea: [
          "Har character: letter hai? to vowel (`aeiou`) ya consonant. Digit, space, symbol ko gino mat.",
          "`\"aeiou\".indexOf(ch) != -1` vowel check ka aasan tareeka.",
        ],
        steps: [
          "1. `toLowerCase()`.",
          "2. `Character.isLetter(ch)` nahi to skip.",
          "3. Vowel -> `v++`, warna `c++`.",
        ],
        code: j`String s = "Hello World 2024!";
int vowels = 0, consonants = 0;
for (char ch : s.toLowerCase().toCharArray()) {
    if (!Character.isLetter(ch)) continue;          // digit, space, ! skip
    if ("aeiou".indexOf(ch) != -1) vowels++;
    else consonants++;
}
System.out.println("Vowels = " + vowels + ", Consonants = " + consonants);

long v = s.toLowerCase().chars().filter(c -> "aeiou".indexOf(c) != -1).count();  // stream
System.out.println("Vowels (stream) = " + v);`,
        title: "Vowels / consonants",
        cx: "O(n) time, O(1) space.",
        mistakes: [
          "Uppercase vowel (`E`, `O`) miss kar diye.",
          "Space aur digits ko consonant gin liya.",
        ],
        remember: "**\"Pehle letter hai? Phir vowel hai?\"** Do sawaal, isi order mein.",
      },
      {
        name: "String compression + rotation check", bonus: true,
        idea: [
          "**Compression:** `aaabbc` -> `a3b2c1`. Consecutive same characters gino (run-length encoding).",
          "**Rotation:** `waterbottle` kya `erbottlewat` ka rotation hai? Trick: `(s1 + s1).contains(s2)` aur length same.",
        ],
        steps: [
          "1. Compression: `count = 1`, agla same to `count++`, warna append `ch + count`, reset.",
          "2. Rotation: length same aur `(a + a).contains(b)`.",
        ],
        code: j`static String compress(String s) {
    StringBuilder sb = new StringBuilder();
    int count = 1;
    for (int i = 1; i <= s.length(); i++) {
        if (i < s.length() && s.charAt(i) == s.charAt(i - 1)) count++;
        else {
            sb.append(s.charAt(i - 1)).append(count);
            count = 1;
        }
    }
    return sb.toString();
}

static boolean isRotation(String a, String b) {
    return a.length() == b.length() && (a + a).contains(b);
}

System.out.println(compress("aaabbc"));
System.out.println(compress("abcd"));
System.out.println(isRotation("waterbottle", "erbottlewat"));
System.out.println(isRotation("abcd", "acbd"));`,
        title: "Compression + rotation",
        cx: "Compression O(n). Rotation O(n) (contains average case).",
        mistakes: [
          "Compression mein aakhri group append karna bhool gaye (isliye loop `i <= length` tak).",
        ],
        remember: "**Rotation = \"khud se jodo, andar dhundho\".** Compression = \"jab tak same, gino\".",
      },
    ],
  },

  // ------------------------------------------------------------------ s3
  {
    title: "Arrays",
    topics: [
      {
        name: "Second largest element", star: true,
        idea: [
          "Sort karke `a[n-2]` galat ho sakta hai (duplicates: `{5, 5, 3}`) aur O(n log n) hai.",
          "**Ek pass:** do variable `first`, `second`. Bada mila to `second = first`, `first = naya`. Beech wala mila to sirf `second`.",
        ],
        steps: [
          "1. `first = second = Integer.MIN_VALUE`.",
          "2. `x > first`: `second = first; first = x`.",
          "3. Warna `x > second && x != first`: `second = x`.",
          "4. `second` abhi bhi MIN_VALUE -> second largest nahi hai.",
        ],
        code: j`static int secondLargest(int[] a) {
    int first = Integer.MIN_VALUE, second = Integer.MIN_VALUE;
    for (int x : a) {
        if (x > first) {
            second = first;              // purana first neeche khisko
            first = x;
        } else if (x > second && x != first) {
            second = x;                  // beech wala
        }
    }
    return second;                       // MIN_VALUE = nahi mila
}

System.out.println(secondLargest(new int[]{12, 35, 1, 10, 34, 1}));
System.out.println(secondLargest(new int[]{5, 5, 3}));
System.out.println(secondLargest(new int[]{7, 7, 7}) == Integer.MIN_VALUE ? "No second largest" : "found");

int sl = Arrays.stream(new int[]{12, 35, 1, 10, 34, 1})       // stream version
        .boxed().distinct().sorted(Comparator.reverseOrder()).skip(1).findFirst().orElse(-1);
System.out.println(sl);`,
        title: "Second largest in one pass",
        cx: "O(n) time, O(1) space.",
        mistakes: [
          "`x != first` check nahi: `{5, 5, 3}` mein second = 5 aa jayega.",
          "`first = 0` se shuru kiya: saare negative numbers pe galat.",
        ],
        remember: "**\"Bada aaya to purana neeche khisko.\"** (`second = first; first = x`). Same logic second highest salary mein.",
      },
      {
        name: "Duplicates hatana (remove duplicates)", star: true,
        idea: [
          "**Sorted array, in-place** (LeetCode 26): duplicates saath mein hote hain. Ek pointer `k` jahan agla unique likhna hai.",
          "**Unsorted:** `LinkedHashSet` (order bhi bachta hai) ya stream `distinct()`.",
        ],
        steps: [
          "1. `k = 1`.",
          "2. `i = 1..n-1`: `a[i] != a[k-1]` to `a[k++] = a[i]`.",
          "3. Pehle `k` elements unique hain.",
        ],
        code: j`static int removeDuplicatesSorted(int[] a) {
    if (a.length == 0) return 0;
    int k = 1;                                   // agla unique kahan likhna hai
    for (int i = 1; i < a.length; i++)
        if (a[i] != a[k - 1]) a[k++] = a[i];
    return k;
}

int[] a = {1, 1, 2, 2, 2, 3, 4, 4};
int k = removeDuplicatesSorted(a);
System.out.println(k + " -> " + Arrays.toString(Arrays.copyOf(a, k)));

int[] b = {4, 2, 4, 1, 2, 9};                      // unsorted
Set<Integer> set = new LinkedHashSet<>();
for (int x : b) set.add(x);
System.out.println(set);

System.out.println(Arrays.toString(Arrays.stream(b).distinct().toArray()));`,
        title: "Remove duplicates: in-place + set + stream",
        cx: "In-place: O(n) time, O(1) space. Set: O(n) time, O(n) space.",
        mistakes: [
          "Unsorted array pe sorted wala two-pointer chala diya.",
          "`HashSet` use kiya aur order maang liya: `LinkedHashSet` chahiye.",
        ],
        remember: "**\"k = likhne ki jagah, i = padhne ki jagah.\"** Read pointer aage, write pointer sirf naye pe aage.",
      },
      {
        name: "Two Sum", star: true,
        idea: [
          "Do numbers dhundho jinka sum `target` ho, unke index return karo.",
          "Brute force: har pair O(n²). **Better: HashMap** mein dekhe hue number -> index. Har `x` ke liye check karo `target - x` (complement) map mein hai?",
        ],
        steps: [
          "1. `Map<Integer, Integer> seen`.",
          "2. Har `i`: `need = target - a[i]`.",
          "3. `seen` mein `need` hai -> `{seen.get(need), i}`.",
          "4. Warna `seen.put(a[i], i)`.",
        ],
        code: j`static int[] twoSum(int[] a, int target) {
    Map<Integer, Integer> seen = new HashMap<>();   // number -> index
    for (int i = 0; i < a.length; i++) {
        int need = target - a[i];
        if (seen.containsKey(need)) return new int[]{seen.get(need), i};
        seen.put(a[i], i);                          // check ke BAAD daalo
    }
    return new int[]{-1, -1};
}

static int[] twoSumSorted(int[] a, int target) {   // sorted array: two pointers, O(1) space
    int l = 0, r = a.length - 1;
    while (l < r) {
        int s = a[l] + a[r];
        if (s == target) return new int[]{l, r};
        if (s < target) l++; else r--;
    }
    return new int[]{-1, -1};
}

System.out.println(Arrays.toString(twoSum(new int[]{2, 7, 11, 15}, 9)));
System.out.println(Arrays.toString(twoSum(new int[]{3, 2, 4}, 6)));
System.out.println(Arrays.toString(twoSum(new int[]{3, 3}, 6)));
System.out.println(Arrays.toString(twoSumSorted(new int[]{1, 3, 4, 6, 9}, 10)));`,
        title: "Two Sum: HashMap + two pointers",
        cx: "HashMap: O(n) time, O(n) space. Sorted two pointers: O(n) time, O(1) space.",
        mistakes: [
          "Pehle `put`, phir check: `{3, 2, 4}`, target 6 mein 3 khud se jud jayega (index 0, 0).",
          "Unsorted array pe two-pointer (pehle sort karoge to original index kho jaate hain).",
        ],
        remember: "**\"Jo chahiye (target - x) wo pehle dekha hai?\"** Dekha hai -> mil gaya. Nahi -> yaad rakh lo (map mein daalo).",
      },
      {
        name: "Missing number",
        idea: [
          "`1..n` mein se ek number gayab. **Sum formula:** `n(n+1)/2 - array ka sum`.",
          "Overflow se bachna ho to **XOR**: `x ^ x = 0`, isliye `1..n` aur array ke sab XOR karo, bacha hua = missing.",
        ],
        steps: [
          "1. `n = a.length + 1` (ek kam hai).",
          "2. `expected = (long) n * (n + 1) / 2`.",
          "3. `missing = expected - sum`.",
        ],
        code: j`static int missingSum(int[] a) {
    int n = a.length + 1;
    long expected = (long) n * (n + 1) / 2;     // long: overflow se bacho
    long sum = 0;
    for (int x : a) sum += x;
    return (int) (expected - sum);
}

static int missingXor(int[] a) {
    int n = a.length + 1, x = 0;
    for (int i = 1; i <= n; i++) x ^= i;        // 1..n
    for (int v : a) x ^= v;                     // pairs cancel (v ^ v = 0)
    return x;
}

int[] a = {1, 2, 4, 5, 6};
System.out.println(missingSum(a));
System.out.println(missingXor(a));
System.out.println(missingSum(new int[]{2, 3, 1, 5}));`,
        title: "Missing number: sum + XOR",
        cx: "O(n) time, O(1) space.",
        mistakes: [
          "`n = a.length` le liya (ek number gayab hai, to `n = length + 1`).",
          "`n * (n + 1)` int mein overflow (n bada ho to). `long` use karo.",
        ],
        remember: "**\"Hona chahiye minus hai = gayab.\"** XOR: \"jodi apne aap kat jaati hai\".",
      },
      {
        name: "Zeros end mein le jana (move zeros)",
        idea: [
          "Non-zero ka order same rakhna hai, zeros aakhir mein. **Write pointer** `k`: har non-zero ko `a[k++]` pe likho, baaki jagah 0.",
        ],
        steps: [
          "1. `k = 0`.",
          "2. Har `x != 0`: `a[k++] = x`.",
          "3. `k` se aakhir tak `0` bhar do.",
        ],
        code: j`static void moveZeros(int[] a) {
    int k = 0;
    for (int x : a) if (x != 0) a[k++] = x;     // non-zero aage, order same
    while (k < a.length) a[k++] = 0;            // baaki zeros
}

static void moveZerosSwap(int[] a) {            // ek pass, swap se
    int k = 0;
    for (int i = 0; i < a.length; i++) {
        if (a[i] != 0) {
            int t = a[i]; a[i] = a[k]; a[k] = t;
            k++;
        }
    }
}

int[] a = {0, 1, 0, 3, 12};
moveZeros(a);
System.out.println(Arrays.toString(a));

int[] b = {4, 0, 0, 5, 0, 7};
moveZerosSwap(b);
System.out.println(Arrays.toString(b));`,
        title: "Move zeros: write pointer",
        cx: "O(n) time, O(1) space.",
        mistakes: [
          "Naya array bana liya (in-place maanga tha).",
          "Sort kar diya: non-zero ka order bigad gaya.",
        ],
        remember: "**\"Achhe wale aage likho, baaki zero bhar do.\"** Same write-pointer jo remove duplicates mein tha.",
      },
      {
        name: "Do sorted arrays merge",
        idea: [
          "Dono sorted hain, to har step pe dono ke **chhote** wale ko result mein daalo (merge sort ka merge step).",
        ],
        steps: [
          "1. `i`, `j`, `k` = 0.",
          "2. `a[i] <= b[j]` to `res[k++] = a[i++]`, warna `b[j++]`.",
          "3. Jo array bacha, uske baaki elements copy kar do.",
        ],
        code: j`static int[] merge(int[] a, int[] b) {
    int[] res = new int[a.length + b.length];
    int i = 0, j = 0, k = 0;
    while (i < a.length && j < b.length)
        res[k++] = (a[i] <= b[j]) ? a[i++] : b[j++];
    while (i < a.length) res[k++] = a[i++];      // bacha hua a
    while (j < b.length) res[k++] = b[j++];      // bacha hua b
    return res;
}

// LeetCode 88: nums1 mein jagah hai, peeche se bharo (extra array nahi)
static void mergeInPlace(int[] a, int m, int[] b, int n) {
    int i = m - 1, j = n - 1, k = m + n - 1;
    while (j >= 0) a[k--] = (i >= 0 && a[i] > b[j]) ? a[i--] : b[j--];
}

System.out.println(Arrays.toString(merge(new int[]{1, 3, 5, 7}, new int[]{2, 4, 6, 8, 10})));
int[] x = {1, 2, 3, 0, 0, 0};
mergeInPlace(x, 3, new int[]{2, 5, 6}, 3);
System.out.println(Arrays.toString(x));`,
        title: "Merge two sorted arrays",
        cx: "O(n + m) time. In-place version O(1) extra space.",
        mistakes: [
          "Bache hue elements copy karna bhool gaye.",
          "Dono ko jod ke `Arrays.sort`: O((n+m) log(n+m)), sorted hone ka fayda nahi uthaya.",
        ],
        remember: "**\"Dono ke sir (head) dekho, chhota uthao.\"** In-place: \"peeche se, bada uthao\".",
      },
      {
        name: "Array rotate",
        idea: [
          "Right rotate by k: `{1,2,3,4,5,6,7}`, k=3 -> `{5,6,7,1,2,3,4}`.",
          "**Reverse trick (O(1) space):** poora reverse, phir pehle k reverse, phir baaki reverse.",
        ],
        steps: [
          "1. `k = k % n` (k bada ho sakta hai).",
          "2. reverse(0, n-1).",
          "3. reverse(0, k-1).",
          "4. reverse(k, n-1).",
        ],
        code: j`static void reverse(int[] a, int l, int r) {
    while (l < r) { int t = a[l]; a[l] = a[r]; a[r] = t; l++; r--; }
}

static void rotateRight(int[] a, int k) {
    int n = a.length;
    k %= n;
    reverse(a, 0, n - 1);        // 7 6 5 4 3 2 1
    reverse(a, 0, k - 1);        // 5 6 7 | 4 3 2 1
    reverse(a, k, n - 1);        // 5 6 7 | 1 2 3 4
}

static void rotateLeft(int[] a, int k) {
    rotateRight(a, a.length - k % a.length);
}

int[] a = {1, 2, 3, 4, 5, 6, 7};
rotateRight(a, 3);
System.out.println(Arrays.toString(a));

int[] b = {1, 2, 3, 4, 5};
rotateLeft(b, 2);
System.out.println(Arrays.toString(b));

int[] c = {1, 2, 3};
rotateRight(c, 4);               // k > n
System.out.println(Arrays.toString(c));`,
        title: "Rotate: reverse trick",
        cx: "O(n) time, O(1) space.",
        mistakes: [
          "`k % n` bhool gaye: k > n pe index bahar.",
          "Ek-ek step k baar rotate kiya: O(n·k).",
        ],
        remember: "**\"Poora ulta, phir dono hisse ulte.\"** (Right rotate: pehle k. Left rotate: n - k.)",
      },
      {
        name: "Maximum subarray sum (Kadane)",
        idea: [
          "Lagataar (contiguous) elements ka sabse bada sum.",
          "**Kadane:** har element pe socho: purane sum mein judun ya yahan se naya shuru karun? `cur = max(x, cur + x)`. `best = max(best, cur)`.",
        ],
        steps: [
          "1. `cur = best = a[0]`.",
          "2. `i = 1..`: `cur = max(a[i], cur + a[i])`.",
          "3. `best = max(best, cur)`.",
        ],
        code: j`static int maxSubArray(int[] a) {
    int cur = a[0], best = a[0];
    for (int i = 1; i < a.length; i++) {
        cur = Math.max(a[i], cur + a[i]);   // judo ya naya shuru
        best = Math.max(best, cur);
    }
    return best;
}

static void maxSubArrayWithIndex(int[] a) {   // follow-up: kaunsa subarray?
    int cur = a[0], best = a[0], start = 0, bs = 0, be = 0;
    for (int i = 1; i < a.length; i++) {
        if (a[i] > cur + a[i]) { cur = a[i]; start = i; }
        else cur += a[i];
        if (cur > best) { best = cur; bs = start; be = i; }
    }
    System.out.println("sum " + best + " from " + bs + " to " + be + " " + Arrays.toString(Arrays.copyOfRange(a, bs, be + 1)));
}

int[] a = {-2, 1, -3, 4, -1, 2, 1, -5, 4};
System.out.println(maxSubArray(a));
System.out.println(maxSubArray(new int[]{-3, -1, -2}));   // sab negative
maxSubArrayWithIndex(a);`,
        title: "Kadane's algorithm",
        cx: "O(n) time, O(1) space.",
        mistakes: [
          "`cur = 0, best = 0` se shuru: sab negative hon to 0 aa jaata hai (galat, answer -1 hai).",
        ],
        remember: "**\"Bojh (negative sum) ban gaya to chhod do, naya shuru karo.\"** `cur = max(x, cur + x)`.",
      },
      {
        name: "Majority element (Boyer-Moore voting)", bonus: true,
        idea: [
          "Woh element jo `n/2` se zyada baar aaye. HashMap se O(n) space, **voting** se O(1).",
          "Candidate rakho, same mila to vote++, alag to vote--. Vote 0 to naya candidate.",
        ],
        steps: [
          "1. `count == 0` to `cand = x`.",
          "2. `count += (x == cand) ? 1 : -1`.",
        ],
        code: j`static int majority(int[] a) {
    int cand = 0, count = 0;
    for (int x : a) {
        if (count == 0) cand = x;
        count += (x == cand) ? 1 : -1;
    }
    return cand;          // majority guarantee na ho to dobara gin ke verify karo
}

System.out.println(majority(new int[]{2, 2, 1, 1, 1, 2, 2}));
System.out.println(majority(new int[]{3, 3, 4}));`,
        title: "Boyer-Moore voting",
        cx: "O(n) time, O(1) space.",
        mistakes: ["Majority na ho sakta ho to doosre pass mein count verify nahi kiya."],
        remember: "**\"Election: alag vote ek-doosre ko kaat dete hain, majority bach jaati hai.\"**",
      },
    ],
  },

  // ------------------------------------------------------------------ s4
  {
    title: "Numbers",
    topics: [
      {
        name: "Fibonacci", star: true,
        idea: [
          "`0, 1, 1, 2, 3, 5, 8...` har number = pichhle do ka sum.",
          "Iterative (best, O(n), O(1)). Recursive (simple par O(2ⁿ)). Memoization (recursion + cache = O(n)).",
        ],
        steps: [
          "1. `a = 0, b = 1`.",
          "2. Loop: print `a`; `next = a + b; a = b; b = next`.",
        ],
        code: j`static long fibRec(int n) {                 // O(2^n): same kaam baar-baar
    if (n <= 1) return n;
    return fibRec(n - 1) + fibRec(n - 2);
}

static long[] memo = new long[100];
static long fibMemo(int n) {                // O(n): ek baar nikala, yaad rakha
    if (n <= 1) return n;
    if (memo[n] != 0) return memo[n];
    return memo[n] = fibMemo(n - 1) + fibMemo(n - 2);
}

int n = 10;
long a = 0, b = 1;                          // iterative series
for (int i = 0; i < n; i++) {
    System.out.print(a + " ");
    long next = a + b;
    a = b;
    b = next;
}
System.out.println();
System.out.println("fibRec(10) = " + fibRec(10));
System.out.println("fibMemo(50) = " + fibMemo(50));`,
        title: "Fibonacci: iterative, recursive, memo",
        cx: "Iterative O(n) / O(1). Recursive O(2ⁿ). Memo O(n) time, O(n) space.",
        mistakes: [
          "Recursion mein base case `n <= 1` nahi: StackOverflowError.",
          "`int` use kiya: fib(47) se int overflow. `long` (ya bade ke liye `BigInteger`).",
        ],
        remember: "**\"Pichhle do jodo, aage khisko\"** (`a, b = b, a + b`). Interview mein bolo: \"recursion O(2ⁿ) hai, memo se O(n)\".",
      },
      {
        name: "Prime number", star: true,
        idea: [
          "Prime: sirf 1 aur khud se divide. 2 sabse chhota prime.",
          "**√n tak check kaafi hai:** agar `n = a × b` aur dono √n se bade hon to `a × b > n`. Isliye ek factor √n se chhota hoga.",
          "1 se N tak saare prime chahiye: **Sieve of Eratosthenes**.",
        ],
        steps: [
          "1. `n < 2` -> false.",
          "2. `i = 2; i * i <= n; i++`: `n % i == 0` -> false.",
          "3. Loop khatam -> true.",
        ],
        code: j`static boolean isPrime(int n) {
    if (n < 2) return false;
    for (int i = 2; (long) i * i <= n; i++)     // sirf sqrt(n) tak
        if (n % i == 0) return false;
    return true;
}

static List<Integer> sieve(int n) {             // 2..n ke saare primes
    boolean[] composite = new boolean[n + 1];
    List<Integer> primes = new ArrayList<>();
    for (int i = 2; i <= n; i++) {
        if (composite[i]) continue;
        primes.add(i);
        for (long j = (long) i * i; j <= n; j += i) composite[(int) j] = true;   // multiples kaato
    }
    return primes;
}

System.out.println(isPrime(29) + " " + isPrime(1) + " " + isPrime(49) + " " + isPrime(2));
System.out.println(sieve(50));`,
        title: "Prime check + sieve",
        cx: "isPrime: O(√n). Sieve: O(n log log n).",
        mistakes: [
          "1 ko prime maan liya.",
          "`i < n` tak loop: O(n), bade n pe slow.",
          "`i * i` int overflow: `(long) i * i` likho.",
        ],
        remember: "**\"Root tak dhundo, factor nahi mila to prime.\"** Sieve: \"har prime apne multiples kaat deta hai\".",
      },
      {
        name: "Factorial",
        idea: [
          "`n! = 1 × 2 × ... × n`, `0! = 1`.",
          "20! tak `long` mein aata hai. Usse bada ho to `BigInteger`.",
        ],
        steps: ["1. `res = 1`.", "2. `i = 2..n`: `res *= i`.", "3. Recursive: `n * fact(n - 1)`, base `n <= 1`."],
        code: j`static long fact(int n) {
    long res = 1;
    for (int i = 2; i <= n; i++) res *= i;
    return res;
}

static long factRec(int n) {
    return n <= 1 ? 1 : n * factRec(n - 1);
}

static java.math.BigInteger bigFact(int n) {
    java.math.BigInteger r = java.math.BigInteger.ONE;
    for (int i = 2; i <= n; i++) r = r.multiply(java.math.BigInteger.valueOf(i));
    return r;
}

System.out.println(fact(5) + " " + factRec(0) + " " + fact(20));
System.out.println("25! = " + bigFact(25));`,
        title: "Factorial: loop, recursion, BigInteger",
        cx: "O(n) time. Recursive O(n) stack space.",
        mistakes: ["`int` mein 13! overflow. `long` 20! tak.", "`res = 0` se shuru: hamesha 0."],
        remember: "**\"Guna (multiply) 1 se shuru, jod (sum) 0 se.\"** 0! = 1.",
      },
      {
        name: "Armstrong number",
        idea: [
          "Har digit ki power (digits ki ginti) ka sum = number khud. `153 = 1³ + 5³ + 3³`. `9474 = 9⁴ + 4⁴ + 7⁴ + 4⁴`.",
        ],
        steps: [
          "1. Digits gino: `String.valueOf(n).length()`.",
          "2. `n % 10` se aakhri digit, `n / 10` se hatao.",
          "3. Har digit ki power jodo, original se compare.",
        ],
        code: j`static boolean isArmstrong(int n) {
    int digits = String.valueOf(n).length();
    int sum = 0, x = n;
    while (x > 0) {
        int d = x % 10;                         // aakhri digit
        sum += (int) Math.pow(d, digits);
        x /= 10;                                // aakhri digit hatao
    }
    return sum == n;
}

System.out.println(isArmstrong(153) + " " + isArmstrong(9474) + " " + isArmstrong(123));
for (int i = 1; i <= 1000; i++) if (isArmstrong(i)) System.out.print(i + " ");
System.out.println();`,
        title: "Armstrong number",
        cx: "O(d) per number (d = digits).",
        mistakes: [
          "Hamesha cube (power 3) liya: 4 digit numbers pe galat.",
          "Original `n` ko loop mein badal diya, phir compare kis se karoge? Copy `x` use karo.",
        ],
        remember: "**\"% 10 se digit nikalo, / 10 se hatao.\"** Yeh digit-loop reverse number, digit sum, palindrome number sab mein same hai.",
      },
      {
        name: "Bina third variable ke swap",
        idea: [
          "**Arithmetic:** `a = a + b; b = a - b; a = a - b;`",
          "**XOR:** `a = a ^ b; b = a ^ b; a = a ^ b;` (overflow ka dar nahi).",
        ],
        steps: ["1. Sum (ya XOR) a mein rakho.", "2. Usme se b hatao -> purana a, b mein.", "3. Usme se naya b hatao -> purana b, a mein."],
        code: j`int a = 10, b = 20;
a = a + b;      // 30
b = a - b;      // 10
a = a - b;      // 20
System.out.println("a = " + a + ", b = " + b);

int x = 5, y = 9;
x = x ^ y;
y = x ^ y;      // (x^y)^y = x
x = x ^ y;      // (x^y)^x = y
System.out.println("x = " + x + ", y = " + y);

int p = 3, q = 7;
p = p + q - (q = p);   // one-liner (sirf jaanne ke liye)
System.out.println("p = " + p + ", q = " + q);`,
        title: "Swap without temp",
        cx: "O(1).",
        mistakes: [
          "Arithmetic version bade numbers pe overflow kar sakta hai (Java mein wrap hoke phir bhi sahi aata hai, par interview mein XOR bolo).",
          "XOR swap same variable pe (`a ^= a`) value 0 kar deta hai (array mein `i == j`).",
        ],
        remember: "**\"Jodo, ghatao, ghatao\"** (ya \"XOR teen baar\").",
      },
      {
        name: "Reverse number, GCD, LCM", bonus: true,
        idea: [
          "**Reverse:** `rev = rev * 10 + n % 10`.",
          "**GCD (Euclid):** `gcd(a, b) = gcd(b, a % b)`, `b == 0` pe `a`. **LCM** = `a / gcd × b`.",
        ],
        steps: ["1. Reverse: digit loop.", "2. GCD: jab tak b != 0: `(a, b) = (b, a % b)`."],
        code: j`static int reverse(int n) {
    int rev = 0;
    while (n != 0) { rev = rev * 10 + n % 10; n /= 10; }
    return rev;
}
static int gcd(int a, int b) { return b == 0 ? a : gcd(b, a % b); }
static long lcm(int a, int b) { return (long) a / gcd(a, b) * b; }

System.out.println(reverse(12345) + " " + reverse(-120));
System.out.println(gcd(48, 18) + " " + lcm(4, 6));
int s = 0; for (int x = 9875; x > 0; x /= 10) s += x % 10;
System.out.println("digit sum = " + s);`,
        title: "Reverse, GCD, LCM, digit sum",
        cx: "Reverse O(digits). GCD O(log min(a, b)).",
        mistakes: ["LCM `a * b / gcd` overflow kar sakta hai: pehle divide karo."],
        remember: "**GCD: \"bade ko chhote se divide karo, remainder ke saath dohrao\".**",
      },
    ],
  },
];
