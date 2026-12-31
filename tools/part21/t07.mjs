// Part 21: Interview Q&A. Cards: Spring Boot. Q(id): topic.question, as in questions.json.
import * as D from "./diagrams.mjs";
import { L, Q, F, j } from "./lang.mjs";

export const cards = [
  Q("7.1", {
    r: ["Spring vs Spring Boot", "Boot = Spring + auto-config + starters + embedded server + Actuator"],
    a: L("Spring powerful hai par setup lamba. Spring Boot wahi Spring hai, bas **sensible defaults** ke saath: dependency daalo, chal padta hai.", "Spring is powerful but needs a lot of setup. Spring Boot is the same Spring with **sensible defaults**: add a dependency and it works."),
    table: [
      ["Need", "Plain Spring", "Spring Boot"],
      ["Configuration", "You write it (XML / Java)", "Auto-configuration"],
      ["Dependencies", "Match versions yourself", "Starters + managed versions"],
      ["Server", "Install Tomcat, deploy a WAR", "Embedded: java -jar app.jar"],
      ["Monitoring", "Build it", "Actuator: health, metrics"],
      ["Config per environment", "By hand", "application-{profile}.yml"],
    ],
    after: F(["**Boot ka nuksaan?** 'Magic': auto-config samajhna padta hai jab kuch galat ho. `--debug` se report milti hai.", "**A drawback of Boot?** The 'magic': you must understand auto-config when something goes wrong. `--debug` prints the report."],
      ["**Default badal sakte hain?** Haan, properties se, ya apna `@Bean` bana ke.", "**Can you change the defaults?** Yes, with properties or your own `@Bean`."]),
    say: L("'Spring Boot Spring ka replacement nahi, uske upar layer hai. Auto-configuration, starter dependencies, embedded server aur Actuator deta hai, to boilerplate ki jagah business logic pe time jaata hai aur microservice ek jar ki tarah deploy hoti hai.'", "'Spring Boot does not replace Spring, it is a layer on top. It gives auto-configuration, starter dependencies, an embedded server and Actuator, so time goes to business logic instead of boilerplate, and a microservice is deployed as one jar.'") }),

  Q("7.2", {
    r: ["Auto-configuration", "Reads AutoConfiguration.imports, creates beans whose conditions match"],
    a: L("`@EnableAutoConfiguration` sab jars mein se config classes ki list uthata hai, aur har ek pe sawaal poochta hai: **class classpath pe hai? user ne bean khud banaya? property set hai?** Conditions pass, to beans bante hain.",
      "`@EnableAutoConfiguration` collects a list of config classes from all jars and asks for each: **is the class on the classpath? did the user already create the bean? is the property set?** If the conditions pass, the beans are created."),
    fig: D.autoConfig,
    codes: [{ t: "What an auto-configuration looks like (simplified)", x: j`@AutoConfiguration
@ConditionalOnClass(DataSource.class)                 // the JDBC jar is present
@EnableConfigurationProperties(DataSourceProperties.class)
public class DataSourceAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean                         // you did not define one
    DataSource dataSource(DataSourceProperties p) {
        return p.initializeDataSourceBuilder().build();
    }
}
// listed in META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports
// (before Boot 2.7: META-INF/spring.factories)` }],
    after: F(["**Kisi ko band kaise karein?** `@SpringBootApplication(exclude = DataSourceAutoConfiguration.class)`.", "**How do you switch one off?** `@SpringBootApplication(exclude = DataSourceAutoConfiguration.class)`."],
      ["**Kaunsa chala, kaise dekhein?** App `--debug` se chalao, ya Actuator ka `/actuator/conditions`.", "**How do you see which ones ran?** Start the app with `--debug`, or use `/actuator/conditions`."]),
    say: L("'@EnableAutoConfiguration AutoConfiguration.imports file se config classes load karta hai. Har class @ConditionalOnClass, @ConditionalOnMissingBean jaisi conditions se guard hoti hai, isliye jar daalne pe bean ban jaata hai aur mera apna bean ho to Boot peeche hat jaata hai.'", "'@EnableAutoConfiguration loads config classes from the AutoConfiguration.imports file. Each is guarded by conditions such as @ConditionalOnClass and @ConditionalOnMissingBean, so adding a jar creates the bean, and Boot backs off when I define my own.'") }),

  Q("7.3", {
    r: ["Concurrent requests", "Tomcat: one thread per request, 200 max by default; smallest pool is the limit"],
    a: L("Embedded Tomcat ka **thread pool** hai (default max 200). Har request ko ek thread milta hai jo response tak uska rehta hai. Saare busy hon to request queue mein wait karti hai.", "Embedded Tomcat has a **thread pool** (200 max by default). Each request gets one thread until its response. If all are busy, requests wait in a queue."),
    fig: D.tomcatPool,
    code: j`server.tomcat.threads.max=200            # threads that work at the same time
server.tomcat.threads.min-spare=10
server.tomcat.max-connections=8192       # open connections
server.tomcat.accept-count=100           # OS queue when connections are full
spring.datasource.hikari.maximum-pool-size=20
spring.threads.virtual.enabled=true      # Java 21: a virtual thread per request`,
    ct: "application.properties",
    pts: [
      L("Hisaab: 200 threads, har request 100 ms → max `200 / 0.1 = 2000` requests per second.", "The arithmetic: 200 threads, 100 ms per request → at most `200 / 0.1 = 2000` requests per second."),
      L("Request 2 second leti ho to sirf 100 per second. Isliye **latency kam karna** threads badhane se behtar hai.", "If a request takes 2 seconds, only 100 per second. So **reducing latency** is better than adding threads."),
    ],
    after: F(["**201vi request ka kya?** Connection accept hota hai, thread ka wait karti hai. 8192 connections aur accept queue bhi bhari, tab connection refuse ho sakta hai.", "**What about request 201?** The connection is accepted and waits for a thread. Only when the 8192 connections and the accept queue are full can a connection be refused."],
      ["**Lamba kaam?** Thread mat roko: `@Async` ya Kafka mein daalo, `202 Accepted` do.", "**Long work?** Do not hold the thread: use `@Async` or Kafka and return `202 Accepted`."]),
    say: L("'Tomcat thread-per-request model use karta hai, default 200 threads. Controllers aur services singleton hain, isliye stateless hone chahiye. Throughput threads divided by latency hota hai, aur aksar asli limit DB connection pool hoti hai. Java 21 mein virtual threads on kar sakte hain.'", "'Tomcat uses a thread-per-request model, 200 threads by default. Controllers and services are singletons, so they must be stateless. Throughput is threads divided by latency, and often the real limit is the DB connection pool. With Java 21 we can turn on virtual threads.'") }),

  Q("7.4", {
    r: ["Spring Batch", "Job > Step > read, process, write in chunks; restart from the last commit"],
    a: L("Millions of records ek saath memory mein nahi. **Chunk** mein: 1000 padho, process karo, ek saath likho, commit. Progress `JobRepository` (DB tables) mein save hoti hai, isliye crash ke baad **wahin se** shuru.",
      "Do not load millions of records into memory. Work in **chunks**: read 1000, process, write together, commit. Progress is saved in the `JobRepository` (DB tables), so after a crash it continues **from there**."),
    fig: D.batchFlow,
    code: j`@Bean
Job importJob(JobRepository repo, Step importStep) {
    return new JobBuilder("importCustomers", repo).start(importStep).build();
}

@Bean
Step importStep(JobRepository repo, PlatformTransactionManager tx,
                FlatFileItemReader<Row> reader, ItemProcessor<Row, Customer> processor, JdbcBatchItemWriter<Customer> writer) {
    return new StepBuilder("importStep", repo)
        .<Row, Customer>chunk(1000, tx)                       // one transaction per 1000 items
        .reader(reader).processor(processor).writer(writer)
        .faultTolerant()
        .skip(FlatFileParseException.class).skipLimit(100)    // tolerate up to 100 bad rows
        .retry(DeadlockLoserDataAccessException.class).retryLimit(3)
        .build();
}

@Bean @StepScope                                              // the file name comes from the job parameters
FlatFileItemReader<Row> reader(@Value("#{jobParameters['file']}") Resource file) {
    return new FlatFileItemReaderBuilder<Row>().name("rows").resource(file)
        .delimited().names("id", "name", "email").targetType(Row.class).build();
}`,
    ct: "Spring Batch 5",
    after: F(["**Aur tez kaise?** Partitioning (id range 1-1M, 1M-2M... alag threads), ya multi-threaded step thread-safe reader ke saath.", "**How to make it faster?** Partitioning (id range 1-1M, 1M-2M... in separate threads), or a multi-threaded step with a thread-safe reader."],
      ["**Restart pe duplicate?** Commit hue chunks dobara nahi chalte. Phir bhi writer ko upsert rakho.", "**Duplicates on restart?** Committed chunks do not run again. Still, make the writer an upsert."],
      ["**Same job dobara nahi chalta?** Same parameters = same JobInstance, jo complete ho chuka. Naya parameter do, jaise date.", "**The same job does not run again?** Same parameters = the same JobInstance, already complete. Pass a new parameter, such as the date."]),
    say: L("'Job mein steps hote hain, step mein reader, processor, writer. Chunk-oriented processing: 1000 records per transaction, memory constant. JobRepository progress rakhta hai to failure pe restart last committed chunk se. Bad records skip limit se, transient errors retry se, aur speed ke liye partitioning.'", "'A job has steps, a step has a reader, processor and writer. Chunk-oriented processing: 1000 records per transaction, constant memory. The JobRepository keeps the progress, so a restart continues from the last committed chunk. Bad records use a skip limit, transient errors a retry, and partitioning gives speed.'") }),

  Q("7.5", {
    r: ["Common annotations", "Group them: bean, config, web, data, cross-cutting"],
    a: L("Ratta mat maaro, **group** mein yaad karo: kis layer ka kya kaam.", "Do not memorise a list, remember them in **groups**: which layer needs what."),
    table: [
      ["Group", "Annotations", "Use"],
      ["Start", "@SpringBootApplication", "The main class"],
      ["Beans", "@Component, @Service, @Repository, @Bean, @Configuration", "Create beans"],
      ["Injection", "@Autowired, @Qualifier, @Primary", "Choose the dependency"],
      ["Config", "@Value, @ConfigurationProperties, @Profile", "Read settings"],
      ["Web", "@RestController, @GetMapping, @PathVariable, @RequestParam, @RequestBody", "REST endpoints"],
      ["Validation / errors", "@Valid, @RestControllerAdvice, @ExceptionHandler", "400 with clear messages"],
      ["Data", "@Entity, @Id, @Transactional, @Query", "JPA"],
      ["Extra behaviour", "@Async, @Scheduled, @Cacheable, @PreAuthorize", "Added through proxies"],
    ],
    code: j`@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
class OrderController {
    private final OrderService service;

    @GetMapping("/{id}")                                         // /api/orders/7
    OrderDto one(@PathVariable Long id) { return service.get(id); }

    @GetMapping                                                  // /api/orders?status=PAID
    List<OrderDto> list(@RequestParam(defaultValue = "NEW") Status status) { return service.list(status); }

    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    OrderDto create(@Valid @RequestBody CreateOrder body) { return service.create(body); }
}`,
    ct: "The web annotations together",
    after: F(["**`@PathVariable` vs `@RequestParam`?** Path ka hissa (kaunsa resource) vs query string (filter, page).", "**`@PathVariable` vs `@RequestParam`?** Part of the path (which resource) vs the query string (filter, page)."],
      ["**`@Async` / `@Scheduled` kaam nahi kar rahe?** `@EnableAsync` / `@EnableScheduling` bhool gaye.", "**`@Async` / `@Scheduled` do nothing?** You forgot `@EnableAsync` / `@EnableScheduling`."]),
    say: L("'@SpringBootApplication start ke liye, stereotype annotations beans ke liye, @RestController aur mapping annotations API ke liye, @Transactional aur @Entity data ke liye, @RestControllerAdvice errors ke liye.' Phir ek do jo tumne project mein sach mein use kiye.", "'@SpringBootApplication to start, stereotype annotations for beans, @RestController and the mapping annotations for APIs, @Transactional and @Entity for data, @RestControllerAdvice for errors.' Then add one or two you really used in your project.") }),

  Q("7.6", {
    r: ["Hikari exhaustion vs Tomcat saturation", "hikaricp pending > 0 vs tomcat busy = max; check the thread dump"],
    a: L("Dono mein API slow / timeout lagti hai, par **kaun sa pool khaali hua** yeh metrics turant batate hain.", "In both cases the API is slow or times out, but metrics show at once **which pool is empty**."),
    table: [
      ["Sign", "DB pool exhausted", "Tomcat threads saturated"],
      ["Error", "Connection is not available, request timed out after 30000ms", "No error in the app: clients time out"],
      ["Metric", "hikaricp.connections.pending > 0, active = max", "tomcat.threads.busy = threads.config.max"],
      ["Thread dump", "Many threads in HikariPool.getConnection", "All http-nio threads waiting on something, e.g. socketRead"],
      ["APIs without DB", "Still fast (at first)", "Also slow, even /health"],
      ["Usual cause", "Slow query, long transaction, HTTP call inside @Transactional, leak", "A slow downstream service without a timeout"],
    ],
    how: [
      L("Grafana mein dono metrics dekho: kaunsa pehle max pe gaya?", "Look at both metrics in Grafana: which one hit the maximum first?"),
      L("`jstack <pid>` se thread dump: threads kahan khade hain.", "Take a thread dump with `jstack <pid>`: where are the threads waiting?"),
      L("Root cause fix karo: query / index, transaction chhota, downstream pe timeout + circuit breaker.", "Fix the root cause: query / index, a shorter transaction, a timeout + circuit breaker for the downstream call."),
      L("Pool size sabse aakhir mein badhao: DB ka bhi limit hai (pods x pool size).", "Increase the pool size last: the DB has a limit too (pods x pool size)."),
    ],
    code: j`management.endpoints.web.exposure.include=health,metrics,prometheus
server.tomcat.mbeanregistry.enabled=true                  # needed for the tomcat.threads metrics
spring.datasource.hikari.connection-timeout=3000          # fail in 3 s, not 30 s
spring.datasource.hikari.leak-detection-threshold=20000   # logs who holds a connection for over 20 s
spring.jpa.open-in-view=false                             # do not hold a connection for the whole request`,
    ct: "Settings that help you find it",
    after: F(["**Ek doosre ka kaaran bante hain?** Haan: DB pool khaali → threads connection ka wait → Tomcat bhi bhar gaya. Isliye pehle Hikari dekho.", "**Can one cause the other?** Yes: DB pool empty → threads wait for a connection → Tomcat fills up too. So check Hikari first."]),
    say: L("'Metrics dekhta hoon: hikaricp pending badh raha hai to DB pool, sirf tomcat busy max pe hai to thread saturation. Thread dump confirm karta hai: threads getConnection pe hain ya HTTP socket read pe. Fix aksar slow query, transaction ke andar remote call hatana, ya timeout lagana hota hai, pool badhana nahi.'", "'I look at metrics: if hikaricp pending grows it is the DB pool, if only tomcat busy is at max it is thread saturation. A thread dump confirms it: are threads in getConnection or in an HTTP socket read. The fix is usually a slow query, removing a remote call from a transaction or adding a timeout, not a bigger pool.'") }),

  Q("7.7", {
    r: ["Track API time and caller", "Micrometer http.server.requests + a filter with user, path, time, trace ID"],
    a: L("Do cheezein chahiye: **metrics** (kaunsi API kitna time, total picture) aur **structured access log** (kisne, kab). Har controller mein code mat likho: **ek filter** kaafi hai.",
      "You need two things: **metrics** (time per API, the big picture) and a **structured access log** (who and when). Do not add code to every controller: **one filter** is enough."),
    code: j`@Component
@Slf4j
public class ApiLogFilter extends OncePerRequestFilter {
    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        long start = System.nanoTime();
        try {
            chain.doFilter(req, res);
        } finally {                                             // also when an exception is thrown
            long ms = (System.nanoTime() - start) / 1_000_000;
            Principal user = req.getUserPrincipal();
            log.info("method={} path={} status={} ms={} user={} ip={}",
                req.getMethod(), req.getRequestURI(), res.getStatus(), ms,
                user == null ? "anonymous" : user.getName(), req.getRemoteAddr());
        }
    }
}
// Prometheus query, p95 per endpoint (needs percentiles-histogram for http.server.requests):
// histogram_quantile(0.95, sum by (le, uri) (rate(http_server_requests_seconds_bucket[5m])))`,
    ct: "One filter for all APIs",
    pts: [
      L("**Time:** Actuator ka `http.server.requests` metric free mein milta hai: URI, status, count, time. Grafana mein p95 dikhao.", "**Time:** Actuator gives the metric `http.server.requests` for free: URI, status, count, time. Show p95 in Grafana."),
      L("**Kisne, kab:** filter ka log → ELK / Loki mein search.", "**Who and when:** the log of the filter → search in ELK / Loki."),
      L("**Audit (legal zaroorat):** alag table ya Kafka topic mein async likho.", "**Audit (a legal need):** write it asynchronously to a separate table or Kafka topic."),
    ],
    after: F(["**AOP se kyun nahi?** AOP (`@Around`) method ka time deta hai, par filter mein security, JSON aur 401 wali requests bhi aati hain.", "**Why not AOP?** AOP (`@Around`) times the method, but a filter also covers security, JSON and requests that end in 401."],
      ["**Metric mein user id tag?** Nahi! Lakhon users = lakhon series, Prometheus baith jaayega. User sirf log mein.", "**The user ID as a metric tag?** No! Hundreds of thousands of users = as many series, and Prometheus falls over. Put the user only in the log."]),
    say: L("'Actuator + Micrometer se per-endpoint latency Prometheus aur Grafana mein, p95 pe alert. Kisne call kiya iske liye OncePerRequestFilter jo user, path, status, time aur trace ID structured log mein likhta hai. User id ko metric tag nahi banata, cardinality ki wajah se.'", "'Actuator + Micrometer give latency per endpoint in Prometheus and Grafana, with an alert on p95. For who called it, a OncePerRequestFilter writes user, path, status, time and trace ID to a structured log. I do not use the user ID as a metric tag because of cardinality.'") }),

  Q("7.8", {
    r: ["@Conditional", "Create the bean only if a condition is true; auto-config is built on it"],
    a: L("`@Conditional(X.class)` ka matlab: bean tabhi banao jab `X.matches()` **true** de. `@ConditionalOnXxx` Spring Boot ke bane-banaye conditions hain.", "`@Conditional(X.class)` means: create the bean only if `X.matches()` returns **true**. `@ConditionalOnXxx` are ready-made conditions of Spring Boot."),
    table: [
      ["Annotation", "True when"],
      ["@ConditionalOnClass", "The class is on the classpath"],
      ["@ConditionalOnMissingBean", "No such bean exists yet"],
      ["@ConditionalOnProperty", "A property has this value"],
      ["@ConditionalOnBean", "Another bean exists"],
      ["@Profile", "The profile is active (it is itself a @Conditional)"],
    ],
    code: j`@Bean
@ConditionalOnProperty(name = "sms.enabled", havingValue = "true")
SmsSender realSms(SmsProperties p) { return new TwilioSender(p); }

@Bean
@ConditionalOnMissingBean(SmsSender.class)           // reliable in auto-configuration classes
SmsSender fakeSms() { return msg -> log.info("SMS (fake): {}", msg); }

public class OnLinux implements Condition {          // your own condition
    public boolean matches(ConditionContext ctx, AnnotatedTypeMetadata md) {
        return ctx.getEnvironment().getProperty("os.name", "").contains("Linux");
    }
}`,
    ct: "Feature flag, fallback bean, own condition",
    after: F(["**Runtime pe property badli to?** Bean nahi badlega: condition sirf startup pe check hoti hai. Runtime switch ke liye code mein `if` ya feature-flag tool.", "**What if the property changes at runtime?** The bean does not change: conditions are checked only at startup. For a runtime switch use an `if` or a feature-flag tool."]),
    say: L("'@Conditional startup pe Condition ka matches method check karta hai aur true ho tabhi bean register hota hai. Boot ka poora auto-configuration isi pe chalta hai. Main @ConditionalOnProperty se features on/off karta hoon.'", "'@Conditional checks the matches method of a Condition at startup and registers the bean only if it is true. All of Boot's auto-configuration works this way. I use @ConditionalOnProperty to switch features on and off.'") }),

  Q("7.9", {
    r: ["Actuator", "Ready endpoints: health, metrics, loggers; expose few, protect them"],
    a: L("Chalti hui app ka **health check-up**: status, metrics, config, log level, sab ready-made endpoints se.", "A **health check-up** of the running app: status, metrics, config and log levels through ready-made endpoints."),
    table: [
      ["Endpoint", "Use"],
      ["/actuator/health", "Is it up? DB, disk, Redis. Kubernetes liveness and readiness"],
      ["/actuator/prometheus", "Metrics for Prometheus / Grafana"],
      ["/actuator/loggers", "Change the log level without a restart"],
      ["/actuator/conditions", "Which auto-configuration ran, and why"],
      ["/actuator/threaddump, /heapdump", "Debug hangs and memory leaks"],
    ],
    code: j`management.endpoints.web.exposure.include=health,prometheus,loggers
management.endpoint.health.probes.enabled=true        # /health/liveness and /health/readiness
management.server.port=9090                           # not reachable from outside

@Component
class PaymentHealth implements HealthIndicator {
    public Health health() {
        return gatewayUp() ? Health.up().build() : Health.down().withDetail("gateway", "no answer").build();
    }
}`,
    ct: "Configuration and your own health check",
    after: F(["**Security?** `heapdump` mein passwords aur tokens hote hain. Sirf zaroori endpoints kholo, alag port ya `ADMIN` role ke peeche.", "**Security?** `heapdump` contains passwords and tokens. Expose only what you need, on another port or behind an `ADMIN` role."],
      ["**Liveness mein DB check?** Nahi: DB down hone pe Kubernetes saare pods restart kar dega. DB readiness mein.", "**A DB check in liveness?** No: when the DB is down Kubernetes would restart all pods. Put it in readiness, if at all."]),
    say: L("'Actuator production monitoring ke endpoints deta hai. Maine health ko Kubernetes probes ke liye, prometheus ko Grafana dashboards ke liye, aur loggers ko runtime pe debug on karne ke liye use kiya. Sensitive endpoints expose nahi karta.'", "'Actuator gives endpoints for production monitoring. I have used health for Kubernetes probes, prometheus for Grafana dashboards and loggers to turn on debug at runtime. I do not expose the sensitive endpoints.'") }),

  Q("7.10", {
    r: ["@Scheduled vs Quartz", "Simple, per instance, in memory vs persistent and clustered"],
    a: L("**@Scheduled:** ek line, simple jobs. Problem: 3 pods hon to job **3 baar** chalega. **Quartz:** jobs DB mein, cluster mein ek hi baar, runtime pe schedule badal sakte ho.",
      "**@Scheduled:** one line, for simple jobs. The problem: with 3 pods the job runs **3 times**. **Quartz:** jobs are stored in the DB, run once in a cluster, and can be rescheduled at runtime."),
    table: [
      ["Point", "@Scheduled", "Quartz"],
      ["Setup", "@EnableScheduling", "Dependency + DB tables"],
      ["Survives a restart", "No memory of missed runs", "Yes, with misfire rules"],
      ["Several instances", "Runs on each one", "Runs once (clustered mode)"],
      ["Change at runtime", "Hard", "Yes"],
    ],
    code: j`@Scheduled(cron = "0 0 2 * * *", zone = "Asia/Kolkata")     // every day at 2 am
@SchedulerLock(name = "dailyReport", lockAtMostFor = "30m") // ShedLock: only one pod runs it
public void dailyReport() { ... }

@Scheduled(fixedDelay = 5000)    // 5 s after the previous run ENDS
@Scheduled(fixedRate = 5000)     // every 5 s from START to START`,
    ct: "@Scheduled with ShedLock",
    after: F(["**@Scheduled jobs ek doosre ko rokte hain?** Haan, default sirf **1 thread**. `spring.task.scheduling.pool.size=5` karo.", "**Do @Scheduled jobs block each other?** Yes, the default is **1 thread**. Set `spring.task.scheduling.pool.size=5`."],
      ["**Kubernetes mein?** `CronJob` bhi option hai: alag pod, app pe load nahi.", "**In Kubernetes?** A `CronJob` is also an option: a separate pod, no load on the app."]),
    say: L("'Simple periodic kaam ke liye @Scheduled, aur multiple instances ho to ShedLock taaki ek hi pod chalaye. Persistent, dynamic ya clustered scheduling chahiye to Quartz, jo jobs DB mein rakhta hai.'", "'For simple periodic work @Scheduled, plus ShedLock with several instances so that only one pod runs it. For persistent, dynamic or clustered scheduling I use Quartz, which stores the jobs in the DB.'") }),

  Q("7.11", {
    r: ["@SpringBootApplication", "@SpringBootConfiguration + @EnableAutoConfiguration + @ComponentScan"],
    a: L("Teen annotations ka **combo**.", "It is a **combination** of three annotations."),
    table: [
      ["Annotation", "Does"],
      ["@SpringBootConfiguration", "A @Configuration class: you can write @Bean methods in it"],
      ["@EnableAutoConfiguration", "Creates beans according to the jars on the classpath"],
      ["@ComponentScan", "Finds @Component classes in this package and below"],
    ],
    code: j`package com.shop;                                 // scans com.shop and everything below it

@SpringBootApplication
public class ShopApplication {
    public static void main(String[] args) { SpringApplication.run(ShopApplication.class, args); }
}

@SpringBootApplication(scanBasePackages = {"com.shop", "com.common"})   // beans in another package`,
    ct: "The main class",
    after: F(["**Bean nahi mil raha?** Aksar class main class ke package ke **bahar** hai. Main class root package mein rakho.", "**A bean is not found?** Often the class is **outside** the package of the main class. Keep the main class in the root package."]),
    say: L("'Yeh teen annotations ka combination hai: @SpringBootConfiguration, @EnableAutoConfiguration aur @ComponentScan. Scan main class ke package se neeche hota hai, isliye main class root package mein honi chahiye.'", "'It combines three annotations: @SpringBootConfiguration, @EnableAutoConfiguration and @ComponentScan. Scanning starts from the package of the main class, so it should be in the root package.'") }),

  Q("7.12", {
    r: ["How a Boot app starts", "Environment, context, scan + auto-config, beans + Tomcat, runners"],
    a: L("`main()` → `SpringApplication.run()` → environment padho → context banao → beans dhundo aur banao → Tomcat chalu → ready.", "`main()` → `SpringApplication.run()` → read the environment → create the context → find and create the beans → start Tomcat → ready."),
    fig: D.bootStart,
    how: [
      L("App type tay: web servlet, reactive, ya non-web.", "Decide the type of app: servlet web, reactive or non-web."),
      L("Environment: `application.yml`, env variables, command line, active profile.", "Environment: `application.yml`, env variables, command line, the active profile."),
      L("`ApplicationContext` banta hai; component scan + auto-configuration se bean definitions.", "Create the `ApplicationContext`; bean definitions come from component scanning + auto-configuration."),
      L("Context **refresh**: embedded Tomcat banta hai, singletons bante hain, phir Tomcat port sunna shuru karta hai.", "**Refresh** the context: create the embedded Tomcat and the singletons, then Tomcat starts to listen on the port."),
      L("`CommandLineRunner` / `ApplicationRunner` chalte hain, phir `ApplicationReadyEvent`.", "Run `CommandLineRunner` / `ApplicationRunner`, then publish `ApplicationReadyEvent`."),
    ],
    after: F(["**Startup slow hai?** `spring.main.lazy-initialization` se test karo, kam starters, `/actuator/startup` se dekho kaunsa bean time le raha hai.", "**Slow startup?** Try `spring.main.lazy-initialization`, use fewer starters, and see with `/actuator/startup` which bean takes the time."],
      ["**Startup pe data load karna ho?** `ApplicationRunner`, constructor mein nahi.", "**Load data at startup?** Use an `ApplicationRunner`, not a constructor."]),
    say: L("'SpringApplication.run environment load karta hai, ApplicationContext banata hai, component scan aur auto-configuration se bean definitions register karta hai, refresh mein singletons aur embedded Tomcat start hote hain, aur end mein runners chalte hain.'", "'SpringApplication.run loads the environment, creates the ApplicationContext and registers bean definitions through component scanning and auto-configuration. During refresh the singletons and the embedded Tomcat start, and at the end the runners run.'") }),

  Q("7.13", {
    r: ["Embedded server", "Tomcat by default inside the jar; exclude it and add Jetty to switch"],
    a: L("Default **Tomcat**. Alag se install nahi karna: woh jar ke andar ek **library** hai jise Spring Boot start karta hai aur usme `DispatcherServlet` register karta hai.", "The default is **Tomcat**. You do not install it: it is a **library** inside your jar that Spring Boot starts, and in which it registers the `DispatcherServlet`."),
    code: j`<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-web</artifactId>
  <exclusions><exclusion>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-tomcat</artifactId>
  </exclusion></exclusions>
</dependency>
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-jetty</artifactId>
</dependency>

# application.properties
server.port=8081
server.servlet.context-path=/shop
server.shutdown=graceful`,
    ct: "Switch to Jetty, common settings",
    after: F(["**External Tomcat pe WAR deploy?** packaging `war`, main class `SpringBootServletInitializer` extend kare, tomcat starter `provided`.", "**Deploy a WAR to an external Tomcat?** Packaging `war`, the main class extends `SpringBootServletInitializer`, tomcat starter as `provided`."],
      ["**WebFlux ka default server?** Netty.", "**The default server for WebFlux?** Netty."]),
    say: L("'Default embedded Tomcat hai jo starter-web ke saath aata hai. App khud server start karti hai, isliye java -jar kaafi hai aur containers mein deploy aasan. Badalne ke liye Tomcat starter exclude karke Jetty ka starter add karte hain.'", "'The default is embedded Tomcat, which comes with starter-web. The app starts the server itself, so java -jar is enough and deployment in containers is easy. To change it we exclude the Tomcat starter and add the Jetty one.'") }),

  Q("7.14", {
    r: ["Configuration", "@Value for one value; @ConfigurationProperties for a typed, validated group"],
    a: L("Settings code mein nahi, `application.yml` mein. **Ek-do value:** `@Value`. **Group of values:** `@ConfigurationProperties`, type-safe aur validation ke saath.", "Keep settings in `application.yml`, not in code. **One or two values:** `@Value`. **A group of values:** `@ConfigurationProperties`, type-safe and with validation."),
    code: j`# application.yml
payment:
  base-url: https://pay.example.com
  timeout: 3s
  max-retries: 3
  api-key: $~{PAYMENT_API_KEY}                 # from an env variable, never in git

@Validated
@ConfigurationProperties(prefix = "payment")
public record PaymentProperties(@NotBlank String baseUrl, Duration timeout, @Max(5) int maxRetries, String apiKey) { }

@Configuration
@EnableConfigurationProperties(PaymentProperties.class)
class PaymentConfig {
    @Bean
    PaymentClient client(PaymentProperties p) { return new PaymentClient(p.baseUrl(), p.timeout()); }
}

@Value("$~{payment.max-retries:3}") int retries;    // a single value with a default`,
    ct: "yml, record, @Bean, @Value",
    pts: [
      L("Priority (upar wala jeetta hai): command line → env variables → `application-prod.yml` → `application.yml`.", "Priority (the first wins): command line → env variables → `application-prod.yml` → `application.yml`."),
      L("Env variable ka naam: `payment.base-url` = `PAYMENT_BASEURL`.", "The env variable name: `payment.base-url` = `PAYMENT_BASEURL`."),
    ],
    after: F(["**`@Configuration` vs `@Component`?** `@Configuration` class proxy hoti hai: ek `@Bean` method doosre ko call kare to bhi wahi singleton milta hai.", "**`@Configuration` vs `@Component`?** A `@Configuration` class is proxied: when one `@Bean` method calls another you still get the same singleton."],
      ["**Passwords?** AWS Secrets Manager / Vault, ya env variable. Repo mein kabhi nahi.", "**Passwords?** AWS Secrets Manager / Vault, or an env variable. Never in the repo."]),
    say: L("'Ek value ke liye @Value, related values ke liye @ConfigurationProperties record, validation ke saath, taaki galat config pe app startup pe hi fail ho. Environment-specific values profiles aur env variables se, secrets Secrets Manager se.'", "'@Value for a single value, a @ConfigurationProperties record for related values, with validation so the app fails at startup on bad config. Environment-specific values come from profiles and env variables, secrets from a secrets manager.'") }),

  Q("7.15", {
    r: ["Profiles", "application-{profile}.yml + SPRING_PROFILES_ACTIVE per environment"],
    a: L("Ek hi jar, har environment ki alag settings: `dev` mein H2, `prod` mein PostgreSQL. **Jar dobara build nahi** hota, sirf profile badalta hai.", "One jar, different settings per environment: H2 in `dev`, PostgreSQL in `prod`. You **do not rebuild** the jar, only the profile changes."),
    code: j`# application.yml           common settings
# application-dev.yml       overrides for dev
# application-prod.yml      overrides for prod

java -jar app.jar --spring.profiles.active=prod
SPRING_PROFILES_ACTIVE=prod java -jar app.jar        # Docker / Kubernetes: env variable

@Bean @Profile("!prod")
MailSender fakeMail() { return new LoggingMailSender(); }

@SpringBootTest
@ActiveProfiles("test")
class OrderServiceTest { }`,
    ct: "Files, activation, @Profile, tests",
    after: F(["**Do profiles ek saath?** `prod,aws`: dono load, conflict mein **aakhri** jeetta hai.", "**Two profiles together?** `prod,aws`: both are loaded, the **last** one wins on a conflict."],
      ["**Koi profile active na ho?** `default` profile.", "**No active profile?** The `default` profile."]),
    say: L("'application-dev.yml, application-prod.yml jaise files aur @Profile beans. Production mein SPRING_PROFILES_ACTIVE env variable se activate karta hoon, taaki wahi artifact har environment mein chale.'", "'Files such as application-dev.yml and application-prod.yml, plus @Profile beans. In production I activate it with the SPRING_PROFILES_ACTIVE env variable, so the same artifact runs in every environment.'") }),

  Q("7.16", {
    r: ["Multiple databases", "Two DataSources + EntityManagerFactories + transaction managers, one @Primary"],
    a: L("Har DB ke liye **teen cheezein**: DataSource, EntityManagerFactory, TransactionManager. Aur `@EnableJpaRepositories` se batao kaunse package ke repositories kis DB ke hain. Ek set `@Primary`.",
      "For each DB you need **three things**: a DataSource, an EntityManagerFactory and a TransactionManager. With `@EnableJpaRepositories` you say which package of repositories uses which DB. One set is `@Primary`."),
    code: j`app.datasource.orders.jdbc-url=jdbc:postgresql://db1/orders
app.datasource.reports.jdbc-url=jdbc:mysql://db2/reports

@Configuration
@EnableJpaRepositories(basePackages = "com.shop.reports.repo",
    entityManagerFactoryRef = "reportsEmf", transactionManagerRef = "reportsTx")
public class ReportsDbConfig {                      // a second class like this, with @Primary, for orders

    @Bean @ConfigurationProperties("app.datasource.reports")
    HikariDataSource reportsDs() { return new HikariDataSource(); }

    @Bean
    LocalContainerEntityManagerFactoryBean reportsEmf(EntityManagerFactoryBuilder b, @Qualifier("reportsDs") DataSource ds) {
        return b.dataSource(ds).packages("com.shop.reports.entity").persistenceUnit("reports").build();
    }

    @Bean
    PlatformTransactionManager reportsTx(@Qualifier("reportsEmf") EntityManagerFactory emf) {
        return new JpaTransactionManager(emf);
    }
}

@Transactional("reportsTx")                         // which DB's transaction?
public void saveReport(Report r) { ... }`,
    ct: "The second database",
    after: F(["**Dono DB ek transaction mein?** `@Transactional` ek hi DB cover karta hai. Dono chahiye to XA (slow) ya outbox / saga.", "**Both DBs in one transaction?** `@Transactional` covers only one DB. For both: XA (slow), or outbox / saga."],
      ["**Read replica?** `AbstractRoutingDataSource` se: `readOnly = true` wali queries replica pe.", "**A read replica?** With `AbstractRoutingDataSource`: queries with `readOnly = true` go to the replica."]),
    say: L("'Har database ke liye alag DataSource, EntityManagerFactory aur TransactionManager beans, aur @EnableJpaRepositories se repository packages map karta hoon. Ek ko @Primary. Transaction ek hi DB pe hota hai, cross-DB consistency ke liye outbox ya saga.'", "'Separate DataSource, EntityManagerFactory and TransactionManager beans for each database, and @EnableJpaRepositories maps the repository packages. One set is @Primary. A transaction covers one DB, for consistency across both I use outbox or saga.'") }),

  Q("7.17", {
    r: ["Debug HTTP 500", "Trace ID, stack trace, first line of our code, reproduce, fix + test"],
    a: L("500 = **server side unhandled exception**. Andaza mat lagao: log mein stack trace dhundo, aur `Caused by` ka **sabse neeche wala** padho.", "500 = an **unhandled exception on the server**. Do not guess: find the stack trace in the log and read the **last** `Caused by`."),
    how: [
      L("Kitna bada hai? Ek user ya sab, ek API ya kai, kab se (deploy ke baad?).", "How big is it? One user or all, one API or many, since when (after a deploy?)."),
      L("Response ke trace ID / time se log dhundo.", "Find the log with the trace ID of the response, or the time."),
      L("Stack trace mein **hamare package ki pehli line** dekho.", "In the stack trace look at **the first line of our own package**."),
      L("Same input se local / staging mein reproduce karo.", "Reproduce it with the same input locally or in staging."),
      L("Fix + ek test jo pehle fail ho. Deploy ne toda ho to pehle **rollback**.", "Fix it + write a test that fails first. If a deploy broke it, **roll back** first."),
    ],
    table: [
      ["Last 'Caused by'", "Usual reason"],
      ["NullPointerException", "Missing data or optional field"],
      ["LazyInitializationException", "Lazy field read after the transaction ended"],
      ["DataIntegrityViolationException", "Unique / not-null constraint (should be a 409 / 400)"],
      ["Connection is not available", "DB pool exhausted"],
      ["HttpMessageConversionException", "Circular reference or no getter in the JSON object"],
    ],
    after: F(["**Client ko stack trace dikhana?** Nahi: security risk. Generic message + trace ID do, detail log mein.", "**Show the stack trace to the client?** No: a security risk. Return a generic message + trace ID, keep the details in the log."],
      ["**Log mein kuch nahi hai?** Khaali catch block, ya request app tak pahunchi hi nahi (gateway / load balancer ka 502, 504).", "**Nothing in the log?** An empty catch block, or the request never reached the app (502 / 504 from the gateway or load balancer)."]),
    say: L("'Pehle scope aur last deploy dekhta hoon, phir trace ID se log mein root cause exception aur hamare code ki pehli line. Local mein reproduce, fix, regression test. Aur global exception handler check karta hoon: jo client ki galti hai woh 4xx honi chahiye, 500 nahi.'", "'First I check the scope and the last deploy, then with the trace ID the root cause exception and the first line of our code. I reproduce it locally, fix it and add a regression test. I also check the global exception handler: a client mistake must be a 4xx, not a 500.'") }),
];
