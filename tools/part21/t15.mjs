// Part 21: Interview Q&A. Cards: Coding questions 2 to 28. Q(id): topic.question, as in questions.json.
import * as D from "./diagrams.mjs";
import { L, Q, F, j } from "./lang.mjs";

export const cards = [
  Q("15.2", {
    r: ["Group and aggregate", "groupingBy(field, counting / summingInt / averagingInt)"],
    a: L("SQL ka `GROUP BY`: `groupingBy(classifier, downstream)`. **classifier** = kis cheez pe group karna hai, **downstream** = har group ka kya karna hai.", "The `GROUP BY` of SQL: `groupingBy(classifier, downstream)`. **classifier** = what to group by, **downstream** = what to do with each group."),
    run: j`record Emp(String name, String dept, int salary) { }
List<Emp> emps = List.of(new Emp("Asha", "IT", 90), new Emp("Ravi", "IT", 70), new Emp("Neha", "HR", 60));

Map<String, List<String>> names = emps.stream().collect(Collectors.groupingBy(Emp::dept, TreeMap::new, Collectors.mapping(Emp::name, Collectors.toList())));
Map<String, Long> count = emps.stream().collect(Collectors.groupingBy(Emp::dept, TreeMap::new, Collectors.counting()));
Map<String, Integer> sum = emps.stream().collect(Collectors.groupingBy(Emp::dept, TreeMap::new, Collectors.summingInt(Emp::salary)));
Map<String, Double> avg = emps.stream().collect(Collectors.groupingBy(Emp::dept, TreeMap::new, Collectors.averagingInt(Emp::salary)));
Map<String, IntSummaryStatistics> all = emps.stream().collect(Collectors.groupingBy(Emp::dept, Collectors.summarizingInt(Emp::salary)));
System.out.println(names + "\n" + count + "\n" + sum + "\n" + avg);
System.out.println("IT max " + all.get("IT").getMax() + ", min " + all.get("IT").getMin());`,
    rt: "Names, count, sum, average, all at once",
    after: F(["**`TreeMap::new` kyun?** Keys sorted; default `HashMap` mein order fixed nahi.", "**Why `TreeMap::new`?** Sorted keys; the default `HashMap` has no fixed order."]),
    say: L("'groupingBy classifier ke saath downstream collector: counting, summingInt, averagingInt, ya mapping. Kai numbers ek saath chahiye to summarizingInt. O(n).'", "'groupingBy with a classifier and a downstream collector: counting, summingInt, averagingInt or mapping. For several numbers at once, summarizingInt. O(n).'") }),

  Q("15.3", {
    r: ["Cycle in a linked list", "Floyd: slow 1, fast 2; meet = cycle; restart one from head to find the start"],
    a: L("Do dhaavak: **slow** 1 kadam, **fast** 2 kadam. Mile to cycle hai. Start nikaalna: ek ko head pe bhejo, dono 1-1 kadam chalo; jahan milein wahi start.", "Two runners: **slow** 1 step, **fast** 2 steps. If they meet there is a cycle. To find the start: put one at the head, move both 1 step; they meet at the start."),
    fig: D.floyd,
    run: j`class Node { int val; Node next; Node(int v) { val = v; } }
static Node cycleStart(Node head) {
    Node slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next; fast = fast.next.next;
        if (slow == fast) {                          // they met: a cycle
            for (slow = head; slow != fast; slow = slow.next) fast = fast.next;
            return slow;
        }
    }
    return null;                                     // fast reached the end: no cycle
}
Node[] n = new Node[5];
for (int i = 0; i < 5; i++) { n[i] = new Node(i + 1); if (i > 0) n[i - 1].next = n[i]; }
System.out.println(cycleStart(n[0]));
n[4].next = n[2];                                    // 5 -> 3
System.out.println("cycle starts at " + cycleStart(n[0]).val);`,
    rt: "Time O(n), space O(1)",
    after: F(["**Start wala trick kyun chalta hai?** Milne tak fast ne slow se double chala, isliye head se start ki doori = milne ki jagah se start ki doori (poore chakkar chhod ke).", "**Why does the start trick work?** Until they meet, fast walked twice as far as slow, so the distance head → start equals meeting point → start (plus full rounds)."],
      ["**Aasan tareeka?** `HashSet` of nodes: O(n) space.", "**The easy way?** A `HashSet` of nodes: O(n) space."]),
    say: L("'Floyd ka slow-fast pointer algorithm. Mile to cycle; phir ek pointer head se aur doosra meeting point se ek-ek step, jahan milein wahi cycle start. O(n) time, O(1) space.'", "'Floyd's slow and fast pointers. If they meet there is a cycle; then one pointer from the head and one from the meeting point move one step each, and they meet at the start. O(n) time, O(1) space.'") }),

  Q("15.4", {
    r: ["Duplicate elements", "Set.add() returns false for a duplicate; or groupingBy + count > 1"],
    a: L("`Set.add(x)` **false** deta hai agar x pehle se hai. Bas wahi duplicate hai.", "`Set.add(x)` returns **false** if x is already there. That is the duplicate."),
    run: j`List<Integer> nums = List.of(4, 2, 4, 7, 2, 4);

Set<Integer> seen = new HashSet<>(), dup = new LinkedHashSet<>();
for (int x : nums) if (!seen.add(x)) dup.add(x);
System.out.println("loop:    " + dup);

Set<Integer> s2 = new HashSet<>();
System.out.println("stream:  " + nums.stream().filter(x -> !s2.add(x)).distinct().toList());       // short, but has a side effect

System.out.println("counts:  " + nums.stream().collect(Collectors.groupingBy(x -> x, LinkedHashMap::new, Collectors.counting()))
    .entrySet().stream().filter(e -> e.getValue() > 1).map(Map.Entry::getKey).toList());         // clean, parallel-safe`,
    rt: "Three ways. O(n) time, O(n) space",
    after: F(["**Extra space nahi?** Sort karke padosi dekho: O(n log n). Numbers 1..n ho to index ko negative mark karo: O(1).", "**No extra space?** Sort and compare neighbours: O(n log n). If the numbers are 1..n, mark the index as negative: O(1)."]),
    say: L("'HashSet ka add false de to element duplicate hai, O(n). Streams mein groupingBy with counting aur filter count > 1; stateful filter parallel stream mein safe nahi.'", "'If add on a HashSet returns false the element is a duplicate, O(n). With streams, groupingBy with counting and a filter on count > 1; a stateful filter is not safe in a parallel stream.'") }),

  Q("15.5", {
    r: ["Merge Intervals", "Sort by start; overlap if start <= last end, then end = max"],
    a: L("**Start se sort** karo. Ab har interval sirf **pichle wale** se takra sakta hai.", "**Sort by start**. Now each interval can only overlap with the **last one**."),
    fig: D.intervals,
    run: j`static int[][] merge(int[][] a) {
    int[][] in = a.clone();
    Arrays.sort(in, Comparator.comparingInt(x -> x[0]));
    List<int[]> out = new ArrayList<>();
    for (int[] cur : in) {
        int[] last = out.isEmpty() ? null : out.get(out.size() - 1);
        if (last != null && cur[0] <= last[1]) last[1] = Math.max(last[1], cur[1]);   // max: [1,9] contains [2,3]
        else out.add(cur.clone());
    }
    return out.toArray(new int[0][]);
}
System.out.println(Arrays.deepToString(merge(new int[][] {{8, 10}, {1, 3}, {2, 6}, {15, 18}})));
System.out.println(Arrays.deepToString(merge(new int[][] {{1, 9}, {2, 3}, {9, 10}})));`,
    rt: "Time O(n log n), space O(n)",
    after: F(["**Kahan use hota hai?** Meeting rooms, booking calendar, log ranges.", "**Where is it used?** Meeting rooms, booking calendars, log ranges."]),
    bad: [L("`last[1] = cur[1]` likhna, `max` bhoolna: `[1,9], [2,3]` galat ho jaata hai.", "Writing `last[1] = cur[1]` without `max`: `[1,9], [2,3]` goes wrong.")],
    say: L("'Start time se sort, phir current start last end se chhota ya barabar ho to end ko max se extend, warna naya interval. O(n log n) sorting ki wajah se.'", "'Sort by start, then if the current start is at most the last end, extend the end with max, otherwise add a new interval. O(n log n) because of sorting.'") }),

  Q("15.6", {
    r: ["Character frequency", "map.merge(c, 1, Integer::sum) or groupingBy + counting; int[26] for a-z"],
    a: L("Har akshar ka ek dabba: `merge(c, 1, Integer::sum)`. Order chahiye to `LinkedHashMap`.", "One box for each letter: `merge(c, 1, Integer::sum)`. Use a `LinkedHashMap` to keep the order."),
    run: j`String s = "banana";

Map<Character, Integer> m = new LinkedHashMap<>();
for (char c : s.toCharArray()) m.merge(c, 1, Integer::sum);
System.out.println("map:    " + m);

System.out.println("stream: " + s.chars().mapToObj(c -> (char) c).collect(Collectors.groupingBy(c -> c, LinkedHashMap::new, Collectors.counting())));

int[] f = new int[26];                                   // only a-z: fastest
for (char c : s.toCharArray()) f[c - 'a']++;
System.out.println("array:  a=" + f[0] + " b=" + f[1] + " n=" + f['n' - 'a']);`,
    rt: "With a map, a stream and an array. O(n)",
    after: F(["**`mapToObj` kyun?** `chars()` `IntStream` deta hai; bina cast ke 98, 97 dikhenge.", "**Why `mapToObj`?** `chars()` returns an `IntStream`; without the cast you see 98, 97."]),
    say: L("'HashMap mein merge se count, O(n). Streams mein chars ko mapToObj karke groupingBy with counting. Sirf lowercase ho to int[26] sabse fast.'", "'Count with merge in a HashMap, O(n). With streams, chars, mapToObj and groupingBy with counting. For lowercase only, int[26] is fastest.'") }),

  Q("15.7", {
    r: ["partitioningBy", "Exactly two groups: true and false; both keys always exist"],
    a: L("Do hi tokri chahiye: **haan** aur **nahi**. `groupingBy` se farak: `true` aur `false` dono keys **hamesha** hoti hain, khaali bhi.", "Only two baskets: **yes** and **no**. The difference from `groupingBy`: both keys `true` and `false` **always** exist, even if empty."),
    run: j`System.out.println(IntStream.rangeClosed(1, 6).boxed().collect(Collectors.partitioningBy(n -> n % 2 == 0)));

record Txn(int id, String status) { }
List<Txn> txns = List.of(new Txn(1, "SUCCESS"), new Txn(2, "FAILED"), new Txn(3, "SUCCESS"));
Map<Boolean, Long> c = txns.stream().collect(Collectors.partitioningBy(t -> t.status().equals("SUCCESS"), Collectors.counting()));
System.out.println("success " + c.get(true) + ", failed " + c.get(false));

System.out.println(Stream.of(1, 3).collect(Collectors.partitioningBy(n -> n % 2 == 0)));     // the empty side is there
System.out.println(Stream.of(1, 3).collect(Collectors.groupingBy(n -> n % 2 == 0)));         // here it is missing`,
    rt: "Even / odd, success / failed",
    say: L("'partitioningBy predicate leta hai aur Map<Boolean, List> deta hai, dono keys guaranteed. Doosra argument downstream collector, jaise counting. Do se zyada groups ho to groupingBy.'", "'partitioningBy takes a predicate and returns a Map<Boolean, List> with both keys guaranteed. The second argument is a downstream collector such as counting. For more than two groups, groupingBy.'") }),

  Q("15.8", {
    r: ["Reverse a string", "Two pointers swap on a char[], O(n)"],
    a: L("Do ungliyan: ek shuru pe, ek end pe. Swap karo, andar aao, milne tak.", "Two fingers: one at the start, one at the end. Swap, move inside, until they meet."),
    run: j`static String reverse(String s) {
    char[] c = s.toCharArray();
    for (int i = 0, k = c.length - 1; i < k; i++, k--) { char t = c[i]; c[i] = c[k]; c[k] = t; }
    return new String(c);
}
static String recursive(String s) { return s.isEmpty() ? "" : recursive(s.substring(1)) + s.charAt(0); }

System.out.println(reverse("hello") + " " + reverse("abcd") + " [" + reverse("") + "]");
System.out.println(recursive("hello"));
System.out.println(String.join(" ", Arrays.stream("I love java".split(" ")).map(w -> reverse(w)).toList()));      // each word`,
    rt: "Time O(n), space O(n) for the char array",
    after: F(["**`s = c + s` loop mein?** Har baar nayi String: O(n²).", "**`s = c + s` in a loop?** A new String each time: O(n²)."],
      ["**Emoji?** Woh do chars ka hota hai (surrogate pair), swap se toot-ta hai; `StringBuilder.reverse()` sambhalta hai.", "**Emoji?** It has two chars (a surrogate pair) and breaks with the swap; `StringBuilder.reverse()` handles it."]),
    say: L("'char array pe two pointers se swap, O(n) time. String immutable hai isliye array chahiye. Built-in allowed ho to StringBuilder.reverse.'", "'Swap with two pointers on a char array, O(n) time. A String is immutable, so an array is needed. If built-ins are allowed, StringBuilder.reverse.'") }),

  Q("15.9", {
    r: ["Filter and sort employees", "filter + sorted(comparing(...).reversed().thenComparing(...))"],
    a: L("`filter` pehle, `sorted` baad mein. Comparator ko **zubaan mein** padho: salary se, ulta, phir naam se.", "`filter` first, then `sorted`. Read the comparator **like a sentence**: by salary, reversed, then by name."),
    run: j`record Emp(String name, int salary, int years) { }
List<Emp> emps = List.of(new Emp("Ravi", 70, 3), new Emp("Asha", 90, 5), new Emp("Neha", 70, 8), new Emp("Amit", 40, 2));

System.out.println(emps.stream()
    .filter(e -> e.salary() >= 70)
    .sorted(Comparator.comparingInt(Emp::salary).reversed().thenComparing(Emp::name))
    .map(Emp::name).toList());

System.out.println("most experienced: " + emps.stream().max(Comparator.comparingInt(Emp::years)).map(Emp::name).orElse("none"));
System.out.println("top 2 salaries:   " + emps.stream().sorted(Comparator.comparingInt(Emp::salary).reversed()).limit(2).map(Emp::name).toList());`,
    rt: "Filter, sort by two fields, max, top 2",
    after: F(["**Sirf experience ulta?** `.thenComparing(Emp::years, Comparator.reverseOrder())`.", "**Reverse only the experience?** `.thenComparing(Emp::years, Comparator.reverseOrder())`."],
      ["**`reversed()` ka trap?** Woh **ab tak ke poore** comparator ko ulta karta hai.", "**The trap of `reversed()`?** It reverses the **whole comparator so far**."]),
    say: L("'filter se condition, sorted mein Comparator.comparing, reversed aur thenComparing. Null values ho to nullsLast. O(n log n).'", "'A condition with filter, and in sorted Comparator.comparing, reversed and thenComparing. For null values nullsLast. O(n log n).'") }),

  Q("15.10", {
    r: ["Buy and sell stock", "Track the lowest price so far; best = max(price - min)"],
    a: L("Har din socho: 'aaj bechun to **ab tak ke sabse saste** pe kharida hota'. Bas min aur best yaad rakho.", "Each day think: 'if I sell today, I would have bought at the **lowest price so far**'. Remember only min and best."),
    run: j`static int maxProfit(int[] p) {
    int min = Integer.MAX_VALUE, best = 0;
    for (int x : p) { min = Math.min(min, x); best = Math.max(best, x - min); }
    return best;
}
static int manyTrades(int[] p) {                      // follow-up: as many trades as you like
    int sum = 0;
    for (int i = 1; i < p.length; i++) sum += Math.max(0, p[i] - p[i - 1]);
    return sum;
}
int[] p = {7, 1, 5, 3, 6, 4};
System.out.println("one trade " + maxProfit(p) + ", falling prices " + maxProfit(new int[] {5, 4, 3}));
System.out.println("many trades " + manyTrades(p));`,
    rt: "Time O(n), space O(1)",
    bad: [L("Max - min nikaal dena: max pehle aa sakta hai aur min baad mein, tab yeh galat hai.", "Returning max - min: the max may come before the min, then it is wrong.")],
    say: L("'Ek pass mein minimum price track karta hoon aur har din ka profit price - min se compare. O(n), O(1). Multiple trades ho to har badhte din ka difference jodta hoon.'", "'In one pass I track the minimum price and compare the profit price - min each day. O(n), O(1). With many trades I add every daily increase.'") }),

  Q("15.11", {
    r: ["First non-repeating character", "Count all, then the first one with count 1"],
    a: L("Do chakkar: pehle ginti, phir **string ke order mein** pehla jiski ginti 1.", "Two passes: count first, then the first one with count 1 **in the order of the string**."),
    run: j`static char first(String s) {
    Map<Character, Integer> count = new HashMap<>();
    for (char c : s.toCharArray()) count.merge(c, 1, Integer::sum);
    for (char c : s.toCharArray()) if (count.get(c) == 1) return c;
    return '-';
}
System.out.println(first("swiss") + " " + first("aabb"));

System.out.println("swiss".chars().mapToObj(c -> (char) c)
    .collect(Collectors.groupingBy(c -> c, LinkedHashMap::new, Collectors.counting()))        // keeps the order
    .entrySet().stream().filter(e -> e.getValue() == 1).map(Map.Entry::getKey).findFirst().orElse('-'));`,
    rt: "Loop and stream. O(n)",
    after: F(["**Characters ek-ek aate rahein (stream of data)?** Count + `Queue`: front se repeated hatate raho.", "**Characters arrive one by one?** Counts + a `Queue`: remove repeated ones from the front."]),
    say: L("'Pehle pass mein frequency map, doosre mein pehla character jiska count 1. O(n) time, O(1) extra agar alphabet fixed. Streams mein LinkedHashMap zaroori hai order ke liye.'", "'A frequency map in the first pass, then the first character with count 1. O(n) time, O(1) extra for a fixed alphabet. With streams a LinkedHashMap is needed for the order.'") }),

  Q("15.12", {
    r: ["Two Sum", "HashMap value to index; look for target - x before adding x"],
    a: L("Har number pe poochho: 'mera **partner** (`target - x`) pehle dekha hai?' HashMap turant batata hai.", "For each number ask: 'have I seen my **partner** (`target - x`)?' A HashMap answers at once."),
    run: j`static int[] twoSum(int[] a, int target) {
    Map<Integer, Integer> seen = new HashMap<>();              // value -> index
    for (int i = 0; i < a.length; i++) {
        Integer k = seen.get(target - a[i]);
        if (k != null) return new int[] {k, i};
        seen.put(a[i], i);                                     // after the check: do not use the same element twice
    }
    return new int[0];
}
System.out.println(Arrays.toString(twoSum(new int[] {2, 7, 11, 15}, 9)));
System.out.println(Arrays.toString(twoSum(new int[] {3, 3}, 6)));
System.out.println(Arrays.toString(twoSum(new int[] {1, 2}, 9)));`,
    rt: "Time O(n), space O(n)",
    after: F(["**Array sorted ho?** Two pointers: O(1) space. **3Sum?** Sort + har element ke liye two pointers, O(n²).", "**A sorted array?** Two pointers: O(1) space. **3Sum?** Sort + two pointers for each element, O(n²)."]),
    say: L("'HashMap mein value se index rakhta hoon aur har element pe complement dhundta hoon. O(n) time, O(n) space, brute force O(n²) ke bajay.'", "'I keep value to index in a HashMap and look for the complement of each element. O(n) time and space instead of the O(n²) brute force.'") }),

  Q("15.13", {
    r: ["Top K frequent", "Count map + min-heap of size k: O(n log k); buckets: O(n)"],
    a: L("Pehle ginti, phir **k size ka min-heap**: sabse kam wala bahar nikalta rahega, andar top k bachenge.", "Count first, then a **min-heap of size k**: the smallest keeps falling out and the top k remain."),
    run: j`static List<Integer> topK(int[] a, int k) {
    Map<Integer, Integer> count = new HashMap<>();
    for (int x : a) count.merge(x, 1, Integer::sum);
    PriorityQueue<Integer> heap = new PriorityQueue<>(Comparator.comparingInt(count::get));     // least frequent on top
    for (int x : count.keySet()) { heap.add(x); if (heap.size() > k) heap.poll(); }
    LinkedList<Integer> out = new LinkedList<>();
    while (!heap.isEmpty()) out.addFirst(heap.poll());
    return out;
}
static List<Integer> buckets(int[] a, int k) {                    // index = frequency
    Map<Integer, Integer> count = new HashMap<>();
    for (int x : a) count.merge(x, 1, Integer::sum);
    List<List<Integer>> b = new ArrayList<>();
    for (int i = 0; i <= a.length; i++) b.add(new ArrayList<>());
    count.forEach((x, c) -> b.get(c).add(x));
    List<Integer> out = new ArrayList<>();
    for (int i = a.length; i > 0 && out.size() < k; i--) out.addAll(b.get(i));
    return out.subList(0, Math.min(k, out.size()));
}
int[] a = {1, 1, 1, 2, 2, 3};
System.out.println(topK(a, 2) + " " + buckets(a, 2));`,
    rt: "Heap O(n log k), buckets O(n)",
    after: F(["**Data memory mein nahi aata?** `hash(x) % 100` se 100 files mein baanto (same number ek hi file mein), har file ka top k nikaalo, phir merge. Yahi MapReduce hai.", "**The data does not fit in memory?** Split it into 100 files by `hash(x) % 100` (the same number always goes to the same file), take the top k of each, then merge. This is MapReduce."],
      ["**Andaza chale (trending)?** Count-Min Sketch + heap.", "**An approximate answer is fine (trending)?** Count-Min Sketch + a heap."]),
    say: L("'Frequency map aur size k min-heap, O(n log k). Bucket sort se O(n). Memory se bada data ho to hash partitioning, har partition ka top k aur final merge.'", "'A frequency map and a min-heap of size k, O(n log k). With bucket sort O(n). If the data is larger than memory: hash partitioning, top k per partition and a final merge.'") }),

  Q("15.14", {
    r: ["BFS / DFS", "Queue = level by level, shortest path; recursion / stack = go deep; mark visited"],
    a: L("**BFS** = paani mein pathar, gol-gol lehrein (Queue). **DFS** = bhool-bhulaiya mein ek raasta end tak (recursion). Dono mein **visited** zaroori.", "**BFS** = ripples from a stone in water (a Queue). **DFS** = follow one path of a maze to its end (recursion). Both need **visited**."),
    run: j`static List<Integer> bfs(Map<Integer, List<Integer>> g, int start) {
    List<Integer> out = new ArrayList<>();
    Set<Integer> seen = new HashSet<>(Set.of(start));
    Queue<Integer> q = new ArrayDeque<>(List.of(start));
    while (!q.isEmpty()) {
        int u = q.poll();
        out.add(u);
        for (int v : g.getOrDefault(u, List.of())) if (seen.add(v)) q.add(v);      // mark when adding
    }
    return out;
}
static void dfs(Map<Integer, List<Integer>> g, int u, Set<Integer> seen) {
    if (!seen.add(u)) return;
    for (int v : g.getOrDefault(u, List.of())) dfs(g, v, seen);
}
Map<Integer, List<Integer>> g = Map.of(1, List.of(2, 3), 2, List.of(1, 4), 3, List.of(1, 4), 4, List.of(2, 3, 5), 5, List.of(4));
System.out.println("BFS " + bfs(g, 1));
Set<Integer> seen = new LinkedHashSet<>();
dfs(g, 1, seen);
System.out.println("DFS " + seen);`,
    rt: "Time O(V + E), space O(V)",
    after: F(["**Kab kaunsa?** Shortest path (unit edges), levels → BFS. Cycle, topological sort, saare raaste → DFS.", "**Which one when?** Shortest path (unit edges), levels → BFS. Cycles, topological sort, all paths → DFS."],
      ["**DFS mein StackOverflow?** Bahut gehra graph: `Deque` se iterative.", "**StackOverflow in DFS?** A very deep graph: iterative with a `Deque`."]),
    say: L("'BFS queue se level-wise jaata hai aur unweighted shortest path deta hai; DFS recursion ya stack se gehraai mein. Visited set se cycle handle hota hai. Dono O(V + E).'", "'BFS goes level by level with a queue and gives unweighted shortest paths; DFS goes deep with recursion or a stack. A visited set handles cycles. Both are O(V + E).'") }),

  Q("15.15", {
    r: ["Second-highest salary (streams)", "distinct + sorted reverse + skip(1) + findFirst; groupingBy per department"],
    a: L("`distinct` mat bhoolo: do log 90 pe ho to second highest 70 hai. `findFirst` **Optional** deta hai, kyunki second ho hi na.", "Do not forget `distinct`: if two people earn 90 the second highest is 70. `findFirst` returns an **Optional** because there may be no second."),
    run: j`record Emp(String name, String dept, int salary) { }
List<Emp> emps = List.of(new Emp("Asha", "IT", 90), new Emp("Ravi", "IT", 70), new Emp("Neha", "HR", 90), new Emp("Amit", "HR", 50), new Emp("John", "OPS", 40));

Optional<Integer> second = emps.stream().map(Emp::salary).distinct().sorted(Comparator.reverseOrder()).skip(1).findFirst();
System.out.println("overall " + second.orElse(-1));

Map<String, Optional<Integer>> perDept = emps.stream().collect(Collectors.groupingBy(Emp::dept, TreeMap::new,
    Collectors.collectingAndThen(Collectors.mapping(Emp::salary, Collectors.toCollection(TreeSet::new)),      // distinct + sorted
        set -> set.descendingSet().stream().skip(1).findFirst())));
System.out.println(perDept);

int top = second.orElse(-1);
System.out.println("who: " + emps.stream().filter(e -> e.salary() == top).map(Emp::name).toList());`,
    rt: "Overall, per department, names",
    say: L("'Salary map karke distinct, reverse sort, skip(1), findFirst. Department-wise groupingBy with collectingAndThen. Nth ke liye skip(n-1). Ek pass chahiye to do variables se O(n).'", "'Map to the salary, distinct, sort in reverse, skip(1), findFirst. Per department groupingBy with collectingAndThen. For the Nth, skip(n-1). For one pass, two variables in O(n).'") }),

  Q("15.16", {
    r: ["Kadane", "cur = max(x, cur + x); best = max(best, cur)"],
    a: L("Har number pe faisla: **purane ke saath jaun ya naya shuru karun?** Purana sum negative hai to use chhod do.", "At each number decide: **continue or start again?** If the old sum is negative, drop it."),
    run: j`static int maxSum(int[] a) {
    int cur = a[0], best = a[0];                         // not 0: all numbers may be negative
    for (int i = 1; i < a.length; i++) { cur = Math.max(a[i], cur + a[i]); best = Math.max(best, cur); }
    return best;
}
static int[] range(int[] a) {                            // follow-up: which subarray?
    int cur = a[0], best = a[0], start = 0, from = 0, to = 0;
    for (int i = 1; i < a.length; i++) {
        if (cur < 0) { cur = a[i]; start = i; } else cur += a[i];
        if (cur > best) { best = cur; from = start; to = i; }
    }
    return Arrays.copyOfRange(a, from, to + 1);
}
int[] a = {-2, 1, -3, 4, -1, 2, 1, -5, 4};
System.out.println(maxSum(a) + " " + Arrays.toString(range(a)));
System.out.println(maxSum(new int[] {-3, -1, -2}));`,
    rt: "Time O(n), space O(1)",
    bad: [L("`best = 0` se shuru: saare negative ho to galat jawab 0.", "Starting with `best = 0`: wrong answer 0 when all numbers are negative.")],
    say: L("'Kadane: har index pe wahan khatam hone wala best sum = max(element, previous + element), aur global max. O(n), O(1).'", "'Kadane: at each index the best sum ending there = max(element, previous + element), plus a global max. O(n), O(1).'") }),

  Q("15.17", {
    r: ["Minimum coins", "dp[x] = min(dp[x - coin] + 1); greedy fails for coins 1, 3, 4"],
    a: L("6 banana hai, coins 1, 3, 4. **Greedy** (bada pehle): 4+1+1 = 3 coins. Sahi: 3+3 = 2. Isliye **DP**: chhoti amounts ka jawab pehle nikaalo.", "Make 6 with coins 1, 3, 4. **Greedy** (largest first): 4+1+1 = 3 coins. Right: 3+3 = 2. So use **DP**: solve the smaller amounts first."),
    run: j`static int minCoins(int[] coins, int amount) {
    int[] dp = new int[amount + 1];                       // dp[x] = fewest coins for x
    Arrays.fill(dp, amount + 1);                          // "impossible"
    dp[0] = 0;
    for (int x = 1; x <= amount; x++)
        for (int c : coins) if (c <= x) dp[x] = Math.min(dp[x], dp[x - c] + 1);
    return dp[amount] > amount ? -1 : dp[amount];
}
System.out.println(minCoins(new int[] {1, 3, 4}, 6));
System.out.println(minCoins(new int[] {1, 2, 5}, 11));
System.out.println(minCoins(new int[] {2}, 3));`,
    rt: "Time O(amount x coins), space O(amount)",
    say: L("'dp[x] = x banane ke minimum coins; har coin ke liye dp[x - coin] + 1 ka min. dp[0] = 0. Greedy har coin set pe sahi nahi, isliye DP.'", "'dp[x] = the fewest coins for x; the min over all coins of dp[x - coin] + 1, with dp[0] = 0. Greedy is not right for every set of coins, so DP.'") }),

  Q("15.18", {
    r: ["Palindrome", "Two pointers from both ends; ignore case and symbols if asked"],
    a: L("Dono taraf se ek-ek akshar milao. Pehla farak = nahi.", "Compare letters from both ends. The first difference = no."),
    run: j`static boolean isPal(String s) {
    for (int i = 0, k = s.length() - 1; i < k; i++, k--) if (s.charAt(i) != s.charAt(k)) return false;
    return true;
}
static boolean sentence(String s) { return isPal(s.toLowerCase().replaceAll("[^a-z0-9]", "")); }

System.out.println(isPal("madam") + " " + isPal("java"));
System.out.println(sentence("A man, a plan, a canal: Panama"));
System.out.println(Stream.of("level", "java", "noon").filter(w -> new StringBuilder(w).reverse().toString().equals(w)).toList());`,
    rt: "Time O(n), space O(1)",
    after: F(["**Ek akshar hata sakte ho to?** Mismatch pe do try: left chhodo ya right chhodo.", "**If you may delete one letter?** At the mismatch try both: skip the left or the right one."]),
    say: L("'Two pointers dono ends se compare, O(n) time O(1) space. Sentence ho to pehle lowercase aur non-alphanumeric hatao.'", "'Two pointers compare from both ends, O(n) time and O(1) space. For a sentence first lowercase and remove non-alphanumeric characters.'") }),

  Q("15.19", {
    r: ["Coin Change: ways", "Coins in the outer loop: dp[x] += dp[x - coin]"],
    a: L("Q15.17 'kam se kam', yeh 'kitne tareeke'. Trick: **coin wala loop bahar**, taaki 1+2 aur 2+1 do baar na ginein.", "Q15.17 asks 'fewest', this one 'how many ways'. The trick: the **coin loop outside**, so 1+2 and 2+1 are not counted twice."),
    run: j`static int ways(int[] coins, int amount) {
    int[] dp = new int[amount + 1];
    dp[0] = 1;                                       // one way to make 0: take nothing
    for (int c : coins)
        for (int x = c; x <= amount; x++) dp[x] += dp[x - c];
    return dp[amount];
}
static int ordered(int[] coins, int amount) {        // amount outside: 1+2 and 2+1 are different
    int[] dp = new int[amount + 1];
    dp[0] = 1;
    for (int x = 1; x <= amount; x++) for (int c : coins) if (c <= x) dp[x] += dp[x - c];
    return dp[amount];
}
int[] c = {1, 2, 5};
System.out.println("combinations of 5: " + ways(c, 5));       // 5, 2+2+1, 2+1+1+1, 1+1+1+1+1
System.out.println("with order:        " + ordered(c, 5));`,
    rt: "Time O(amount x coins)",
    say: L("'dp[0] = 1, har coin ke liye dp[x] += dp[x - coin]. Coins outer loop mein rakhne se combinations milte hain, amount outer rakhne se permutations.'", "'dp[0] = 1 and for each coin dp[x] += dp[x - coin]. With coins in the outer loop we count combinations, with the amount outside permutations.'") }),

  Q("15.20", {
    r: ["LRU cache", "HashMap + doubly linked list, O(1); or LinkedHashMap accessOrder = true"],
    a: L("**Least Recently Used:** jagah bhari to jise sabse purana dekha woh bahar. HashMap **dhundta** hai, doubly linked list **order** rakhti hai.", "**Least Recently Used:** when full, the one not used for the longest time goes out. The HashMap **finds**, the doubly linked list keeps the **order**."),
    fig: D.lruPic,
    run: j`class LRU {
    static class Node { int key, val; Node prev, next; Node(int k, int v) { key = k; val = v; } }
    private final int cap;
    private final Map<Integer, Node> map = new HashMap<>();
    private final Node head = new Node(0, 0), tail = new Node(0, 0);       // dummies: no null checks
    LRU(int cap) { this.cap = cap; head.next = tail; tail.prev = head; }

    int get(int k) {
        Node n = map.get(k);
        if (n == null) return -1;
        unlink(n); addFirst(n);
        return n.val;
    }
    void put(int k, int v) {
        Node n = map.get(k);
        if (n != null) { n.val = v; unlink(n); addFirst(n); return; }
        if (map.size() == cap) { Node old = tail.prev; unlink(old); map.remove(old.key); }     // that is why the node has the key
        n = new Node(k, v);
        map.put(k, n); addFirst(n);
    }
    private void unlink(Node n) { n.prev.next = n.next; n.next.prev = n.prev; }
    private void addFirst(Node n) { n.next = head.next; n.prev = head; head.next.prev = n; head.next = n; }
}
LRU c = new LRU(2);
c.put(1, 1); c.put(2, 2);
System.out.print(c.get(1) + " ");             // 1 is now the newest
c.put(3, 3);                                  // removes 2
System.out.println(c.get(2) + " " + c.get(3));

class Lru2<K, V> extends LinkedHashMap<K, V> {             // the short version
    final int cap;
    Lru2(int cap) { super(16, 0.75f, true); this.cap = cap; }         // true = access order
    @Override protected boolean removeEldestEntry(Map.Entry<K, V> e) { return size() > cap; }
}
Lru2<Integer, String> l = new Lru2<>(2);
l.put(1, "a"); l.put(2, "b"); l.get(1); l.put(3, "c");
System.out.println(l);`,
    rt: "Both versions. get and put O(1)",
    after: F(["**Thread-safe?** `Collections.synchronizedMap` ya lock; production mein **Caffeine**. `get` bhi order badalta hai, isliye read lock kaafi nahi.", "**Thread-safe?** `Collections.synchronizedMap` or a lock; in production **Caffeine**. `get` changes the order too, so a read lock is not enough."]),
    say: L("'HashMap key se node deta hai, doubly linked list recency order. get aur put pe node head pe, capacity pe tail wala remove. Dono O(1). Java mein LinkedHashMap accessOrder true aur removeEldestEntry se bhi.'", "'A HashMap gives the node by key, a doubly linked list keeps the recency order. get and put move the node to the head, and at capacity the tail one is removed. Both O(1). In Java also with LinkedHashMap, accessOrder true and removeEldestEntry.'") }),

  Q("15.21", {
    r: ["Distinct characters, sorted", "chars().distinct().sorted(), or a TreeSet"],
    a: L("`TreeSet` dono kaam ek saath karta hai: distinct aur sorted.", "A `TreeSet` does both at once: distinct and sorted."),
    run: j`String s = "programming";
Set<Character> set = new TreeSet<>();
for (char c : s.toCharArray()) set.add(c);
System.out.println(set);

System.out.println(s.chars().distinct().sorted().mapToObj(c -> String.valueOf((char) c)).collect(Collectors.joining()));

boolean[] has = new boolean[26];                       // O(n), no sorting
for (char c : s.toCharArray()) has[c - 'a'] = true;
StringBuilder sb = new StringBuilder();
for (int i = 0; i < 26; i++) if (has[i]) sb.append((char) ('a' + i));
System.out.println(sb);`,
    rt: "Three ways",
    say: L("'chars, distinct, sorted aur joining. Ya TreeSet. Sirf a-z ho to boolean[26] se O(n) bina sort ke.'", "'chars, distinct, sorted and joining. Or a TreeSet. For a-z only, a boolean[26] gives O(n) without sorting.'") }),

  Q("15.22", {
    r: ["Second largest in one pass", "Two variables; x > first shifts, else if x > second and x != first"],
    a: L("Do kursi: **first**, **second**. Naya raja aaye to purana raja second pe khisak jaata hai.", "Two chairs: **first** and **second**. When a new king comes, the old king moves to second."),
    run: j`static Integer second(int[] a) {
    Integer first = null, second = null;                                   // null: works with every int value
    for (int x : a) {
        if (first == null || x > first) { second = first; first = x; }
        else if (x < first && (second == null || x > second)) second = x;  // x < first: ignore equal values
    }
    return second;
}
System.out.println(second(new int[] {10, 5, 20, 8}));
System.out.println(second(new int[] {7, 7, 3}));
System.out.println(second(new int[] {4, 4}));
System.out.println(second(new int[] {-1, -5}));`,
    rt: "Time O(n), space O(1)",
    bad: [L("`second = 0` se shuru: negative numbers mein galat.", "Starting with `second = 0`: wrong for negative numbers.")],
    say: L("'Ek pass, do variables: bada mile to second = first, first = x; warna first se chhota aur second se bada ho to second = x. Duplicates aur no-second case handle karta hoon.'", "'One pass, two variables: a larger one means second = first, first = x; otherwise if it is below first and above second, second = x. I handle duplicates and the case without a second.'") }),

  Q("15.23", {
    r: ["Sort without built-ins", "Bubble to show it, merge or quick sort as the real answer"],
    a: L("Pehle **bubble** bol sakte ho (O(n²)), par likho **merge sort** ya **quick sort** (O(n log n)). Merge sort: aadha karo, dono sort karo, jodo.", "You can mention **bubble sort** (O(n²)), but write **merge sort** or **quick sort** (O(n log n)). Merge sort: split in half, sort both, merge."),
    run: j`static void bubble(int[] a) {
    for (int end = a.length - 1; end > 0; end--) {
        boolean swapped = false;
        for (int i = 0; i < end; i++) if (a[i] > a[i + 1]) { int t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; swapped = true; }
        if (!swapped) return;                                    // already sorted: O(n)
    }
}
static void mergeSort(int[] a, int l, int r) {                   // sorts a[l..r]
    if (l >= r) return;
    int m = l + (r - l) / 2;
    mergeSort(a, l, m); mergeSort(a, m + 1, r);
    int[] t = new int[r - l + 1];
    for (int i = l, k = m + 1, n = 0; n < t.length; n++)
        t[n] = k > r || (i <= m && a[i] <= a[k]) ? a[i++] : a[k++];
    System.arraycopy(t, 0, a, l, t.length);
}
static void quickSort(int[] a, int l, int r) {
    if (l >= r) return;
    int p = a[l + (r - l) / 2], i = l, k = r;
    while (i <= k) {
        while (a[i] < p) i++;
        while (a[k] > p) k--;
        if (i <= k) { int t = a[i]; a[i++] = a[k]; a[k--] = t; }
    }
    quickSort(a, l, k); quickSort(a, i, r);
}
int[] x = {5, 2, 9, 2, 1}, y = x.clone(), z = x.clone();
bubble(x); mergeSort(y, 0, 4); quickSort(z, 0, 4);
System.out.println(Arrays.toString(x) + "\n" + Arrays.toString(y) + "\n" + Arrays.toString(z));`,
    rt: "Bubble, merge, quick",
    table: [
      ["Sort", "Average", "Worst", "Extra space", "Stable"],
      ["Bubble / insertion", "O(n^2)", "O(n^2)", "O(1)", "Yes"],
      ["Merge", "O(n log n)", "O(n log n)", "O(n)", "Yes"],
      ["Quick", "O(n log n)", "O(n^2)", "O(log n)", "No"],
      ["Heap", "O(n log n)", "O(n log n)", "O(1)", "No"],
    ],
    after: F(["**Java kya use karta hai?** Primitives: dual-pivot quicksort. Objects: TimSort (stable).", "**What does Java use?** Primitives: dual-pivot quicksort. Objects: TimSort (stable)."]),
    say: L("'Merge sort likhta hoon: divide and conquer, guaranteed O(n log n), stable, O(n) extra space. Space kam chahiye to quick sort, worst case O(n²) jo random pivot se tala jaata hai.'", "'I write merge sort: divide and conquer, guaranteed O(n log n), stable, O(n) extra space. If space matters, quick sort, with a worst case of O(n²) that a random pivot avoids.'") }),

  Q("15.24", {
    r: ["Min + max of every window K", "Two monotonic deques of indexes, O(n)"],
    a: L("Do line (deque) rakho: ek ke **aage max**, ek ke **aage min**. Naya bada aaya to usse chhote sab bekaar, peeche se hata do.", "Keep two lines (deques): one with the **max in front**, one with the **min in front**. When a larger number comes, the smaller ones behind it are useless: remove them."),
    run: j`static long sumMinMax(int[] a, int k) {
    Deque<Integer> max = new ArrayDeque<>(), min = new ArrayDeque<>();      // indexes
    long sum = 0;
    for (int i = 0; i < a.length; i++) {
        while (!max.isEmpty() && a[max.peekLast()] <= a[i]) max.pollLast();
        while (!min.isEmpty() && a[min.peekLast()] >= a[i]) min.pollLast();
        max.addLast(i); min.addLast(i);
        if (max.peekFirst() <= i - k) max.pollFirst();                      // left the window
        if (min.peekFirst() <= i - k) min.pollFirst();
        if (i >= k - 1) sum += a[max.peekFirst()] + a[min.peekFirst()];
    }
    return sum;
}
System.out.println(sumMinMax(new int[] {2, 5, -1, 7, -3, -1, -2}, 4));      // 6 + 4 + 4 + 4
System.out.println(sumMinMax(new int[] {1, 2, 3}, 1));`,
    rt: "Time O(n), space O(k)",
    after: F(["**O(n) kaise, andar while hai?** Har index ek baar andar, ek baar bahar.", "**Why O(n) with a while inside?** Each index goes in once and out once."]),
    say: L("'Do monotonic deques mein indexes: decreasing max ke liye, increasing min ke liye. Window se bahar wale front se hatao, har window pe dono fronts jodo. Amortized O(n), brute force O(n·k).'", "'Two monotonic deques of indexes: decreasing for the max, increasing for the min. Remove indexes that left the window from the front and add both fronts per window. Amortized O(n), brute force is O(n·k).'") }),

  Q("15.25", {
    r: ["Your own HashMap", "Array of buckets, index = hash & (n-1), chain, resize at 0.75"],
    a: L("Teen cheezein: **array**, **index ka formula**, **collision ki chain**. Phir `resize`. (Theory: **Q2.1**.)", "Three things: an **array**, the **index formula**, a **chain for collisions**. Then `resize`. (Theory: **Q2.1**.)"),
    run: j`class MyMap<K, V> {
    private static class Node<K, V> { final K key; V val; Node<K, V> next; Node(K k, V v, Node<K, V> n) { key = k; val = v; next = n; } }
    private Node<K, V>[] table = newTable(4);
    private int size;

    @SuppressWarnings("unchecked") private static <K, V> Node<K, V>[] newTable(int n) { return (Node<K, V>[]) new Node[n]; }
    private int index(Object k, int n) { int h = k == null ? 0 : k.hashCode(); return (h ^ (h >>> 16)) & (n - 1); }

    V get(K k) {
        for (Node<K, V> e = table[index(k, table.length)]; e != null; e = e.next) if (Objects.equals(e.key, k)) return e.val;
        return null;
    }
    V put(K k, V v) {
        int i = index(k, table.length);
        for (Node<K, V> e = table[i]; e != null; e = e.next) if (Objects.equals(e.key, k)) { V old = e.val; e.val = v; return old; }
        table[i] = new Node<>(k, v, table[i]);
        if (++size > table.length * 0.75) resize();
        return null;
    }
    V remove(K k) {
        int i = index(k, table.length);
        for (Node<K, V> e = table[i], prev = null; e != null; prev = e, e = e.next)
            if (Objects.equals(e.key, k)) { if (prev == null) table[i] = e.next; else prev.next = e.next; size--; return e.val; }
        return null;
    }
    private void resize() {
        Node<K, V>[] bigger = newTable(table.length * 2);
        for (Node<K, V> head : table) for (Node<K, V> e = head; e != null; e = e.next) {
            int i = index(e.key, bigger.length);
            bigger[i] = new Node<>(e.key, e.val, bigger[i]);
        }
        table = bigger;
    }
    int size() { return size; }
    int capacity() { return table.length; }
}
MyMap<String, Integer> m = new MyMap<>();
for (int i = 1; i <= 10; i++) m.put("k" + i, i);
System.out.println("old " + m.put("k3", 33) + ", new " + m.get("k3") + ", size " + m.size() + ", capacity " + m.capacity());
m.put(null, 0);
System.out.println(m.get(null) + " " + m.remove("k1") + " " + m.get("k1") + " " + m.size());`,
    rt: "get, put, remove, resize",
    say: L("'Node array, index hash & (n-1), collision ke liye linked list. put pehle existing key equals se dhundta hai, warna add; load factor 0.75 cross hone pe table double aur rehash. Average O(1). JDK lambi chain ko red-black tree banata hai.'", "'An array of nodes, index hash & (n-1), a linked list for collisions. put first looks for the key with equals, otherwise adds; above load factor 0.75 the table doubles and rehashes. Average O(1). The JDK turns long chains into red-black trees.'") }),

  Q("15.26", {
    r: ["Euler path + cycle detection", "Connected and 0 or 2 odd degrees; cycle: DFS with parent / 3 colours"],
    a: L("**Euler path** = bina pen uthaye har **edge** ek baar. Shart: sab juda ho aur **odd degree** wale nodes 0 (circuit) ya 2 (path) hon. **Cycle:** DFS mein aisa visited node mile jo parent nahi.", "**Euler path** = draw every **edge** once without lifting the pen. The condition: connected, and the number of nodes with an **odd degree** is 0 (circuit) or 2 (path). **Cycle:** in a DFS you find a visited node that is not the parent."),
    run: j`static List<List<Integer>> graph(int n, int[][] edges, boolean directed) {
    List<List<Integer>> g = new ArrayList<>();
    for (int i = 0; i < n; i++) g.add(new ArrayList<>());
    for (int[] e : edges) { g.get(e[0]).add(e[1]); if (!directed) g.get(e[1]).add(e[0]); }
    return g;
}
static void visit(List<List<Integer>> g, int u, boolean[] seen) { seen[u] = true; for (int v : g.get(u)) if (!seen[v]) visit(g, v, seen); }
static String euler(int n, int[][] edges) {
    List<List<Integer>> g = graph(n, edges, false);
    boolean[] seen = new boolean[n];
    visit(g, edges[0][0], seen);
    int odd = 0;
    for (int i = 0; i < n; i++) {
        if (!g.get(i).isEmpty() && !seen[i]) return "none (not connected)";
        odd += g.get(i).size() % 2;
    }
    return odd == 0 ? "circuit" : odd == 2 ? "path" : "none (" + odd + " odd nodes)";
}
static boolean cycleUndirected(List<List<Integer>> g, int u, int parent, boolean[] seen) {
    seen[u] = true;
    for (int v : g.get(u)) if (v != parent && (seen[v] || cycleUndirected(g, v, u, seen))) return true;
    return false;
}
static boolean cycleDirected(List<List<Integer>> g, int u, int[] color) {      // 0 new, 1 on the current path, 2 done
    color[u] = 1;
    for (int v : g.get(u)) if (color[v] == 1 || (color[v] == 0 && cycleDirected(g, v, color))) return true;
    color[u] = 2;
    return false;
}
System.out.println(euler(3, new int[][] {{0, 1}, {1, 2}, {2, 0}}));
System.out.println(euler(3, new int[][] {{0, 1}, {1, 2}}));
System.out.println(euler(4, new int[][] {{0, 1}, {0, 2}, {0, 3}}));
System.out.println("undirected: " + cycleUndirected(graph(3, new int[][] {{0, 1}, {1, 2}, {2, 0}}, false), 0, -1, new boolean[3])
    + " " + cycleUndirected(graph(3, new int[][] {{0, 1}, {1, 2}}, false), 0, -1, new boolean[3]));
System.out.println("directed:   " + cycleDirected(graph(3, new int[][] {{0, 1}, {1, 2}, {2, 0}}, true), 0, new int[3])
    + " " + cycleDirected(graph(3, new int[][] {{0, 1}, {0, 2}, {1, 2}}, true), 0, new int[3]));`,
    rt: "Euler check and both cycle checks. O(V + E)",
    after: F(["**Asli raasta nikaalna ho?** Hierholzer algorithm: edge hatate hue DFS, wapas aate waqt node likho.", "**Need the path itself?** Hierholzer's algorithm: a DFS that removes edges and records nodes on the way back."],
      ["**Kai components?** Har unvisited node se loop chalao.", "**Several components?** Loop over all unvisited nodes."]),
    say: L("'Euler: saari edges connected aur odd degree vertices 0 ya 2. Undirected cycle DFS with parent ya union-find se, directed cycle recursion stack ya three colours se. Sab O(V + E).'", "'Euler: all edges connected and 0 or 2 vertices of odd degree. An undirected cycle with DFS and parent or union-find, a directed cycle with the recursion stack or three colours. All O(V + E).'") }),

  Q("15.27", {
    r: ["0/1 Knapsack", "dp[w] = max(dp[w], dp[w - wt] + val), w from high to low"],
    a: L("Chor ka bag: har cheez **lo ya chhodo** (0/1). `dp[w]` = w kilo mein max value. Loop **ulta** chalao, warna ek cheez do baar le loge.", "The thief's bag: **take or leave** each item (0/1). `dp[w]` = best value with w kilos. Run the loop **backwards**, otherwise you take one item twice."),
    run: j`static int knapsack(int[] wt, int[] val, int cap) {
    int[] dp = new int[cap + 1];
    for (int i = 0; i < wt.length; i++)
        for (int w = cap; w >= wt[i]; w--) dp[w] = Math.max(dp[w], dp[w - wt[i]] + val[i]);
    return dp[cap];
}
static int unbounded(int[] wt, int[] val, int cap) {        // forward loop = each item as often as you like
    int[] dp = new int[cap + 1];
    for (int i = 0; i < wt.length; i++)
        for (int w = wt[i]; w <= cap; w++) dp[w] = Math.max(dp[w], dp[w - wt[i]] + val[i]);
    return dp[cap];
}
int[] wt = {1, 3, 4, 5}, val = {2, 4, 5, 7};
System.out.println("0/1:       " + knapsack(wt, val, 7));      // 3 + 4 kg
System.out.println("unbounded: " + unbounded(wt, val, 7));     // the 1 kg item 7 times`,
    rt: "Time O(n x capacity), space O(capacity)",
    after: F(["**Greedy (value/weight) kyun nahi?** Sirf fractional knapsack mein sahi.", "**Why not greedy (value / weight)?** It is right only for the fractional knapsack."],
      ["**Isi se kya solve hota hai?** Subset sum, equal partition, target sum.", "**What else does it solve?** Subset sum, equal partition, target sum."]),
    say: L("'Har item pe include ya exclude. dp[i][w] = max(exclude, val + dp[i-1][w-wt]). Space 1D array se, weight loop reverse taaki item ek hi baar use ho. O(n·W).'", "'Include or exclude each item. dp[i][w] = max(exclude, val + dp[i-1][w-wt]). With a 1D array the weight loop runs in reverse so each item is used once. O(n·W).'") }),

  Q("15.28", {
    r: ["Flags array", "f[0] = 1; f[i] = a[i-1] > a[i] ? 1 : 0"],
    a: L("Pehla hamesha 1. Baaki: pichla bada hai to 1, warna 0. Aasan hai, par **khaali array** aur **barabar** wale case bolna mat bhoolo.", "The first is always 1. For the rest: 1 if the previous one is greater, else 0. Easy, but mention the **empty array** and **equal** values."),
    run: j`static int[] flags(int[] a) {
    int[] f = new int[a.length];
    for (int i = 0; i < a.length; i++) f[i] = i == 0 || a[i - 1] > a[i] ? 1 : 0;
    return f;
}
System.out.println(Arrays.toString(flags(new int[] {5, 3, 8, 8, 2})));
System.out.println(Arrays.toString(flags(new int[0])));`,
    rt: "Time O(n)",
    say: L("'Ek loop: index 0 pe 1, warna previous > current ho to 1. Equal pe 0. O(n) time.'", "'One loop: 1 at index 0, otherwise 1 if previous > current. Equal gives 0. O(n) time.'") }),
];
