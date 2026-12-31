// Part 21: Interview Q&A. Cards: Coding questions 29 to 57. Q(id): topic.question, as in questions.json.
import { L, Q, F, j } from "./lang.mjs";

export const cards = [
  Q("15.29", {
    r: ["Hashtag from a sentence", "split on spaces, first upper + rest lower, joining(\"\", \"#\", \"\")"],
    a: L("`joining(\"\", \"#\", \"\")` ka doosra argument **prefix** hai: alag se `#` jodna nahi padta.", "The second argument of `joining(\"\", \"#\", \"\")` is the **prefix**: no need to add `#` separately."),
    run: j`static String hashtag(String s) {
    return Arrays.stream(s.trim().split("\\s+"))
        .filter(w -> !w.isEmpty())
        .map(w -> w.substring(0, 1).toUpperCase() + w.substring(1).toLowerCase())
        .collect(Collectors.joining("", "#", ""));
}
System.out.println(hashtag("  hello   jAVA world "));
System.out.println(hashtag("a"));`,
    rt: "Extra spaces and one-letter words work too",
    say: L("'Whitespace regex se split, har word ka pehla letter upper aur baaki lower, phir joining with prefix #. Empty words filter karta hoon.'", "'Split on whitespace, first letter upper and the rest lower, then joining with the prefix #. I filter empty words.'") }),

  Q("15.30", {
    r: ["Minimum Cost for Tickets", "dp[d] = min(dp[d-1] + c1, dp[d-7] + c7, dp[d-30] + c30)"],
    a: L("Travel wale din teen sawaal: 1 din, 7 din, ya 30 din ka pass? Jis din travel nahi, us din ka kharcha **kal jitna**.", "On a travel day ask: a 1-day, 7-day or 30-day pass? On a day without travel the cost is **the same as yesterday**."),
    run: j`static int minCost(int[] days, int[] cost) {
    int last = days[days.length - 1];
    Set<Integer> travel = Arrays.stream(days).boxed().collect(Collectors.toSet());
    int[] dp = new int[last + 1];                          // dp[d] = cheapest until day d
    for (int d = 1; d <= last; d++) {
        if (!travel.contains(d)) { dp[d] = dp[d - 1]; continue; }
        dp[d] = Math.min(dp[d - 1] + cost[0], Math.min(dp[Math.max(0, d - 7)] + cost[1], dp[Math.max(0, d - 30)] + cost[2]));
    }
    return dp[last];
}
System.out.println(minCost(new int[] {1, 4, 6, 7, 8, 20}, new int[] {2, 7, 15}));
System.out.println(minCost(new int[] {1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 30, 31}, new int[] {2, 7, 15}));`,
    rt: "Time O(last day)",
    say: L("'dp[d] = day d tak ka minimum cost. Travel day pe teen passes ka min, warna dp[d-1]. O(365).'", "'dp[d] = the minimum cost until day d. On a travel day the min of the three passes, otherwise dp[d-1]. O(365).'") }),

  Q("15.31", {
    r: ["Nested objects in JSON", "Count { outside strings, minus the root; or walk the Jackson tree"],
    a: L("`{` gino, par **string ke andar wale nahi**: `\"text\": \"a { b\"`. Yahi trap hai. Real code mein Jackson ka tree ghoomo.", "Count `{`, but **not inside strings**: `\"text\": \"a { b\"`. That is the trap. In real code walk the Jackson tree."),
    run: j`static int nested(String json) {
    int count = 0;
    boolean inString = false;
    for (int i = 0; i < json.length(); i++) {
        char c = json.charAt(i);
        if (inString) {
            if (c == '\\') i++;                          // skip the escaped character
            else if (c == '"') inString = false;
        } else if (c == '"') inString = true;
        else if (c == '{') count++;
    }
    return json.stripLeading().startsWith("{") ? count - 1 : count;      // the root is not nested
}
System.out.println(nested("{\"a\":{\"b\":{}},\"list\":[{\"x\":1},{\"y\":2}]}"));
System.out.println(nested("{\"text\":\"a { b \\\" {\"}"));`,
    rt: "Time O(n), space O(1)",
    code: j`int count(JsonNode n) {                                   // Jackson: count(new ObjectMapper().readTree(json)) - 1
    int c = n.isObject() ? 1 : 0;
    for (JsonNode child : n) c += count(child);
    return c;
}`,
    ct: "With Jackson",
    say: L("'Character scan karta hoon, string literals aur escapes ko skip karke opening braces ginta hoon, root ko hata ke. Production mein Jackson JsonNode pe recursion.'", "'I scan the characters, skip string literals and escapes, count the opening braces and subtract the root. In production, recursion over the Jackson JsonNode.'") }),

  Q("15.32", {
    r: ["Digital root of 2^n", "Digit sum repeats 2, 4, 8, 7, 5, 1: use n % 6"],
    a: L("2^(10^9) likhna mumkin nahi, to **pattern dhundo**: 2, 4, 8, 16→7, 32→5, 64→1, 128→2... har **6** ke baad same. (Digit sum = number mod 9.)", "You cannot write 2^(10^9), so **look for a pattern**: 2, 4, 8, 16→7, 32→5, 64→1, 128→2... it repeats every **6**. (The digit sum = the number mod 9.)"),
    run: j`static int root(long n) { return new int[] {1, 2, 4, 8, 7, 5}[(int) (n % 6)]; }

static int slow(int n) {                                       // brute force, to check the pattern
    String s = java.math.BigInteger.TWO.pow(n).toString();
    while (s.length() > 1) s = String.valueOf(s.chars().map(c -> c - '0').sum());
    return Integer.parseInt(s);
}
System.out.println("same for 0 to 200: " + IntStream.rangeClosed(0, 200).allMatch(n -> root(n) == slow(n)));
System.out.println("n = 10: " + root(10) + "   (1024 -> 7)");
System.out.println("n = 1,000,000,000: " + root(1_000_000_000L));`,
    rt: "O(1), checked against brute force",
    say: L("'Repeated digit sum number mod 9 ke barabar hai, aur 2^n mod 9 ka cycle length 6 hai: 2, 4, 8, 7, 5, 1. Isliye n % 6 se O(1). Pattern ko brute force se verify kiya.'", "'The repeated digit sum equals the number mod 9, and 2^n mod 9 has a cycle of length 6: 2, 4, 8, 7, 5, 1. So O(1) with n % 6. I verify the pattern with brute force.'") }),

  Q("15.33", {
    r: ["Minimum platforms", "+1 at arrival, -1 after departure, prefix sum; large times: sort events"],
    a: L("Aana = +1, jaana = -1, chalta hua total = platform pe trains. Uska **max** jawab. Time 1e9 tak ho to array nahi: arrivals aur departures **sort** karo.", "Arrival = +1, departure = -1, the running total = trains at the station. Its **max** is the answer. If times go up to 1e9, no array: **sort** arrivals and departures."),
    run: j`static int byPrefix(int[] arr, int[] dep, int maxTime) {
    int[] diff = new int[maxTime + 2];
    for (int i = 0; i < arr.length; i++) { diff[arr[i]]++; diff[dep[i] + 1]--; }     // the platform is busy during dep too
    int cur = 0, best = 0;
    for (int d : diff) { cur += d; best = Math.max(best, cur); }
    return best;
}
static int bySort(int[] arr, int[] dep) {
    int[] a = arr.clone(), d = dep.clone();
    Arrays.sort(a); Arrays.sort(d);
    int cur = 0, best = 0;
    for (int i = 0, k = 0; i < a.length; ) {
        if (a[i] <= d[k]) { cur++; i++; best = Math.max(best, cur); }                // <=: same minute needs two platforms
        else { cur--; k++; }
    }
    return best;
}
int[] arr = {900, 940, 950, 1100, 1500, 1800}, dep = {910, 1200, 1120, 1130, 1900, 2000};
System.out.println(byPrefix(arr, dep, 2359) + " " + bySort(arr, dep));
System.out.println(bySort(new int[] {1, 999_999_990}, new int[] {1_000_000_000, 999_999_999}));`,
    rt: "Prefix O(n + T), sorting O(n log n)",
    after: F(["**Yahi sawaal aur kahan?** Meeting Rooms II, max concurrent users.", "**The same problem elsewhere?** Meeting Rooms II, maximum concurrent users."]),
    say: L("'Difference array: arrival +1, departure ke baad -1, prefix sum ka max. Bade times pe coordinate array possible nahi, to arrivals aur departures sort karke two pointers, O(n log n).'", "'A difference array: arrival +1, after departure -1, the max of the prefix sum. For large times an array is not possible, so I sort arrivals and departures and use two pointers, O(n log n).'") }),

  Q("15.34", {
    r: ["Shortest path", "Unit edges: BFS O(V+E); weights: Dijkstra with a heap O(E log V)"],
    a: L("Sab edges barabar: **BFS** (lehar jaisa). Weights hon: **Dijkstra**, hamesha sabse **sasta** node pehle (PriorityQueue).", "All edges equal: **BFS** (like a wave). With weights: **Dijkstra**, always the **cheapest** node first (PriorityQueue)."),
    run: j`static int[] bfs(List<List<int[]>> g, int s) {
    int[] d = new int[g.size()];
    Arrays.fill(d, -1); d[s] = 0;
    Queue<Integer> q = new ArrayDeque<>(List.of(s));
    while (!q.isEmpty()) { int u = q.poll(); for (int[] e : g.get(u)) if (d[e[0]] == -1) { d[e[0]] = d[u] + 1; q.add(e[0]); } }
    return d;
}
static long[] dijkstra(List<List<int[]>> g, int s) {
    long[] d = new long[g.size()];
    Arrays.fill(d, Long.MAX_VALUE); d[s] = 0;
    PriorityQueue<long[]> pq = new PriorityQueue<>(Comparator.comparingLong(x -> x[1]));     // {node, distance}
    pq.add(new long[] {s, 0});
    while (!pq.isEmpty()) {
        long[] top = pq.poll();
        int u = (int) top[0];
        if (top[1] > d[u]) continue;                                    // an old, longer entry
        for (int[] e : g.get(u)) if (d[u] + e[1] < d[e[0]]) { d[e[0]] = d[u] + e[1]; pq.add(new long[] {e[0], d[e[0]]}); }
    }
    return d;
}
List<List<int[]>> g = new ArrayList<>();
for (int i = 0; i < 4; i++) g.add(new ArrayList<>());
int[][] edges = {{0, 1, 1}, {0, 2, 10}, {1, 2, 2}, {2, 3, 1}};
for (int[] e : edges) g.get(e[0]).add(new int[] {e[1], e[2]});
System.out.println("edges:  " + Arrays.toString(bfs(g, 0)));
System.out.println("weight: " + Arrays.toString(dijkstra(g, 0)));`,
    rt: "Node 2: 1 edge away, but the cheap way costs 3",
    after: F(["**Negative weights?** Bellman-Ford, O(V·E). Weights sirf 0 / 1? Deque wala 0-1 BFS.", "**Negative weights?** Bellman-Ford, O(V·E). Only weights 0 / 1? 0-1 BFS with a deque."],
      ["**Raasta bhi chahiye?** `parent[v] = u` rakho, end se peeche chalo.", "**Need the path too?** Keep `parent[v] = u` and walk back from the end."]),
    say: L("'Unit weight pe BFS, O(V+E). Positive weights pe Dijkstra min-heap ke saath, O(E log V), stale entries skip karke. Negative edges ho to Bellman-Ford.'", "'With unit weights BFS, O(V+E). With positive weights Dijkstra with a min-heap, O(E log V), skipping stale entries. With negative edges Bellman-Ford.'") }),

  Q("15.35", {
    r: ["Stone game", "dp = best difference (me - you); win if > 0"],
    a: L("Socho **difference** mein: 'main jitna aage'. Main left ya right leta hoon, phir saamne wala wahi khel khelta hai: `max(left - rest, right - rest)`.", "Think in the **difference**: 'how far ahead am I'. I take left or right, then the other player plays the same game: `max(left - rest, right - rest)`."),
    run: j`static int diff(int[] p) {                                  // take a pile from one of the two ends
    int n = p.length;
    int[][] dp = new int[n][n];                             // dp[i][k] = best lead on p[i..k]
    for (int i = n - 1; i >= 0; i--) {
        dp[i][i] = p[i];
        for (int k = i + 1; k < n; k++) dp[i][k] = Math.max(p[i] - dp[i + 1][k], p[k] - dp[i][k - 1]);
    }
    return dp[0][n - 1];
}
static boolean canWin(int stones, int[] moves) {            // variant: who takes the last stone wins
    boolean[] win = new boolean[stones + 1];
    for (int s = 1; s <= stones; s++) for (int m : moves) if (m <= s && !win[s - m]) win[s] = true;
    return win[stones];
}
int d = diff(new int[] {5, 3, 4, 5});
System.out.println(d > 0 ? "Alice wins by " + d : "Alice does not win");
System.out.println("[1, 5, 2]: " + diff(new int[] {1, 5, 2}));
System.out.println("4 stones, take 1-3: " + canWin(4, new int[] {1, 2, 3}) + ", 5 stones: " + canWin(5, new int[] {1, 2, 3}));`,
    rt: "Both common variants",
    after: F(["**Pile ki ginti even aur total odd?** Alice hamesha jeetti hai (even ya odd index wale saare le sakti hai): `return true`.", "**An even number of piles and an odd total?** Alice always wins (she can take all even or all odd indexes): `return true`."]),
    say: L("'Minimax DP: dp[i][j] current player ka best score difference, max(piles[i] - dp[i+1][j], piles[j] - dp[i][j-1]). O(n²). Positive ho to Alice jeetti hai. Pehle variant clear karta hoon.'", "'Minimax DP: dp[i][j] is the best score difference for the current player, max(piles[i] - dp[i+1][j], piles[j] - dp[i][j-1]). O(n²). Alice wins if it is positive. I first clarify which variant it is.'") }),

  Q("15.36", {
    r: ["Binary search on the answer", "Guess the answer, check if possible; works if possible is monotonic"],
    a: L("Array nahi, **jawab** pe binary search. 'Speed 5 chalegi? Haan. To 4?' Shart: 5 chala to usse bada sab chalega (**monotonic**).", "Binary search over the **answer**, not an array. 'Is speed 5 enough? Yes. Then 4?' The condition: if 5 works, everything larger works (**monotonic**)."),
    run: j`static int lowest(int lo, int hi, IntPredicate ok) {              // smallest value where ok is true
    while (lo < hi) { int m = lo + (hi - lo) / 2; if (ok.test(m)) hi = m; else lo = m + 1; }
    return lo;
}
int[] piles = {3, 6, 7, 11};                                     // Koko: bananas per hour, 8 hours
System.out.println("speed " + lowest(1, 11, s -> Arrays.stream(piles).map(p -> (p + s - 1) / s).sum() <= 8));

int[] w = {1, 2, 3, 4, 5, 6, 7, 8, 9, 10};                       // ship all packages in 5 days, in order
System.out.println("capacity " + lowest(10, 55, cap -> {
    int days = 1, load = 0;
    for (int x : w) { if (load + x > cap) { days++; load = 0; } load += x; }
    return days <= 5;
}));`,
    rt: "Koko eating bananas, ship packages. O(n log range)",
    after: F(["**Pehchaan?** 'Minimum ... taaki ...' ya 'maximise the minimum', aur jawab check karna aasan ho.", "**How do you recognise it?** 'The minimum ... so that ...' or 'maximise the minimum', and checking an answer is easy."]),
    say: L("'Jab answer range known ho aur feasibility monotonic, to answer pe binary search aur har guess pe greedy check. O(n log range). Example: ship capacity, Koko bananas, split array.'", "'When the range of the answer is known and feasibility is monotonic, I binary search the answer with a greedy check for each guess. O(n log range). Examples: ship capacity, Koko bananas, split array.'") }),

  Q("15.37", {
    r: ["BST problem", "Inorder = sorted: kth smallest; insert, search, LCA follow left / right"],
    a: L("BST ka jaadu: left < root < right, isliye **inorder = sorted**. Kth smallest = inorder ka kth.", "The magic of a BST: left < root < right, so **inorder = sorted**. The kth smallest = the kth in inorder."),
    run: j`class Node { int val; Node left, right; Node(int v) { val = v; } }
static Node insert(Node r, int v) {
    if (r == null) return new Node(v);
    if (v < r.val) r.left = insert(r.left, v); else if (v > r.val) r.right = insert(r.right, v);
    return r;
}
static int kth(Node root, int k) {                          // iterative inorder, stops early
    Deque<Node> st = new ArrayDeque<>();
    for (Node n = root; n != null || !st.isEmpty(); n = n.right) {
        for (; n != null; n = n.left) st.push(n);
        n = st.pop();
        if (--k == 0) return n.val;
    }
    throw new IllegalArgumentException("k too large");
}
static int lca(Node r, int a, int b) {                      // lowest common ancestor
    while (true) {
        if (a < r.val && b < r.val) r = r.left;
        else if (a > r.val && b > r.val) r = r.right;
        else return r.val;                                  // they split here
    }
}
Node root = null;
for (int v : new int[] {50, 30, 70, 20, 40, 60}) root = insert(root, v);
System.out.println("2nd smallest " + kth(root, 2) + ", LCA(20, 40) " + lca(root, 20, 40) + ", LCA(20, 60) " + lca(root, 20, 60));`,
    rt: "Insert, kth smallest, LCA",
    after: F(["**Time?** O(h): balanced mein log n, sorted data insert kiya to n. `TreeMap` red-black tree se balanced rehta hai.", "**Time?** O(h): log n when balanced, n after inserting sorted data. `TreeMap` stays balanced as a red-black tree."],
      ["**Delete?** 0 bachche: hatao; 1: use upar lao; 2: inorder successor se replace.", "**Delete?** 0 children: remove; 1: move it up; 2: replace with the inorder successor."]),
    say: L("'BST ki property use karta hoon: inorder sorted hota hai to kth smallest iterative inorder se O(h + k). LCA mein dono values ek side ho to udhar jao, split point answer hai.'", "'I use the BST property: inorder is sorted, so the kth smallest comes from an iterative inorder in O(h + k). For the LCA, go to the side where both values are; the split point is the answer.'") }),

  Q("15.38", {
    r: ["Two pointers", "Opposite ends (sorted pair, container) or slow / fast (in place)"],
    a: L("Do kism: **aamne-saamne** (sorted array, palindrome, container) aur **aage-peeche** (duplicates in place hatana). O(n²) ko O(n) banata hai.", "Two kinds: **from both ends** (sorted array, palindrome, container) and **slow / fast** (removing duplicates in place). It turns O(n²) into O(n)."),
    run: j`static int maxWater(int[] h) {                               // container with most water
    int l = 0, r = h.length - 1, best = 0;
    while (l < r) {
        best = Math.max(best, Math.min(h[l], h[r]) * (r - l));
        if (h[l] < h[r]) l++; else r--;                      // only a taller small side can help
    }
    return best;
}
static int removeDuplicates(int[] a) {                       // sorted array, in place
    int slow = 0;
    for (int fast = 1; fast < a.length; fast++) if (a[fast] != a[slow]) a[++slow] = a[fast];
    return a.length == 0 ? 0 : slow + 1;
}
static List<List<Integer>> threeSum(int[] in) {
    int[] a = in.clone(); Arrays.sort(a);
    List<List<Integer>> out = new ArrayList<>();
    for (int i = 0; i < a.length - 2; i++) {
        if (i > 0 && a[i] == a[i - 1]) continue;
        for (int l = i + 1, r = a.length - 1; l < r; ) {
            int s = a[i] + a[l] + a[r];
            if (s < 0) l++; else if (s > 0) r--;
            else { out.add(List.of(a[i], a[l++], a[r--])); while (l < r && a[l] == a[l - 1]) l++; }
        }
    }
    return out;
}
System.out.println(maxWater(new int[] {1, 8, 6, 2, 5, 4, 8, 3, 7}));
int[] a = {1, 1, 2, 3, 3};
int n = removeDuplicates(a);
System.out.println(Arrays.toString(Arrays.copyOf(a, n)));
System.out.println(threeSum(new int[] {-1, 0, 1, 2, -1, -4}));`,
    rt: "Water, duplicates, 3Sum",
    say: L("'Sorted array ya pair wale sawaal mein two pointers: condition ke hisaab se left ya right move, har step mein ek option eliminate hota hai, isliye O(n). Move karne ka reason hamesha bolta hoon.'", "'For sorted arrays or pair problems two pointers: move left or right by the condition, each step eliminates options, so O(n). I always explain why the pointer moves.'") }),

  Q("15.39", {
    r: ["Take-home / hackathon", "Clarify, smallest working slice, clean layers, tests, README, trade-offs"],
    a: L("Jeetne ka tareeka: **chhota par poora chalne wala** system, na ki bada adhoora. Example: AML (money laundering) monitoring: transaction aaya → rules → alert.", "How to win: a **small system that works end to end**, not a large unfinished one. Example: AML (money laundering) monitoring: a transaction comes in → rules → an alert."),
    how: [
      L("**15 min:** requirement ke sawaal, entities, API list, kya **nahi** banaoge.", "**15 min:** questions, entities, a list of APIs, and what you will **not** build."),
      L("Ek patla raasta poora: `POST /transactions` → DB → rule → `GET /alerts`.", "One thin path end to end: `POST /transactions` → DB → rule → `GET /alerts`."),
      L("Rules **Strategy** se, taaki naya rule = nayi class.", "Rules as a **Strategy**, so a new rule = a new class."),
      L("Validation, error handler, 5-6 tests, seed data, `docker compose up`.", "Validation, an error handler, 5 or 6 tests, seed data, `docker compose up`."),
      L("README: kaise chalayein, design, trade-offs, 'aur time hota to...'.", "README: how to run it, the design, trade-offs, 'with more time I would...'."),
    ],
    run: j`record Txn(String account, double amount, int minute) { }
interface Rule { Optional<String> check(Txn t, List<Txn> history); }

Rule large = (t, h) -> t.amount() >= 1_000_000 ? Optional.of("LARGE_AMOUNT") : Optional.empty();
Rule velocity = (t, h) -> h.stream().filter(x -> t.minute() - x.minute() <= 10).count() >= 3 ? Optional.of("TOO_MANY_IN_10_MIN") : Optional.empty();
Rule structuring = (t, h) -> h.stream().filter(x -> x.amount() >= 900_000 && x.amount() < 1_000_000).count() >= 2 ? Optional.of("JUST_BELOW_LIMIT") : Optional.empty();

Map<String, List<Txn>> history = new HashMap<>();
for (Txn t : List.of(new Txn("A", 950_000, 1), new Txn("A", 990_000, 3), new Txn("B", 2_000_000, 4), new Txn("A", 500, 6))) {
    List<Txn> h = history.computeIfAbsent(t.account(), k -> new ArrayList<>());
    h.add(t);
    List<String> alerts = Stream.of(large, velocity, structuring).flatMap(r -> r.check(t, h).stream()).toList();
    System.out.println(t.account() + " " + (long) t.amount() + " " + alerts);
}`,
    rt: "The core: a small rule engine",
    after: F(["**Scale kaise karoge?** Kafka se transactions, account key, history Redis / Kafka Streams window mein.", "**How would you scale it?** Transactions through Kafka with the account as key, the history in Redis / a Kafka Streams window."]),
    say: L("'Pehle scope chhota karta hoon aur end-to-end slice chalata hoon, phir rules, validation aur tests. Rules pluggable strategies. README mein assumptions aur trade-offs likhta hoon, kyunki reviewer wahi pehle padhta hai.'", "'I first reduce the scope and get an end-to-end slice running, then rules, validation and tests. Rules are pluggable strategies. Assumptions and trade-offs go into the README, because the reviewer reads it first.'") }),

  Q("15.40", {
    r: ["Sort by several fields", "comparing().thenComparing(); reverse one field with reverseOrder()"],
    a: L("`comparing(A).thenComparing(B)`: A barabar ho tabhi B dekha jaata hai.", "`comparing(A).thenComparing(B)`: B is used only when A is equal."),
    run: j`record Emp(String name, String dept, int salary, Integer rating) { }
List<Emp> list = new ArrayList<>(List.of(new Emp("Ravi", "IT", 70, 4), new Emp("Asha", "IT", 90, null), new Emp("Neha", "HR", 60, 5), new Emp("Amit", "IT", 90, 3)));

list.sort(Comparator.comparing(Emp::dept)                                       // department A-Z
    .thenComparing(Emp::salary, Comparator.reverseOrder())                      // salary high to low
    .thenComparing(Emp::name));                                                 // name A-Z
list.forEach(e -> System.out.println(e.dept() + " " + e.salary() + " " + e.name()));

list.sort(Comparator.comparing(Emp::rating, Comparator.nullsLast(Comparator.reverseOrder())));
System.out.println(list.stream().map(e -> e.name() + ":" + e.rating()).toList());`,
    rt: "Three fields, and null values last",
    bad: [L("`(a, b) -> a.x - b.x`: overflow ho sakta hai. `Integer.compare(a.x, b.x)` use karo.", "`(a, b) -> a.x - b.x`: it can overflow. Use `Integer.compare(a.x, b.x)`.")],
    say: L("'Comparator.comparing ke baad thenComparing chain. Sirf ek field reverse karne ke liye thenComparing(key, reverseOrder()), nulls ke liye nullsLast. Sort stable hai.'", "'Comparator.comparing followed by a chain of thenComparing. To reverse one field thenComparing(key, reverseOrder()), for nulls nullsLast. The sort is stable.'") }),

  Q("15.41", {
    r: ["Valid BST", "Pass a (min, max) range down; children vs parent only is not enough"],
    a: L("Trap: sirf bachche ko parent se compare karna. Har node ko ek **range** do: left jao to max = parent, right jao to min = parent.", "The trap: comparing a child only with its parent. Give each node a **range**: going left max = parent, going right min = parent."),
    run: j`record Node(int val, Node left, Node right) { }
static boolean valid(Node n, Long min, Long max) {                 // null = no limit
    if (n == null) return true;
    if ((min != null && n.val() <= min) || (max != null && n.val() >= max)) return false;
    return valid(n.left(), min, (long) n.val()) && valid(n.right(), (long) n.val(), max);
}
Node good = new Node(10, new Node(5, null, null), new Node(15, new Node(12, null, null), null));
Node bad  = new Node(10, new Node(5, null, null), new Node(15, new Node(6, null, null), null));   // 6 < 15 is fine, but 6 < 10!
System.out.println(valid(good, null, null) + " " + valid(bad, null, null));`,
    rt: "Time O(n), space O(h)",
    after: F(["**Doosra tareeka?** Inorder nikaalo: har value pichli se badi honi chahiye.", "**Another way?** An inorder walk: every value must be greater than the previous one."]),
    say: L("'Recursion mein valid range pass karta hoon: left subtree ke liye max parent, right ke liye min parent. Ya inorder strictly increasing check. O(n).'", "'I pass the valid range in the recursion: for the left subtree max is the parent, for the right min is the parent. Or check that inorder is strictly increasing. O(n).'") }),

  Q("15.42", {
    r: ["Rotting Oranges", "Multi-source BFS: all rotten in the queue first, one level = one minute"],
    a: L("Saare sade santre **ek saath** queue mein daalo (multi-source BFS). BFS ka ek level = 1 minute. Ant mein fresh bacha to -1.", "Put all rotten oranges into the queue **together** (multi-source BFS). One BFS level = 1 minute. If a fresh one is left, -1."),
    run: j`static int minutes(int[][] in) {
    int[][] g = Arrays.stream(in).map(int[]::clone).toArray(int[][]::new);
    Queue<int[]> q = new ArrayDeque<>();
    int fresh = 0, time = 0;
    for (int r = 0; r < g.length; r++) for (int c = 0; c < g[0].length; c++) {
        if (g[r][c] == 2) q.add(new int[] {r, c});
        if (g[r][c] == 1) fresh++;
    }
    int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    while (!q.isEmpty() && fresh > 0) {
        time++;
        for (int n = q.size(); n > 0; n--) {                      // exactly one level
            int[] p = q.poll();
            for (int[] d : dirs) {
                int r = p[0] + d[0], c = p[1] + d[1];
                if (r < 0 || c < 0 || r == g.length || c == g[0].length || g[r][c] != 1) continue;
                g[r][c] = 2; fresh--; q.add(new int[] {r, c});
            }
        }
    }
    return fresh == 0 ? time : -1;
}
System.out.println(minutes(new int[][] {{2, 1, 1}, {1, 1, 0}, {0, 1, 1}}));
System.out.println(minutes(new int[][] {{2, 1, 1}, {0, 1, 1}, {1, 0, 1}}));
System.out.println(minutes(new int[][] {{0, 2}}));`,
    rt: "Time O(rows x cols)",
    say: L("'Multi-source BFS: saare rotten queue mein, fresh count. Har level ek minute, neighbours rot karke count ghatao. End mein fresh 0 ho to time, warna -1.'", "'Multi-source BFS: all rotten ones in the queue and a count of fresh ones. Each level is a minute; I rot the neighbours and reduce the count. At the end the time if fresh is 0, otherwise -1.'") }),

  Q("15.43", {
    r: ["REST API live coding", "Entity, DTO records, repository, service, controller, handler; speak while typing"],
    a: L("Order yaad rakho: **Entity → Repository → DTO → Service → Controller → Exception handler**. 20 minute mein ho jaata hai. Bolte hue likho.", "Remember the order: **Entity → Repository → DTO → Service → Controller → Exception handler**. It takes 20 minutes. Talk while you type."),
    code: j`@Entity @Table(name = "books")
public class Book {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private String title;
    @Column(nullable = false, unique = true) private String isbn;
    private BigDecimal price;
    protected Book() { }
    public Book(String title, String isbn, BigDecimal price) { this.title = title; this.isbn = isbn; this.price = price; }
    // getters, void update(String title, BigDecimal price)
}

public interface BookRepository extends JpaRepository<Book, Long> { boolean existsByIsbn(String isbn); }

public record BookRequest(@NotBlank String title, @NotBlank String isbn, @NotNull @Positive BigDecimal price) { }
public record BookResponse(Long id, String title, String isbn, BigDecimal price) {
    static BookResponse from(Book b) { return new BookResponse(b.getId(), b.getTitle(), b.getIsbn(), b.getPrice()); }
}

@Service @RequiredArgsConstructor
public class BookService {
    private final BookRepository repo;

    @Transactional
    public BookResponse create(BookRequest r) {
        if (repo.existsByIsbn(r.isbn())) throw new ResponseStatusException(HttpStatus.CONFLICT, "ISBN exists");
        return BookResponse.from(repo.save(new Book(r.title(), r.isbn(), r.price())));
    }
    @Transactional(readOnly = true)
    public BookResponse get(Long id) { return BookResponse.from(find(id)); }
    @Transactional(readOnly = true)
    public Page<BookResponse> list(Pageable p) { return repo.findAll(p).map(BookResponse::from); }
    @Transactional
    public BookResponse update(Long id, BookRequest r) { Book b = find(id); b.update(r.title(), r.price()); return BookResponse.from(b); }
    @Transactional
    public void delete(Long id) { repo.delete(find(id)); }

    private Book find(Long id) {
        return repo.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Book " + id));
    }
}

@RestController @RequestMapping("/api/v1/books") @RequiredArgsConstructor
public class BookController {
    private final BookService service;

    @PostMapping
    ResponseEntity<BookResponse> create(@Valid @RequestBody BookRequest r) {
        BookResponse b = service.create(r);
        return ResponseEntity.created(URI.create("/api/v1/books/" + b.id())).body(b);
    }
    @GetMapping("/{id}") BookResponse get(@PathVariable Long id) { return service.get(id); }
    @GetMapping Page<BookResponse> list(Pageable p) { return service.list(p); }
    @PutMapping("/{id}") BookResponse update(@PathVariable Long id, @Valid @RequestBody BookRequest r) { return service.update(id, r); }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) void delete(@PathVariable Long id) { service.delete(id); }
}`,
    ct: "A complete CRUD API",
    after: F(["**Interviewer aage kya jodwayega?** Validation errors ka handler (**Q8.4**), test with `@WebMvcTest`, pagination, search.", "**What will the interviewer add next?** A handler for validation errors (**Q8.4**), a `@WebMvcTest`, pagination, search."],
      ["**Race: do same ISBN ek saath?** `existsByIsbn` kaafi nahi, unique constraint + `DataIntegrityViolationException` → 409.", "**A race with the same ISBN?** `existsByIsbn` is not enough: a unique constraint + `DataIntegrityViolationException` → 409."]),
    say: L("'Entity aur repository se shuru, request aur response DTO records, service mein business logic aur transactions, patla controller sahi status codes ke saath, validation aur global exception handler. Time bache to ek controller test.'", "'I start with the entity and repository, then request and response DTO records, business logic and transactions in the service, a thin controller with the right status codes, validation and a global exception handler. If time is left, a controller test.'") }),

  Q("15.44", {
    r: ["Reverse a linked list", "prev, cur, next: turn each arrow around"],
    a: L("Har teer ka muh ulta karo. Teen variable: **prev, cur, next**. `next` pehle save karo, warna aage ki list kho jaayegi.", "Turn each arrow around. Three variables: **prev, cur, next**. Save `next` first, or you lose the rest of the list."),
    run: j`class Node { int val; Node next; Node(int v, Node n) { val = v; next = n; } }
static Node reverse(Node head) {
    Node prev = null;
    for (Node cur = head; cur != null; ) {
        Node next = cur.next;            // 1 save
        cur.next = prev;                 // 2 turn
        prev = cur; cur = next;          // 3 move
    }
    return prev;
}
static Node recursive(Node h) {
    if (h == null || h.next == null) return h;
    Node r = recursive(h.next);
    h.next.next = h; h.next = null;
    return r;
}
static String show(Node n) { StringJoiner s = new StringJoiner(" -> "); for (; n != null; n = n.next) s.add("" + n.val); return s.toString(); }

Node r = reverse(new Node(1, new Node(2, new Node(3, null))));
System.out.println(show(r));
System.out.println(show(recursive(r)));
System.out.println("[" + show(reverse(null)) + "]");`,
    rt: "Time O(n), space O(1); recursion O(n)",
    say: L("'Iterative teen pointers: next save, current ko prev pe point, dono aage. End mein prev naya head. O(n) time, O(1) space. Recursive version stack ki wajah se O(n) space leta hai.'", "'Iterative with three pointers: save next, point current to prev, move both. At the end prev is the new head. O(n) time, O(1) space. The recursive version needs O(n) stack space.'") }),

  Q("15.45", {
    r: ["Subarrays divisible by K", "Same prefix remainder twice = divisible; count remainders"],
    a: L("Do jagah **prefix sum ka remainder same** hai, to beech ka sum K se divisible. Bas remainders gino.", "If the **prefix sum has the same remainder** at two places, the sum in between is divisible by K. So count remainders."),
    run: j`static int count(int[] a, int k) {
    int[] seen = new int[k];
    seen[0] = 1;                                         // the empty prefix
    int sum = 0, res = 0;
    for (int x : a) {
        sum = Math.floorMod(sum + x, k);                 // floorMod: never negative
        res += seen[sum]++;
    }
    return res;
}
static int brute(int[] a, int k) {
    int c = 0;
    for (int i = 0; i < a.length; i++) { int s = 0; for (int q = i; q < a.length; q++) { s += a[q]; if (s % k == 0) c++; } }
    return c;
}
int[] a = {4, 5, 0, -2, -3, 1};
System.out.println(count(a, 5) + " " + brute(a, 5));`,
    rt: "O(n + k), checked with brute force",
    bad: [L("`sum % k` negative number pe negative deta hai: `floorMod` use karo.", "`sum % k` is negative for negative numbers: use `floorMod`.")],
    say: L("'Prefix sum modulo K: same remainder wale do prefixes ke beech ka subarray divisible hota hai. Remainder counts rakh ke har step pe pichli ginti jodta hoon. O(n), negative ke liye floorMod.'", "'Prefix sums modulo K: the subarray between two prefixes with the same remainder is divisible. I keep remainder counts and add the earlier count at each step. O(n), floorMod for negatives.'") }),

  Q("15.46", {
    r: ["Match queries to sentences", "Inverted index word to sentence counts; intersect the words of a query"],
    a: L("Google jaisa chhota **inverted index**: word → kaunse sentence mein, kitni baar. Query ke sab words jisme (utni baar) hon, wahi index. Koi nahi to -1.", "A tiny **inverted index** like Google: word → which sentence, how often. Return the sentences that contain all words of the query (often enough). None: -1."),
    run: j`static List<List<Integer>> match(List<String> sentences, List<String> queries) {
    Map<String, Map<Integer, Integer>> index = new HashMap<>();             // word -> (sentence -> count)
    for (int i = 0; i < sentences.size(); i++)
        for (String w : sentences.get(i).toLowerCase().split("\\W+"))
            index.computeIfAbsent(w, k -> new TreeMap<>()).merge(i, 1, Integer::sum);
    List<List<Integer>> out = new ArrayList<>();
    for (String q : queries) {
        Map<String, Integer> need = new HashMap<>();
        for (String w : q.toLowerCase().split("\\W+")) need.merge(w, 1, Integer::sum);
        Set<Integer> hit = null;
        for (var e : need.entrySet()) {
            Set<Integer> has = new TreeSet<>();
            index.getOrDefault(e.getKey(), Map.of()).forEach((i, c) -> { if (c >= e.getValue()) has.add(i); });
            if (hit == null) hit = has; else hit.retainAll(has);
        }
        out.add(hit == null || hit.isEmpty() ? List.of(-1) : new ArrayList<>(hit));
    }
    return out;
}
System.out.println(match(List.of("it go will away", "go do art", "what to will east", "go go now"), List.of("it will", "go", "go go", "sun")));`,
    rt: "All words, with their counts",
    say: L("'Sentences se inverted index banata hoon, word se sentence index aur count. Har query ke words ke sets ka intersection. Build O(total words), query sirf matching lists dekhti hai, har sentence scan nahi.'", "'I build an inverted index from the sentences, word to sentence index and count. For each query I intersect the sets of its words. Building is O(total words), and a query looks only at matching lists, not every sentence.'") }),

  Q("15.47", {
    r: ["Tree edges with a limit K per node", "Tree DP: two values per node (k or k-1 child edges), take best positive gains"],
    a: L("Har node max **K edges** rakh sakta hai, weight ka total max karo. Tree DP: har node se do jawab: **parent wali edge ke bina** (K bachche) aur **ke saath** (K-1 bachche).", "Each node may keep at most **K edges**; maximise the total weight. Tree DP with two answers per node: **without the parent edge** (K children) and **with it** (K-1 children)."),
    run: j`class Tree {
    final List<List<int[]>> g = new ArrayList<>();
    final int k;
    Tree(int n, int k, int[][] edges) {
        this.k = k;
        for (int i = 0; i < n; i++) g.add(new ArrayList<>());
        for (int[] e : edges) { g.get(e[0]).add(new int[] {e[1], e[2]}); g.get(e[1]).add(new int[] {e[0], e[2]}); }
    }
    long[] dfs(int u, int parent) {                       // {free: k child edges, used: k-1 child edges}
        long base = 0;
        List<Long> gains = new ArrayList<>();
        for (int[] e : g.get(u)) {
            if (e[0] == parent) continue;
            long[] c = dfs(e[0], u);
            base += c[0];                                  // the edge is not taken
            long gain = c[1] + e[1] - c[0];                // how much better if it is taken
            if (gain > 0) gains.add(gain);
        }
        gains.sort(Comparator.reverseOrder());
        long free = base, used = base;
        for (int i = 0; i < gains.size() && i < k; i++) { free += gains.get(i); if (i < k - 1) used += gains.get(i); }
        return new long[] {free, used};
    }
}
int[][] edges = {{0, 1, 4}, {0, 2, 2}, {2, 3, 12}, {2, 4, 6}};
for (int k = 1; k <= 3; k++) System.out.println("k = " + k + ": " + new Tree(5, k, edges).dfs(0, -1)[0]);`,
    rt: "Time O(n log n) (k is at least 1)",
    after: F(["**Greedy (badi edge pehle) kyun nahi?** Path 5 - 6 - 5 aur K=1: greedy 6 leta hai, sahi 5 + 5 = 10.", "**Why not greedy (largest edge first)?** The path 5 - 6 - 5 with K=1: greedy takes 6, the right answer is 5 + 5 = 10."],
      ["**Bahut gehra tree?** Recursion ki jagah BFS order ko ulta process karo.", "**A very deep tree?** Process the BFS order backwards instead of recursion."]),
    say: L("'Tree DP: har node do values return karta hai, parent edge ke saath aur bina. Har child ka gain = w + dp[child][used] - dp[child][free]; positive gains descending mein top K ya K-1. O(n log n).'", "'Tree DP: each node returns two values, with and without the parent edge. The gain of a child = w + dp[child][used] - dp[child][free]; I take the top K or K-1 positive gains. O(n log n).'") }),

  Q("15.48", {
    r: ["Filter by pattern", "filter(Pattern...asMatchPredicate()) or noneMatch(Character::isDigit)"],
    a: L("Do raaste: `chars().noneMatch(Character::isDigit)` padhne mein aasan; **regex** jab pattern complex ho. Pattern ek baar compile karo.", "Two ways: `chars().noneMatch(Character::isDigit)` is easy to read; a **regex** for complex patterns. Compile the pattern once."),
    run: j`import java.util.regex.*;

List<String> mails = List.of("asha@x.com", "ravi99@x.com", "neha@y2.com", "bad-mail");
System.out.println(mails.stream().filter(m -> m.chars().noneMatch(Character::isDigit)).toList());

Pattern p = Pattern.compile("[A-Za-z._]+@[A-Za-z.]+\\.[A-Za-z]{2,}");       // valid and without digits
System.out.println(mails.stream().filter(p.asMatchPredicate()).toList());     // the whole string must match

System.out.println(mails.stream().filter(m -> !m.split("@")[0].matches(".*\\d.*")).toList());    // digits only before the @`,
    rt: "Three filters",
    after: F(["**`asPredicate` vs `asMatchPredicate`?** `find()` (kahin bhi) vs `matches()` (poora).", "**`asPredicate` vs `asMatchPredicate`?** `find()` (anywhere) vs `matches()` (the whole string)."]),
    say: L("'filter mein chars().noneMatch(Character::isDigit), ya precompiled Pattern ka asMatchPredicate. matches har baar pattern compile karta hai isliye loop mein avoid.'", "'chars().noneMatch(Character::isDigit) in filter, or asMatchPredicate of a precompiled Pattern. matches compiles the pattern each time, so I avoid it in a loop.'") }),

  Q("15.49", {
    r: ["Missing number", "n(n+1)/2 - sum, or XOR (no overflow)"],
    a: L("0 se n tak hona chahiye, ek gayab. **Hona chahiye tha - jo hai** = gayab wala.", "It should have 0 to n, one is missing. **What it should be - what it is** = the missing one."),
    run: j`static int bySum(int[] a) { long n = a.length; return (int) (n * (n + 1) / 2 - Arrays.stream(a).asLongStream().sum()); }
static int byXor(int[] a) {
    int x = a.length;
    for (int i = 0; i < a.length; i++) x ^= i ^ a[i];          // equal numbers cancel out
    return x;
}
int[] a = {3, 0, 1, 4};                                        // 0 to 4
System.out.println(bySum(a) + " " + byXor(a));

Set<Integer> have = Set.of(1, 2, 5);                           // several missing, 1 to 6
System.out.println(IntStream.rangeClosed(1, 6).filter(i -> !have.contains(i)).boxed().toList());`,
    rt: "Time O(n), space O(1)",
    after: F(["**1 se n tak ho to?** `n = length + 1`, wahi formula. **Sorted ho?** Binary search: O(log n).", "**From 1 to n?** `n = length + 1`, the same formula. **Sorted?** Binary search: O(log n)."]),
    say: L("'Expected sum n(n+1)/2 minus actual sum. Overflow se bachne ke liye long ya XOR. O(n), O(1).'", "'The expected sum n(n+1)/2 minus the actual sum. To avoid overflow, long or XOR. O(n), O(1).'") }),

  Q("15.50", {
    r: ["Fibonacci", "Two variables, O(n); naive recursion is O(2^n)"],
    a: L("Agla = pichle do ka jod. Sirf **do variable** kaafi. Simple recursion wahi cheez baar-baar nikaalti hai: O(2^n).", "Next = the sum of the last two. **Two variables** are enough. Simple recursion computes the same things again and again: O(2^n)."),
    run: j`StringJoiner s = new StringJoiner(" ");
long a = 0, b = 1;
for (int i = 0; i < 10; i++) { s.add("" + a); long next = a + b; a = b; b = next; }
System.out.println(s);

System.out.println(Stream.iterate(new long[] {0, 1}, f -> new long[] {f[1], f[0] + f[1]}).limit(10).map(f -> f[0]).toList());

class Fib {
    static int calls = 0;
    static long slow(int n) { calls++; return n < 2 ? n : slow(n - 1) + slow(n - 2); }
    static long memo(int n, Map<Integer, Long> m) {
        if (n < 2) return n;
        if (!m.containsKey(n)) m.put(n, memo(n - 1, m) + memo(n - 2, m));
        return m.get(n);
    }
}
System.out.println(Fib.slow(20) + " with " + Fib.calls + " calls");
System.out.println(Fib.memo(50, new HashMap<>()) + " with memo");`,
    rt: "Loop, stream, recursion, memo",
    after: F(["**`computeIfAbsent` se memo kyun nahi?** Recursive call usi HashMap ko andar se badalti hai: `ConcurrentModificationException`.", "**Why not `computeIfAbsent` for the memo?** The recursive call changes the same HashMap inside it: `ConcurrentModificationException`."],
      ["**`long` kab tak?** F(92). Aage `BigInteger`.", "**How far does `long` go?** F(92). After that `BigInteger`."]),
    say: L("'Iterative do variables, O(n) time O(1) space. Naive recursion exponential hai, memoization se O(n). Bade n ke liye BigInteger.'", "'Iterative with two variables, O(n) time and O(1) space. Naive recursion is exponential, memoization makes it O(n). BigInteger for large n.'") }),

  Q("15.51", {
    r: ["Swap without a third variable", "a = a + b; b = a - b; a = a - b, or XOR"],
    a: L("Dono ko jodo, phir ek-ek ghatao. Overflow ho jaaye tab bhi `int` mein sahi aata hai (wrap-around).", "Add both, then subtract one by one. Even with an overflow the `int` result is right (wrap-around)."),
    run: j`int a = 5, b = 9;
a = a + b; b = a - b; a = a - b;
System.out.println(a + " " + b);

a = a ^ b; b = a ^ b; a = a ^ b;
System.out.println(a + " " + b);

int[] x = {7};
x[0] ^= x[0];                                   // the trap: swapping an element with itself gives 0
System.out.println(x[0]);`,
    rt: "Sum, XOR and its trap",
    after: F(["**Real code mein?** Temp variable: saaf aur utna hi fast.", "**In real code?** A temp variable: clear and just as fast."]),
    say: L("'Addition-subtraction ya XOR se. Production mein temp variable, kyunki readable hai aur same index pe XOR swap 0 kar deta hai.'", "'With addition and subtraction or XOR. In production a temp variable, because it is readable, and an XOR swap of the same index gives 0.'") }),

  Q("15.52", {
    r: ["Smallest subarray with sum K", "HashMap prefix sum to last index; sliding window only if all positive"],
    a: L("Negative numbers ho sakte hain → **prefix sum + HashMap**: `sum - K` pehle kahan dikha? **Sabse aakhri** jagah rakho, taaki chhota mile. Sab positive ho to sliding window.", "Numbers may be negative → **prefix sum + HashMap**: where did I see `sum - K`? Keep the **latest** position to get the shortest. If all are positive, a sliding window."),
    run: j`static int shortest(int[] a, int k) {
    Map<Long, Integer> last = new HashMap<>(Map.of(0L, -1));        // prefix sum -> latest index
    long sum = 0;
    int best = Integer.MAX_VALUE;
    for (int i = 0; i < a.length; i++) {
        sum += a[i];
        Integer p = last.get(sum - k);
        if (p != null) best = Math.min(best, i - p);
        last.put(sum, i);                                           // overwrite: the latest is the closest
    }
    return best == Integer.MAX_VALUE ? -1 : best;
}
static int window(int[] a, int k) {                                 // only for positive numbers
    int l = 0, sum = 0, best = Integer.MAX_VALUE;
    for (int r = 0; r < a.length; r++) {
        sum += a[r];
        while (sum > k) sum -= a[l++];
        if (sum == k) best = Math.min(best, r - l + 1);
    }
    return best == Integer.MAX_VALUE ? -1 : best;
}
System.out.println(shortest(new int[] {2, 3, 1, 2, 4, 3}, 7) + " " + window(new int[] {2, 3, 1, 2, 4, 3}, 7));
System.out.println(shortest(new int[] {5, -3, 2, 4, -1}, 4) + " " + shortest(new int[] {1, 2}, 9));`,
    rt: "Time O(n)",
    after: F(["**Sabse LAMBA chahiye?** `putIfAbsent`: pehli jagah rakho.", "**The LONGEST one?** `putIfAbsent`: keep the first position."]),
    say: L("'Prefix sum ka latest index HashMap mein, har i pe sum - K dhund ke length min. O(n), negatives ke saath bhi. Sirf positive ho to sliding window O(1) space mein.'", "'The latest index of each prefix sum in a HashMap; at each i I look up sum - K and take the min length. O(n), also with negatives. If all are positive, a sliding window with O(1) space.'") }),

  Q("15.53", {
    r: ["Second-highest word length", "map(length).distinct().sorted(reverse).skip(1).findFirst()"],
    a: L("Q15.15 jaisa hi: `length`, `distinct`, ulta sort, ek chhodo.", "The same as Q15.15: `length`, `distinct`, sort in reverse, skip one."),
    run: j`String s = "Java streams make coding interviews easier";
int second = Arrays.stream(s.split("\\s+")).map(String::length).distinct().sorted(Comparator.reverseOrder()).skip(1).findFirst().orElse(-1);
System.out.println(second);
System.out.println(Arrays.stream(s.split("\\s+")).filter(w -> w.length() == second).toList());
System.out.println(Arrays.stream("one two".split(" ")).map(String::length).distinct().sorted(Comparator.reverseOrder()).skip(1).findFirst());`,
    rt: "The length, the word, and no second one",
    say: L("'Split, map String::length, distinct, reverseOrder sort, skip(1), findFirst with orElse. O(n log n).'", "'Split, map String::length, distinct, sort with reverseOrder, skip(1), findFirst with orElse. O(n log n).'") }),

  Q("15.54", {
    r: ["Split around a threshold", "Count first, then fill one new array with two write positions"],
    a: L("Order bachana hai, helper nahi. Pehle **gino** kitne chhote hain, phir do likhne ki jagah: chhote 0 se, bade `count` se.", "Keep the order, no helpers. First **count** the small ones, then use two write positions: small ones from 0, large ones from `count`."),
    run: j`static int[] split(int[] a, int t) {
    int small = 0;
    for (int x : a) if (x < t) small++;
    int[] out = new int[a.length];
    int i = 0, k = small;
    for (int x : a) if (x < t) out[i++] = x; else out[k++] = x;       // equal goes to the right: ask first
    return out;
}
System.out.println(Arrays.toString(split(new int[] {9, 2, 7, 4, 5, 1}, 5)));`,
    rt: "Time O(n), space O(n), stable",
    after: F(["**In place chahiye?** Swap se O(1) space, par order toot-ta hai. Order + in place: rotation se O(n log n).", "**In place?** Swapping needs O(1) space but breaks the order. Order + in place: O(n log n) with rotations."]),
    say: L("'Do pass: threshold se chhote gino, phir naye array mein do write pointers se bharo. Stable, O(n) time aur space.'", "'Two passes: count the ones below the threshold, then fill a new array with two write pointers. Stable, O(n) time and space.'") }),

  Q("15.55", {
    r: ["Letter case permutation", "Backtracking: digit = 1 way, letter = 2 ways; 2^letters results"],
    a: L("Har letter pe **do raaste** (chhota, bada), digit pe ek. Recursion ka ped banta hai. Results = 2^(letters).", "At each letter **two ways** (lower, upper), at a digit one. It makes a recursion tree. Results = 2^(letters)."),
    run: j`static void go(char[] c, int i, List<String> out) {
    if (i == c.length) { out.add(new String(c)); return; }
    if (Character.isLetter(c[i])) {
        c[i] = Character.toLowerCase(c[i]); go(c, i + 1, out);
        c[i] = Character.toUpperCase(c[i]); go(c, i + 1, out);
    } else go(c, i + 1, out);
}
List<String> out = new ArrayList<>();
go("a1b2".toCharArray(), 0, out);
System.out.println(out);`,
    rt: "Time O(n x 2^letters)",
    say: L("'Backtracking char array pe: letter ho to lower aur upper dono branches, digit ho to seedha aage. 2^L results, O(n · 2^L).'", "'Backtracking on a char array: for a letter both the lower and upper branch, for a digit just go on. 2^L results, O(n · 2^L).'") }),

  Q("15.56", {
    r: ["Minimum replacements for consecutive", "Unique + sort, window with values < start + n; answer n - largest window"],
    a: L("Ulta socho: **sabse zyada kitne bach sakte hain?** Final array `n` consecutive numbers hai. Unique + sort karke dekho ek `n` size ki khidki mein max kitne aate hain. Jawab `n - max`.", "Think the other way: **how many can stay?** The final array is `n` consecutive numbers. Make unique + sort, and see how many fit into a window of size `n`. The answer is `n - max`."),
    run: j`static int minReplace(int[] a) {
    int n = a.length, best = 0, l = 0;
    int[] u = Arrays.stream(a).distinct().sorted().toArray();
    for (int r = 0; r < u.length; r++) {
        while (u[r] - u[l] >= n) l++;                  // does not fit into n consecutive values
        best = Math.max(best, r - l + 1);
    }
    return n - best;
}
System.out.println(minReplace(new int[] {4, 2, 5, 3}));         // already 2 3 4 5
System.out.println(minReplace(new int[] {1, 2, 3, 5, 6}));      // 6 -> 4
System.out.println(minReplace(new int[] {1, 10, 100, 1000}));
System.out.println(minReplace(new int[] {3, 3, 3}));`,
    rt: "Time O(n log n)",
    say: L("'Dedupe aur sort, phir sliding window: jitne unique values start + n - 1 ke andar hain woh reh sakte hain. Answer n minus max window. O(n log n).'", "'Remove duplicates and sort, then a sliding window: the unique values within start + n - 1 can stay. The answer is n minus the largest window. O(n log n).'") }),

  Q("15.57", {
    r: ["Move zeros to the end", "Write pointer: swap every non-zero to the front"],
    a: L("Ek **likhne wali ungli** (`w`): har non-zero ko `w` pe laao, `w++`. Zero khud peeche chale jaate hain.", "One **writing finger** (`w`): bring each non-zero to `w`, `w++`. The zeros move back by themselves."),
    run: j`static void moveZeros(int[] a) {
    int w = 0;
    for (int i = 0; i < a.length; i++)
        if (a[i] != 0) { int t = a[w]; a[w++] = a[i]; a[i] = t; }
}
int[] a = {0, 1, 0, 3, 12}, b = {0, 0}, c = {1, 2};
moveZeros(a); moveZeros(b); moveZeros(c);
System.out.println(Arrays.toString(a) + " " + Arrays.toString(b) + " " + Arrays.toString(c));`,
    rt: "Time O(n), space O(1), order kept",
    say: L("'Slow-fast pointer: non-zero mile to write index pe swap. Order bana rehta hai, in place, O(n) time O(1) space.'", "'Slow and fast pointers: swap each non-zero to the write index. The order is kept, in place, O(n) time and O(1) space.'") }),
];
