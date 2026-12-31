// Part 21: Interview Q&A. Cards: Collections. Q(id): topic.question, as in questions.json.
import * as D from "./diagrams.mjs";
import { L, Q, F, j } from "./lang.mjs";

export const cards = [
      Q("2.10", {
        a: L("Framework = interfaces + ready-made implementations + algorithms (`Collections.sort`). Do families hain: **`Collection`** (List, Set, Queue) aur **`Map`**.",
          "The framework = interfaces + ready-made implementations + algorithms (`Collections.sort`). There are two families: **`Collection`** (List, Set, Queue) and **`Map`**."),
        fig: D.hierarchy,
        table: [
          ["I need", "Interface", "Usual choice"],
          ["Order and index, duplicates allowed", "List", "ArrayList"],
          ["Unique elements", "Set", "HashSet"],
          ["Unique and sorted", "SortedSet / NavigableSet", "TreeSet"],
          ["First in, first out, or a stack", "Deque", "ArrayDeque"],
          ["Highest priority first", "Queue", "PriorityQueue"],
          ["Look up by key", "Map", "HashMap"],
          ["Shared between threads", "ConcurrentMap / BlockingQueue", "ConcurrentHashMap / ArrayBlockingQueue"],
        ],
        run: j`List<Integer> in = List.of(5, 1, 5, 3);
System.out.println("ArrayList     " + new ArrayList<>(in));
System.out.println("LinkedHashSet " + new LinkedHashSet<>(in));
System.out.println("TreeSet       " + new TreeSet<>(in));

Deque<Integer> d = new ArrayDeque<>(in);
System.out.println("ArrayDeque    first " + d.pollFirst() + ", last " + d.pollLast());

PriorityQueue<Integer> pq = new PriorityQueue<>(in);
System.out.print("PriorityQueue ");
while (!pq.isEmpty()) System.out.print(pq.poll() + " ");
System.out.println();
System.out.println("HashMap is a Collection: " + ((Object) new HashMap<>() instanceof Collection));`,
        rt: "The same 4 numbers in different collections",
        after: F(
          ["**Map Collection kyun nahi?** Collection ek element rakhta hai (`add(e)`), Map key-value jodi (`put(k, v)`). `keySet()`, `values()`, `entrySet()` se Collection milta hai.", "**Why is Map not a Collection?** A Collection holds single elements (`add(e)`), a Map holds pairs (`put(k, v)`). `keySet()`, `values()` and `entrySet()` give you Collections."],
          ["**Collection vs Collections?** Pehla interface, doosra utility class (`sort`, `unmodifiableList`).", "**Collection vs Collections?** The first is an interface, the second a utility class (`sort`, `unmodifiableList`)."],
          ["**Stack class kyun nahi?** `Vector` pe bani hai, har method synchronized. `ArrayDeque` use karo.", "**Why not the Stack class?** It is built on `Vector`, and every method is synchronized. Use `ArrayDeque`."],
          ["**Java 21 mein kya naya?** `SequencedCollection`: `getFirst()`, `getLast()`, `reversed()`.", "**What is new in Java 21?** `SequencedCollection`: `getFirst()`, `getLast()`, `reversed()`."],
        ),
        say: L("'Collection interface ke neeche List, Set aur Queue hain; Map alag hierarchy hai. List ordered aur duplicates allow karti hai, Set unique, Queue processing order ke liye, Map key-value ke liye. Default choices: ArrayList, HashSet, ArrayDeque, HashMap; sorting chahiye to TreeSet ya TreeMap.'",
          "'Under the Collection interface are List, Set and Queue; Map is a separate hierarchy. A List is ordered and allows duplicates, a Set is unique, a Queue is for processing order, a Map is for key-value pairs. My defaults are ArrayList, HashSet, ArrayDeque and HashMap; TreeSet or TreeMap if I need sorting.'") }),

      Q("2.13", {
        a: [
          L("**ArrayList:** khud bada hone wala array. Order rehta hai, index se access. Jaise attendance register: number 5 pe kaun hai?", "**ArrayList:** an array that grows by itself. It keeps the order and gives access by index. Like an attendance register: who is number 5?"),
          L("**HashMap:** key se value. Jaise phone contacts: naam bolo, number milega. Key unique, order ki guarantee nahi.", "**HashMap:** from a key to a value. Like phone contacts: give the name, get the number. Keys are unique and the order is not guaranteed."),
        ],
        table: [
          ["Operation", "ArrayList", "HashMap (average)"],
          ["Read", "get(index): O(1)", "get(key): O(1)"],
          ["Add", "add(x): O(1) amortized", "put(k, v): O(1)"],
          ["Search", "contains(x): O(n)", "containsKey(k): O(1), containsValue(v): O(n)"],
          ["Remove", "remove(index): O(n), shifts", "remove(key): O(1)"],
          ["Duplicates / null", "Both allowed", "Unique keys, one null key, null values allowed"],
        ],
        run: j`List<String> names = new ArrayList<>(List.of("Asha", "Ravi", "Asha", "Neha"));
names.add(1, "Zoya");
System.out.println(names + "  get(2)=" + names.get(2));

Map<String, Integer> count = new HashMap<>();
for (String n : names) count.merge(n, 1, Integer::sum);        // the most common use: counting
System.out.println("Asha appears " + count.get("Asha") + " times");
System.out.println("Unknown: " + count.getOrDefault("Kabir", 0));

List<Integer> nums = new ArrayList<>(List.of(10, 20, 30));     // a trap
nums.remove(1);                                                // index 1
nums.remove(Integer.valueOf(10));                              // the value 10
System.out.println(nums);`,
        rt: "Basics, counting, and the remove() trap",
        after: F(
          ["**10,000 ids mein baar-baar `contains`?** List mein O(n) har baar; pehle `HashSet` banao.", "**Calling `contains` many times on 10,000 ids?** It is O(n) each time on a List; build a `HashSet` first."],
          ["**`Arrays.asList` vs `List.of` vs `ArrayList`?** asList: size fixed, `set` allowed. List.of: immutable, null nahi. ArrayList: sab allowed.", "**`Arrays.asList` vs `List.of` vs `ArrayList`?** asList: fixed size, `set` allowed. List.of: immutable, no nulls. ArrayList: everything allowed."],
        ),
        say: L("'ArrayList dynamic array hai, index se O(1) access, order aur duplicates ke saath. HashMap hash table hai, key se O(1) average access, unique keys. Position chahiye to list, lookup chahiye to map.'", "'ArrayList is a dynamic array with O(1) access by index, keeping order and duplicates. HashMap is a hash table with O(1) average access by key and unique keys. For positions I use a list, for lookups a map.'") }),

      Q("2.7", {
        a: L("Lagbhag hamesha **ArrayList**. LinkedList ka 'insert O(1)' tabhi sach hai jab tum pehle se us node pe ho; beech tak **pahunchna O(n)** hai. List jitni badi, LinkedList utni hi peeche.",
          "Almost always **ArrayList**. The 'O(1) insert' of a LinkedList is true only if you are already at the node; **getting there is O(n)**. The larger the list, the further LinkedList falls behind."),
        fig: D.lists,
        table: [
          ["Operation", "ArrayList", "LinkedList"],
          ["get(i)", "O(1)", "O(n)"],
          ["add at the end", "O(1) amortized", "O(1)"],
          ["add / remove at the start", "O(n), shifts all", "O(1)"],
          ["add / remove in the middle", "O(n), fast array copy", "O(n), slow walk"],
          ["Memory", "Small, some spare space", "Large: a node object per element"],
          ["CPU cache", "Friendly", "Poor"],
        ],
        run: j`static long read(List<Integer> list) {              // get(i) in a loop
    long t = System.nanoTime(), sum = 0;
    for (int i = 0; i < list.size(); i++) sum += list.get(i);
    return System.nanoTime() - t;
}
static long steps(int n) {                          // nodes LinkedList visits (it starts from the closer end)
    long s = 0;
    for (int i = 0; i < n; i++) s += Math.min(i, n - 1 - i) + 1;
    return s;
}
for (int n : new int[]{100, 1000, 10000})
    System.out.println(n + " elements, get(i) loop: ArrayList " + n + " steps, LinkedList " + steps(n));

List<Integer> array = new ArrayList<>(), linked = new LinkedList<>();
for (int i = 0; i < 5000; i++) { array.add(i); linked.add(i); }
read(array); read(linked);                          // warm up
System.out.println("LinkedList is slower: " + (read(linked) > read(array)));`,
        rt: "10x more elements: 10x vs 100x more steps",
        after: F(
          ["**ArrayList kaise badhta hai?** Pehle `add` pe capacity 10, bharne pe 1.5x naya array + copy. Size pata ho to `new ArrayList<>(n)`.", "**How does an ArrayList grow?** Capacity 10 on the first `add`; when full, a new array of 1.5x + a copy. If you know the size, `new ArrayList<>(n)`."],
          ["**LinkedList kab?** Bahut rarely. Queue / stack ke liye bhi `ArrayDeque` tez hai.", "**When is LinkedList right?** Very rarely. Even for a queue / stack `ArrayDeque` is faster."],
          ["**Loop mein beech se bahut saare remove?** `removeIf()`: ArrayList mein ek hi pass, O(n).", "**Removing many elements from the middle in a loop?** `removeIf()`: one pass on an ArrayList, O(n)."],
        ),
        bad: [L("'Insert zyada ho to LinkedList' ratta bolna. Middle insert mein walk O(n) hai, aur real benchmark mein aksar ArrayList hi jeetta hai.", "Reciting 'use LinkedList for many inserts'. A middle insert needs an O(n) walk, and in real benchmarks ArrayList usually wins.")],
        say: L("'Main default ArrayList leta hoon: get O(1), memory kam, cache friendly. LinkedList mein get O(n) hai aur middle insert ke liye bhi walk karna padta hai, isliye list badhne pe gap badhta hai. Dono ends pe add-remove chahiye to ArrayDeque leta hoon, LinkedList nahi.'", "'My default is ArrayList: O(1) get, less memory, cache friendly. In a LinkedList get is O(n), and even a middle insert needs a walk, so the gap grows with the list. If I need to add and remove at both ends I use ArrayDeque, not LinkedList.'") }),

      Q("2.6", {
        a: L("**Comparable:** class khud batati hai uska **natural order** (`compareTo`), ek hi. **Comparator:** bahar se diya gaya order (`compare`), jitne chaho.",
          "**Comparable:** the class itself defines its **natural order** (`compareTo`), only one. **Comparator:** an order given from outside (`compare`), as many as you like."),
        table: [
          ["Point", "Comparable", "Comparator"],
          ["Method", "compareTo(other)", "compare(a, b)"],
          ["Package", "java.lang", "java.util"],
          ["Where", "Inside the class", "Separate class or lambda"],
          ["How many orders", "One", "Many"],
          ["Change the class?", "Yes", "No, works for library classes too"],
          ["Examples", "String, Integer, LocalDate", "Comparator.comparing(...)"],
        ],
        run: j`class Emp implements Comparable<Emp> {
    final String name; final int age; final double salary;
    Emp(String name, int age, double salary) { this.name = name; this.age = age; this.salary = salary; }
    @Override public int compareTo(Emp o) { return Integer.compare(age, o.age); }   // natural order: age
    public String toString() { return name; }
}
List<Emp> list = new ArrayList<>(List.of(new Emp("Ravi", 30, 50), new Emp("Asha", 25, 90), new Emp("Neha", 35, 90)));

Collections.sort(list);
System.out.println("by age:               " + list);
list.sort(Comparator.comparingDouble((Emp e) -> e.salary).reversed().thenComparing(e -> e.name));
System.out.println("salary desc, name:    " + list);

List<String> cities = new ArrayList<>(Arrays.asList("Pune", null, "Delhi"));
cities.sort(Comparator.nullsLast(Comparator.naturalOrder()));
System.out.println("nulls last:           " + cities);

int a = Integer.MIN_VALUE, b = 1;
System.out.println("a - b says smaller:   " + (a - b < 0) + ", Integer.compare: " + (Integer.compare(a, b) < 0));`,
        rt: "Natural order, chained order, nulls, and the subtraction bug",
        after: F(
          ["**`return a.age - b.age` mein problem?** Integer overflow, bade / negative numbers pe galat order. `Integer.compare` use karo.", "**What is wrong with `return a.age - b.age`?** Integer overflow gives the wrong order for large / negative numbers. Use `Integer.compare`."],
          ["**`compareTo` 0 de par `equals` false?** `TreeSet` / `TreeMap` unhe **duplicate** maanenge aur ek gayab ho jaayega. Dono consistent rakho.", "**What if `compareTo` is 0 but `equals` is false?** `TreeSet` / `TreeMap` treat them as **duplicates** and one disappears. Keep the two consistent."],
          ["**TreeSet mein bina Comparable wala object?** `ClassCastException`.", "**An object without Comparable in a TreeSet?** `ClassCastException`."],
        ),
        say: L("'Comparable class ke andar natural order deta hai compareTo se, ek hi. Comparator alag se multiple orders deta hai. Main Comparator.comparing, thenComparing aur reversed use karta hoon, aur subtraction ki jagah Integer.compare taaki overflow na ho.'", "'Comparable gives one natural order inside the class with compareTo. Comparator gives multiple orders from outside. I use Comparator.comparing, thenComparing and reversed, and Integer.compare instead of subtraction to avoid overflow.'") }),

      Q("2.9", {
        a: L("`HashSet` ke andar ek **`HashMap`** hai. Tumhara element uski **key** banta hai, value ek dummy object `PRESENT`. Key unique hoti hai, isliye set bhi.",
          "Inside a `HashSet` there is a **`HashMap`**. Your element becomes the **key**, and the value is a dummy object called `PRESENT`. Keys are unique, so the set is too."),
        fig: D.hashSet,
        run: j`class MySet<E> {                                   // this is really how HashSet works
    private static final Object PRESENT = new Object();
    private final Map<E, Object> map = new HashMap<>();
    boolean add(E e)      { return map.put(e, PRESENT) == null; }
    boolean contains(E e) { return map.containsKey(e); }
    int size()            { return map.size(); }
}
class Raw { int id; Raw(int id) { this.id = id; } }    // no equals / hashCode
record Good(int id) { }                                // both generated

MySet<String> s = new MySet<>();
System.out.println(s.add("A") + " " + s.add("A") + " size=" + s.size());

System.out.println("Raw:  " + new HashSet<>(List.of(new Raw(1), new Raw(1))).size() + " elements");
System.out.println("Good: " + new HashSet<>(List.of(new Good(1), new Good(1))).size() + " element");`,
        rt: "Your own HashSet in 6 lines",
        after: F(
          ["**Duplicate pe purana element replace hota hai?** Nahi. Key wahi purani rehti hai, sirf dummy value dobara set hoti hai.", "**Does a duplicate replace the old element?** No. The old key stays, only the dummy value is set again."],
          ["**null allowed?** Haan, ek.", "**Is null allowed?** Yes, one."],
          ["**Order?** Koi guarantee nahi. Insertion order: `LinkedHashSet`, sorted: `TreeSet`.", "**The order?** Not guaranteed. Insertion order: `LinkedHashSet`, sorted: `TreeSet`."],
          ["**Thread-safe set?** `ConcurrentHashMap.newKeySet()`.", "**A thread-safe set?** `ConcurrentHashMap.newKeySet()`."],
        ),
        say: L("'HashSet andar HashMap use karta hai, element key hota hai aur value constant PRESENT. add pe hashCode se bucket milta hai aur equals se duplicate check hota hai. put null de to naya, warna duplicate aur add false return karta hai. Isliye custom class mein equals aur hashCode dono zaroori hain.'", "'HashSet uses a HashMap inside: the element is the key and the value is a constant, PRESENT. On add, hashCode finds the bucket and equals checks for a duplicate. If put returns null the element is new, otherwise it is a duplicate and add returns false. So a custom class needs both equals and hashCode.'") }),

      Q("2.12", {
        a: L("Dono unique elements rakhte hain. Farak sirf **order** ka: `LinkedHashSet` insertion order yaad rakhta hai, kyunki entries ek **doubly linked list** se judi hoti hain.",
          "Both keep unique elements. The only difference is the **order**: `LinkedHashSet` remembers insertion order, because its entries are joined by a **doubly linked list**."),
        table: [
          ["Point", "HashSet", "LinkedHashSet", "TreeSet"],
          ["Order", "None", "Insertion", "Sorted"],
          ["Built on", "HashMap", "LinkedHashMap", "TreeMap (red-black tree)"],
          ["add / contains", "O(1)", "O(1)", "O(log n)"],
          ["Memory", "Least", "2 more references per entry", "Tree nodes"],
          ["null", "One", "One", "Not with natural order"],
          ["Use", "Only uniqueness", "Remove duplicates, keep the order", "Ranges, sorted output"],
        ],
        run: j`List<String> visited = List.of("home", "cart", "home", "pay", "cart");
System.out.println("LinkedHashSet: " + new LinkedHashSet<>(visited));     // first visit order
System.out.println("TreeSet:       " + new TreeSet<>(visited));

Set<String> s = new LinkedHashSet<>(List.of("a", "b", "c"));
s.add("a");                                  // already there: keeps its place
System.out.println("add again:     " + s);
s.remove("a"); s.add("a");                   // removed first: goes to the end
System.out.println("remove + add:  " + s);
System.out.println("equal sets:    " + new HashSet<>(List.of(1, 2)).equals(new LinkedHashSet<>(List.of(2, 1))));`,
        rt: "Remove duplicates and keep the order",
        say: L("'Dono unique elements rakhte hain aur O(1) hain. HashSet order guarantee nahi karta, LinkedHashSet linked list se insertion order rakhta hai, thodi zyada memory leke. List se duplicates hatane ho aur order bachana ho to LinkedHashSet.'", "'Both keep unique elements in O(1). HashSet guarantees no order; LinkedHashSet keeps insertion order with a linked list, using a little more memory. To remove duplicates from a list and keep the order, I use LinkedHashSet.'") }),

      Q("2.14", {
        a: L("Ek sawaal se chuno: **order chahiye?** Nahi → `HashMap`. Insertion order → `LinkedHashMap`. Sorted keys / range → `TreeMap`. `Hashtable` → naye code mein kabhi nahi.",
          "Choose with one question: **do I need an order?** No → `HashMap`. Insertion order → `LinkedHashMap`. Sorted keys / ranges → `TreeMap`. `Hashtable` → never in new code."),
        table: [
          ["Point", "HashMap", "LinkedHashMap", "TreeMap", "Hashtable"],
          ["Order", "None", "Insertion or access", "Sorted by key", "None"],
          ["get / put", "O(1)", "O(1)", "O(log n)", "O(1), one lock"],
          ["null key", "One", "One", "No (natural order)", "No"],
          ["null value", "Yes", "Yes", "Yes", "No"],
          ["Thread-safe", "No", "No", "No", "Yes, slow"],
          ["Inside", "Buckets + trees", "HashMap + linked list", "Red-black tree", "Buckets"],
          ["Use", "Default", "LRU cache, stable JSON", "Price slabs, time ranges", "Old code only"],
        ],
        run: j`class LruCache<K, V> extends LinkedHashMap<K, V> {        // favourite follow-up
    private final int max;
    LruCache(int max) { super(16, 0.75f, true); this.max = max; }        // true = access order
    @Override protected boolean removeEldestEntry(Map.Entry<K, V> e) { return size() > max; }
}
LruCache<String, Integer> cache = new LruCache<>(2);
cache.put("A", 1); cache.put("B", 2);
cache.get("A");                       // A is now the most recently used
cache.put("C", 3);                    // B goes out
System.out.println("LRU cache:  " + cache);

TreeMap<Integer, String> slab = new TreeMap<>(Map.of(0, "0%", 300000, "5%", 700000, "10%"));
System.out.println("Tax slab:   income 450000 -> " + slab.floorEntry(450000).getValue());
System.out.println("Range:      " + slab.headMap(700000));

for (Map<String, String> m : List.of(new HashMap<String, String>(), new TreeMap<String, String>(), new Hashtable<String, String>())) {
    try { m.put(null, "x"); System.out.println("null key:   " + m.getClass().getSimpleName() + " ok"); }
    catch (NullPointerException e) { System.out.println("null key:   " + m.getClass().getSimpleName() + " NullPointerException"); }
}`,
        rt: "LRU cache, tax slabs, null keys",
        after: F(
          ["**LRU cache thread-safe hai?** Nahi, `get()` bhi order badalta hai. Production mein **Caffeine**.", "**Is that LRU cache thread-safe?** No, even `get()` changes the order. In production use **Caffeine**."],
          ["**Sorted + concurrent?** `ConcurrentSkipListMap`.", "**Sorted + concurrent?** `ConcurrentSkipListMap`."],
          ["**Enum keys?** `EnumMap`: sabse tez aur chhota.", "**Enum keys?** `EnumMap`: the fastest and smallest."],
        ),
        say: L("'HashMap default hai, O(1), koi order nahi. LinkedHashMap insertion ya access order rakhta hai, isse LRU cache banta hai. TreeMap red-black tree hai, sorted keys, O(log n), floorKey jaise range operations. Hashtable legacy hai; thread safety ke liye ConcurrentHashMap.'", "'HashMap is the default, O(1), with no order. LinkedHashMap keeps insertion or access order, so you can build an LRU cache with it. TreeMap is a red-black tree with sorted keys, O(log n), and range operations such as floorKey. Hashtable is legacy; for thread safety I use ConcurrentHashMap.'") }),
      Q("2.4", {
        a: L("**Contract:** `equals()` true hai to `hashCode()` **same hona hi chahiye**. Ulta zaroori nahi: same hashCode wale objects alag ho sakte hain (collision).",
          "**The contract:** if `equals()` is true, `hashCode()` **must be the same**. The reverse is not required: objects with the same hashCode can be different (a collision)."),
        fig: D.contract,
        pts: [
          L("**equals ke rules:** reflexive, symmetric, transitive, consistent, aur `x.equals(null)` false.", "**Rules of equals:** reflexive, symmetric, transitive, consistent, and `x.equals(null)` is false."),
          L("**hashCode ka rule:** object ke equals wale fields na badlein to har call pe same value.", "**Rule of hashCode:** the same value on every call, as long as the fields used in equals do not change."),
          L("**Sirf equals override kiya:** `HashMap.get()` null, `HashSet` mein duplicates, `remove()` kaam nahi karta. Error koi nahi aata, isliye bug chhupa rehta hai.", "**Only equals overridden:** `HashMap.get()` returns null, duplicates in a `HashSet`, `remove()` does nothing. There is no error, so the bug stays hidden."),
        ],
        run: j`class Bad {                                      // only equals()
    final int id; Bad(int id) { this.id = id; }
    @Override public boolean equals(Object o) { return o instanceof Bad b && b.id == id; }
}
class Good {                                     // both, on the same fields
    final int id; Good(int id) { this.id = id; }
    @Override public boolean equals(Object o) {
        if (this == o) return true;
        return o instanceof Good g && g.id == id;
    }
    @Override public int hashCode() { return Objects.hash(id); }
}
Map<Object, String> map = new HashMap<>();
map.put(new Bad(1), "Asha");
map.put(new Good(1), "Ravi");
System.out.println("equals:      " + new Bad(1).equals(new Bad(1)));
System.out.println("Bad:  get()  " + map.get(new Bad(1)));
System.out.println("Good: get()  " + map.get(new Good(1)));

Set<Object> set = new HashSet<>();
set.add(new Bad(1)); set.add(new Bad(1)); set.add(new Good(1)); set.add(new Good(1));
System.out.println("set size:    " + set.size() + " (2 Bad + 1 Good)");`,
        rt: "The silent bug",
        after: F(
          ["**Sirf hashCode override kiya, equals nahi?** Bucket sahi milega, par equals reference compare karega: phir bhi nahi milega.", "**Only hashCode overridden, not equals?** The right bucket is found, but equals compares references: still not found."],
          ["**`hashCode()` hamesha 1 return kare?** Legal hai, par sab ek bucket mein: slow.", "**What if `hashCode()` always returns 1?** Legal, but everything lands in one bucket: slow."],
          ["**JPA entity mein?** Generated `id` save se pehle null hota hai. Business key use karo, ya id-based equals ke saath constant hashCode. Lombok `@Data` entity pe mat lagao.", "**In a JPA entity?** The generated `id` is null before saving. Use a business key, or id-based equals with a constant hashCode. Do not put Lombok `@Data` on an entity."],
          ["**Aasaan tareeka?** `record`: dono khud ban jaate hain.", "**The easy way?** A `record`: both are generated."],
        ),
        say: L("'Agar do objects equals se barabar hain to unka hashCode same hona chahiye; same hashCode ka matlab equal hona nahi. Sirf equals override karne pe do equal objects alag buckets mein jaate hain, HashMap get null deta hai aur HashSet mein duplicates aate hain. Isliye dono hamesha saath, same fields pe; ya record.'", "'If two objects are equal by equals, their hashCode must be the same; the same hashCode does not mean they are equal. If you override only equals, two equal objects go to different buckets, HashMap get returns null and a HashSet holds duplicates. So I always override both on the same fields, or use a record.'") }),

      Q("2.17", {
        a: L("Java rokta nahi, par **mat karo**. Entry purane hash wale bucket mein padi hai; field badla to naya hash doosri jagah dhundhta hai. Entry map mein hai par **milti nahi**, `remove()` bhi nahi hoti: memory leak.",
          "Java does not stop you, but **do not do it**. The entry sits in the bucket of the old hash; after the change, the new hash looks elsewhere. The entry is in the map but **cannot be found** or removed with `remove()`: a memory leak."),
        run: j`class Key {
    int id; Key(int id) { this.id = id; }
    @Override public boolean equals(Object o) { return o instanceof Key k && k.id == id; }
    @Override public int hashCode() { return id; }
}
Map<Key, String> map = new HashMap<>();
Key k = new Key(1);
map.put(k, "Asha");

k.id = 2;                                              // the key changed inside the map
System.out.println("get(same object):  " + map.get(k));
System.out.println("get(new Key(1)):   " + map.get(new Key(1)));   // right bucket, but equals() is false
System.out.println("remove:            " + map.remove(k) + ", size still " + map.size());

k.id = 1;                                              // back to the old value
System.out.println("after restoring:   " + map.get(k));`,
        rt: "The lost entry",
        after: F(
          ["**Aisi entry kaise nikaloge?** Sirf iterate karke (`entrySet().iterator()` + `remove()`), ya naya map banake.", "**How do you get such an entry out?** Only by iterating (`entrySet().iterator()` + `remove()`), or by building a new map."],
          ["**Key badalni ho to?** Pehle `remove`, phir badlo, phir `put`.", "**What if the key must change?** `remove` first, then change it, then `put`."],
          ["**Achhi key kaisi?** Immutable: `String`, `Integer`, `UUID`, enum, record. Value ka mutable hona theek hai.", "**What is a good key?** An immutable one: `String`, `Integer`, `UUID`, an enum, a record. A mutable value is fine."],
        ),
        say: L("'Technically ho sakti hai, par nahi honi chahiye. hashCode wala field badla to lookup galat bucket mein hota hai, get null deta hai aur entry atki rehti hai, jo memory leak hai. Isliye keys immutable rakhta hoon: String, Integer, enum ya record.'", "'Technically yes, but they should not be. If a field used in hashCode changes, the lookup goes to the wrong bucket, get returns null and the entry is stuck, which is a memory leak. So I keep keys immutable: String, Integer, an enum or a record.'") }),

      Q("2.15", {
        a: L("Capacity **16**, load factor **0.75**, threshold **12**. 13vi entry aate hi table **32** ho jaati hai aur sab nodes naye table mein baante jaate hain: O(n) kaam. Isliye size pata ho to pehle hi bata do.",
          "Capacity **16**, load factor **0.75**, threshold **12**. When the 13th entry arrives the table becomes **32** and all nodes are spread over the new table: O(n) work. So if you know the size, give it in advance."),
        fig: D.resize,
        run: j`static int tableSizeFor(int cap) {                   // HashMap rounds up to a power of 2
    int n = 1;
    while (n < cap) n *= 2;
    return n;
}
int capacity = 16, resizes = 0;
for (int size = 1; size <= 10000; size++) {
    if (size > capacity * 0.75) {
        capacity *= 2; resizes++;
        if (resizes <= 3) System.out.println("entry " + size + ": resize to " + capacity);
    }
}
System.out.println("10,000 entries: " + resizes + " resizes, final capacity " + capacity);

System.out.println("new HashMap<>(20)    -> table " + tableSizeFor(20));
System.out.println("new HashMap<>(10000) -> table " + tableSizeFor(10000) + ", threshold " + (int) (tableSizeFor(10000) * 0.75));
int needed = (int) Math.ceil(1000 / 0.75);
System.out.println("for 1000 entries ask for " + needed + " -> table " + tableSizeFor(needed) + ", threshold " + (int) (tableSizeFor(needed) * 0.75));`,
        rt: "Count the resizes",
        after: F(
          ["**0.75 kyun?** Time aur memory ka balance. 1.0: memory bache par collisions zyada. 0.5: tez par aadhi table khaali.", "**Why 0.75?** A balance of time and memory. 1.0: saves memory but gives more collisions. 0.5: faster but half the table is empty."],
          ["**Resize pe hashCode dobara call hota hai?** Nahi, node mein stored hash use hota hai: `hash & oldCap` 0 to wahi index, warna `index + oldCap`.", "**Is hashCode called again on a resize?** No, the hash stored in the node is used: if `hash & oldCap` is 0 the index stays, otherwise `index + oldCap`."],
          ["**Remove karne pe table chhoti hoti hai?** Nahi, kabhi nahi.", "**Does the table shrink after removals?** No, never."],
          ["**1000 entries ke liye `new HashMap<>(1000)`?** Table 1024, threshold 768: phir bhi ek resize. `1000 / 0.75` do, ya Java 19+ mein `HashMap.newHashMap(1000)`.", "**`new HashMap<>(1000)` for 1000 entries?** Table 1024, threshold 768: it still resizes once. Ask for `1000 / 0.75`, or `HashMap.newHashMap(1000)` in Java 19+."],
        ),
        say: L("'Default capacity 16 aur load factor 0.75, yaani 12 entries ke baad agli entry pe resize. Table double hoti hai aur har node ya to usi index pe rehta hai ya index plus old capacity pe jaata hai. Resize O(n) hai, isliye bade map mein initial capacity expected size by 0.75 deta hoon.'", "'The default capacity is 16 and the load factor 0.75, so it resizes on the entry after the 12th. The table doubles and each node keeps its index or moves to index plus old capacity. A resize is O(n), so for a large map I give an initial capacity of expected size divided by 0.75.'") }),

      Q("2.16", {
        a: L("**Nahi.** Do threads ek saath `put` karein to updates **lost** ho sakte hain, `size` galat, aur resize ke dauran entries gayab dikh sakti hain. Java 7 mein to resize ke time infinite loop tak ban jaata tha.",
          "**No.** If two threads `put` at the same time, updates can be **lost**, `size` can be wrong, and entries can seem missing during a resize. In Java 7 a resize could even create an infinite loop."),
        table: [
          ["Option", "How", "When"],
          ["ConcurrentHashMap", "Lock per bucket + CAS", "Default choice"],
          ["Collections.synchronizedMap(map)", "One lock for every call", "You need null keys, or to wrap a LinkedHashMap"],
          ["Map.copyOf / immutable map", "No changes, no problem", "Read-only config"],
          ["Local variable", "Not shared", "Inside one method: a plain HashMap is fine"],
          ["Hashtable", "One lock, old", "Do not use"],
        ],
        run: j`static int count(Map<String, Integer> map, Runnable oneHit) throws InterruptedException {
    Thread[] ts = new Thread[4];
    for (int i = 0; i < 4; i++) {
        ts[i] = new Thread(() -> { for (int k = 0; k < 1000; k++) oneHit.run(); });
        ts[i].start();
    }
    for (Thread t : ts) t.join();
    return map.get("hits");
}
Map<String, Integer> chm = new java.util.concurrent.ConcurrentHashMap<>();
System.out.println("ConcurrentHashMap.merge: " + count(chm, () -> chm.merge("hits", 1, Integer::sum)));

Map<String, Integer> sync = Collections.synchronizedMap(new HashMap<>());
System.out.println("synchronizedMap.merge:   " + count(sync, () -> sync.merge("hits", 1, Integer::sum)));

synchronized (sync) {                                    // iterating needs the lock by hand
    for (var e : sync.entrySet()) System.out.println("iterate: " + e);
}`,
        rt: "Two safe options, 4 threads, 4000 hits",
        after: F(
          ["**Thread-safe map mein bhi race?** Haan: `if (!map.containsKey(k)) map.put(k, v)` do calls hain. `putIfAbsent` / `computeIfAbsent` use karo.", "**Can a thread-safe map still have a race?** Yes: `if (!map.containsKey(k)) map.put(k, v)` is two calls. Use `putIfAbsent` / `computeIfAbsent`."],
          ["**Spring singleton bean mein HashMap field?** Sab request threads share karte hain: `ConcurrentHashMap` chahiye.", "**A HashMap field in a Spring singleton bean?** All request threads share it: you need a `ConcurrentHashMap`."],
        ),
        say: L("'HashMap thread-safe nahi hai, concurrent writes mein updates lost ho sakte hain. Main ConcurrentHashMap use karta hoon, aur compound kaam ke liye uske atomic methods jaise computeIfAbsent aur merge. synchronizedMap bhi hai par poore map pe ek lock leta hai aur iteration mein manual synchronized chahiye.'", "'HashMap is not thread-safe; concurrent writes can lose updates. I use ConcurrentHashMap, with its atomic methods such as computeIfAbsent and merge for compound work. There is also synchronizedMap, but it takes one lock on the whole map and needs manual synchronized for iteration.'") }),

      Q("2.5", {
        a: L("Java 8+ mein structure HashMap jaisa hi hai (buckets, list, tree). Safety teen cheezon se: **CAS** (khaali bucket), **`synchronized` first node pe** (bhara bucket), aur **volatile reads** (bina lock ke `get`).",
          "In Java 8+ the structure is like HashMap (buckets, list, tree). Safety comes from three things: **CAS** (empty bucket), **`synchronized` on the first node** (filled bucket), and **volatile reads** (`get` without a lock)."),
        fig: D.chmPut,
        how: [
          L("**put, khaali bucket:** CAS se node lagao. Doosra thread jeet gaya to loop dobara.", "**put, empty bucket:** set the node with CAS. If another thread wins, the loop tries again."),
          L("**put, bhara bucket:** sirf us bucket ke first node pe lock. Baaki buckets free.", "**put, filled bucket:** lock only the first node of that bucket. Other buckets stay free."),
          L("**get:** node ke `val` aur `next` volatile hain, isliye taaza value bina lock ke dikhti hai.", "**get:** `val` and `next` of a node are volatile, so the latest value is visible without a lock."),
          L("**Resize:** kai threads mil ke karte hain. Move ho chuke bucket pe `ForwardingNode` lagta hai jo naye table ka raasta batata hai.", "**Resize:** several threads share the work. A moved bucket gets a `ForwardingNode` that points to the new table."),
          L("**size:** ek counter pe bheed na ho isliye `baseCount` + `CounterCell[]` (LongAdder jaisa), baad mein jodte hain.", "**size:** to avoid contention on one counter it uses `baseCount` + `CounterCell[]` (like LongAdder) and adds them up."),
        ],
        table: [
          ["Point", "Java 7", "Java 8+"],
          ["Structure", "16 Segments, each a small hash table", "One table of nodes"],
          ["Write lock", "ReentrantLock per segment", "CAS or synchronized per bucket"],
          ["Writers in parallel", "16 by default", "About as many as there are buckets"],
          ["Long chain", "List, O(n)", "Red-black tree, O(log n)"],
        ],
        run: j`import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

ConcurrentHashMap<String, String> cache = new ConcurrentHashMap<>();
AtomicInteger dbCalls = new AtomicInteger();

ExecutorService pool = Executors.newFixedThreadPool(8);
Callable<String> task = () -> cache.computeIfAbsent("user-1", k -> {   // the bucket is locked: runs once
    dbCalls.incrementAndGet();
    return "Asha";
});
List<Future<String>> all = pool.invokeAll(Collections.nCopies(50, task));
pool.shutdown();
System.out.println(all.size() + " requests, " + dbCalls + " DB call, value " + all.get(49).get());

ConcurrentHashMap<String, LongAdder> hits = new ConcurrentHashMap<>();   // counting under heavy load
for (String page : List.of("home", "cart", "home")) hits.computeIfAbsent(page, k -> new LongAdder()).increment();
System.out.println("home hits " + hits.get("home"));`,
        rt: "computeIfAbsent: 50 threads, one DB call",
        after: F(
          ["**`size()` exact kyun nahi?** Ginte waqt doosre threads likh rahe hain. Bade maps ke liye `mappingCount()` (long).", "**Why is `size()` not exact?** Other threads write while it counts. For very large maps use `mappingCount()` (long)."],
          ["**computeIfAbsent mein slow DB call theek hai?** Us bucket ke saare writers ruk jaate hain. Chhota kaam rakho, ya Caffeine. Usi map ko function ke andar badalna mana hai.", "**Is a slow DB call in computeIfAbsent fine?** All writers of that bucket wait. Keep it short, or use Caffeine. Never change the same map inside the function."],
          ["**concurrencyLevel parameter?** Java 8+ mein sirf initial size ka hint.", "**The concurrencyLevel parameter?** Since Java 8 only a hint for the initial size."],
        ),
        bad: [L("Java 8+ ke liye 'segments pe lock' bolna. Woh Java 7 ka design tha.", "Saying 'it locks segments' for Java 8+. That was the Java 7 design.")],
        say: L("'Java 8 se ek hi node table hai. Khaali bucket mein CAS se insert, warna sirf us bucket ke first node pe synchronized. get volatile reads se lock-free hai. Resize mein kai threads help karte hain ForwardingNode ke through, aur count LongAdder jaisa distributed hai. Java 7 mein segment locking thi.'", "'Since Java 8 there is one table of nodes. An empty bucket is filled with CAS, otherwise only the first node of that bucket is synchronized. get is lock-free with volatile reads. Several threads help in a resize through ForwardingNodes, and the count is distributed like a LongAdder. Java 7 used segment locking.'") }),

      Q("2.11", {
        a: L("**Nahi, dono pe `NullPointerException`.** Reason **ambiguity**: `get(k)` null de to do matlab ho sakte hain: key nahi hai, ya value null hai. HashMap mein `containsKey` se check kar lete ho; concurrent map mein dono calls ke beech doosra thread key badal sakta hai, to jawab bharose layak nahi.",
          "**No, both give a `NullPointerException`.** The reason is **ambiguity**: if `get(k)` returns null it could mean that the key is missing or that the value is null. With a HashMap you check `containsKey`; in a concurrent map another thread can change the key between the two calls, so the answer cannot be trusted."),
        run: j`import java.util.concurrent.*;

Map<String, String> plain = new HashMap<>();
plain.put("phone", null);
System.out.println("HashMap get: " + plain.get("phone") + ", containsKey: " + plain.containsKey("phone"));

ConcurrentHashMap<String, Optional<String>> map = new ConcurrentHashMap<>();
for (String[] kv : new String[][]{{null, "x"}, {"phone", null}}) {
    try { new ConcurrentHashMap<String, String>().put(kv[0], kv[1]); }
    catch (NullPointerException e) { System.out.println("CHM put(" + kv[0] + ", " + kv[1] + "): NullPointerException"); }
}
map.put("phone", Optional.empty());                 // "we looked, there is none"
System.out.println("known, but empty: " + map.get("phone"));
System.out.println("never looked up:  " + map.get("email"));`,
        rt: "The ambiguity, and how to store 'no value'",
        after: F(
          ["**'Value nahi hai' store karna ho to?** `Optional.empty()` ya ek special constant object.", "**How do you store 'there is no value'?** `Optional.empty()` or a special constant object."],
          ["**computeIfAbsent mein function null de to?** Exception nahi, bas kuch store nahi hota.", "**What if the function in computeIfAbsent returns null?** No exception, simply nothing is stored."],
        ),
        say: L("'Nahi, null key ya value pe NullPointerException. Kyunki get se null aaye to pata nahi chalega ki key missing hai ya value null, aur concurrent map mein containsKey se verify karna race condition hai.'", "'No, a null key or value gives a NullPointerException. If get returned null you could not tell a missing key from a null value, and checking with containsKey is a race condition in a concurrent map.'") }),

      Q("2.18", {
        a: L("Dono thread-safe hain aur null nahi lete. Farak **lock ke size** ka: Hashtable ek darwaza wali dukaan hai, ek baar mein ek hi customer. ConcurrentHashMap mein har counter alag.",
          "Both are thread-safe and reject null. The difference is the **size of the lock**: Hashtable is a shop with one door, one customer at a time. ConcurrentHashMap has a separate counter for each."),
        table: [
          ["Point", "Hashtable", "ConcurrentHashMap"],
          ["Lock", "The whole map, even for get()", "One bucket; get() takes no lock"],
          ["Speed with many threads", "Slow", "Fast"],
          ["Iterator", "Fail-fast", "Weakly consistent"],
          ["Long chain", "List, O(n)", "Red-black tree, O(log n)"],
          ["Default capacity, growth", "11, then 2n + 1", "16, then 2n"],
          ["Since", "Java 1.0, legacy", "Java 5"],
        ],
        run: j`import java.util.concurrent.*;

static String removeWhileIterating(Map<Integer, String> m) {
    for (int i = 0; i < 5; i++) m.put(i, "v" + i);
    try {
        for (Integer k : m.keySet()) m.remove(k);
        return "ok, " + m.size() + " left";
    } catch (ConcurrentModificationException e) { return "ConcurrentModificationException"; }
}
System.out.println("Hashtable:         " + removeWhileIterating(new Hashtable<>()));
System.out.println("ConcurrentHashMap: " + removeWhileIterating(new ConcurrentHashMap<>()));`,
        rt: "Same code, different iterators",
        say: L("'Hashtable har method pe poore map ka lock leta hai, get pe bhi. ConcurrentHashMap sirf bucket lock karta hai aur reads lock-free hain, isliye scale karta hai. Hashtable legacy hai, naye code mein ConcurrentHashMap.'", "'Hashtable locks the whole map for every method, even get. ConcurrentHashMap locks only one bucket and reads are lock-free, so it scales. Hashtable is legacy; in new code I use ConcurrentHashMap.'") }),

      Q("2.3", {
        a: L("**Fail-fast:** iterate karte waqt collection badli to turant `ConcurrentModificationException`. **Fail-safe:** exception nahi, kyunki iterator copy pe chalta hai ya live badlav sambhal leta hai.",
          "**Fail-fast:** if the collection changes while you iterate, you get a `ConcurrentModificationException` at once. **Fail-safe:** no exception, because the iterator works on a copy or can handle live changes."),
        fig: D.iterators,
        table: [
          ["Point", "Fail-fast", "Fail-safe"],
          ["Examples", "ArrayList, HashMap, HashSet", "CopyOnWriteArrayList, ConcurrentHashMap"],
          ["Works on", "The original + a modCount check", "A snapshot, or the live data without a check"],
          ["Sees new elements", "Throws", "Snapshot: no. Weakly consistent: maybe"],
          ["Cost", "None", "CopyOnWrite copies the array on every write"],
        ],
        run: j`import java.util.concurrent.*;

List<String> fast = new ArrayList<>(List.of("a", "b", "c"));
try {
    for (String s : fast) if (s.equals("a")) fast.add("d");
} catch (ConcurrentModificationException e) {
    System.out.println("ArrayList: " + e.getClass().getSimpleName());
}

List<String> cow = new CopyOnWriteArrayList<>(List.of("a", "b", "c"));
StringBuilder seen = new StringBuilder();
for (String s : cow) { seen.append(s); if (s.equals("a")) cow.add("d"); }
System.out.println("CopyOnWriteArrayList: iterated " + seen + ", list is now " + cow);

Iterator<String> it = cow.iterator();
it.next();
try { it.remove(); }
catch (UnsupportedOperationException e) { System.out.println("remove() on a snapshot iterator: not supported"); }`,
        rt: "Exception vs snapshot",
        after: F(
          ["**Fail-fast ki guarantee hai?** Nahi, best effort. Iske bharose program logic mat likho.", "**Is fail-fast guaranteed?** No, it is best effort. Do not build program logic on it."],
          ["**CopyOnWriteArrayList kab?** Read bahut, write kam: listeners, config.", "**When CopyOnWriteArrayList?** Many reads, few writes: listeners, config."],
        ),
        say: L("'Fail-fast iterator modCount check karta hai aur change milne pe ConcurrentModificationException deta hai, jaise ArrayList aur HashMap. Fail-safe exception nahi deta: CopyOnWriteArrayList snapshot pe chalta hai, ConcurrentHashMap weakly consistent hai, naye changes dikh bhi sakte hain, nahi bhi.'", "'A fail-fast iterator checks modCount and throws ConcurrentModificationException on a change, like ArrayList and HashMap. A fail-safe one does not throw: CopyOnWriteArrayList iterates over a snapshot, and ConcurrentHashMap is weakly consistent, so new changes may or may not be seen.'") }),

      Q("2.8", {
        a: L("Naam se dhoka mat khao: **ek hi thread** mein bhi aata hai. Har structural change (`add`, `remove`) `modCount` badhata hai. Iterator ne shuru mein number note kiya tha; `next()` pe number alag mila to exception.",
          "Do not be fooled by the name: it happens with **a single thread** too. Every structural change (`add`, `remove`) increases `modCount`. The iterator noted the number at the start; if `next()` finds a different one, it throws."),
        table: [
          ["Fix", "When"],
          ["list.removeIf(condition)", "Removing: the simplest"],
          ["iterator.remove()", "Removing with more logic in the loop"],
          ["Collect, then removeAll / addAll", "Adding during iteration"],
          ["stream().filter(...).toList()", "You want a new list"],
          ["ConcurrentHashMap / CopyOnWriteArrayList", "Several threads"],
        ],
        run: j`List<Integer> list = new ArrayList<>(List.of(1, 2, 3, 4));
try {
    for (Integer n : list) if (n == 1) list.remove(n);        // wrong
} catch (ConcurrentModificationException e) {
    System.out.println("for-each + remove: " + e.getClass().getSimpleName());
}

List<Integer> a = new ArrayList<>(List.of(1, 2, 3, 4));
a.removeIf(n -> n % 2 == 0);                                  // fix 1
System.out.println("removeIf:          " + a);

List<Integer> b = new ArrayList<>(List.of(1, 2, 3, 4));
for (Iterator<Integer> it = b.iterator(); it.hasNext(); )     // fix 2
    if (it.next() % 2 == 0) it.remove();
System.out.println("iterator.remove(): " + b);

Map<String, Integer> stock = new TreeMap<>(Map.of("pen", 0, "book", 5));
stock.values().removeIf(q -> q == 0);                         // maps too
System.out.println("map:               " + stock);

List<Integer> tricky = new ArrayList<>(List.of(1, 2, 3));
for (Integer n : tricky) if (n == 2) tricky.remove(n);        // second last: no exception, but 3 is skipped
System.out.println("second last:       " + tricky + " (no exception, by luck)");`,
        rt: "The error, 3 fixes, and the case that hides the bug",
        after: F(
          ["**Second-last remove karne pe exception kyun nahi?** `size` ghat ke cursor ke barabar ho gaya, `hasNext()` false: loop chupke se khatam, aakhri element check hi nahi hua.", "**Why no exception when removing the second last?** `size` drops to the cursor position, `hasNext()` is false: the loop ends silently and the last element is never checked."],
          ["**HashMap mein `put` se hamesha aayega?** Existing key ki value badalna structural change nahi hai: exception nahi. Nayi key pe aayega.", "**Does `put` on a HashMap always cause it?** Changing the value of an existing key is not a structural change: no exception. A new key causes it."],
          ["**Index loop mein remove?** Exception nahi, par elements skip hote hain. Peeche se loop chalao.", "**Removing in an index loop?** No exception, but elements are skipped. Loop backwards."],
        ),
        bad: [L("Exception ko `catch` karke ignore karna. Yeh bug ka signal hai.", "Using `catch` to swallow the exception and ignoring it. It is a sign of a bug.")],
        say: L("'Jab iterate karte waqt collection structurally modify hoti hai, iterator ka expectedModCount match nahi karta aur exception aata hai, single thread mein bhi. Fix: removeIf ya iterator.remove; add karna ho to alag list mein collect; multiple threads mein ConcurrentHashMap ya CopyOnWriteArrayList.'", "'When a collection is structurally modified during iteration, the iterator's expectedModCount does not match and it throws, even with a single thread. The fix: removeIf or iterator.remove; to add, collect in a separate list; with several threads, ConcurrentHashMap or CopyOnWriteArrayList.'") }),
];
