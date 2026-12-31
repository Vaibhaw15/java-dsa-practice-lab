// Part 21: Interview Q&A. Cards: Spring Data JPA, Hibernate & transactions. Q(id): topic.question, as in questions.json.
import * as D from "./diagrams.mjs";
import { L, Q, F, j } from "./lang.mjs";

export const cards = [
  Q("9.3", {
    r: ["Optimistic vs pessimistic", "@Version check at save, few conflicts vs SELECT FOR UPDATE, many conflicts"],
    a: L("**Optimistic:** 'takraav kam hoga', lock mat lo, save karte waqt version check karo. **Pessimistic:** 'takraav hoga hi', padhte waqt hi row lock kar do.", "**Optimistic:** 'conflicts are rare', take no lock, check the version when saving. **Pessimistic:** 'conflicts will happen', lock the row while reading."),
    fig: D.lockTypes,
    table: [
      ["Point", "Optimistic (@Version)", "Pessimistic (FOR UPDATE)"],
      ["Others wait", "No", "Yes"],
      ["On a conflict", "OptimisticLockException: retry or 409", "The second one waits"],
      ["Risk", "Many retries under high load", "Deadlocks, long waits"],
      ["Use", "Editing a profile, a product, a document", "Wallet balance, last seat, stock in a sale"],
    ],
    code: j`@Entity
class Product { @Id Long id; int stock; @Version long version; }
// Hibernate sends:  UPDATE product SET stock=?, version=2 WHERE id=? AND version=1     (0 rows = conflict)

@Retryable(retryFor = OptimisticLockingFailureException.class, maxAttempts = 3)   // Spring Retry
@Transactional
public void rename(Long id, String name) { repo.findById(id).orElseThrow().setName(name); }

interface AccountRepo extends JpaRepository<Account, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "3000"))
    @Query("select a from Account a where a.id = :id")
    Optional<Account> findForUpdate(Long id);                 // SELECT ... FOR UPDATE, inside @Transactional
}

@Modifying
@Query("update Product p set p.stock = p.stock - :q where p.id = :id and p.stock >= :q")
int take(Long id, int q);                                     // often best: one atomic statement, no lock code`,
    ct: "Both locks, and the atomic update",
    run: j`class Row { int stock = 10; long version = 1; }
class Db {
    final Row row = new Row();
    int update(int stock, long expected) {                    // UPDATE ... WHERE version = ?
        if (row.version != expected) return 0;
        row.stock = stock; row.version++;
        return 1;
    }
}
Db db = new Db();
int aStock = db.row.stock; long aVersion = db.row.version;    // A reads
int bStock = db.row.stock; long bVersion = db.row.version;    // B reads the same version
System.out.println("A saves: " + db.update(aStock - 3, aVersion) + " row");
System.out.println("B saves: " + db.update(bStock - 2, bVersion) + " rows -> conflict");
bStock = db.row.stock; bVersion = db.row.version;             // B retries with fresh data
System.out.println("B again: " + db.update(bStock - 2, bVersion) + " row, stock " + db.row.stock);`,
    rt: "What @Version does",
    after: F(["**User form 10 minute khula rakhta hai?** Optimistic: pessimistic lock itni der nahi rakh sakte. Version ko DTO mein bhejo.", "**A user keeps a form open for 10 minutes?** Optimistic: you cannot hold a DB lock that long. Send the version in the DTO."]),
    say: L("'Optimistic locking @Version column se update ke waqt conflict pakadta hai, read-heavy aur kam conflict ke liye. Pessimistic SELECT FOR UPDATE se row lock karta hai, wallet ya last seat jaisa high contention ho tab. Stock ghatane ke liye aksar atomic conditional UPDATE sabse simple hai.'", "'Optimistic locking uses a @Version column to find conflicts at update time, good for read-heavy data with few conflicts. Pessimistic locks the row with SELECT FOR UPDATE, for high contention such as a wallet or the last seat. To reduce stock, an atomic conditional UPDATE is often simplest.'") }),

  Q("9.4", {
    r: ["JPA vs Hibernate vs Spring Data JPA", "Specification vs implementation vs repository layer on top"],
    a: L("**JPA** = kaagaz pe niyam (interfaces, annotations). **Hibernate** = un niyamon ka asli kaam karne wala. **Spring Data JPA** = uske upar shortcut: repository interface likho, code nahi.", "**JPA** = rules on paper (interfaces, annotations). **Hibernate** = the one that really does the work. **Spring Data JPA** = a shortcut on top: write a repository interface, no code."),
    fig: D.jpaLayers,
    table: [
      ["", "JPA", "Hibernate", "Spring Data JPA"],
      ["What", "Specification", "ORM framework", "Spring library"],
      ["You use", "@Entity, EntityManager", "Session, extra features (@BatchSize)", "JpaRepository"],
      ["Runs alone", "No", "Yes", "No, needs a JPA provider"],
    ],
    code: j`em.persist(user);                                                          // JPA
em.createQuery("select u from User u where u.email = :e", User.class).setParameter("e", mail).getSingleResult();

interface UserRepo extends JpaRepository<User, Long> { Optional<User> findByEmail(String email); }   // Spring Data JPA`,
    ct: "The same query",
    after: F(["**`save()` insert hai ya update?** Entity nayi (id null) ho to `persist`, warna `merge`.", "**Is `save()` an insert or an update?** `persist` if the entity is new (null id), otherwise `merge`."],
      ["**Hibernate ki jagah kya?** EclipseLink. JPA annotations wahi rahenge.", "**An alternative to Hibernate?** EclipseLink. The JPA annotations stay the same."]),
    say: L("'JPA specification hai, Hibernate uski sabse popular implementation, aur Spring Data JPA ek abstraction hai jo repository interfaces se boilerplate hatata hai. Spring Boot mein teeno saath chalte hain, andar SQL Hibernate JDBC se bhejta hai.'", "'JPA is a specification, Hibernate its most popular implementation, and Spring Data JPA an abstraction that removes boilerplate with repository interfaces. In Spring Boot all three work together, and Hibernate sends the SQL through JDBC.'") }),

  Q("9.5", {
    r: ["Rollback rules", "RuntimeException and Error roll back; checked commits unless rollbackFor"],
    a: L("Default: **unchecked (`RuntimeException`) aur `Error` pe rollback, checked pe COMMIT!** Yeh trap hai. Checked pe bhi rollback chahiye to `rollbackFor`.", "Default: **rollback on unchecked (`RuntimeException`) and `Error`, but COMMIT on a checked exception!** That is the trap. For checked ones use `rollbackFor`."),
    table: [
      ["What happens", "Result"],
      ["RuntimeException leaves the method", "Rollback of everything"],
      ["Checked exception leaves the method", "COMMIT: half of the work is saved"],
      ["Checked + rollbackFor = Exception.class", "Rollback"],
      ["You catch it inside the method", "COMMIT: Spring never sees it"],
      ["Inner REQUIRED method fails, outer catches it", "UnexpectedRollbackException at commit"],
    ],
    code: j`@Transactional(rollbackFor = Exception.class)
public void placeOrder(OrderDto dto) throws IOException {
    orders.save(new Order(dto));       // 1
    invoices.write(dto);               // 2 throws IOException: with rollbackFor the order is undone too
}

@Transactional
public void safe(OrderDto dto) {
    try { invoices.write(dto); }
    catch (IOException e) {
        TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();   // roll back without throwing
    }
}`,
    ct: "rollbackFor and setRollbackOnly",
    run: j`class Tx {                                                        // the decision Spring's proxy makes
    static List<String> db = new ArrayList<>();
    interface Work { void run(List<String> t) throws Exception; }
    static void inTx(boolean rollbackForAll, Work w) {
        List<String> copy = new ArrayList<>(db);
        try { w.run(copy); db = copy; System.out.println("commit   " + db); }
        catch (Exception e) {
            boolean rollback = rollbackForAll || e instanceof RuntimeException;
            if (!rollback) db = copy;
            System.out.println((rollback ? "rollback " : "COMMIT   ") + db + "  after " + e.getClass().getSimpleName());
        }
    }
}
Tx.inTx(false, t -> { t.add("order-1"); throw new IllegalStateException(); });
Tx.inTx(false, t -> { t.add("order-2"); throw new IOException(); });          // half the work is saved!
Tx.inTx(true,  t -> { t.add("order-3"); throw new IOException(); });`,
    rt: "The rule in a small simulation",
    after: F(["**DB rollback ho gaya, email to chala gaya?** Haan! External calls rollback nahi hote. Email `@TransactionalEventListener(phase = AFTER_COMMIT)` se bhejo.", "**The DB rolled back but the email is gone?** Yes! External calls are not rolled back. Send mail from `@TransactionalEventListener(phase = AFTER_COMMIT)`."]),
    say: L("'Default mein RuntimeException aur Error pe rollback, checked pe commit. Checked ke liye rollbackFor = Exception.class. Beech mein exception aaye to us transaction ke saare DB changes undo hote hain, par bheji gayi email ya API call nahi. Exception catch karke nigal gaye to commit ho jaata hai.'", "'By default it rolls back on RuntimeException and Error and commits on checked exceptions. For those I use rollbackFor = Exception.class. If an exception comes halfway, all DB changes of that transaction are undone, but not an email or API call. If you swallow the exception, it commits.'") }),

  Q("9.6", {
    r: ["Several updates together", "@Transactional on the service method: all or nothing"],
    a: L("Money transfer: A se kata, par B mein jama hone se pehle crash. Paisa gayab! `@Transactional` dono ko **ek packet** banata hai: dono ya koi nahi.", "A money transfer: debited from A, then a crash before the credit to B. The money is gone! `@Transactional` makes them **one package**: both or none."),
    code: j`@Service
@RequiredArgsConstructor
public class TransferService {
    private final AccountRepo accounts;
    private final LedgerRepo ledger;

    @Transactional                                              // public method, on the service
    public void transfer(Long from, Long to, BigDecimal amount) {
        if (accounts.debit(from, amount) == 0) throw new InsufficientFundsException(from);   // rollback
        if (accounts.credit(to, amount) == 0)  throw new AccountNotFoundException(to);       // undoes the debit
        ledger.save(new LedgerEntry(from, to, amount));
    }
}

@Modifying @Query("update Account a set a.balance = a.balance - :amt where a.id = :id and a.balance >= :amt")
int debit(Long id, BigDecimal amt);`,
    ct: "Transfer: three writes, one transaction",
    after: F(["**Controller pe kyun nahi?** Transaction business operation ka hissa hai; service test aur reuse hoti hai.", "**Why not on the controller?** The transaction belongs to the business operation; the service is what you test and reuse."],
      ["**Andar remote API call?** Mat karo: connection utni der phasa rehta hai.", "**A remote API call inside it?** Avoid it: the connection is held for that long."],
      ["**Do alag microservices?** `@Transactional` kaam nahi karega: Saga / outbox (**Q10.4**).", "**Two different microservices?** `@Transactional` does not help: Saga / outbox (**Q10.4**)."]),
    say: L("'Service method pe @Transactional lagata hoon, taaki saare updates ek DB transaction mein hon: exception pe rollback, warna commit. Transaction chhota rakhta hoon aur remote calls bahar.'", "'I put @Transactional on the service method so all updates run in one DB transaction: rollback on an exception, otherwise commit. I keep the transaction short and remote calls outside.'") }),

  Q("9.7", {
    r: ["ORM", "Maps classes to tables, objects to rows"],
    a: L("**Object Relational Mapping:** Java object aur DB table ke beech translator. Class = table, object = row, field = column, reference = foreign key.", "**Object Relational Mapping:** a translator between Java objects and DB tables. Class = table, object = row, field = column, reference = foreign key."),
    table: [
      ["Good", "Bad"],
      ["No hand-written SQL for simple CRUD", "Hidden queries: N+1"],
      ["Works on several databases", "Complex reports are easier in SQL"],
      ["Dirty checking, caching, relations", "You must learn how it works"],
    ],
    code: j`@Entity @Table(name = "orders")
public class Order {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private BigDecimal total;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "customer_id") private Customer customer;
}
Order o = repo.findById(1L).orElseThrow();
o.getCustomer().getName();          // no SQL written by you`,
    ct: "An entity",
    after: F(["**ORM kab nahi?** Bulk insert, bade reports: JDBC / jOOQ / native query.", "**When not to use an ORM?** Bulk inserts and large reports: JDBC / jOOQ / a native query."]),
    say: L("'ORM Java objects ko relational tables se map karta hai, to hum SQL ki jagah objects se kaam karte hain. Hibernate common ORM hai. Fayda kam boilerplate, par generated SQL pe nazar rakhni padti hai, jaise N+1.'", "'An ORM maps Java objects to relational tables, so we work with objects instead of SQL. Hibernate is the common one. It means less boilerplate, but you must watch the generated SQL, for example for N+1.'") }),

  Q("9.8", {
    r: ["Stored procedure from Java", "@Procedure, SimpleJdbcCall, or CallableStatement"],
    a: L("Teen raaste: Spring Data ka `@Procedure`, Spring JDBC ka `SimpleJdbcCall`, ya plain JDBC ka `CallableStatement`.", "Three ways: `@Procedure` in Spring Data, `SimpleJdbcCall` in Spring JDBC, or `CallableStatement` in plain JDBC."),
    code: j`-- PROCEDURE monthly_bonus(IN dept INT, OUT total DECIMAL)

interface EmpRepo extends JpaRepository<Emp, Long> {
    @Procedure(procedureName = "monthly_bonus", outputParameterName = "total")
    BigDecimal monthlyBonus(@Param("dept") int dept);
}

SimpleJdbcCall call = new SimpleJdbcCall(jdbcTemplate).withProcedureName("monthly_bonus");
BigDecimal total = (BigDecimal) call.execute(Map.of("dept", 5)).get("total");       // key case depends on the DB

try (Connection c = ds.getConnection(); CallableStatement cs = c.prepareCall("{call monthly_bonus(?, ?)}")) {
    cs.setInt(1, 5);
    cs.registerOutParameter(2, Types.DECIMAL);
    cs.execute();
    BigDecimal t = cs.getBigDecimal(2);
}`,
    ct: "Spring Data, SimpleJdbcCall, JDBC",
    after: F(["**Statement types?** `Statement` (plain SQL, injection ka risk), `PreparedStatement` (params), `CallableStatement` (procedures).", "**The statement types?** `Statement` (plain SQL, injection risk), `PreparedStatement` (parameters), `CallableStatement` (procedures)."]),
    say: L("'Spring Data JPA mein repository method pe @Procedure, kai OUT params ya result sets hon to SimpleJdbcCall. Neeche JDBC ka CallableStatement hi chalta hai, IN set karke aur OUT register karke.'", "'In Spring Data JPA, @Procedure on a repository method; with several OUT params or result sets, SimpleJdbcCall. Underneath it is the JDBC CallableStatement: set the IN and register the OUT parameters.'") }),

  Q("9.9", {
    r: ["JPA queries", "Derived method names, JPQL @Query, projections, Specification for dynamic"],
    a: L("Simple query **naam se** (`findByEmail`), medium **`@Query` JPQL** se, dynamic filters **Specification** se.", "A simple query **by name** (`findByEmail`), a medium one with **`@Query` JPQL**, dynamic filters with a **Specification**."),
    code: j`interface EmpRepo extends JpaRepository<Emp, Long> {
    // derived: Spring reads the method name
    List<Emp> findByDeptAndSalaryGreaterThanOrderBySalaryDesc(String dept, int min);
    Optional<Emp> findFirstByOrderByJoinedOnDesc();
    boolean existsByEmail(String email);

    // JPQL: class and field names
    @Query("select e from Emp e join fetch e.manager where e.dept = :dept")
    List<Emp> withManager(@Param("dept") String dept);

    // projection: only two columns
    record NameSalary(String name, int salary) { }
    @Query("select new com.shop.EmpRepo$NameSalary(e.name, e.salary) from Emp e")
    List<NameSalary> names();

    // update
    @Modifying(clearAutomatically = true)
    @Query("update Emp e set e.salary = e.salary * 1.1 where e.dept = :dept")
    int raise(@Param("dept") String dept);

    Page<Emp> findByDept(String dept, Pageable page);
}`,
    ct: "All common forms",
    after: F(["**`@Modifying` ke baad purana data dikhta hai?** Bulk update persistence context ko bypass karta hai: `clearAutomatically = true`.", "**You see old data after `@Modifying`?** A bulk update bypasses the persistence context: `clearAutomatically = true`."],
      ["**Naam bahut lamba ho gaya?** Teen se zyada conditions ho to `@Query`.", "**The method name is too long?** With more than three conditions use `@Query`."]),
    say: L("'Simple cases mein derived methods, joins aur fetch ke liye @Query JPQL, sirf zaroori columns ke liye projection, aur optional filters ke liye Specification. Updates mein @Modifying aur @Transactional.'", "'Derived methods for simple cases, @Query with JPQL for joins and fetches, projections for only the needed columns, and a Specification for optional filters. Updates need @Modifying and @Transactional.'") }),

  Q("9.10", {
    r: ["Propagation and isolation", "REQUIRED / REQUIRES_NEW / NESTED; READ_COMMITTED to SERIALIZABLE"],
    a: L("**Propagation:** 'pehle se transaction chal raha hai, main kya karun?'. **Isolation:** 'doosre transactions ka aadha kaam mujhe kitna dikhe?'.", "**Propagation:** 'a transaction is already running, what do I do?'. **Isolation:** 'how much of the work of other transactions can I see?'."),
    fig: D.propagation,
    table: [
      ["Isolation", "Dirty read", "Non-repeatable read", "Phantom"],
      ["READ_UNCOMMITTED", "Possible", "Possible", "Possible"],
      ["READ_COMMITTED (default: PostgreSQL, Oracle)", "No", "Possible", "Possible"],
      ["REPEATABLE_READ (default: MySQL)", "No", "No", "Possible by the standard"],
      ["SERIALIZABLE", "No", "No", "No (slowest)"],
    ],
    pts: [
      L("**Dirty read:** doosre ka uncommitted data dikha, jo baad mein rollback ho gaya.", "**Dirty read:** you saw uncommitted data that was rolled back later."),
      L("**Non-repeatable:** same row do baar padhi, value badal gayi.", "**Non-repeatable:** you read the same row twice and the value changed."),
      L("**Phantom:** same query do baar, nayi rows aa gayi.", "**Phantom:** the same query twice returned new rows."),
    ],
    code: j`@Transactional(propagation = Propagation.REQUIRES_NEW)      // saved even if the caller rolls back
public void saveAudit(String msg) { audit.save(new Audit(msg)); }

@Transactional(isolation = Isolation.REPEATABLE_READ, readOnly = true, timeout = 10)
public Report monthly() { ... }`,
    ct: "Typical uses",
    after: F(["**Baaki propagation?** `SUPPORTS` (hai to join), `MANDATORY` (na ho to error), `NOT_SUPPORTED` (rok ke bina tx), `NEVER` (ho to error).", "**The other ones?** `SUPPORTS` (join if there is one), `MANDATORY` (error if none), `NOT_SUPPORTED` (pause it, run without), `NEVER` (error if there is one)."],
      ["**REQUIRES_NEW ka khatra?** Do connections chahiye: chhote pool mein deadlock jaisa atak sakta hai.", "**The danger of REQUIRES_NEW?** It needs two connections: with a small pool requests can block each other forever."]),
    say: L("'Default propagation REQUIRED hai: existing transaction join karo ya naya banao. Audit log ke liye REQUIRES_NEW. Isolation default DB ka hota hai, zyadatar READ_COMMITTED; upar jaane se consistency badhti hai par concurrency ghatti hai.'", "'The default propagation is REQUIRED: join the existing transaction or create one. For an audit log REQUIRES_NEW. Isolation defaults to that of the DB, mostly READ_COMMITTED; higher levels give more consistency but less concurrency.'") }),

  Q("9.11", {
    r: ["JPQL vs native", "Entities and fields, portable vs tables and columns, DB features"],
    a: L("**JPQL** entity aur field ke naam pe (`Emp e`, `e.salary`); **native** asli SQL table pe. Pehle JPQL, DB ka special feature chahiye to native.", "**JPQL** works on entity and field names (`Emp e`, `e.salary`); **native** is real SQL on tables. JPQL first, native when you need a special feature of the DB."),
    table: [
      ["Point", "JPQL", "Native query"],
      ["Works on", "Entities, fields", "Tables, columns"],
      ["Changes with the DB", "No, portable", "Maybe"],
      ["Checked at startup", "Yes", "No, fails when it runs"],
      ["Window functions, JSON, hints", "Limited (Hibernate 6 HQL supports more)", "All of them"],
      ["Result", "Managed entities", "Entities or projections"],
    ],
    code: j`@Query("select e from Emp e where e.salary > :min")
List<Emp> rich(int min);

interface Ranked { String getName(); Integer getRnk(); }
@Query(value = "SELECT name, DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rnk FROM emp", nativeQuery = true)
List<Ranked> ranked();`,
    ct: "Both",
    after: F(["**Native mein pagination?** `countQuery` bhi do.", "**Pagination with a native query?** Also give a `countQuery`."],
      ["**SQL injection?** Dono mein `:param` use karo, string jodna nahi.", "**SQL injection?** In both use `:param`, never join strings."]),
    say: L("'JPQL entities pe chalti hai, portable hai aur startup pe validate hoti hai. Native query actual SQL hai, window functions, CTE ya DB-specific hints ke liye. Default JPQL, performance ya feature ki zaroorat pe native.'", "'JPQL works on entities, is portable and is validated at startup. A native query is real SQL, for window functions, CTEs or DB-specific hints. JPQL by default, native when performance or a feature needs it.'") }),

  Q("9.12", {
    r: ["When @Transactional fails", "Self-invocation, private / static / final, not a bean, swallowed exception, other thread"],
    a: L("Rule: transaction **proxy** lagata hai. Call proxy se hoke na jaaye to annotation sirf decoration hai.", "The rule: the transaction is added by a **proxy**. If the call does not pass through the proxy, the annotation is only decoration."),
    table: [
      ["Case", "Why", "Fix"],
      ["this.save() in the same class", "Skips the proxy", "Move it to another bean"],
      ["private / static method", "The proxy cannot override it", "Make it public"],
      ["final class or method", "CGLIB cannot subclass it", "Remove final"],
      ["Object made with new", "Not a bean", "Inject it"],
      ["Exception caught inside", "The proxy does not see it", "Rethrow, or setRollbackOnly()"],
      ["Checked exception", "Default rule", "rollbackFor"],
      ["@Async / new thread inside", "The transaction is bound to the thread", "@Transactional on the async method"],
    ],
    run: j`interface Service { void outer(); void inner(); }
class ServiceImpl implements Service {
    public void outer() { System.out.println("  outer work"); this.inner(); }      // self-invocation
    public void inner() { System.out.println("  inner work"); }
}
ServiceImpl target = new ServiceImpl();
Service proxy = (Service) java.lang.reflect.Proxy.newProxyInstance(Service.class.getClassLoader(), new Class<?>[] {Service.class},
    (p, method, params) -> {
        System.out.println("BEGIN tx for " + method.getName());
        Object r = method.invoke(target, params);
        System.out.println("COMMIT");
        return r;
    });
System.out.println("call inner() from outside:"); proxy.inner();
System.out.println("call inner() through outer():"); proxy.outer();                 // no BEGIN for inner`,
    rt: "Self-invocation: the proxy never sees inner()",
    after: F(["**Kaise check karein ki transaction chal raha hai?** `TransactionSynchronizationManager.isActualTransactionActive()` ya log level `org.springframework.transaction.interceptor=TRACE`.", "**How do you check that a transaction is active?** `TransactionSynchronizationManager.isActualTransactionActive()`, or the log level `org.springframework.transaction.interceptor=TRACE`."],
      ["**Package-private / protected method?** Spring 6 se class-based proxy mein chalta hai, private kabhi nahi.", "**Package-private / protected methods?** They work with class-based proxies since Spring 6, private never does."]),
    say: L("'Proxy-based hai, isliye same class ke andar this.method() call pe, private, static ya final methods pe, aur new se bane objects pe kaam nahi karta. Exception catch karke nigalne se bhi rollback nahi hota. Fix: method ko alag bean mein nikaalna.'", "'It is proxy-based, so it does not work for this.method() calls in the same class, private, static or final methods, or objects created with new. Swallowing the exception also prevents the rollback. The fix is to move the method to another bean.'") }),

  Q("9.13", {
    r: ["Record exists, app says no", "Wrong DB / schema, uncommitted, cache, replica lag, filter, type or spaces"],
    a: L("Pehle sabse simple sawaal: **kya app usi database ko dekh rahi hai jise main dekh raha hoon?** Phir app ka **asli SQL** nikaalo aur wahi DB mein chalao.", "Start with the simplest question: **is the app looking at the same database as me?** Then get the **real SQL** of the app and run it in the DB."),
    how: [
      L("App ka URL, schema, user aur active profile check karo.", "Check the URL, schema, user and active profile of the app."),
      L("SQL + parameters log karo: `org.hibernate.SQL=DEBUG`, `org.hibernate.orm.jdbc.bind=TRACE`. Wahi query DB client mein.", "Log the SQL + parameters: `org.hibernate.SQL=DEBUG`, `org.hibernate.orm.jdbc.bind=TRACE`. Run that query in a DB client."),
      L("DB mein mila, app mein nahi: cache ya transaction. DB mein bhi nahi mila: WHERE / data ki galti.", "Found in the DB but not in the app: cache or transaction. Not found in the DB either: the WHERE or the data is wrong."),
    ],
    table: [
      ["Cause", "How to check"],
      ["Row inserted but not committed", "Look from a second DB session"],
      ["Read replica is behind", "Query the primary"],
      ["Stale cache (Redis: 'not found' cached)", "Look at the key, delete it"],
      ["Hidden filter: soft delete, tenant ID", "@SQLRestriction (old @Where), Hibernate filter in the SQL log"],
      ["Spaces, upper / lower case, CHAR padding", "SELECT LENGTH(email), compare with LOWER(TRIM())"],
      ["INNER JOIN with a missing parent", "Run the query without the join"],
      ["Row-level security / another DB user", "Log in with the user of the app"],
      ["Old snapshot (REPEATABLE_READ)", "The transaction started before the insert"],
    ],
    say: L("'Pehle confirm karta hoon ki app sahi DB aur schema se judi hai. Phir Hibernate ka SQL aur bind values log karke wahi query chalata hoon. Wahan row mile to cache, replica lag ya uncommitted transaction dekhta hoon; na mile to soft-delete ya tenant filter, join, ya data mein extra spaces.'", "'First I confirm that the app uses the right DB and schema. Then I log the SQL and bind values and run that query. If the row is there, I check the cache, replica lag or an uncommitted transaction; if not, a soft-delete or tenant filter, a join, or extra spaces in the data.'") }),
];
