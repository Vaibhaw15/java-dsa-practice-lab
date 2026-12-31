// Part 21: Interview Q&A. Cards: SQL & databases. Q(id): topic.question, as in questions.json.
// The results of the queries on the sample tables were produced with a real database (SQLite).
import * as D from "./diagrams.mjs";
import { L, Q, F, j } from "./lang.mjs";

const EMP = [
  { t: "p", x: L("Is topic ki table `emp` (salary hazaar mein):", "The table `emp` used in this topic (salary in thousands):") },
  { t: "table", rows: [["id", "name", "dept", "salary", "email"], ["1", "Asha", "IT", "90", "a@x.com"], ["2", "Ravi", "IT", "70", "r@x.com"], ["3", "Neha", "HR", "90", "n@x.com"],
    ["4", "Amit", "HR", "50", "r@x.com"], ["5", "Sara", "IT", "70", "s@x.com"], ["6", "John", "HR", "40", "r@x.com"]] },
];

export const cards = [
  Q("12.3", {
    r: ["Nth highest salary", "DENSE_RANK() = N; or MAX below MAX; ties matter"],
    a: L("Do log 90 kama rahe hain, to doosri highest **70** hai, 90 nahi. Isliye `DENSE_RANK`. Yeh bolna hi interviewer sunna chahta hai: **ties ka kya?**", "Two people earn 90, so the second highest is **70**, not 90. That is why `DENSE_RANK`. This is what the interviewer wants to hear: **what about ties?**"),
    fig: EMP,
    codes: [
      { t: "Best: works for any N, and shows the names", x: j`WITH r AS (
  SELECT name, salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS rnk
  FROM emp
)
SELECT name, salary FROM r WHERE rnk = 2;       -- Ravi 70, Sara 70` },
      { t: "Two other ways", x: j`SELECT MAX(salary) FROM emp
WHERE salary < (SELECT MAX(salary) FROM emp);                       -- 70; NULL if there is no second one

SELECT DISTINCT salary FROM emp ORDER BY salary DESC LIMIT 1 OFFSET 1;   -- 70; Nth: OFFSET N-1` },
    ],
    after: F(["**ROW_NUMBER kyun nahi?** Woh ties ko alag number deta hai: number 2 pe Neha (90) aa jaayegi.", "**Why not ROW_NUMBER?** It gives ties different numbers: Neha (90) would be number 2."],
      ["**Bina window function ke Nth?** `WHERE N-1 = (SELECT COUNT(DISTINCT salary) FROM emp e2 WHERE e2.salary > e1.salary)`. Samajhne ke liye achha, par slow.", "**Nth without window functions?** `WHERE N-1 = (SELECT COUNT(DISTINCT salary) FROM emp e2 WHERE e2.salary > e1.salary)`. Good to know, but slow."]),
    say: L("'DENSE_RANK over salary desc, aur rank = N filter karta hoon, kyunki ties ko same rank milta hai aur gap nahi aata. Sirf second highest chahiye to MAX jahan salary MAX se kam ho.'", "'DENSE_RANK over salary descending, then I filter rank = N, because ties get the same rank and there is no gap. For only the second highest, MAX where the salary is below MAX.'") }),

  Q("12.4", {
    r: ["Index", "Sorted B+ tree copy of a column: O(log n) lookup instead of a full scan"],
    a: L("Kitaab ke peeche wala index: 'HashMap, page 214'. Index = column ki **sorted copy + row ka pata**, aksar **B+ tree** mein. 10 lakh rows mein bhi 3-4 steps.", "The index at the back of a book: 'HashMap, page 214'. An index = a **sorted copy of the column + the address of the row**, usually a **B+ tree**. Even with a million rows it takes 3 or 4 steps."),
    fig: D.indexTree,
    table: [
      ["Make an index on", "Usually not on"],
      ["WHERE, JOIN and foreign key columns", "Very small tables"],
      ["ORDER BY columns", "Columns with few values (gender, active)"],
      ["Columns with many different values (email)", "Columns that are updated all the time"],
    ],
    code: j`CREATE INDEX idx_orders_customer ON orders (customer_id);
EXPLAIN SELECT * FROM orders WHERE customer_id = 7;      -- Index Scan, not Seq Scan

-- The index is NOT used (normally) here:
WHERE LOWER(email) = 'a@x.com'       -- function on the column: make an index on LOWER(email)
WHERE name LIKE '%sha'               -- starts with a wildcard
WHERE phone = 98765                  -- phone is text: type conversion (MySQL)`,
    ct: "Create it, check it, and lose it",
    say: L("'Index ek sorted data structure hai, mostly B+ tree, jo column values ko row locations se map karta hai, isliye full table scan ki jagah logarithmic search hota hai. WHERE, JOIN aur ORDER BY columns pe banata hoon, aur EXPLAIN se verify karta hoon.'", "'An index is a sorted data structure, mostly a B+ tree, that maps column values to row locations, so there is a logarithmic search instead of a full table scan. I create it on WHERE, JOIN and ORDER BY columns and verify with EXPLAIN.'") }),

  Q("12.5", {
    r: ["ACID", "Atomicity, Consistency, Isolation, Durability of a transaction"],
    a: L("**Transaction** = kai SQL ka ek packet: ya saare, ya koi nahi. UPI transfer: mera -500, tumhara +500.", "**Transaction** = several SQL statements as one package: all or none. A UPI transfer: mine -500, yours +500."),
    table: [
      ["Letter", "Meaning", "In the transfer", "How the DB does it"],
      ["Atomicity", "All or nothing", "No debit without the credit", "Undo / rollback"],
      ["Consistency", "Rules always hold", "The balance never goes below 0", "Constraints + your code"],
      ["Isolation", "Transactions do not disturb each other", "Nobody sees the half-done transfer", "Locks, MVCC"],
      ["Durability", "Committed = saved", "Still there after a power cut", "Write-ahead log on disk"],
    ],
    code: j`BEGIN;
UPDATE accounts SET balance = balance - 500 WHERE id = 1 AND balance >= 500;    -- 0 rows? ROLLBACK
UPDATE accounts SET balance = balance + 500 WHERE id = 2;
COMMIT;`,
    ct: "A transaction",
    after: F(["**NoSQL mein ACID?** MongoDB, DynamoDB mein bhi transactions hain, par aksar ek document tak ka use hota hai.", "**ACID in NoSQL?** MongoDB and DynamoDB have transactions too, but usually one relies on atomic single-document writes."]),
    say: L("'Transaction ek logical unit of work hai. Atomicity: sab ya kuch nahi. Consistency: constraints valid rehte hain. Isolation: concurrent transactions ek doosre ko disturb nahi karte. Durability: commit ke baad crash mein bhi data safe.' Saath mein transfer ka example.", "'A transaction is one logical unit of work. Atomicity: all or nothing. Consistency: constraints stay valid. Isolation: concurrent transactions do not disturb each other. Durability: after the commit the data survives a crash.' Add the transfer example.") }),

  Q("12.6", {
    r: ["WHERE vs HAVING", "WHERE filters rows before grouping, HAVING filters groups after"],
    a: L("`WHERE` **rows** ko group banne se pehle chhaanta hai. `GROUP BY` dher banata hai. `HAVING` **dheron** ko chhaanta hai.", "`WHERE` filters **rows** before grouping. `GROUP BY` makes piles. `HAVING` filters the **piles**."),
    code: j`SELECT dept, COUNT(*) AS people, AVG(salary) AS avg_salary
FROM emp
WHERE salary > 45              -- 1. rows: John (40) is out
GROUP BY dept                  -- 2. piles: IT = 3, HR = 2
HAVING COUNT(*) > 2;           -- 3. piles: only IT stays

-- dept | people | avg_salary
-- IT   | 3      | 76.67`,
    ct: "All three in one query (table emp from Q12.3)",
    table: [
      ["Point", "WHERE", "HAVING"],
      ["Works on", "Rows", "Groups"],
      ["Runs", "Before GROUP BY", "After GROUP BY"],
      ["COUNT, SUM, AVG", "Not allowed", "Allowed"],
      ["Can use an index", "Yes", "No"],
    ],
    after: F(["**`dept = 'IT'` WHERE mein ya HAVING mein?** Dono chalega, par WHERE tez: kam rows group hoti hain.", "**`dept = 'IT'` in WHERE or HAVING?** Both work, but WHERE is faster: fewer rows are grouped."],
      ["**SELECT mein `name` bhi daal dein?** Error (ya MySQL ke purane mode mein random value): har column GROUP BY mein ho ya aggregate mein.", "**Add `name` to SELECT?** An error (or a random value in the old MySQL mode): each column must be in GROUP BY or in an aggregate."]),
    say: L("'WHERE grouping se pehle rows filter karta hai aur aggregate functions use nahi kar sakta. GROUP BY same values wali rows ka group banata hai, HAVING un groups ko aggregate ke basis pe filter karta hai.'", "'WHERE filters rows before grouping and cannot use aggregate functions. GROUP BY groups rows with the same values, and HAVING filters those groups by an aggregate.'") }),

  Q("12.7", {
    r: ["Window functions", "Aggregate without losing rows; ROW_NUMBER, RANK, DENSE_RANK, LAG"],
    a: L("`GROUP BY` rows ko mila deta hai; **window function** har row ko rakhta hai aur saath mein hisaab dikhata hai. `PARTITION BY` = har group ka alag hisaab.", "`GROUP BY` merges rows; a **window function** keeps every row and adds a calculation. `PARTITION BY` = a separate calculation per group."),
    code: j`SELECT name, salary,
  ROW_NUMBER() OVER (ORDER BY salary DESC, id) AS row_num,
  RANK()       OVER (ORDER BY salary DESC)     AS rnk,
  DENSE_RANK() OVER (ORDER BY salary DESC)     AS dense
FROM emp;`,
    ct: "Three ways to number rows",
    after: [
      { t: "table", rows: [
        ["name", "salary", "ROW_NUMBER", "RANK", "DENSE_RANK"],
        ["Asha", "90", "1", "1", "1"], ["Neha", "90", "2", "1", "1"], ["Ravi", "70", "3", "3", "2"], ["Sara", "70", "4", "3", "2"], ["Amit", "50", "5", "5", "3"], ["John", "40", "6", "6", "4"],
      ] },
      { t: "code", kind: "syntax", title: "PARTITION BY: running total and previous row, per department", x: j`SELECT name, dept, salary,
  SUM(salary) OVER (PARTITION BY dept ORDER BY id) AS running,
  LAG(salary) OVER (PARTITION BY dept ORDER BY id) AS prev
FROM emp;
-- Asha IT 90   90  NULL
-- Ravi IT 70  160    90
-- Sara IT 70  230    70      (HR starts again from 90)` },
      ...F(["**Window function WHERE mein?** Nahi: woh WHERE ke baad chalta hai. CTE / subquery mein lapeto.", "**A window function in WHERE?** No: it runs after WHERE. Wrap it in a CTE / subquery."],
        ["**Har group ke top 3?** `ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC)` aur bahar `<= 3`.", "**Top 3 per group?** `ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC)` and `<= 3` outside."]),
    ],
    say: L("'Window functions rows ko collapse kiye bina calculation karte hain. ROW_NUMBER unique number deta hai, RANK ties ke baad gap chhodta hai, DENSE_RANK gap nahi chhodta. PARTITION BY se har group ka alag window. LAG aur SUM OVER se previous row aur running total.'", "'Window functions calculate without collapsing rows. ROW_NUMBER gives unique numbers, RANK leaves a gap after ties, DENSE_RANK leaves none. PARTITION BY makes a separate window per group. LAG and SUM OVER give the previous row and running totals.'") }),

  Q("12.8", {
    r: ["Index: read vs write", "Reads faster, every write updates all indexes; index only what queries need"],
    a: L("Index padhna tez karta hai, **likhna slow**. Har INSERT ko table + **har index** mein likhna padta hai. 10 index = ek insert, 11 jagah likhna.", "An index makes reads faster and **writes slower**. Every INSERT writes to the table + **every index**. 10 indexes = one insert, 11 writes."),
    table: [
      ["Index on every column", "Effect"],
      ["INSERT / UPDATE / DELETE", "Much slower"],
      ["Disk and memory", "Indexes can be bigger than the table; the cache holds less useful data"],
      ["Query planner", "Usually uses one of them, rarely combines single-column indexes well"],
      ["Reads", "One good composite index beats five single ones"],
    ],
    code: j`-- PostgreSQL: indexes nobody uses
SELECT relname, indexrelname, idx_scan FROM pg_stat_user_indexes WHERE idx_scan = 0;

DROP INDEX CONCURRENTLY idx_unused;
-- Bulk load: drop the indexes, load the data, create them again`,
    ct: "Find unused indexes",
    after: F(["**Kitne index theek hain?** Koi fixed number nahi; aam table pe 3-5. Query se shuru karo, column se nahi.", "**How many are fine?** There is no fixed number; 3 to 5 on a normal table. Start from the queries, not the columns."]),
    say: L("'Index SELECT ko fast karta hai par har INSERT, UPDATE, DELETE pe maintain karna padta hai aur storage leta hai. Har column pe index lagane se writes slow hote hain aur optimizer zyadatar use hi nahi karta. Main slow queries dekh ke targeted composite indexes banata hoon aur unused hatata hoon.'", "'An index speeds up SELECT but must be maintained on every INSERT, UPDATE and DELETE and takes storage. Indexing every column slows writes, and the optimizer mostly does not use them. I look at slow queries, create targeted composite indexes and drop unused ones.'") }),

  Q("12.9", {
    r: ["Partitioning, sharding, replication", "Split in one server / split over servers / copy to servers"],
    a: L("**Partition** = almaari mein alag khaane. **Shard** = alag-alag almaariyan. **Replica** = almaari ki photocopy.", "**Partition** = drawers in one cupboard. **Shard** = several cupboards. **Replica** = a photocopy of the cupboard."),
    fig: D.scaleDb,
    table: [
      ["Point", "Partitioning", "Sharding", "Replication"],
      ["Data on each server", "All of it", "A part", "A full copy"],
      ["Solves", "Huge table, deleting old data", "Too many writes / too much data", "Too many reads, failover"],
      ["New problem", "Partition key needed in queries", "Joins and transactions across shards", "Replica lag"],
    ],
    code: j`CREATE TABLE orders (id BIGINT, created_at DATE NOT NULL, total NUMERIC) PARTITION BY RANGE (created_at);
CREATE TABLE orders_2026 PARTITION OF orders FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');
DROP TABLE orders_2020;            -- removes a year at once, no slow DELETE`,
    ct: "Partitioning in PostgreSQL",
    after: F(["**Shard key kaise chunein?** Data barabar bate aur aksar queries ek hi shard pe jaayein, jaise `customer_id`. Date galat key hai: aaj ke saare writes ek shard pe.", "**How do you choose a shard key?** The data is spread evenly and most queries go to one shard, such as `customer_id`. A date is a bad key: all of today's writes hit one shard."],
      ["**Order?** Index → cache → read replica → partition → shard. Sharding sabse aakhir mein.", "**In which order?** Index → cache → read replicas → partitions → shards. Sharding comes last."],
      ["**Replica pe apna hi naya data nahi dikha?** Lag. Write ke turant baad ki read primary se karo.", "**You do not see your own new data on a replica?** Lag. Read from the primary right after a write."]),
    say: L("'Partitioning ek hi database mein table ko tukdon mein baant-ti hai; sharding data ko alag servers pe, write scaling ke liye; replication same data ki copies, read scaling aur high availability ke liye. Sharding sabse complex hai, isliye aakhri option.'", "'Partitioning splits a table inside one database; sharding spreads the data over servers for write scaling; replication keeps copies of the same data for read scaling and high availability. Sharding is the most complex, so it is the last option.'") }),

  Q("12.10", {
    r: ["Paginate millions of rows", "Keyset: WHERE id < last ORDER BY id DESC LIMIT 20, not a big OFFSET"],
    a: L("`OFFSET 1000000` ka matlab: 10 lakh rows padho, phenk do, phir 20 do. **Keyset (cursor)** bolta hai: 'is id ke baad se 20 do', index seedha wahan jaata hai.", "`OFFSET 1000000` means: read a million rows, throw them away, then return 20. **Keyset (cursor)** says: 'give me 20 after this id', and the index goes straight there."),
    code: j`-- Offset: page 1 is fast, page 50,000 is slow
SELECT * FROM orders ORDER BY created_at DESC, id DESC LIMIT 20 OFFSET 1000000;

-- Keyset: every page is equally fast
SELECT * FROM orders
WHERE (created_at, id) < ('2026-03-01 10:15:00', 98231)      -- last row of the previous page
ORDER BY created_at DESC, id DESC
LIMIT 20;

CREATE INDEX idx_orders_page ON orders (created_at DESC, id DESC);`,
    ct: "Offset vs keyset",
    table: [
      ["Point", "Offset", "Keyset / cursor"],
      ["Deep pages", "Slow", "Fast"],
      ["Jump to page 57", "Yes", "No, only next / previous"],
      ["New rows while paging", "Duplicates or skipped rows", "Stable"],
      ["Use", "Admin table, few pages", "Infinite scroll, exports, APIs"],
    ],
    after: F(["**`id` bhi kyun?** `created_at` same ho sakta hai; id tie todta hai, warna rows chhoot jaati hain.", "**Why the `id` too?** `created_at` can be equal; the id breaks the tie, otherwise rows are skipped."],
      ["**API mein cursor?** Aakhri row ki values Base64 mein `nextCursor` bana ke do.", "**The cursor in an API?** Return the values of the last row in Base64 as `nextCursor`."]),
    say: L("'Bade offset pe DB saari pichli rows scan karke phenkta hai. Isliye keyset pagination: last seen created_at aur id WHERE mein, unhi columns pe index. Har page constant time. Trade-off: random page pe jump nahi kar sakte.'", "'With a large offset the DB scans and discards all earlier rows. So I use keyset pagination: the last seen created_at and id in the WHERE, with an index on them. Every page takes constant time. The trade-off: you cannot jump to a random page.'") }),

  Q("12.11", {
    r: ["Duplicate records", "GROUP BY + HAVING COUNT > 1; delete all but MIN(id); add UNIQUE"],
    a: L("Pehle dhundo, phir **ek rakh ke** baaki delete, phir **UNIQUE constraint** taaki dobara na aaye.", "First find them, then delete all **but one**, then add a **UNIQUE constraint** so they never come back."),
    code: j`-- 1. find
SELECT email, COUNT(*) AS copies FROM emp GROUP BY email HAVING COUNT(*) > 1;      -- r@x.com 3

-- 2. delete, keep the smallest id
DELETE FROM emp WHERE id NOT IN (SELECT MIN(id) FROM emp GROUP BY email);          -- Amit and John are gone
-- MySQL: wrap it: NOT IN (SELECT * FROM (SELECT MIN(id) FROM emp GROUP BY email) t)

-- or with ROW_NUMBER: you choose which one to keep (here the best paid)
WITH r AS (SELECT id, ROW_NUMBER() OVER (PARTITION BY email ORDER BY salary DESC) AS rn FROM emp)
DELETE FROM emp WHERE id IN (SELECT id FROM r WHERE rn > 1);

-- 3. never again
ALTER TABLE emp ADD CONSTRAINT uq_emp_email UNIQUE (email);`,
    ct: "Find, delete, prevent",
    after: F(["**Production mein?** Pehle SELECT se count dekho, backup lo, transaction mein, aur bade data ko batches mein.", "**In production?** First check the count with a SELECT, take a backup, use a transaction, and work in batches for large data."],
      ["**id mein NULL ho to `NOT IN`?** Ek bhi NULL ho to koi row match nahi hoti: `NOT EXISTS` use karo.", "**`NOT IN` with a NULL?** With a single NULL in the list no row matches: use `NOT EXISTS`."]),
    say: L("'GROUP BY aur HAVING COUNT > 1 se dhundta hoon. Delete ke liye ROW_NUMBER partition by duplicate columns, rn > 1 delete. Uske baad unique constraint lagata hoon taaki root cause band ho.'", "'I find them with GROUP BY and HAVING COUNT > 1. To delete, ROW_NUMBER partitioned by the duplicate columns, and I delete rn > 1. Then I add a unique constraint so the root cause is fixed.'") }),

  Q("12.12", {
    r: ["Normalization vs denormalization", "Each fact once (OLTP) vs copies for fast reads (reports)"],
    a: L("**Normalization:** har baat **ek hi jagah** likho. Customer ka phone badla, ek row badlo. **Denormalization:** jaan-boojh ke copy rakho taaki JOIN na karna pade.", "**Normalization:** write every fact **in one place**. The phone of a customer changes: one row changes. **Denormalization:** keep copies on purpose to avoid a JOIN."),
    table: [
      ["Form", "Rule", "Broken example"],
      ["1NF", "One value per cell", "phones = '98.., 97..'"],
      ["2NF", "Depends on the whole key", "order_items(order_id, product_id, product_name)"],
      ["3NF", "Depends only on the key", "emp(id, dept_id, dept_name)"],
    ],
    after: [
      { t: "table", rows: [["Point", "Normalized", "Denormalized"], ["Writes", "Simple, one place", "Several copies to update"], ["Reads", "More joins", "Fast"], ["Risk", "Slow reports", "Copies that disagree"], ["Use", "Orders, payments (OLTP)", "Reports, search, read models"]] },
      ...F(["**Order mein product ka price copy karna denormalization hai?** Nahi, woh sahi hai: order ke waqt ka price ek alag fact hai.", "**Is copying the product price into the order denormalization?** No, it is correct: the price at order time is a different fact."],
        ["**Kab denormalize?** Pehle index aur cache try karo, phir naap ke.", "**When do you denormalize?** Try indexes and caching first, then decide by measuring."]),
    ],
    say: L("'Normalization redundancy hatata hai, 1NF, 2NF, 3NF se, taaki update anomalies na aayein. Denormalization read performance ke liye controlled redundancy hai. Transactional tables 3NF mein rakhta hoon, reporting ya read models ko denormalize.'", "'Normalization removes redundancy, through 1NF, 2NF and 3NF, to avoid update anomalies. Denormalization is controlled redundancy for read performance. I keep transactional tables in 3NF and denormalize reporting or read models.'") }),

  Q("12.13", {
    r: ["SQL vs NoSQL", "Relations + transactions vs flexible schema + easy horizontal scale"],
    a: L("Default **SQL**. NoSQL tab jab access pattern simple ho aur scale bahut bada, ya data ka shape fixed na ho.", "**SQL** by default. NoSQL when the access pattern is simple and the scale very large, or the data has no fixed shape."),
    table: [
      ["Point", "SQL (PostgreSQL, MySQL)", "NoSQL"],
      ["Schema", "Fixed", "Flexible"],
      ["Relations", "Joins", "Embed the data / several reads"],
      ["Transactions", "Strong ACID", "Often per document or key"],
      ["Scaling", "Up, plus read replicas; sharding is work", "Out: sharding is built in"],
      ["Query", "Anything", "Designed for known queries"],
    ],
    after: [
      { t: "table", rows: [["NoSQL type", "Example", "Use"], ["Key-value", "Redis, DynamoDB", "Sessions, cache, carts"], ["Document", "MongoDB", "Product catalogue, content"], ["Wide column", "Cassandra", "Time series, huge writes"], ["Graph", "Neo4j", "Friends of friends, fraud"]] },
      ...F(["**Ek app mein dono?** Haan (polyglot): orders PostgreSQL mein, cart Redis mein, search Elasticsearch mein.", "**Both in one app?** Yes (polyglot): orders in PostgreSQL, the cart in Redis, search in Elasticsearch."],
        ["**Flexible JSON chahiye par SQL bhi?** PostgreSQL ka `jsonb`.", "**Need flexible JSON but also SQL?** `jsonb` in PostgreSQL."]),
    ],
    say: L("'Relationships, complex queries aur strong transactions ho to SQL, jaise payments aur orders. Flexible schema, massive scale aur key-based access ho to NoSQL, jaise sessions ya activity logs. Decision access pattern aur consistency se leta hoon.'", "'SQL for relationships, complex queries and strong transactions, such as payments and orders. NoSQL for a flexible schema, massive scale and key-based access, such as sessions or activity logs. I decide by access pattern and consistency.'") }),

  Q("12.14", {
    r: ["Index types + composite design", "Clustered, non-clustered, unique, composite: equality first, range last"],
    a: L("**Composite index phone directory jaisa hai**: pehle surname, phir naam. Surname se dhund sakte ho, sirf naam se nahi. Yahi **leftmost prefix** rule hai.", "**A composite index is like a phone directory**: surname first, then first name. You can search by surname, but not by first name alone. This is the **leftmost prefix** rule."),
    table: [
      ["Type", "Meaning"],
      ["Clustered", "The table itself is stored in this order: only one per table (primary key in MySQL InnoDB)"],
      ["Non-clustered", "A separate structure that points to the row; many per table"],
      ["Unique", "Also forbids duplicates"],
      ["Composite", "Several columns, the order matters"],
      ["Covering", "Has all columns of the query: the table is not read"],
      ["Partial", "Only some rows: WHERE status = 'OPEN' (PostgreSQL)"],
    ],
    code: j`-- SELECT ... WHERE customer_id = 7 AND status = 'PAID' AND created_at > '2026-01-01' ORDER BY created_at
CREATE INDEX idx_o ON orders (customer_id, status, created_at);
--                            equality     equality range / sort last

-- Which queries can use (customer_id, status, created_at)?
WHERE customer_id = 7                                    -- yes
WHERE customer_id = 7 AND status = 'PAID'                -- yes
WHERE status = 'PAID'                                    -- no: the first column is missing
WHERE customer_id = 7 AND created_at > '2026-01-01'      -- partly: customer_id finds, the date only filters`,
    ct: "Designing a composite index",
    after: F(["**Range ke baad wala column?** Range ke baad ke columns seek mein kaam nahi aate, isliye range sabse aakhir mein.", "**A column after the range?** Columns after a range cannot be used for the seek, so the range goes last."],
      ["**PostgreSQL mein clustered?** Table heap hai, saare index non-clustered; `CLUSTER` command ek baar sort karta hai.", "**Clustered in PostgreSQL?** The table is a heap and all indexes are non-clustered; the `CLUSTER` command sorts once."]),
    say: L("'Clustered index table ka physical order hai, ek hi hota hai; non-clustered alag structure jo row ko point karta hai. Composite index mein leftmost prefix rule lagta hai: equality columns pehle, range ya sort column aakhir mein. Query ke saare columns index mein hon to covering index.'", "'A clustered index is the physical order of the table, so there is only one; a non-clustered index is a separate structure pointing to the row. A composite index follows the leftmost prefix rule: equality columns first, the range or sort column last. If it has all columns of the query it is a covering index.'") }),

  Q("12.15", {
    r: ["SQL basics", "Language for relational DBs: DDL, DML, DQL, DCL, TCL"],
    a: L("SQL = relational database se baat karne ki language. **Excel ya file kyun nahi?** Ek saath hazaaron users, rules, transactions, tez search aur crash ke baad bhi safe data.", "SQL = the language to talk to a relational database. **Why not Excel or files?** Thousands of users at once, rules, transactions, fast search, and data that survives a crash."),
    table: [
      ["Group", "Commands", "Use"],
      ["DDL (definition)", "CREATE, ALTER, DROP, TRUNCATE", "The structure"],
      ["DML (manipulation)", "INSERT, UPDATE, DELETE", "The rows"],
      ["DQL (query)", "SELECT", "Read"],
      ["DCL (control)", "GRANT, REVOKE", "Permissions"],
      ["TCL (transaction)", "COMMIT, ROLLBACK, SAVEPOINT", "Transactions"],
    ],
    after: F(["**DELETE vs TRUNCATE vs DROP?** DELETE: chuni hui rows, WHERE ke saath, rollback ho sakta hai. TRUNCATE: saari rows, tez, structure bachta hai. DROP: table hi gayab.", "**DELETE vs TRUNCATE vs DROP?** DELETE: chosen rows, with WHERE, can be rolled back. TRUNCATE: all rows, fast, the structure stays. DROP: the table itself is gone."],
      ["**TRUNCATE rollback hota hai?** PostgreSQL mein transaction ke andar haan; MySQL, Oracle mein nahi (implicit commit).", "**Can TRUNCATE be rolled back?** In PostgreSQL yes, inside a transaction; not in MySQL or Oracle (implicit commit)."]),
    say: L("'SQL relational databases ko define, query aur manage karne ki standard language hai. DDL structure ke liye, DML data ke liye, DCL permissions, TCL transactions. Database concurrency, integrity aur durability deta hai jo files nahi dete.'", "'SQL is the standard language to define, query and manage relational databases. DDL for structure, DML for data, DCL for permissions, TCL for transactions. A database gives concurrency, integrity and durability, which files do not.'") }),

  Q("12.16", {
    r: ["Constraints", "PK (unique + not null), FK (must exist), UNIQUE, NOT NULL, CHECK, DEFAULT"],
    a: L("Constraints = DB ke **darwaan**: app mein bug ho tab bhi galat data andar nahi jaane dete.", "Constraints = the **guards** of the DB: even with a bug in the app, bad data does not get in."),
    code: j`CREATE TABLE orders (
  id          BIGINT PRIMARY KEY,                                   -- unique + not null, one per table
  customer_id BIGINT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,   -- foreign key
  order_no    VARCHAR(20) UNIQUE,                                   -- no duplicates, NULL allowed
  qty         INT NOT NULL CHECK (qty > 0),
  status      VARCHAR(10) NOT NULL DEFAULT 'NEW'
);`,
    ct: "All constraints in one table",
    table: [
      ["Point", "Primary key", "Unique key", "Foreign key"],
      ["Per table", "One (can have several columns)", "Many", "Many"],
      ["NULL", "No", "Yes (in most DBs several)", "Yes"],
      ["Purpose", "Identity of the row", "No duplicates", "The parent must exist"],
      ["Index created", "Yes", "Yes", "MySQL yes, PostgreSQL no: add it yourself"],
    ],
    after: F(["**ON DELETE CASCADE?** Parent delete to children bhi. Aasan par khatarnaak: orders jaise data pe RESTRICT.", "**ON DELETE CASCADE?** Deleting the parent deletes the children. Handy but dangerous: use RESTRICT for data such as orders."],
      ["**UUID ya auto-increment PK?** Auto-increment chhota aur index-friendly; UUID kai servers pe bina coordination ke. UUIDv7 dono ka achha mix.", "**UUID or auto-increment PK?** Auto-increment is small and index-friendly; a UUID needs no coordination between servers. UUIDv7 is a good mix."]),
    say: L("'Primary key row ko uniquely identify karta hai, null nahi, table mein ek. Unique key duplicates rokta hai aur null allow karta hai. Foreign key referential integrity deta hai. NOT NULL aur CHECK business rules DB level pe enforce karte hain.'", "'A primary key identifies a row uniquely, is not null and there is one per table. A unique key prevents duplicates and allows null. A foreign key gives referential integrity. NOT NULL and CHECK enforce rules at DB level.'") }),

  Q("12.17", {
    r: ["Views and triggers", "Saved query vs code that runs automatically on a change"],
    a: L("**View** = save ki hui SELECT, jo table jaisi dikhti hai (data copy nahi). **Trigger** = 'jab yeh ho, tab yeh apne aap karo'.", "**View** = a saved SELECT that looks like a table (no copy of the data). **Trigger** = 'when this happens, do that automatically'."),
    code: j`CREATE VIEW emp_public AS SELECT id, name, dept FROM emp;        -- hides the salary
GRANT SELECT ON emp_public TO report_user;

CREATE MATERIALIZED VIEW monthly_sales AS                         -- stored result: fast, but gets old
SELECT date_trunc('month', created_at) AS month, SUM(total) FROM orders GROUP BY 1;
REFRESH MATERIALIZED VIEW monthly_sales;

-- MySQL trigger: keep the history of salary changes
CREATE TRIGGER emp_salary_log AFTER UPDATE ON emp FOR EACH ROW
INSERT INTO salary_log (emp_id, old_salary, new_salary) VALUES (OLD.id, OLD.salary, NEW.salary);`,
    ct: "View, materialized view, trigger",
    after: F(["**View se query tez hoti hai?** Nahi, wahi SELECT chalti hai. Materialized view tez hota hai.", "**Is a query faster through a view?** No, the same SELECT runs. A materialized view is faster."],
      ["**Triggers se kyun bachte hain?** Chhupa hua logic: debug mushkil, har write slow. Audit ke liye theek, business logic ke liye nahi.", "**Why do people avoid triggers?** Hidden logic: hard to debug, and every write is slower. Fine for audit, not for business logic."]),
    say: L("'View stored query hai: complex joins simplify karne aur columns chhupane ke liye. Materialized view result store karta hai aur refresh karna padta hai. Trigger INSERT, UPDATE, DELETE pe automatically chalta hai, jaise audit log, par business logic main application mein rakhta hoon.'", "'A view is a stored query, used to simplify complex joins and hide columns. A materialized view stores the result and must be refreshed. A trigger runs automatically on INSERT, UPDATE or DELETE, for example an audit log, but I keep business logic in the application.'") }),

  Q("12.18", {
    r: ["UNION vs UNION ALL", "UNION removes duplicates (extra work), UNION ALL keeps all (faster)"],
    a: L("`UNION` duplicates hatata hai, `UNION ALL` sab rakhta hai aur **tez** hai. Duplicate ho hi nahi sakte ya chahiye hon, to `UNION ALL`.", "`UNION` removes duplicates, `UNION ALL` keeps everything and is **faster**. If duplicates are impossible or wanted, use `UNION ALL`."),
    code: j`SELECT dept FROM emp UNION     SELECT 'Sales';            -- HR, IT, Sales   (3 rows)
SELECT dept FROM emp UNION ALL SELECT 'Sales';            -- 7 rows, with duplicates

-- Rules: the same number of columns, compatible types, names come from the first SELECT, one ORDER BY at the end`,
    ct: "The difference",
    after: F(["**UNION vs JOIN?** UNION rows **neeche** jodta hai, JOIN columns **bagal mein**.", "**UNION vs JOIN?** UNION adds rows **below**, JOIN adds columns **beside**."]),
    say: L("'Dono do SELECT ke results jodte hain. UNION duplicates hatane ke liye sort ya hash karta hai, isliye slow; UNION ALL sab rows deta hai. Default main UNION ALL use karta hoon jab tak dedupe zaroori na ho.'", "'Both combine the results of two SELECTs. UNION sorts or hashes to remove duplicates, so it is slower; UNION ALL returns all rows. I use UNION ALL unless I need to remove duplicates.'") }),

  Q("12.19", {
    r: ["Purchases above 10K in a month", "JOIN, date range >= and <, GROUP BY user, HAVING SUM > 10000"],
    a: L("Pehle clear karo: ek purchase > 10K ya **mahine ka total** > 10K? Total ho to `GROUP BY` + `HAVING`. March 2025 ka example:", "Clarify first: one purchase > 10K or the **total of the month** > 10K? For the total use `GROUP BY` + `HAVING`. An example for March 2025:"),
    code: j`SELECT u.id, u.name, SUM(p.amount) AS total
FROM users u
JOIN purchases p ON p.user_id = u.id
WHERE p.bought_at >= '2025-03-01' AND p.bought_at < '2025-04-01'
GROUP BY u.id, u.name
HAVING SUM(p.amount) > 10000
ORDER BY total DESC;

-- Always "March of last year" (PostgreSQL):
-- WHERE p.bought_at >= make_date(EXTRACT(YEAR FROM now())::int - 1, 3, 1)
--   AND p.bought_at <  make_date(EXTRACT(YEAR FROM now())::int - 1, 4, 1)

-- Any single purchase above 10K:  move "p.amount > 10000" to WHERE and use SELECT DISTINCT u.id, u.name`,
    ct: "Total of the month",
    table: [
      ["user", "purchases", "in the result?"],
      ["Asha", "7000 (5 March), 6000 (31 March, 22:10)", "Yes, 13000"],
      ["Ravi", "9000 (10 March), 5000 (1 April)", "No, only 9000 in March"],
      ["Neha", "20000 (March 2026)", "No, wrong year"],
    ],
    bad: [
      L("`BETWEEN '2025-03-01' AND '2025-03-31'`: 31 March 22:10 wali purchase chhoot jaati hai.", "`BETWEEN '2025-03-01' AND '2025-03-31'`: the purchase of 31 March, 22:10 is missed."),
      L("`WHERE YEAR(bought_at) = 2025`: column pe function, index use nahi hota.", "`WHERE YEAR(bought_at) = 2025`: a function on the column, so the index is not used."),
    ],
    say: L("'Users ko purchases se join, date range half-open rakhta hoon taaki index use ho aur last day na chhoote, user pe group karke HAVING SUM > 10000.'", "'I join users with purchases, use a half-open date range so the index works and the last day is not missed, group by user and filter with HAVING SUM > 10000.'") }),

  Q("12.20", {
    r: ["Second highest per group", "DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) = 2"],
    a: L("Q12.3 wali query + **`PARTITION BY`**: ranking har department mein 1 se dobara shuru.", "The query of Q12.3 + **`PARTITION BY`**: the ranking starts at 1 again in every department."),
    code: j`WITH r AS (
  SELECT dept, name, salary,
         DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) AS rnk
  FROM emp
)
SELECT dept, name, salary FROM r WHERE rnk = 2;
-- HR  Amit  50
-- IT  Ravi  70
-- IT  Sara  70

-- Without window functions (only the value)
SELECT dept, MAX(salary) FROM emp e
WHERE salary < (SELECT MAX(salary) FROM emp WHERE dept = e.dept)
GROUP BY dept;`,
    ct: "Per department",
    after: F(["**Ek hi salary wala department?** Result mein nahi aayega. Dikhana ho to departments se LEFT JOIN.", "**A department with only one salary?** It is not in the result. To show it, LEFT JOIN from departments."],
      ["**Har customer ka second last order?** `ROW_NUMBER() ... ORDER BY created_at DESC`.", "**The second last order per customer?** `ROW_NUMBER() ... ORDER BY created_at DESC`."]),
    say: L("'DENSE_RANK ko group column pe partition aur value desc order karke rank 2 filter. Ties same rank mein rehte hain. Exactly ek row per group chahiye to ROW_NUMBER.'", "'DENSE_RANK partitioned by the group column, ordered by the value descending, filter rank 2. Ties stay in the same rank. For exactly one row per group I use ROW_NUMBER.'") }),

  Q("12.21", {
    r: ["10% raise", "UPDATE emp SET salary = salary * 1.10 WHERE salary > x; check first, in a transaction"],
    a: L("Query aasan hai; interviewer **aadat** dekhta hai: pehle SELECT, phir transaction mein UPDATE. `WHERE` bhoole to sab ki salary badhi!", "The query is easy; the interviewer looks at your **habits**: SELECT first, then UPDATE in a transaction. Forget the `WHERE` and everybody gets a raise!"),
    code: j`BEGIN;
SELECT COUNT(*) FROM emp WHERE salary > 60;                    -- how many rows? 4
UPDATE emp SET salary = salary * 1.10 WHERE salary > 60;       -- 4 rows: 90 -> 99, 70 -> 77
COMMIT;                                                        -- or ROLLBACK if the number is wrong

-- Different raise per department
UPDATE emp SET salary = salary * CASE dept WHEN 'IT' THEN 1.10 WHEN 'HR' THEN 1.05 ELSE 1 END;`,
    ct: "Update safely",
    after: F(["**Do baar chal gaya to?** 21% raise! Yeh idempotent nahi. Ek `raise_2026_done` flag ya history table rakho.", "**What if it runs twice?** A 21% raise! It is not idempotent. Keep a `raise_2026_done` flag or a history table."],
      ["**Lakhon rows?** Batches mein, taaki lock aur transaction log bade na hon.", "**Millions of rows?** In batches, so locks and the transaction log stay small."]),
    say: L("'UPDATE employees SET salary = salary * 1.10 WHERE salary > given amount. Production mein pehle SELECT se rows verify karta hoon aur transaction ke andar chalata hoon.'", "'UPDATE employees SET salary = salary * 1.10 WHERE salary > the given amount. In production I first verify the rows with a SELECT and run it inside a transaction.'") }),

  Q("12.22", {
    r: ["Procedure vs function", "CALL, can change data and commit vs returns a value inside SELECT"],
    a: L("**Function** calculator hai: value deta hai, `SELECT` ke andar. **Procedure** ek kaam hai: `CALL` karo, kai steps karega.", "A **function** is a calculator: it returns a value, inside `SELECT`. A **procedure** is a job: you `CALL` it and it does several steps."),
    table: [
      ["Point", "Function", "Stored procedure"],
      ["Returns", "Must return a value", "Nothing, or OUT parameters"],
      ["Called with", "SELECT tax(salary) FROM emp", "CALL close_month(3)"],
      ["Change data", "Usually not (depends on the DB)", "Yes"],
      ["COMMIT inside", "No", "Yes (depends on the DB)"],
      ["Use", "Calculation", "Batch work, several statements"],
    ],
    code: j`-- MySQL
CREATE FUNCTION tax(s INT) RETURNS INT DETERMINISTIC RETURN s * 10 / 100;
SELECT name, tax(salary) FROM emp;

DELIMITER //
CREATE PROCEDURE raise_dept(IN d VARCHAR(20), OUT changed INT)
BEGIN
  UPDATE emp SET salary = salary * 1.1 WHERE dept = d;
  SET changed = ROW_COUNT();
END //
DELIMITER ;
CALL raise_dept('IT', @n);  SELECT @n;`,
    ct: "Both in MySQL",
    after: F(["**Procedures ka nuksaan?** Version control, testing aur DB badalna mushkil; isliye logic aksar Java mein.", "**A drawback of procedures?** Version control, testing and changing the DB are harder, so logic is usually in Java."]),
    say: L("'Function value return karta hai aur SELECT mein use hota hai; procedure CALL se chalta hai, OUT params ho sakte hain aur data modify aur transaction control kar sakta hai. Java se @Procedure ya CallableStatement se call karte hain.'", "'A function returns a value and is used in SELECT; a procedure is run with CALL, can have OUT params, and can modify data and control transactions. From Java we call it with @Procedure or a CallableStatement.'") }),

  Q("12.23", {
    r: ["Order of execution", "FROM, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, LIMIT"],
    a: L("Likhne ka order aur chalne ka order alag hai. Yeh yaad ho to 'alias WHERE mein kyun nahi chalta' jaise sawaal khud solve ho jaate hain.", "The order you write and the order it runs are different. Remember it, and questions like 'why can WHERE not use an alias' answer themselves."),
    fig: D.sqlOrder,
    code: j`SELECT dept, AVG(salary) AS avg_sal     -- 5
FROM emp                                -- 1
WHERE salary > 45                       -- 2
GROUP BY dept                           -- 3
HAVING AVG(salary) > 60                 -- 4
ORDER BY avg_sal DESC                   -- 6   the alias works here
LIMIT 5;                                -- 7

SELECT salary * 12 AS yearly FROM emp WHERE yearly > 900;       -- error: unknown column yearly`,
    ct: "Numbered",
    after: F(["**Window functions kab?** SELECT ke saath, WHERE / GROUP BY / HAVING ke baad.", "**When do window functions run?** With SELECT, after WHERE / GROUP BY / HAVING."],
      ["**DB sach mein isi order mein chalata hai?** Yeh **logical** order hai. Optimizer result same rakh ke order badal sakta hai.", "**Does the DB really run in this order?** This is the **logical** order. The optimizer may change it as long as the result is the same."]),
    say: L("'FROM aur JOIN, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, LIMIT. Isliye SELECT ka alias WHERE mein nahi chalta par ORDER BY mein chalta hai, aur aggregates HAVING mein.'", "'FROM and JOIN, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, LIMIT. That is why a SELECT alias does not work in WHERE but works in ORDER BY, and aggregates go in HAVING.'") }),
];
