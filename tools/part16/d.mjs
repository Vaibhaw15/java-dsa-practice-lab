// Part 16: sections 12-15 (4+ years experience topics, scenarios, revision).
const j = (s, ...v) => String.raw(s, ...v).replaceAll("$~{", "${");   // $~{ = literal ${ in code
const X = (o) => ({ tag: "4+ YEARS", ...o });

export const sections = [
  // ------------------------------------------------------------ s12
  {
    title: "4+ years: Spring internals (scopes, proxies, AOP, auto-config)",
    blocks: [
      { t: "p", x: "4+ years wale interview mein \"kya hai\" se zyada **\"andar kaise kaam karta hai\"**, **\"kab kya choose karoge\"** aur **\"production mein kya problem aayi\"** poocha jaata hai. Yeh sections un sawaalon ke liye hain jo 200 ki list mein nahi the par senior interviews mein bahut aate hain." },
    ],
    topics: [
      X({ q: "Bean scopes kaun se hain? Singleton bean mein prototype bean inject karo to kya hota hai?", star: true,
        a: "Scopes: **singleton** (default, ek per container), **prototype** (har `getBean`/injection pe naya), web: **request**, **session**, **application**, **websocket**.",
        pts: [
          "**Problem:** singleton bean ek hi baar banta hai, to usme inject kiya prototype bhi **ek hi baar** milta hai: \"har baar naya\" kaam nahi karta.",
          "**Fix:** `ObjectProvider<T>` (`provider.getObject()` har baar naya), `@Lookup` method, ya scoped proxy (`@Scope(value = \"prototype\", proxyMode = ScopedProxyMode.TARGET_CLASS)`).",
          "Singleton beans **stateless** rakho: unme request-specific mutable fields = thread-safety bug.",
          "Prototype beans ka `@PreDestroy` Spring call **nahi** karta.",
        ],
        code: j`@Component @Scope("prototype")
public class ReportBuilder { private final List<String> lines = new ArrayList<>(); }

@Service
public class ReportService {
    private final ObjectProvider<ReportBuilder> builders;
    public ReportService(ObjectProvider<ReportBuilder> builders) { this.builders = builders; }

    public String build() {
        ReportBuilder b = builders.getObject();          // har call pe naya prototype
        ...
    }
}`,
        run: j`class Builder {                       // "prototype" bean
    static int created = 0;
    final int id = ++created;
}

class ReportServiceWrong {               // "singleton": prototype ek hi baar inject
    private final Builder builder;
    ReportServiceWrong(Builder b) { builder = b; }
    int build() { return builder.id; }
}

class ReportServiceRight {               // ObjectProvider jaisa: har call pe naya
    private final java.util.function.Supplier<Builder> provider;
    ReportServiceRight(java.util.function.Supplier<Builder> p) { provider = p; }
    int build() { return provider.get().id; }
}

ReportServiceWrong wrong = new ReportServiceWrong(new Builder());
System.out.println("wrong: builder ids = " + wrong.build() + ", " + wrong.build() + ", " + wrong.build());
ReportServiceRight right = new ReportServiceRight(Builder::new);
System.out.println("right: builder ids = " + right.build() + ", " + right.build() + ", " + right.build());`,
        rt: "Prototype-in-singleton problem",
        say: "\"Default singleton; prototype ko singleton mein inject karo to ek hi instance milta hai, isliye ObjectProvider ya @Lookup.\"" }),
      X({ q: "Spring AOP kya hai? JDK dynamic proxy vs CGLIB?", star: true,
        a: [
          "**AOP (Aspect-Oriented Programming):** cross-cutting concerns (logging, transactions, security, caching, metrics) ko business code se alag ek **aspect** mein likhna. Terms: **Aspect** (class), **Advice** (kab: `@Before`, `@After`, `@AfterReturning`, `@AfterThrowing`, `@Around`), **Pointcut** (kahan: expression), **JoinPoint** (method execution).",
          "Spring AOP **proxy-based** hai (runtime pe): `@Transactional`, `@Cacheable`, `@Async`, `@PreAuthorize` sab isi se.",
        ],
        table: [
          ["", "JDK dynamic proxy", "CGLIB proxy"],
          ["Kaise", "Interface implement karta hai", "Class ka subclass banata hai"],
          ["Zaroorat", "Interface hona chahiye", "Class final nahi, methods final nahi"],
          ["Spring Boot default", "Nahi", "Haan (proxyTargetClass=true, Boot 2+)"],
        ],
        code: j`@Aspect
@Component
public class TimingAspect {
    private static final Logger log = LoggerFactory.getLogger(TimingAspect.class);

    @Around("@annotation(com.app.Timed) || execution(* com.app.service..*(..))")
    public Object time(ProceedingJoinPoint pjp) throws Throwable {
        long start = System.nanoTime();
        try {
            return pjp.proceed();                                  // asli method
        } finally {
            log.info("{} took {} ms", pjp.getSignature().toShortString(), (System.nanoTime() - start) / 1_000_000);
        }
    }
}`,
        bad: ["Proxy sirf **bahar se aane wali** calls intercept karta hai: self-invocation, private/final/static methods pe aspect nahi lagta.", "Spring AOP sirf Spring beans ke method execution pe; field access / constructor ke liye AspectJ weaving chahiye."],
        say: "\"Cross-cutting concerns ke liye proxy-based AOP; Boot default CGLIB; self-invocation aur private methods intercept nahi hote.\"" }),
      X({ q: "Circular dependency kya hai aur kaise solve karoge?",
        a: [
          "A ko B chahiye aur B ko A. Constructor injection mein Spring dono mein se koi bhi pehle nahi bana sakta: `BeanCurrentlyInCreationException`. **Spring Boot 2.6+ mein circular references default band** hain (field/setter injection mein bhi startup fail).",
          "Asli fix **design** hai: circular dependency = responsibilities galat bati hain.",
        ],
        pts: [
          "Common logic teesri class mein nikaalo (A -> C <- B).",
          "Events use karo (`ApplicationEventPublisher`): A event publish kare, B listen kare.",
          "Temporary: ek side `@Lazy` injection (proxy), ya setter injection. `spring.main.allow-circular-references=true` last resort.",
        ],
        say: "\"Constructor injection mein startup pe fail hoti hai, jo achha hai; fix design se: common service nikaalo ya events; @Lazy sirf temporary.\"" }),
      X({ q: "BeanPostProcessor aur BeanFactoryPostProcessor kya hain?",
        a: "Spring ke extension points:",
        pts: [
          "**BeanFactoryPostProcessor:** beans banne se **pehle** bean *definitions* badalta hai (e.g. `PropertySourcesPlaceholderConfigurer` `${...}` resolve karta hai).",
          "**BeanPostProcessor:** har bean banne ke **baad** (init se pehle/baad) bean ko modify ya **proxy se wrap** karta hai. `@Autowired` (`AutowiredAnnotationBeanPostProcessor`), `@Transactional`/AOP proxies (`AnnotationAwareAspectJAutoProxyCreator`) isi se.",
        ],
        code: j`@Component
public class AuditBeanPostProcessor implements BeanPostProcessor {
    @Override
    public Object postProcessAfterInitialization(Object bean, String name) {
        if (bean.getClass().isAnnotationPresent(Audited.class)) {
            return createLoggingProxy(bean);          // bean ki jagah proxy register hoga
        }
        return bean;
    }
}`,
        say: "\"BFPP definitions badalta hai (beans se pehle), BPP bean instances ko modify/proxy karta hai; Spring ka @Autowired aur AOP inhi pe chalta hai.\"" }),
      X({ q: "Apni custom auto-configuration / starter kaise banaoge?", star: true,
        a: "Company ki common cheezein (logging format, security, client config) har service mein copy karne ki jagah ek **starter** banao.",
        how: [
          "Module `acme-logging-spring-boot-starter` (ya alag `-autoconfigure` + starter).",
          "`@AutoConfiguration` class with `@Conditional...` annotations aur `@ConfigurationProperties`.",
          "Register: `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports` file mein class ka naam.",
          "`@ConditionalOnMissingBean` lagao taaki service apna bean dekar override kar sake.",
          "`spring-boot-configuration-processor` se IDE autocomplete metadata.",
        ],
        code: j`@AutoConfiguration
@ConditionalOnClass(RestClient.class)
@ConditionalOnProperty(prefix = "acme.client", name = "enabled", havingValue = "true", matchIfMissing = true)
@EnableConfigurationProperties(AcmeClientProperties.class)
public class AcmeClientAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean
    public AcmeClient acmeClient(AcmeClientProperties props, RestClient.Builder builder) {
        return new AcmeClient(builder.baseUrl(props.url()).build(), props.timeout());
    }
}

# src/main/resources/META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports
com.acme.client.AcmeClientAutoConfiguration`,
        after: [{ t: "p", x: "Conditional annotations yaad rakho: `@ConditionalOnClass`, `@ConditionalOnMissingClass`, `@ConditionalOnBean`, `@ConditionalOnMissingBean`, `@ConditionalOnProperty`, `@ConditionalOnWebApplication`, `@ConditionalOnExpression`, aur custom `@Conditional(MyCondition.class)`." }],
        say: "\"@AutoConfiguration + conditions + ConfigurationProperties, AutoConfiguration.imports mein register, @ConditionalOnMissingBean se overridable.\"" }),
      X({ q: "@Async kaise kaam karta hai? Kya problems aati hain?",
        a: "`@EnableAsync` + method pe `@Async`: method proxy ke through **alag thread pool** mein chalta hai, caller turant aage badhta hai. Return `void` ya `CompletableFuture<T>`.",
        code: j`@Configuration
@EnableAsync
public class AsyncConfig {
    @Bean(name = "mailExecutor")
    public ThreadPoolTaskExecutor mailExecutor() {
        ThreadPoolTaskExecutor ex = new ThreadPoolTaskExecutor();
        ex.setCorePoolSize(4);
        ex.setMaxPoolSize(8);
        ex.setQueueCapacity(500);                               // bounded queue
        ex.setThreadNamePrefix("mail-");
        ex.setRejectedExecutionHandler(new ThreadPoolExecutor.CallerRunsPolicy());
        ex.setTaskDecorator(new MdcTaskDecorator());             // MDC / SecurityContext copy
        return ex;
    }
}

@Service
public class MailService {
    @Async("mailExecutor")
    public CompletableFuture<Void> sendWelcome(String email) { ...; return CompletableFuture.completedFuture(null); }
}`,
        bad: [
          "Same class se call (self-invocation): async nahi hota.",
          "`void` method ki exception kho jaati hai: `AsyncUncaughtExceptionHandler` configure karo.",
          "Default executor pe depend: apna bounded pool do (Boot `spring.task.execution.pool.*` deta hai).",
          "`SecurityContext`, MDC, transaction naye thread mein nahi jaate.",
        ],
        say: "\"Proxy se method ko thread pool mein chalata hai; apna bounded executor, exception handler, aur context propagation zaroori.\"" }),
      X({ q: "@Scheduled jobs multiple instances pe kaise chalaoge?",
        a: "`@EnableScheduling` + `@Scheduled(cron = \"0 0 2 * * *\")`. Problem: app ke 3 instances = job 3 baar chalega. Fix: **ShedLock** (DB/Redis lock, ek hi instance chalaye), ya Quartz clustered, ya Kubernetes CronJob alag se.",
        code: j`@Scheduled(cron = "0 0 2 * * *", zone = "Asia/Kolkata")
@SchedulerLock(name = "dailySettlement", lockAtMostFor = "30m", lockAtLeastFor = "1m")
public void dailySettlement() { ... }

spring.task.scheduling.pool.size=4        # default scheduler single thread hai`,
        say: "\"Multi-instance mein ShedLock jaisa distributed lock; default scheduler single-threaded hai, pool size badhao.\"" }),
      X({ q: "Spring events (ApplicationEvent) kab use karte ho?",
        a: "Components ko **loosely couple** karne ke liye: `OrderService` order save karke event publish kare, email/inventory/analytics listeners khud react karein. `@TransactionalEventListener(phase = AFTER_COMMIT)`: sirf commit hone ke baad chale (rollback hua to email nahi jayega). In-process hai; services ke beech ke liye Kafka.",
        code: j`public record OrderPlaced(Long orderId, String email) { }

@Service @RequiredArgsConstructor
public class OrderService {
    private final ApplicationEventPublisher events;
    @Transactional
    public void place(Order o) {
        repo.save(o);
        events.publishEvent(new OrderPlaced(o.getId(), o.getEmail()));
    }
}

@Component
public class OrderListeners {
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Async
    public void sendMail(OrderPlaced e) { ... }
}`,
        say: "\"In-process decoupling; @TransactionalEventListener AFTER_COMMIT taaki rollback pe side effects na hon.\"" }),
      X({ q: "Spring Boot 3 mein kya badla? (Boot 2 se migration)", star: true,
        pts: [
          "**Java 17 minimum** (records, text blocks, sealed classes).",
          "**`javax.*` -> `jakarta.*`** (Jakarta EE 9/10): persistence, validation, servlet imports badle.",
          "**Spring Security 6:** `WebSecurityConfigurerAdapter` hata; `SecurityFilterChain` bean, `authorizeHttpRequests`, `requestMatchers`.",
          "**GraalVM native image** support (fast startup, kam memory) + AOT processing.",
          "**Observability:** Micrometer Observation API + Micrometer Tracing (Spring Cloud Sleuth ki jagah).",
          "**ProblemDetail** (RFC 7807) error responses; **HTTP interface clients** (`@HttpExchange`); **RestClient** (3.2).",
          "**Virtual threads** (Boot 3.2 + Java 21): `spring.threads.virtual.enabled=true`.",
          "Auto-config registration file `AutoConfiguration.imports` (spring.factories ki jagah). Hibernate 6.",
        ],
        a: "Main changes:",
        say: "\"Java 17 baseline, javax se jakarta, Security 6 (SecurityFilterChain), native images, Micrometer tracing, ProblemDetail, RestClient, virtual threads.\"" }),
      X({ q: "Virtual threads Spring Boot mein kya fayda dete hain?",
        a: [
          "Java 21 ke virtual threads bahut halke hain (lakhon bana sakte ho). Blocking I/O (DB call, HTTP call) ke waqt virtual thread OS thread chhod deta hai. Spring Boot 3.2+: `spring.threads.virtual.enabled=true` se Tomcat requests, `@Async`, schedulers virtual threads pe.",
          "Fayda: **blocking code style** mein hi bahut zyada concurrent requests (WebFlux ki complexity ke bina). Dhyan: CPU-bound kaam fast nahi hota; DB connection pool phir bhi limit hai; `synchronized` blocks mein lambi blocking (pinning) avoid karo.",
        ],
        say: "\"I/O-bound apps mein simple blocking code ke saath high concurrency; CPU-bound pe fayda nahi, connection pool bottleneck rehta hai.\"" }),
      X({ q: "RestTemplate vs WebClient vs RestClient vs Feign?",
        table: [
          ["Client", "Style", "Kab"],
          ["RestTemplate", "Blocking, template methods", "Purana code; maintenance mode"],
          ["WebClient", "Non-blocking, reactive (Mono/Flux)", "WebFlux apps, streaming, bahut parallel calls"],
          ["RestClient (Spring 6.1)", "Blocking, fluent API", "Naye MVC apps (RestTemplate ka replacement)"],
          ["@HttpExchange interface", "Declarative (RestClient/WebClient pe)", "Feign jaisa, bina Spring Cloud"],
          ["OpenFeign", "Declarative, Spring Cloud", "Microservices with Eureka/LoadBalancer"],
        ],
        code: j`RestClient client = RestClient.builder().baseUrl("https://api.pay.com")
        .requestFactory(new JdkClientHttpRequestFactory(HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(2)).build()))
        .build();

PaymentDto p = client.get().uri("/payments/{id}", id)
        .retrieve()
        .onStatus(HttpStatusCode::is4xxClientError, (req, res) -> { throw new PaymentNotFound(id); })
        .body(PaymentDto.class);`,
        bad: ["Timeouts set nahi kiye: downstream slow hua to saare threads atak jaate hain (default infinite ho sakta hai)."],
        say: "\"Naye blocking code mein RestClient, reactive mein WebClient, declarative ke liye @HttpExchange/Feign; timeouts hamesha.\"" }),
      X({ q: "Spring MVC vs Spring WebFlux: kab kya?",
        table: [
          ["", "Spring MVC", "Spring WebFlux"],
          ["Model", "Thread-per-request, blocking", "Event loop, non-blocking (Reactor)"],
          ["Types", "Normal objects", "Mono<T>, Flux<T>"],
          ["Server", "Tomcat", "Netty"],
          ["DB", "JPA/JDBC", "R2DBC, reactive Mongo"],
          ["Kab", "Zyada tar CRUD apps, team familiar", "Streaming, gateways, bahut zyada concurrent I/O"],
        ],
        note: "Ek blocking call (JPA) bhi WebFlux pipeline mein ho to fayda khatam. Virtual threads ke baad MVC zyada cases cover karta hai.",
        say: "\"Default MVC; WebFlux tab jab poora stack non-blocking ho aur high-concurrency streaming chahiye.\"" }),
    ],
  },

  // ------------------------------------------------------------ s13
  {
    title: "4+ years: Data, transactions aur performance deep dive",
    topics: [
      X({ q: "Transaction propagation types kaun se hain?", star: true,
        a: "Jab ek `@Transactional` method doosre ko call kare to transaction ka kya ho:",
        table: [
          ["Propagation", "Transaction chal raha hai", "Nahi chal raha", "Use"],
          ["REQUIRED (default)", "Usi mein join", "Naya banao", "Normal"],
          ["REQUIRES_NEW", "Purana suspend, naya alag", "Naya banao", "Audit log jo rollback pe bhi save rahe"],
          ["NESTED", "Savepoint (andar wala alag rollback)", "Naya banao", "Partial rollback (JDBC savepoints)"],
          ["SUPPORTS", "Join", "Bina transaction", "Read methods"],
          ["NOT_SUPPORTED", "Suspend, bina transaction chalo", "Bina transaction", "Lambi non-DB process"],
          ["MANDATORY", "Join", "Exception", "Sirf transaction ke andar call ho"],
          ["NEVER", "Exception", "Bina transaction", "Kabhi transaction mein nahi"],
        ],
        code: j`@Service
public class AuditService {
    @Transactional(propagation = Propagation.REQUIRES_NEW)     // alag bean mein (self-invocation nahi)
    public void log(String action) { auditRepo.save(new Audit(action)); }   // apna commit
}

@Service
public class PaymentService {
    @Transactional
    public void pay(Order o) {
        audit.log("PAY_ATTEMPT " + o.getId());   // commit ho chuka
        gateway.charge(o);                       // exception -> pay rollback, audit bacha rahega
    }
}`,
        bad: ["REQUIRED mein andar wale method ne exception phenki aur bahar wale ne catch kar li: transaction already **rollback-only** mark ho chuka, commit pe `UnexpectedRollbackException`."],
        say: "\"Default REQUIRED (join), REQUIRES_NEW independent transaction (audit), NESTED savepoint; andar ki exception catch karne pe rollback-only ka dhyan.\"" }),
      X({ q: "Isolation levels aur read anomalies?",
        table: [
          ["Isolation", "Dirty read", "Non-repeatable read", "Phantom read"],
          ["READ_UNCOMMITTED", "Possible", "Possible", "Possible"],
          ["READ_COMMITTED", "No", "Possible", "Possible"],
          ["REPEATABLE_READ", "No", "No", "Possible (MySQL InnoDB mostly rokta hai)"],
          ["SERIALIZABLE", "No", "No", "No"],
        ],
        pts: [
          "**Dirty read:** doosre ka uncommitted data padh liya.",
          "**Non-repeatable read:** same row do baar padhi, beech mein kisi ne update karke commit kiya: value alag.",
          "**Phantom read:** same query do baar, beech mein nayi rows insert: count alag.",
          "**Lost update:** do log ek saath padhke update karein, ek ka update kho jaaye: locking se bachao (agla sawaal).",
        ],
        note: "Spring: `@Transactional(isolation = Isolation.READ_COMMITTED)`. Upar ka level = zyada safety, kam concurrency.",
        say: "\"Isolation badhao to anomalies kam par concurrency kam; aam taur pe DB default (READ_COMMITTED) + optimistic locking.\"" }),
      X({ q: "Optimistic vs Pessimistic locking? (lost update problem)", star: true,
        a: [
          "**Optimistic:** maan ke chalo conflict kam hoga. Entity mein `@Version` column; update pe `WHERE id=? AND version=?`. Kisi aur ne pehle update kiya to 0 rows: `ObjectOptimisticLockingFailureException` (retry ya 409 Conflict). Lock nahi lagta: high read, low conflict ke liye best.",
          "**Pessimistic:** pehle hi row lock karo (`SELECT ... FOR UPDATE`): `@Lock(LockModeType.PESSIMISTIC_WRITE)`. Doosre wait karte hain. High conflict (inventory, seat booking) ke liye, par deadlock/throughput ka dhyan, timeout do.",
        ],
        code: j`@Entity
public class Product {
    @Id private Long id;
    private int stock;
    @Version private Long version;                 // optimistic
}

public interface ProductRepository extends JpaRepository<Product, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "3000"))
    @Query("SELECT p FROM Product p WHERE p.id = :id")
    Optional<Product> findForUpdate(@Param("id") Long id);
}`,
        run: j`class Row { int stock = 10; long version = 0; }
class StaleUpdateException extends RuntimeException { StaleUpdateException(String m) { super(m); } }

class Db {
    final Row row = new Row();
    long[] read() { return new long[]{ row.stock, row.version }; }
    // UPDATE product SET stock=?, version=version+1 WHERE id=1 AND version=?
    void update(int newStock, long expectedVersion, String who) {
        if (row.version != expectedVersion)
            throw new StaleUpdateException(who + ": 0 rows updated (version " + expectedVersion + " is stale, now " + row.version + ")");
        row.stock = newStock; row.version++;
        System.out.println(who + ": updated stock=" + newStock + ", version=" + row.version);
    }
}

Db db = new Db();
long[] alice = db.read();                        // dono ne ek saath padha: stock 10, version 0
long[] bob = db.read();
db.update((int) alice[0] - 3, alice[1], "Alice (buys 3)");
try {
    db.update((int) bob[0] - 5, bob[1], "Bob (buys 5)");     // bina version check: stock 5 ho jata (lost update!)
} catch (StaleUpdateException e) {
    System.out.println(e.getMessage());
    long[] fresh = db.read();                    // retry with fresh data
    db.update((int) fresh[0] - 5, fresh[1], "Bob retry");
}
System.out.println("final stock = " + db.row.stock + " (10 - 3 - 5 = 2, koi update nahi khoya)");`,
        rt: "Optimistic locking with @Version (lost update rokna)",
        say: "\"Optimistic = @Version, conflict pe exception aur retry (low contention); pessimistic = FOR UPDATE lock (high contention), timeout ke saath.\"" }),
      X({ q: "HikariCP connection pool kaise tune karte ho? Pool exhausted ho jaaye to?",
        a: [
          "Boot ka default pool **HikariCP**. DB connection banana mehenga hai, isliye pool reuse karta hai. Key settings: `maximum-pool-size` (default 10), `minimum-idle`, `connection-timeout` (connection ke liye kitna wait, default 30s), `max-lifetime` (DB/firewall timeout se kam), `leak-detection-threshold`.",
          "Pool size bada karna hamesha fix nahi: DB ki capacity limited hai. Rule of thumb shuruaat: `cores * 2 + effective disks`, phir metrics (`hikaricp.connections.pending`, active) dekh ke tune.",
        ],
        code: j`spring.datasource.hikari.maximum-pool-size=20
spring.datasource.hikari.minimum-idle=5
spring.datasource.hikari.connection-timeout=3000          # 3s fail fast
spring.datasource.hikari.max-lifetime=1700000
spring.datasource.hikari.leak-detection-threshold=20000   # 20s se zyada pakda = log warning
spring.jpa.open-in-view=false`,
        pts: [
          "**Exhaustion ke common reasons:** lambe transactions (transaction ke andar HTTP call), connection leak, slow queries (missing index), `open-in-view` (poori request connection pakde rehna), traffic spike.",
          "**Debug:** Actuator metrics, leak detection logs, thread dump (threads `getConnection` pe atke), slow query log.",
        ],
        say: "\"HikariCP: pool size metrics se tune, connection-timeout chhota, leak detection on; exhaustion aksar lambe transactions, slow queries ya OSIV ki wajah se.\"" }),
      X({ q: "Open Session In View (spring.jpa.open-in-view) kya hai? Band kyun karte hain?",
        a: "Boot default `true`: EntityManager (aur DB connection) **poori HTTP request** tak khula rehta hai, taaki controller/JSON serialization mein lazy loading chal jaaye (startup pe warning bhi aati hai). Problem: connection der tak pakda, view mein chhupi N+1 queries. Best practice: **`false`** karo, service layer mein hi zaroori data fetch karo (JOIN FETCH / DTO) aur controller ko DTO do.",
        say: "\"OSIV request bhar connection pakde rakhta hai aur lazy loading problems chhupata hai; production mein false + DTOs.\"" }),
      X({ q: "Database migrations: Flyway / Liquibase kyun? ddl-auto kyun nahi?",
        a: "`spring.jpa.hibernate.ddl-auto=update` production mein khatarnaak: columns rename/drop sahi handle nahi, history nahi, kai instances ek saath schema badal sakte hain. **Flyway**: versioned SQL scripts (`V1__init.sql`, `V2__add_status.sql`), startup pe pending scripts order mein chalte hain, `flyway_schema_history` table mein record. Production mein `ddl-auto=validate` (ya `none`).",
        code: j`src/main/resources/db/migration/
    V1__create_orders.sql
    V2__add_order_status.sql
    V3__index_orders_customer.sql

-- V2__add_order_status.sql
ALTER TABLE orders ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'PENDING';`,
        bad: ["Already-applied migration file edit kar di: checksum mismatch, startup fail. Hamesha nayi version file.", "Zero-downtime ke liye breaking change ek step mein (column rename): expand-contract (naya column jodo, dono likho, migrate, purana hatao)."],
        say: "\"Versioned, repeatable schema changes Flyway se; production mein ddl-auto=validate; breaking changes expand-contract se.\"" }),
      X({ q: "Bulk insert/update fast kaise karoge (lakhon rows)?",
        pts: [
          "JDBC batching on: `spring.jpa.properties.hibernate.jdbc.batch_size=50`, `order_inserts=true`, `order_updates=true`.",
          "**IDENTITY** id generation batching tod deta hai: **SEQUENCE** (pooled optimizer, `allocationSize`) use karo.",
          "Har batch ke baad `entityManager.flush()` + `clear()`: persistence context memory mein na bhare.",
          "Bahut bade data ke liye seedha `JdbcTemplate.batchUpdate` / DB ka bulk load (COPY / LOAD DATA).",
          "`saveAll` ek transaction mein, chunked (e.g. 1000 per transaction). Spring Batch: restartable jobs ke liye.",
        ],
        a: "Checklist:",
        code: j`@Transactional
public void importProducts(List<Product> all) {
    for (int i = 0; i < all.size(); i++) {
        em.persist(all.get(i));
        if (i > 0 && i % 50 == 0) { em.flush(); em.clear(); }     // batch bhejo, memory saaf
    }
}`,
        say: "\"JDBC batch_size + SEQUENCE ids + flush/clear chunks; bahut bada ho to JdbcTemplate batch ya Spring Batch.\"" }),
      X({ q: "Offset pagination vs keyset (cursor) pagination?",
        a: "`LIMIT 20 OFFSET 100000`: DB ko 100020 rows padh ke 100000 phenkni padti hain: deep pages slow, aur beech mein insert ho to duplicates/missing. **Keyset:** `WHERE id > :lastId ORDER BY id LIMIT 20` (index use, constant speed). Infinite scroll / bade tables ke liye keyset; page numbers chahiye to offset. Spring Data: `Slice`, `ScrollPosition`/`Window` (Spring Data 3.1).",
        code: j`@Query("SELECT o FROM Order o WHERE o.id > :lastId ORDER BY o.id")
List<Order> nextPage(@Param("lastId") Long lastId, Limit limit);   // Spring Data 3.2 Limit`,
        say: "\"Offset deep pages pe slow; keyset index-friendly aur stable, bade datasets ke liye.\"" }),
      X({ q: "Second-level cache aur query cache?",
        a: "First-level cache = persistence context (har transaction ka). **Second-level cache** = SessionFactory level, transactions ke beech shared (Ehcache/Infinispan/Hazelcast via JCache). Rarely-changing reference data (countries, categories) ke liye: `@Cacheable` + `@org.hibernate.annotations.Cache(usage = READ_WRITE)`. Frequently updated data / multiple instances mein invalidation complex; aksar Spring Cache + Redis zyada simple hota hai.",
        say: "\"L1 transaction-scoped, L2 shared across sessions; read-mostly reference data ke liye.\"" }),
      X({ q: "JPA auditing aur soft delete kaise karte ho?",
        code: j`@SpringBootApplication
@EnableJpaAuditing
public class App { }

@MappedSuperclass
@EntityListeners(AuditingEntityListener.class)
public abstract class Auditable {
    @CreatedDate  private Instant createdAt;
    @LastModifiedDate private Instant updatedAt;
    @CreatedBy    private String createdBy;          // AuditorAware<String> bean se (SecurityContext)
    @LastModifiedBy private String updatedBy;
}

@Entity
@SQLDelete(sql = "UPDATE products SET deleted = true WHERE id = ?")   // delete() -> update
@SQLRestriction("deleted = false")                                     // Hibernate 6.3+ (@Where purana)
public class Product extends Auditable {
    private boolean deleted;
}`,
        a: "Auditing: kisne aur kab banaya/badla, automatic. Soft delete: row delete nahi, flag set (history, recovery). Dhyan: unique constraints aur indexes mein `deleted` ka hisaab.",
        say: "\"@EnableJpaAuditing + @CreatedDate/@CreatedBy; soft delete @SQLDelete + @SQLRestriction.\"" }),
    ],
  },

  // ------------------------------------------------------------ s14
  {
    title: "4+ years: Microservices aur production patterns",
    topics: [
      X({ q: "Services ke beech sync (REST) vs async (Kafka/RabbitMQ) communication?", star: true,
        table: [
          ["", "Synchronous (REST/gRPC)", "Asynchronous (Kafka/RabbitMQ)"],
          ["Coupling", "Temporal: dono up hone chahiye", "Loose: consumer baad mein bhi padh sakta hai"],
          ["Latency", "Turant jawab", "Eventually"],
          ["Failure", "Cascading risk (circuit breaker chahiye)", "Messages queue mein safe, retry"],
          ["Use", "Query, turant result chahiye (price check)", "Events, notifications, long workflows (order placed)"],
        ],
        code: j`@Service @RequiredArgsConstructor
public class OrderEvents {
    private final KafkaTemplate<String, OrderPlaced> kafka;
    public void publish(OrderPlaced e) {
        kafka.send("order-placed", e.orderId().toString(), e);    // key = orderId: same order same partition (ordering)
    }
}

@Component
public class InventoryListener {
    @KafkaListener(topics = "order-placed", groupId = "inventory")
    public void on(OrderPlaced e) { inventory.reserve(e); }       // idempotent hona chahiye (duplicate aa sakta hai)
}

spring.kafka.consumer.enable-auto-commit=false
spring.kafka.listener.ack-mode=record
spring.kafka.producer.acks=all
spring.kafka.producer.properties.enable.idempotence=true`,
        say: "\"Turant jawab chahiye to REST (timeouts + circuit breaker), events/workflows ke liye Kafka; consumers idempotent, key se ordering.\"" }),
      X({ q: "Distributed transactions: Saga pattern kya hai?", star: true,
        a: [
          "Microservices mein har service ka apna DB: ek DB transaction kai services pe nahi chal sakta (2PC slow aur fragile). **Saga:** har service apna **local transaction** kare aur event/command bheje; koi step fail ho to pichhle steps ki **compensating actions** (undo) chalao.",
          "**Choreography:** services events sun ke khud aage badhti hain (simple, par flow dikhna mushkil). **Orchestration:** ek orchestrator service steps aur compensations control karti hai (clear flow; Temporal, Camunda, ya apna state machine).",
        ],
        run: j`interface Step { String name(); void execute(boolean fail); void compensate(); }

record SimpleStep(String name, String undo) implements Step {
    public void execute(boolean fail) {
        if (fail) throw new RuntimeException(name + " FAILED");
        System.out.println("  done: " + name);
    }
    public void compensate() { System.out.println("  compensate: " + undo); }
}

static void runSaga(List<Step> steps, String failAt) {
    Deque<Step> done = new ArrayDeque<>();
    try {
        for (Step s : steps) { s.execute(s.name().equals(failAt)); done.push(s); }
        System.out.println("  SAGA COMPLETED");
    } catch (RuntimeException e) {
        System.out.println("  " + e.getMessage() + " -> rolling back in reverse order");
        while (!done.isEmpty()) done.pop().compensate();
        System.out.println("  SAGA ROLLED BACK (order CANCELLED)");
    }
}

List<Step> orderSaga = List.of(
    new SimpleStep("create order (PENDING)", "mark order CANCELLED"),
    new SimpleStep("reserve inventory", "release inventory"),
    new SimpleStep("charge payment", "refund payment"),
    new SimpleStep("schedule shipping", "cancel shipment"));

System.out.println("Happy path:");
runSaga(orderSaga, "none");
System.out.println("Payment fails:");
runSaga(orderSaga, "charge payment");`,
        rt: "Orchestrated saga with compensations",
        say: "\"Local transactions + events, failure pe compensating actions reverse order mein; choreography ya orchestration; eventual consistency.\"" }),
      X({ q: "Transactional Outbox pattern kya hai?",
        a: [
          "Problem (**dual write**): order DB mein save hua aur Kafka publish fail (ya ulta) = inconsistency. DB transaction aur Kafka ek saath atomic nahi.",
          "Solution: same DB transaction mein `orders` aur `outbox` table dono mein likho. Alag process (scheduler ya **Debezium CDC**) outbox se padh ke Kafka pe publish kare aur sent mark kare. At-least-once delivery: consumers idempotent.",
        ],
        code: j`@Transactional
public void placeOrder(Order o) {
    orderRepo.save(o);
    outboxRepo.save(new OutboxEvent("Order", o.getId(), "OrderPlaced", toJson(o)));   // same transaction
}

@Scheduled(fixedDelay = 1000)
@SchedulerLock(name = "outboxRelay")
public void relay() {
    for (OutboxEvent e : outboxRepo.findTop100BySentFalseOrderByIdAsc()) {
        kafka.send("order-events", e.getAggregateId().toString(), e.getPayload()).join();
        e.markSent();
    }
}`,
        say: "\"Business data aur event ek hi DB transaction mein, relay/CDC baad mein publish karta hai: dual-write problem solve, at-least-once.\"" }),
      X({ q: "Idempotency kaise implement karoge? (double payment / retry problem)", star: true,
        a: "Network retry, double click, ya Kafka redelivery se same request do baar aa sakti hai. Client ek **Idempotency-Key** header bheje; server pehli baar process karke result key ke saath store kare (DB unique constraint / Redis `SETNX` with TTL), same key dobara aaye to **stored result return**, dobara process nahi.",
        run: j`record Response(int status, String body) { }

class PaymentController {
    private final Map<String, Response> store = new HashMap<>();   // asli mein Redis/DB (unique key, TTL)
    private int charges = 0;

    Response pay(String idempotencyKey, int amount) {
        Response prev = store.get(idempotencyKey);
        if (prev != null) { System.out.println("key " + idempotencyKey + " seen before -> replay stored response"); return prev; }
        charges++;
        System.out.println("charging card " + amount + " (charge #" + charges + ")");
        Response r = new Response(201, "{\"paymentId\":\"P" + charges + "\",\"amount\":" + amount + "}");
        store.put(idempotencyKey, r);
        return r;
    }
    int charges() { return charges; }
}

PaymentController api = new PaymentController();
System.out.println(api.pay("key-abc", 500));
System.out.println(api.pay("key-abc", 500));        // client ne timeout pe retry kiya
System.out.println(api.pay("key-xyz", 300));        // naya payment
System.out.println("total card charges = " + api.charges());`,
        rt: "Idempotency key se duplicate charge rokna",
        pts: [
          "Race condition: do same requests ek saath aayein to dono \"pehli\" lagengi: DB **unique constraint** ya Redis `SET key value NX` se atomically claim karo.",
          "Kafka consumers: processed message ids table, ya natural idempotency (`UPDATE ... WHERE status='PENDING'`).",
        ],
        say: "\"Idempotency-Key + stored response; atomic claim (unique constraint / SETNX); consumers bhi idempotent.\"" }),
      X({ q: "Rate limiting kaise karoge?",
        a: "Ek client ko limited requests (e.g. 10/second) taaki abuse/DDoS aur overload se bachein; limit paar = **429 Too Many Requests** + `Retry-After`. Algorithms: **token bucket** (burst allow), leaky bucket, fixed/sliding window. Kahan: API Gateway (Spring Cloud Gateway `RequestRateLimiter` + Redis), ya app mein Bucket4j / Resilience4j RateLimiter. Multiple instances = Redis jaisa shared store.",
        run: j`class TokenBucket {
    private final int capacity; private final double refillPerSec;
    private double tokens; private long lastMs;
    TokenBucket(int capacity, double refillPerSec, long nowMs) {
        this.capacity = capacity; this.refillPerSec = refillPerSec; this.tokens = capacity; this.lastMs = nowMs;
    }
    boolean tryConsume(long nowMs) {
        tokens = Math.min(capacity, tokens + (nowMs - lastMs) / 1000.0 * refillPerSec);   // refill
        lastMs = nowMs;
        if (tokens >= 1) { tokens -= 1; return true; }
        return false;
    }
}

TokenBucket bucket = new TokenBucket(3, 1, 0);      // burst 3, phir 1 request/second
long[] times = { 0, 100, 200, 300, 400, 1500, 1600, 3700, 3800, 3900, 4300 };
for (long t : times)
    System.out.printf("t=%4dms -> %s%n", t, bucket.tryConsume(t) ? "200 OK" : "429 Too Many Requests");`,
        rt: "Token bucket rate limiter (simulated clock)",
        say: "\"Token bucket (burst + steady rate), gateway pe Redis-backed; 429 + Retry-After.\"" }),
      X({ q: "Distributed tracing aur observability kaise setup karte ho?",
        a: [
          "Teen pillars: **logs**, **metrics**, **traces**. Ek request 5 services se guzre to **traceId** sab mein same, har hop ka **spanId**. Boot 3: **Micrometer Tracing** (bridge to OpenTelemetry/Brave) + exporter (Zipkin, Jaeger, Tempo). traceId logs mein MDC se apne aap aata hai: ek id se poori request ki logs aur timeline.",
          "Metrics: Micrometer -> Prometheus -> Grafana dashboards (RED: Rate, Errors, Duration) + alerts. Logs: JSON structured -> ELK/Loki.",
        ],
        code: j`<dependency><groupId>io.micrometer</groupId><artifactId>micrometer-tracing-bridge-otel</artifactId></dependency>
<dependency><groupId>io.opentelemetry</groupId><artifactId>opentelemetry-exporter-zipkin</artifactId></dependency>

management.tracing.sampling.probability=0.1      # production mein 10% sample
management.zipkin.tracing.endpoint=http://zipkin:9411/api/v2/spans
logging.pattern.level=%5p [$~{spring.application.name},%X{traceId:-},%X{spanId:-}]`,
        say: "\"Logs + metrics + traces; Micrometer Tracing/OpenTelemetry se traceId propagate, Grafana pe RED metrics aur alerts.\"" }),
      X({ q: "Centralized configuration: Spring Cloud Config / Kubernetes ConfigMap?",
        a: "50 services ki config har jagah alag file mein = mushkil. **Spring Cloud Config Server** Git repo se config serve karta hai (`spring.config.import=configserver:`), `@RefreshScope` + `/actuator/refresh` (ya Spring Cloud Bus) se bina restart update. Kubernetes mein aam taur pe **ConfigMap** (config) + **Secret** (passwords) env variables ya mounted files; secrets ke liye Vault / AWS Secrets Manager.",
        say: "\"Config Server (Git-backed) ya Kubernetes ConfigMap/Secret; secrets Vault mein; refresh ke liye @RefreshScope.\"" }),
      X({ q: "OAuth2 / OpenID Connect resource server kaise setup karte ho?",
        a: "Khud JWT banane ki jagah **Authorization Server** (Keycloak, Okta, Auth0, Spring Authorization Server) token deta hai. Har microservice **resource server** hai: token ka signature authorization server ki public keys (JWKS) se verify karti hai. Shared secret ki zaroorat nahi, central login/SSO, scopes/roles token mein.",
        code: j`<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-oauth2-resource-server</artifactId>
</dependency>

spring.security.oauth2.resourceserver.jwt.issuer-uri=https://auth.shop.com/realms/shop

@Bean
SecurityFilterChain api(HttpSecurity http) throws Exception {
    return http.authorizeHttpRequests(a -> a
                .requestMatchers("/api/admin/**").hasAuthority("SCOPE_admin")
                .anyRequest().authenticated())
            .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()))
            .build();
}`,
        say: "\"Authorization server token deta hai, services resource server ban ke JWKS se verify karti hain; SSO aur central user management.\"" }),
      X({ q: "Caching strategies aur cache problems (stampede, consistency)?",
        pts: [
          "**Cache-aside** (sabse common, `@Cacheable`): read pe cache check, miss pe DB + cache fill; write pe DB update + cache evict.",
          "**Write-through / write-behind:** har write cache ke through.",
          "**TTL** hamesha do: stale data ki max umar.",
          "**Cache stampede:** popular key expire hui aur 1000 requests ek saath DB pe: `@Cacheable(sync = true)` (ek hi thread load kare), random TTL jitter, pehle se refresh.",
          "**Cache penetration:** non-existent keys baar-baar DB pe: null bhi short TTL se cache karo.",
          "**Consistency:** update pe pehle DB, phir evict (delete), update nahi. Kai instances mein local cache = stale: Redis ya pub/sub invalidation.",
        ],
        a: "Senior level points:",
        say: "\"Cache-aside + TTL + evict on write; stampede ke liye sync=true aur TTL jitter; distributed apps mein Redis.\"" }),
      X({ q: "Graceful shutdown aur zero-downtime deployment?",
        a: "`server.shutdown=graceful`: SIGTERM pe naye requests lena band, chal rahe requests poore hone do (timeout tak). Kubernetes: readiness probe pehle fail ho (traffic band), `preStop` sleep (load balancer update hone ka time), phir shutdown. Rolling update + readiness probes = zero downtime. DB changes backward compatible (expand-contract), taaki old aur new version ek saath chal sakein.",
        say: "\"Graceful shutdown + readiness probes + rolling deploy + backward-compatible DB migrations.\"" }),
      X({ q: "Spring Boot app ki performance tuning kaise karoge?",
        pts: [
          "**Measure pehle:** Actuator metrics, APM (New Relic/Datadog), slow endpoints (`http.server.requests` p95/p99).",
          "**DB:** N+1 fix, indexes, sirf zaroori columns (DTO projection), pagination, batching, OSIV off, connection pool tune.",
          "**Caching:** hot reads Redis/Caffeine.",
          "**Remote calls:** timeouts, parallel calls (`CompletableFuture`), circuit breakers, connection pooling in HTTP client.",
          "**Async:** non-critical kaam (email) `@Async`/Kafka pe.",
          "**JVM:** heap size, GC (G1/ZGC), container memory, virtual threads for I/O-heavy.",
          "**Startup:** lazy init (dev), AOT/native image, unused auto-configs exclude.",
          "**Payload:** gzip (`server.compression.enabled=true`), chhote responses.",
        ],
        a: "Order mein:",
        say: "\"Pehle measure (metrics/APM), phir DB (N+1, index, projection), caching, remote call timeouts/parallelism, async, aur JVM tuning.\"" }),
      X({ q: "Distributed lock kab aur kaise?",
        a: "Kai instances mein ek kaam sirf ek hi kare (scheduled job, ek coupon ek baar redeem, ek user ka parallel update). Tareeke: DB row lock / unique constraint, **Redis lock** (Redisson `RLock` with lease time), ShedLock (jobs ke liye), ZooKeeper. Lock pe hamesha **TTL/lease** do (instance crash pe lock atka na rahe) aur kaam idempotent rakho.",
        code: j`RLock lock = redisson.getLock("coupon:" + code);
if (lock.tryLock(2, 10, TimeUnit.SECONDS)) {            // 2s wait, 10s lease
    try { redeem(code, userId); }
    finally { lock.unlock(); }
} else {
    throw new ConflictException("Coupon is being redeemed, try again");
}`,
        say: "\"Multi-instance coordination ke liye Redis/DB lock, hamesha lease time ke saath; jahan ho sake unique constraint jaisa simpler solution.\"" }),
    ],
  },

  // ------------------------------------------------------------ s15
  {
    title: "Scenario-based questions + last-day revision",
    blocks: [
      { t: "p", x: "Experienced interviews mein aksar real situation deke poochte hain \"aap kya karoge?\". Jawab ka structure: **1) Pehle data/metrics dekho (guess nahi) -> 2) Root cause dhundo -> 3) Turant fix -> 4) Permanent fix + monitoring/alert.**" },
    ],
    topics: [
      X({ q: "Scenario: Ek API production mein achanak slow ho gayi. Kaise debug karoge?", star: true,
        how: [
          "**Scope:** sab endpoints slow ya ek? Kab se? Kya deploy hua? (Grafana p95/p99, error rate, traffic.)",
          "**Trace dekho** (Zipkin/APM): time kahan ja raha hai: DB, downstream service, ya app code?",
          "**DB:** slow query log, `EXPLAIN` (missing index?), N+1 (query count per request), connection pool pending threads, locks.",
          "**Downstream:** kisi service ka latency badha? Timeouts set hain? Circuit breaker?",
          "**JVM:** GC pauses, heap usage, CPU, thread dump (threads kahan atke hain: `jstack` / `/actuator/threaddump`).",
          "**Fix:** turant (scale out, cache, rollback deploy), permanent (index, query fix, timeout, async), aur alert add karo.",
        ],
        say: "\"Metrics aur traces se pinpoint (DB / downstream / JVM), phir specific fix; guess nahi, data se.\"" }),
      X({ q: "Scenario: App OutOfMemoryError de rahi hai / memory badhti ja rahi hai.",
        how: [
          "`-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/dumps` pehle se on rakho; heap dump **Eclipse MAT** / VisualVM mein kholo: kaunse objects zyada (dominator tree).",
          "Common causes: unbounded cache (`static Map` jo kabhi saaf nahi hota), poori table memory mein (`findAll()` without pagination), bade file uploads memory mein, ThreadLocal leak (thread pool mein clear nahi kiya), lambi persistence context (batch mein `clear()` nahi), listeners unregister nahi.",
          "Container mein: heap container memory se match (`MaxRAMPercentage`), metaspace / direct memory bhi gino.",
          "Fix + memory metrics pe alert.",
        ],
        say: "\"Heap dump analyse (MAT), aksar unbounded collections/cache, findAll without paging, ya ThreadLocal leak; bounded caches aur pagination.\"" }),
      X({ q: "Scenario: \"Connection is not available, request timed out after 30000ms\" errors.",
        a: "HikariCP pool khaali. Check: lambe transactions (transaction ke andar remote HTTP call / file processing), slow queries, connection leak (leak-detection-threshold logs), `open-in-view=true`, traffic spike vs pool size, DB ki max connections. Fix: transaction scope chhota (remote call transaction ke bahar), queries/index fix, OSIV off, pool size + instances ka hisaab DB limit ke andar, `connection-timeout` chhota taaki jaldi fail ho.",
        say: "\"Pool exhaustion: lambe transactions, slow queries, leaks ya OSIV; transaction scope chhota karo, metrics se pool tune.\"" }),
      X({ q: "Scenario: Customer ka payment do baar kat gaya. Kya karoge?",
        a: "Root cause aksar: client/gateway retry, double click, Kafka redelivery, timeout ke baad retry jabki pehla call succeed ho chuka tha. Fix: **idempotency key** (client generate, server store + unique constraint), payment gateway ki idempotency feature use, retries sirf idempotent calls pe, Kafka consumers idempotent, order status state machine (`PENDING -> PAID` sirf ek baar: `UPDATE ... WHERE status='PENDING'`). Turant: reconciliation job + refund.",
        say: "\"Idempotency keys + unique constraints + state machine transitions; retries ko idempotent banao; reconciliation job.\"" }),
      X({ q: "Scenario: Ek downstream service down hai aur hamari service bhi gir rahi hai.",
        a: "Cascading failure: threads downstream ke jawab ka wait karte-karte khatam. Fix: **timeouts** (connect + read), **circuit breaker** (fail fast + fallback: cached data / \"pending\" status), **bulkhead** (us service ke calls ke liye alag limited pool), retries with backoff + jitter (limited), async (Kafka) jahan turant jawab zaroori nahi. Health check mein downstream ko liveness mein mat daalo (warna Kubernetes hamari pods bhi restart karega).",
        say: "\"Timeouts + circuit breaker + bulkhead + fallback; non-critical kaam async; liveness probe mein downstream checks nahi.\"" }),
      X({ q: "Scenario: LazyInitializationException production mein aa raha hai.",
        a: "Lazy relation transaction/session band hone ke **baad** access hua (controller mein, Jackson serialization mein, `@Async` thread mein). Galat fix: EAGER kar dena ya OSIV on. Sahi fix: service ke andar (transaction mein) zaroori data **JOIN FETCH / @EntityGraph** se laao aur **DTO** return karo; entity controller se bahar mat bhejo.",
        say: "\"Session ke bahar lazy access; fix: JOIN FETCH/EntityGraph + DTO, EAGER ya OSIV nahi.\"" }),
      X({ q: "Scenario: Order service design karo (high level).",
        how: [
          "**APIs:** `POST /orders` (Idempotency-Key), `GET /orders/{id}`, `GET /orders?customerId&page`, `POST /orders/{id}/cancel`.",
          "**Data:** orders, order_items, outbox; status state machine (PENDING -> PAID -> SHIPPED / CANCELLED), `@Version`.",
          "**Flow:** order PENDING save + outbox event (one transaction) -> Kafka -> inventory reserve -> payment -> events se status update (saga, compensations).",
          "**Resilience:** timeouts, circuit breaker on sync calls, retries + DLQ (dead letter topic) on consumers, idempotent consumers.",
          "**Scale:** stateless instances behind gateway, Redis cache for product/price reads, read replicas for reporting, keyset pagination.",
          "**Security:** OAuth2 resource server, customer sirf apne orders dekhe (`@PreAuthorize`).",
          "**Observability:** traces, RED metrics, business metrics (orders/min, payment failures), alerts.",
        ],
        say: "\"Clear APIs + state machine + outbox/saga for consistency + idempotency + resilience + observability; trade-offs bolna mat bhoolo.\"" }),
    ],
    end: [
      { t: "sub", x: "Last-day revision: top 30 one-liners" },
      { t: "table", rows: [
        ["Topic", "Ek line"],
        ["Spring Boot", "Spring + auto-configuration + starters + embedded server"],
        ["@SpringBootApplication", "@SpringBootConfiguration + @EnableAutoConfiguration + @ComponentScan"],
        ["Auto-configuration", "Classpath/properties pe @Conditional beans; apna bean do to Boot wala hat jaata hai"],
        ["DI / IoC", "Dependencies bahar se; container (ApplicationContext) objects banata aur jodta hai"],
        ["Best injection", "Constructor: final fields, mandatory deps, easy testing"],
        ["@Component vs @Bean", "Class pe auto-detect vs method pe manual (third-party)"],
        ["@Controller vs @RestController", "View vs JSON (@ResponseBody included)"],
        ["Startup", "run -> environment -> context -> scan + auto-config -> refresh (beans + Tomcat) -> runners -> ready"],
        ["Request flow", "Filters -> DispatcherServlet -> HandlerMapping -> Controller -> Service -> Repository"],
        ["Config precedence", "Command line > env vars > profile file > application.properties"],
        ["@PathVariable vs @RequestParam", "Identity (/users/7) vs filter (?role=admin)"],
        ["401 vs 403", "Kaun ho pata nahi vs permission nahi"],
        ["Global exceptions", "@RestControllerAdvice + @ExceptionHandler, consistent error JSON / ProblemDetail"],
        ["DTO", "Security + decoupling + lazy/recursion se bachav"],
        ["JPA vs Hibernate", "Specification vs implementation"],
        ["JpaRepository", "CRUD + paging + flush/batch; derived queries method naam se"],
        ["@Transactional", "Proxy; rollback RuntimeException pe; self-invocation/private pe kaam nahi"],
        ["Propagation", "REQUIRED join, REQUIRES_NEW alag, NESTED savepoint"],
        ["Fetch defaults", "ToOne EAGER, ToMany LAZY; sab LAZY rakho"],
        ["N+1", "1 + N queries; JOIN FETCH / @EntityGraph / batch size / DTO projection"],
        ["Entity states", "Transient, Persistent, Detached, Removed; dirty checking managed pe"],
        ["Locking", "Optimistic @Version (low conflict), pessimistic FOR UPDATE (high conflict)"],
        ["JWT", "header.payload.signature; filter verify karke SecurityContext set; stateless"],
        ["BCrypt", "Salted + slow hash"],
        ["Caching", "@Cacheable / @CacheEvict, Redis distributed, TTL, sync=true for stampede"],
        ["Microservices", "Independent deploy + own DB; gateway, discovery, Feign, circuit breaker"],
        ["Circuit breaker", "CLOSED -> OPEN (fallback) -> HALF_OPEN; cascading failure rokta hai"],
        ["Saga / Outbox", "Local transactions + compensations / event DB mein same transaction"],
        ["Idempotency", "Idempotency-Key + stored response + unique constraint"],
        ["Production", "Docker + K8s probes + graceful shutdown + Flyway + logs/metrics/traces"],
      ] },
      { t: "sub", x: "\"Apne project ke baare mein batao\" ka template (4+ years)" },
      { t: "ol", items: [
        "1. **Context:** \"Main X domain (e-commerce / fintech) ke Y product pe tha, Z users / requests per day.\"",
        "2. **Architecture:** \"Spring Boot 3 microservices (order, payment, inventory), Kafka events, PostgreSQL, Redis, Kubernetes pe.\"",
        "3. **Meri ownership:** \"Main order service ka owner tha: APIs, schema, Kafka integration.\"",
        "4. **Ek mushkil problem:** \"N+1 / pool exhaustion / double payments: kaise pakda (metrics), kya kiya (fix), result (p95 1.2s se 180ms).\"",
        "5. **Trade-off:** \"Sync vs async, consistency vs availability, kyun chuna.\"",
        "6. **Quality:** \"Unit + Testcontainers integration tests, CI/CD, monitoring/alerts.\"",
      ] },
      { t: "remember", x: "Har jawab mein **\"kyun\"** aur **\"trade-off\"** bolo, aur ho sake to **apne project ka example** do. 4+ years ke interview mein yahi senior aur junior ka fark dikhata hai." },
    ],
  },
];
