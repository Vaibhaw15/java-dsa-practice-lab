// Part 16: Spring Boot. Sections 0-4 (intro, Level 1, Level 2).
const j = (s, ...v) => String.raw(s, ...v).replaceAll("$~{", "${");   // $~{ = literal ${ in code

export const intro = {
  num: 16,
  title: "SPRING BOOT INTERVIEW Q&A",
  subtitle: "200 Spring Boot interview questions (basics se microservices tak) + 4+ years experience topics. Har sawaal: kya, kyun, kaise, code, aur interview mein ek line",
  intro: [
    "Level 1-5: 200 questions (basics, core, REST, JPA/Hibernate, security, microservices, testing)",
    "4+ years: internals, transactions deep dive, performance, production, microservice patterns, scenario questions",
    "Spring code copy karne ke liye; concepts ke liye runnable plain-Java demos (mini IoC container, DispatcherServlet, @Transactional proxy, N+1, JWT, circuit breaker)",
  ],
};

export const sections = [
  // ------------------------------------------------------------ s0
  {
    title: "Spring Boot: badi tasveer (pehle yeh padho)",
    blocks: [
      { t: "p", x: "Is part mein Spring Boot ke **200 interview sawaal** level-wise hain, aur aakhir mein **4+ years experience** walon ke liye extra topics aur scenario questions." },
      { t: "p", x: "**Code ke baare mein:** Spring Boot ka code (controller, entity, yml) is browser mein nahi chal sakta, kyunki yahan sirf JDK hai, Spring jars nahi. Isliye Spring code **copy karne ke liye** diya hai. Jahan concept samajhna zaroori hai, wahan ek **runnable plain-Java demo** hai jo dikhata hai ki Spring andar se kya karta hai (IoC container, DispatcherServlet, proxy, N+1, JWT...). Woh Run karke dekho." },
      { t: "sub", x: "Spring Boot app ki layers" },
      { t: "code", kind: "diagram", x: j`  Client (Browser / Postman / Mobile)
        |  HTTP request (JSON)
        v
  +-----------------------------+
  | Filters (Security, CORS)    |   <- JWT check yahin
  +-----------------------------+
  | DispatcherServlet           |   <- front controller: sahi controller dhundta hai
  +-----------------------------+
  | @RestController  (web)      |   <- request lo, validate, DTO, ResponseEntity
  +-----------------------------+
  | @Service         (business) |   <- logic, @Transactional
  +-----------------------------+
  | @Repository      (data)     |   <- JpaRepository -> Hibernate -> JDBC
  +-----------------------------+
        |
        v
     Database (MySQL / PostgreSQL)` },
      { t: "sub", x: "\"Tell me about Spring Boot\" ka 30-second jawab" },
      { t: "p", x: "\"Spring Boot, Spring framework ke upar bana ek tool hai jo **auto-configuration**, **starter dependencies** aur **embedded server** deta hai. Isse hum bina XML aur bina alag server ke, `java -jar` se chalne wali production-ready application jaldi bana lete hain. Actuator se health aur metrics milte hain. Maine ise REST APIs, JPA ke saath database, Spring Security + JWT aur microservices ke liye use kiya hai.\"" },
      { t: "sub", x: "Kaise padhein" },
      { t: "ul", items: [
        "⭐ / **Frequency: very high** wale sawaal pehle. Yeh lagbhag har interview mein aate hain.",
        "Har sawaal ke neeche **\"Interview mein bolo\"** wali line yaad karo. Pehle woh ek line bolo, phir detail.",
        "Runnable demos zaroor chalao: \"andar se kaise kaam karta hai\" wale sawaalon mein yahi kaam aata hai.",
        "4+ years ho to Level 4, Level 5 aur **4+ years** sections pe zyada time do. Wahan \"kyun\" aur \"trade-off\" poocha jaata hai.",
      ] },
      { t: "remember", x: "Spring Boot ka saar teen shabdon mein: **Auto-configuration, Starters, Embedded server.** Kisi bhi \"Spring Boot kya hai / kyun\" sawaal mein yeh teen bolo." },
    ],
  },

  // ------------------------------------------------------------ s1
  {
    title: "Level 1: Spring Boot basics (Q1-Q21)",
    topics: [
      { n: 1, q: "What is Spring Boot?", star: true,
        a: "Spring Boot, Spring framework ka extension hai jo **production-ready, standalone** application jaldi banane mein madad karta hai. Yeh configuration khud kar deta hai (auto-configuration), dependencies ke ready-made packs deta hai (starters), aur server andar hi deta hai (embedded Tomcat), isliye app `java -jar app.jar` se chal jaati hai.",
        say: "\"Spring Boot = Spring + auto-configuration + starters + embedded server. Kam configuration, jaldi production-ready app.\"" },
      { n: 2, q: "Why was Spring Boot created?",
        a: "Purane Spring mein bahut saari XML/Java configuration likhni padti thi, har library ka sahi version khud milana padta tha, aur WAR banake alag Tomcat pe deploy karna padta tha. Spring Boot (2014) yeh boilerplate hatane ke liye bana: **\"convention over configuration\"** (sensible defaults, zaroorat ho to override).",
        say: "\"Spring ki configuration aur dependency-version ki pareshani khatam karne ke liye: convention over configuration.\"" },
      { n: 3, q: "What are the advantages of Spring Boot?",
        a: "Main fayde:",
        pts: [
          "**Auto-configuration:** classpath dekh ke beans khud bana deta hai.",
          "**Starters:** ek dependency mein poora tested set (`spring-boot-starter-web`).",
          "**Embedded server:** Tomcat/Jetty andar, WAR deploy ki zaroorat nahi.",
          "**Production-ready features:** Actuator (health, metrics), externalized config, profiles.",
          "**Dependency management:** compatible versions khud manage (BOM).",
          "Microservices aur cloud/Docker ke liye perfect (ek fat jar).",
        ],
        say: "\"Auto-config, starters, embedded server, Actuator, aur version management: kam setup, jaldi delivery.\"" },
      { n: 4, q: "Difference between Spring and Spring Boot?", star: true,
        a: "Spring ek **framework** hai (DI, AOP, MVC, transactions). Spring Boot uske upar bana **tool** hai jo Spring ko use karna aasan banata hai.",
        table: [
          ["Point", "Spring", "Spring Boot"],
          ["Configuration", "Khud likhni padti hai (XML / @Configuration)", "Auto-configuration"],
          ["Server", "Bahar ka Tomcat, WAR deploy", "Embedded server, java -jar"],
          ["Dependencies", "Har library + version khud", "Starters + managed versions"],
          ["Production features", "Khud banao", "Actuator built-in"],
          ["Setup time", "Zyada", "Minutes"],
        ],
        say: "\"Spring framework hai, Spring Boot uska opinionated setup hai: Spring Boot = Spring minus boilerplate.\"" },
      { n: 5, q: "What is auto-configuration?", star: true,
        a: "Spring Boot **classpath, existing beans aur properties** dekh ke beans apne aap configure karta hai. Jaise classpath pe `spring-boot-starter-data-jpa` aur H2/MySQL driver hai to `DataSource`, `EntityManagerFactory`, `TransactionManager` khud ban jaate hain.",
        how: [
          "`@EnableAutoConfiguration` auto-configuration classes ki list load karta hai (Boot 3: `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports`, Boot 2: `spring.factories`).",
          "Har class pe **conditions** hoti hain: `@ConditionalOnClass`, `@ConditionalOnMissingBean`, `@ConditionalOnProperty`.",
          "Condition true ho tabhi bean banta hai. Aapne khud bean banaya to `@ConditionalOnMissingBean` ki wajah se Boot wala back off kar jaata hai.",
        ],
        code: j`// Boot ki andar wali auto-configuration lagbhag aisi dikhti hai
@AutoConfiguration
@ConditionalOnClass(DataSource.class)              // jar classpath pe hai?
@EnableConfigurationProperties(DataSourceProperties.class)
public class DataSourceAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean                      // user ne khud nahi banaya to hi
    public DataSource dataSource(DataSourceProperties props) {
        return props.initializeDataSourceBuilder().build();
    }
}

// Koi auto-config band karni ho:
@SpringBootApplication(exclude = DataSourceAutoConfiguration.class)`,
        ct: "Auto-configuration ka andar ka roop",
        after: [{ t: "p", x: "**Debug tip:** `application.properties` mein `debug=true` likho: startup pe **Conditions Evaluation Report** aata hai jo batata hai kaunsi auto-config lagi aur kaunsi nahi (aur kyun)." }],
        say: "\"Classpath aur properties dekh ke conditional beans banata hai (@ConditionalOnClass, @ConditionalOnMissingBean). Apna bean do to Boot wala hat jaata hai.\"" },
      { n: 6, q: "What is a starter dependency?",
        a: "Starter ek **dependency ka bundle** hai: ek dependency jodo, us kaam ki saari zaroori libraries compatible versions ke saath aa jaati hain.",
        pts: [
          "`spring-boot-starter-web`: Spring MVC + Jackson + embedded Tomcat + validation basics.",
          "`spring-boot-starter-data-jpa`: Spring Data JPA + Hibernate + HikariCP.",
          "`spring-boot-starter-security`, `-test`, `-actuator`, `-validation`, `-cache`, `-data-redis`.",
        ],
        code: j`<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-web</artifactId>   <!-- version parent se aata hai -->
</dependency>`,
        ct: "pom.xml",
        say: "\"Starter = ek kaam ke liye tested dependencies ka pack, version ki tension nahi.\"" },
      { n: 7, q: "What is Spring Initializr?",
        a: "**start.spring.io**: web tool (IntelliJ / VS Code mein bhi built-in) jisme Java version, build tool (Maven/Gradle), Boot version aur dependencies chuno, aur ready project zip mil jaata hai.",
        say: "\"start.spring.io se project skeleton generate karte hain: dependencies chuno, zip download.\"" },
      { n: 8, q: "What is @SpringBootApplication?", star: true,
        a: "Main class pe lagne wala annotation jo Spring Boot app ko start point banata hai. Yeh teen annotations ka shortcut hai (agla sawaal).",
        code: j`@SpringBootApplication
public class OrderServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(OrderServiceApplication.class, args);
    }
}`,
        ct: "Main class",
        say: "\"@SpringBootApplication = @SpringBootConfiguration + @EnableAutoConfiguration + @ComponentScan.\"" },
      { n: 9, q: "What does @SpringBootApplication include internally?", star: true,
        a: "Teen annotations:",
        pts: [
          "**@SpringBootConfiguration** (andar `@Configuration`): yeh class beans define kar sakti hai.",
          "**@EnableAutoConfiguration:** auto-configuration on.",
          "**@ComponentScan:** isi package aur sub-packages mein `@Component`, `@Service`, `@Repository`, `@Controller` dhundo.",
        ],
        bad: ["Main class ko sub-package mein rakh diya (`com.app.config`) aur controllers `com.app.web` mein: scan nahi honge, 404. Main class **root package** mein rakho."],
        say: "\"Configuration + AutoConfiguration + ComponentScan. Isliye main class root package mein honi chahiye.\"" },
      { n: 10, q: "What is @EnableAutoConfiguration?",
        a: "Spring Boot ko bolta hai ki classpath ke hisaab se beans auto-configure karo. `@SpringBootApplication` mein already included hai. `exclude` se kuch auto-configs band kar sakte ho.",
        code: j`@EnableAutoConfiguration(exclude = { SecurityAutoConfiguration.class })`,
        say: "\"Auto-configuration ka switch; @SpringBootApplication mein pehle se hai.\"" },
      { n: 11, q: "What is @ComponentScan?",
        a: "Batata hai kis package mein stereotype annotations (`@Component` aur family) wali classes dhundh ke bean banana hai. Default: jis class pe laga hai uska package aur sab sub-packages.",
        code: j`@SpringBootApplication
@ComponentScan(basePackages = { "com.app", "com.shared.lib" })   // extra package bhi scan karo
public class App { }`,
        say: "\"Kahan beans dhundhne hain woh batata hai; default main class ka package.\"" },
      { n: 12, q: "What is @Configuration?",
        a: "Class ko **bean definitions ka source** banata hai. Andar `@Bean` methods hote hain. Spring is class ka CGLIB proxy banata hai taaki `@Bean` method do baar call ho to bhi **same singleton** mile.",
        code: j`@Configuration
public class AppConfig {
    @Bean
    public RestClient restClient() {
        return RestClient.builder().baseUrl("https://api.example.com").build();
    }
    @Bean
    public PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(); }
}`,
        say: "\"@Configuration class mein @Bean methods; proxy ki wajah se singleton guarantee.\"" },
      { n: 13, q: "What is application.properties?",
        a: "`src/main/resources` mein config file (key=value). Port, DB URL, logging level, custom values sab yahan. Code badle bina behaviour badal sakte ho (externalized configuration).",
        code: j`server.port=8081
spring.application.name=order-service
spring.datasource.url=jdbc:mysql://localhost:3306/shop
spring.datasource.username=root
spring.datasource.password=$~{DB_PASSWORD}
spring.jpa.hibernate.ddl-auto=validate
spring.jpa.show-sql=true
logging.level.com.app=DEBUG`,
        ct: "application.properties",
        say: "\"App ki externalized configuration; password jaise secrets env variable se (${DB_PASSWORD}).\"" },
      { n: 14, q: "What is application.yml?",
        a: "Wahi configuration, **YAML** format mein: indentation se hierarchy, repeat prefix nahi likhna padta, list aur nested config saaf dikhti hai.",
        code: j`server:
  port: 8081
spring:
  application:
    name: order-service
  datasource:
    url: jdbc:mysql://localhost:3306/shop
    username: root
    password: $~{DB_PASSWORD}
app:
  allowed-origins:
    - https://shop.com
    - https://admin.shop.com`,
        ct: "application.yml",
        say: "\"YAML version of properties: hierarchical aur readable.\"" },
      { n: 15, q: "Difference between .properties and .yml?",
        table: [
          ["Point", ".properties", ".yml"],
          ["Format", "key=value (flat)", "Indentation se hierarchy"],
          ["Repeat prefix", "Har line mein spring.datasource...", "Ek baar"],
          ["Lists", "key[0]=a, key[1]=b", "- a, - b"],
          ["Multiple profiles ek file mein", "Boot 2.4+ mein #--- se", "--- se (document separator)"],
          ["Galti ka risk", "Kam", "Indentation galat = config galat"],
          ["@PropertySource support", "Haan", "Nahi (directly)"],
        ],
        note: "Dono ek saath ho to **.properties ko priority** milti hai (same location pe).",
        say: "\"Same kaam; yml hierarchical aur readable, properties simple. Ek hi format choose karo.\"" },
      { n: 16, q: "How to run a Spring Boot application?",
        a: "Kai tareeke:",
        pts: [
          "IDE se main class Run.",
          "Maven: `mvn spring-boot:run`  |  Gradle: `./gradlew bootRun`.",
          "Jar banao aur chalao: `mvn clean package` phir `java -jar target/app.jar`.",
          "Arguments ke saath: `java -jar app.jar --server.port=9090 --spring.profiles.active=prod`.",
          "Docker: image banao, `docker run -p 8080:8080 app`.",
        ],
        say: "\"Development mein mvn spring-boot:run, production mein java -jar fat jar (ya Docker).\"" },
      { n: 17, q: "What is an embedded server?",
        a: "Server (Tomcat) app ke **andar hi jar mein** hota hai. App start = server start. Alag se Tomcat install karke WAR deploy nahi karna padta. Isliye har microservice apna server lekar chalti hai.",
        say: "\"Server app ke andar packaged hai, java -jar se app + server dono chalte hain.\"" },
      { n: 18, q: "Which embedded servers are supported?",
        a: "Servlet stack (Spring MVC): **Tomcat** (default), **Jetty**, **Undertow**. Reactive stack (WebFlux): **Netty** (default), aur Tomcat/Jetty/Undertow bhi.",
        code: j`<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-web</artifactId>
    <exclusions>
        <exclusion>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-tomcat</artifactId>
        </exclusion>
    </exclusions>
</dependency>
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-jetty</artifactId>
</dependency>`,
        ct: "pom.xml: Tomcat hata ke Jetty",
        say: "\"Tomcat, Jetty, Undertow; WebFlux mein Netty. Starter exclude karke badal sakte hain.\"" },
      { n: 19, q: "Default server in Spring Boot?",
        a: "**Tomcat** (`spring-boot-starter-web` ke saath). WebFlux app mein default **Netty**.",
        say: "\"Web starter mein Tomcat, WebFlux mein Netty.\"" },
      { n: 20, q: "Default port in Spring Boot?",
        a: "**8080**. Actuator alag port pe chahiye to `management.server.port`.",
        say: "\"8080.\"" },
      { n: 21, q: "How to change the port?",
        a: "Kai tareeke (priority neeche se upar badhti hai):",
        pts: [
          "`application.properties`: `server.port=8081`",
          "Environment variable: `SERVER_PORT=8081`",
          "Command line: `java -jar app.jar --server.port=8081`",
          "`server.port=0`: random free port (tests / multiple instances ke liye).",
        ],
        say: "\"server.port property: file, env variable ya command line; command line sabse upar.\"" },
    ],
  },

  // ------------------------------------------------------------ s2
  {
    title: "Level 1: DI, IoC, beans aur startup (Q22-Q40)",
    topics: [
      { n: 22, q: "What is Dependency Injection (DI)?", star: true,
        a: [
          "Object apni dependencies **khud nahi banata** (`new` nahi karta), balki **bahar se di jaati hain** (Spring deta hai).",
          "Example: `OrderService` ko `PaymentService` chahiye. Bina DI: `new PaymentService()` andar (tight coupling). DI ke saath: constructor mein `PaymentService` maango, Spring de dega.",
        ],
        why: "Loose coupling (implementation badlo, class nahi), **testing aasan** (fake/mock de sakte ho), code clean, ek object ki lifecycle Spring manage karta hai.",
        code: j`@Service
public class OrderService {
    private final PaymentService paymentService;     // interface

    public OrderService(PaymentService paymentService) {   // Spring inject karega
        this.paymentService = paymentService;
    }
    public void placeOrder(Order o) { paymentService.pay(o.getAmount()); }
}`,
        run: j`interface PaymentService { String pay(int amount); }
class UpiPayment implements PaymentService { public String pay(int a) { return "UPI paid " + a; } }
class FakePayment implements PaymentService { public String pay(int a) { return "FAKE paid " + a + " (test)"; } }

class OrderServiceTight {                          // BINA DI: khud new kiya
    private final UpiPayment payment = new UpiPayment();   // badalna ho to class edit karo
    String placeOrder(int amt) { return payment.pay(amt); }
}

class OrderService {                               // DI: bahar se mila
    private final PaymentService payment;
    OrderService(PaymentService payment) { this.payment = payment; }
    String placeOrder(int amt) { return payment.pay(amt); }
}

System.out.println(new OrderServiceTight().placeOrder(500));
System.out.println(new OrderService(new UpiPayment()).placeOrder(500));   // "Spring" ne UPI diya
System.out.println(new OrderService(new FakePayment()).placeOrder(500));  // test mein fake diya`,
        rt: "DI bina Spring ke: tight coupling vs injection",
        say: "\"Dependencies object khud nahi banata, container bahar se deta hai. Fayda: loose coupling aur easy testing. Main constructor injection use karta hoon.\"" },
      { n: 23, q: "What is IoC Container?", star: true,
        a: [
          "**Inversion of Control:** objects banane aur jodne ka control developer se hat ke **framework (container)** ke paas chala jaata hai. DI, IoC ko implement karne ka tareeka hai.",
          "Spring ka IoC container = **ApplicationContext** (ya basic `BeanFactory`). Yeh classes scan karta hai, beans banata hai, dependencies inject karta hai, lifecycle (init/destroy) manage karta hai.",
        ],
        how: "Neeche ka demo ek **mini IoC container** hai: annotation wali classes register karo, container constructor dekh ke dependencies recursively banata hai aur singleton cache mein rakhta hai. Spring yahi bade level pe karta hai.",
        run: j`import java.lang.annotation.*;
import java.lang.reflect.*;

@Retention(RetentionPolicy.RUNTIME) @interface Component {}

@Component class UserRepository {
    UserRepository() { System.out.println("  creating UserRepository"); }
    String find(int id) { return "user-" + id; }
}
@Component class EmailService {
    EmailService() { System.out.println("  creating EmailService"); }
    void send(String to) { System.out.println("  email sent to " + to); }
}
@Component class UserService {
    private final UserRepository repo; private final EmailService email;
    UserService(UserRepository repo, EmailService email) {      // dependencies maangi
        System.out.println("  creating UserService (got repo + email injected)");
        this.repo = repo; this.email = email;
    }
    void welcome(int id) { email.send(repo.find(id)); }
}

class MiniContainer {
    private final Map<Class<?>, Object> singletons = new HashMap<>();
    private final Set<Class<?>> registered = new HashSet<>();

    MiniContainer(Class<?>... scanned) {                         // "component scan"
        for (Class<?> c : scanned) if (c.isAnnotationPresent(Component.class)) registered.add(c);
    }

    @SuppressWarnings("unchecked")
    <T> T getBean(Class<T> type) {
        if (singletons.containsKey(type)) return (T) singletons.get(type);   // singleton cache
        if (!registered.contains(type)) throw new RuntimeException("No bean of type " + type.getSimpleName());
        try {
            Constructor<?> ctor = type.getDeclaredConstructors()[0];
            Object[] args = Arrays.stream(ctor.getParameterTypes()).map(this::getBean).toArray();  // DI
            Object bean = ctor.newInstance(args);
            singletons.put(type, bean);
            return (T) bean;
        } catch (ReflectiveOperationException e) { throw new RuntimeException(e); }
    }
}

System.out.println("Starting container:");
MiniContainer ctx = new MiniContainer(UserService.class, UserRepository.class, EmailService.class);
UserService us = ctx.getBean(UserService.class);
us.welcome(7);
System.out.println("same bean again? " + (us == ctx.getBean(UserService.class)));
try { ctx.getBean(String.class); } catch (RuntimeException e) { System.out.println(e.getMessage()); }`,
        rt: "Mini IoC container (reflection se DI)",
        say: "\"IoC = object creation ka control framework ko dena. Spring ka ApplicationContext IoC container hai jo beans banata, inject karta aur lifecycle manage karta hai.\"" },
      { n: 24, q: "What is a Bean?",
        a: "Woh object jise **Spring IoC container banata aur manage karta hai**. Default scope **singleton** (poori app mein ek object). Har `new` kiya object bean nahi hota, sirf container ke banaye hue.",
        say: "\"Spring container ka managed object; default singleton.\"" },
      { n: 25, q: "How to create a Bean?",
        a: "Teen tareeke:",
        pts: [
          "**Stereotype annotation:** class pe `@Component` / `@Service` / `@Repository` / `@Controller` (component scan se milti hai).",
          "**@Bean method:** `@Configuration` class mein method jo object return kare (third-party class ke liye).",
          "XML `<bean>` (purana, ab rare). Programmatic: `context.registerBean(...)`.",
        ],
        code: j`@Service                                   // 1) apni class
public class InvoiceService { }

@Configuration
public class ClientConfig {
    @Bean                                  // 2) third-party class (source edit nahi kar sakte)
    public ObjectMapper objectMapper() {
        return new ObjectMapper().findAndRegisterModules();
    }
}`,
        say: "\"Apni class: @Component family. Library ki class: @Configuration mein @Bean method.\"" },
      { n: 26, q: "What is @Component?",
        a: "Generic stereotype annotation: \"is class ka bean banao\". `@Service`, `@Repository`, `@Controller` sab andar se `@Component` hi hain, bas meaning (aur kuch extra behaviour) ke saath.",
        say: "\"Generic Spring bean annotation; baaki stereotypes iske specialised roop hain.\"" },
      { n: 27, q: "What is @Service?",
        a: "Business logic layer ke liye `@Component`. Technically koi extra behaviour nahi, par code padhne wale ko layer saaf dikhti hai, aur AOP pointcuts (logging, transactions) layer ke hisaab se laga sakte ho.",
        say: "\"Service layer (business logic) ka @Component.\"" },
      { n: 28, q: "What is @Repository?",
        a: "Data access layer (DAO) ke liye `@Component`, plus ek extra: **exception translation**. JDBC/JPA ki vendor-specific exceptions (SQLException) ko Spring ki `DataAccessException` hierarchy mein badal deta hai. Spring Data `JpaRepository` interfaces pe annotation lagana zaroori nahi.",
        say: "\"DAO layer ka @Component + DB exceptions ko DataAccessException mein translate karta hai.\"" },
      { n: 29, q: "What is @Controller?",
        a: "Spring MVC ka web controller: requests handle karta hai aur aam taur pe **view ka naam** return karta hai (Thymeleaf/JSP page). JSON return karna ho to method pe `@ResponseBody` chahiye.",
        code: j`@Controller
public class HomeController {
    @GetMapping("/home")
    public String home(Model model) {
        model.addAttribute("name", "Ravi");
        return "home";                 // templates/home.html render hoga
    }
}`,
        say: "\"MVC controller jo view return karta hai.\"" },
      { n: 30, q: "Difference between @Controller and @RestController?", star: true,
        table: [
          ["Point", "@Controller", "@RestController"],
          ["Return", "View name (HTML page)", "Data (JSON/XML) seedha response body mein"],
          ["@ResponseBody", "Har method pe lagana padta hai", "Already included"],
          ["Use", "Server-side rendered web app", "REST APIs (React/Angular/mobile ke liye)"],
        ],
        note: "`@RestController = @Controller + @ResponseBody`.",
        say: "\"@RestController = @Controller + @ResponseBody: return value JSON ban ke body mein jaati hai, view resolve nahi hota.\"" },
      { n: 31, q: "What is @RestController?",
        a: "REST API ke liye controller. Har method ka return object **Jackson se JSON** mein convert hoke HTTP response body mein jaata hai.",
        code: j`@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserService service;
    public UserController(UserService service) { this.service = service; }

    @GetMapping("/{id}")
    public UserDto get(@PathVariable Long id) {
        return service.findById(id);          // -> {"id":1,"name":"Ravi"}
    }
}`,
        say: "\"REST endpoints ke liye; return object JSON body ban jaata hai.\"" },
      { n: 32, q: "What is @Autowired?",
        a: [
          "Spring ko bolta hai: \"yahan matching bean inject karo\" (**by type**). Constructor, setter ya field pe laga sakte ho.",
          "Class mein **ek hi constructor** ho to `@Autowired` likhna zaroori nahi (Spring 4.3+). Ek type ke do beans hon to `@Qualifier` / `@Primary` chahiye, warna `NoUniqueBeanDefinitionException`. Bean na mile to `NoSuchBeanDefinitionException` (ya `@Autowired(required = false)` / `Optional`).",
        ],
        say: "\"Type ke basis pe bean inject karta hai; single constructor pe optional hai.\"" },
      { n: 33, q: "What is Constructor Injection?",
        a: "Dependencies **constructor ke parameters** se aati hain. Fields `final` ho sakte hain (immutable), object hamesha poora bana hua milta hai.",
        code: j`@Service
public class OrderService {
    private final OrderRepository repo;
    private final PaymentClient payment;

    public OrderService(OrderRepository repo, PaymentClient payment) {   // @Autowired optional
        this.repo = repo;
        this.payment = payment;
    }
}
// Lombok ke saath: @RequiredArgsConstructor + private final fields`,
        say: "\"Constructor se dependency; final fields, required dependencies, test mein seedha new karke mock do.\"" },
      { n: 34, q: "What is Setter Injection?",
        a: "Object pehle banta hai, phir **setter method** se dependency aati hai. **Optional** dependencies ke liye theek hai (jo baad mein badal sakti hain).",
        code: j`@Service
public class ReportService {
    private NotificationClient notifier;

    @Autowired(required = false)          // optional
    public void setNotifier(NotificationClient notifier) { this.notifier = notifier; }
}`,
        say: "\"Setter se dependency; optional ya changeable dependency ke liye.\"" },
      { n: 35, q: "What is Field Injection?",
        a: "Seedha field pe `@Autowired`. Likhne mein chhota, par problems: field `final` nahi ho sakta, unit test mein bina Spring/reflection ke mock nahi daal sakte, hidden dependencies (class kitni cheezein use kar rahi hai dikhta nahi), NPE risk agar `new` se banaya.",
        code: j`@Service
public class CartService {
    @Autowired
    private PriceService priceService;     // chalta hai, par recommended nahi
}`,
        say: "\"Field pe @Autowired; short hai par testing aur immutability ke liye kharab, isliye avoid.\"" },
      { n: 36, q: "Which injection is best and why?", star: true,
        a: "**Constructor injection** (Spring team ki recommendation):",
        pts: [
          "Fields `final`: immutable, thread-safe.",
          "Required dependencies guarantee: object adhoora nahi banta.",
          "Unit test mein bina Spring `new OrderService(mockRepo)`.",
          "Circular dependency startup pe hi pakdi jaati hai.",
          "Bahut zyada parameters = class bahut kaam kar rahi hai (SRP violation ka signal).",
        ],
        after: [{ t: "p", x: "Optional dependency ke liye setter injection. Field injection sirf tests / quick demos mein." }],
        say: "\"Constructor injection: immutability, mandatory dependencies, easy testing, aur circular dependency jaldi pakdi jaati hai.\"" },
      { n: 37, q: "What is Spring Boot DevTools?",
        a: "Development ke liye tool: code badlo to **automatic restart** (do classloaders: libraries wala fixed, aapka code wala reload hota hai, isliye fast), LiveReload (browser refresh), template caching off. Production (`java -jar` packaged) mein apne aap disable.",
        code: j`<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-devtools</artifactId>
    <scope>runtime</scope>
    <optional>true</optional>
</dependency>`,
        ct: "pom.xml",
        say: "\"Dev mein auto-restart aur live reload; production mein khud band.\"" },
      { n: 38, q: "What is Spring Boot CLI?",
        a: "Command line tool: `spring init --dependencies=web,data-jpa my-app` se project banao (Initializr ka CLI). Purane versions mein Groovy scripts bhi chala sakte the (Boot 3 mein yeh hata diya gaya). Aajkal kam use hota hai.",
        say: "\"Command line se project bootstrap karne ka tool; practically Initializr zyada use hota hai.\"" },
      { n: 39, q: "What is the main class in Spring Boot?",
        a: "Woh class jisme `@SpringBootApplication` aur `public static void main` hai, jo `SpringApplication.run(...)` call karta hai. Yeh **root package** mein honi chahiye taaki component scan sab sub-packages cover kare.",
        say: "\"@SpringBootApplication + main() wali class jo SpringApplication.run karti hai; root package mein.\"" },
      { n: 40, q: "How does a Spring Boot application start internally?", star: true,
        a: "`SpringApplication.run()` ke andar yeh steps hote hain:",
        how: [
          "**SpringApplication object** banta hai: app type detect (Servlet / Reactive / none), initializers aur listeners load.",
          "**Environment** tayyar: `application.properties/yml`, profiles, env variables, command-line args.",
          "**Banner** print.",
          "**ApplicationContext** banta hai (web app: `AnnotationConfigServletWebServerApplicationContext`).",
          "**Component scan + auto-configuration:** bean definitions register (conditions check).",
          "**Context refresh:** beans create, dependencies inject, `@PostConstruct` chalte hain. Isi dauran **embedded Tomcat start** hota hai aur DispatcherServlet register.",
          "**CommandLineRunner / ApplicationRunner** chalte hain.",
          "`ApplicationReadyEvent` publish: app requests lene ke liye tayyar.",
        ],
        code: j`public static void main(String[] args) {
    SpringApplication app = new SpringApplication(App.class);
    app.setBannerMode(Banner.Mode.OFF);          // customise bhi kar sakte ho
    app.setAdditionalProfiles("dev");
    ConfigurableApplicationContext ctx = app.run(args);
}

@Component
class Ready {
    @EventListener(ApplicationReadyEvent.class)
    public void onReady() { System.out.println("App is ready to serve requests"); }
}`,
        say: "\"run() -> environment tayyar -> ApplicationContext create -> component scan + auto-config -> refresh (beans + embedded Tomcat start) -> runners -> ApplicationReadyEvent.\"" },
    ],
  },

  // ------------------------------------------------------------ s3
  {
    title: "Level 2: Core concepts (Q41-Q60)",
    topics: [
      { n: 41, q: "What is DispatcherServlet?", star: true,
        a: [
          "Spring MVC ka **front controller**: har HTTP request pehle isi ke paas aati hai, phir yeh sahi controller method tak bhejta hai.",
          "Andar: **HandlerMapping** (kaunsa method?), **HandlerAdapter** (method call karo, arguments bind karo), **HttpMessageConverter** (JSON <-> object), **ViewResolver** (MVC view), **HandlerExceptionResolver** (exceptions -> response).",
          "Spring Boot ise auto-configure karke `/` pe register kar deta hai.",
        ],
        run: j`interface Handler { String handle(Map<String, String> pathVars, String body); }

class MiniDispatcherServlet {
    private final Map<String, Handler> routes = new LinkedHashMap<>();   // "HandlerMapping"

    void register(String method, String pattern, Handler h) { routes.put(method + " " + pattern, h); }

    String dispatch(String method, String path, String body) {
        System.out.println("-> " + method + " " + path);
        for (Map.Entry<String, Handler> e : routes.entrySet()) {
            String[] key = e.getKey().split(" ");
            Map<String, String> vars = match(key[1], path);
            if (key[0].equals(method) && vars != null) {
                try {
                    return "200 OK " + e.getValue().handle(vars, body);        // "HandlerAdapter"
                } catch (IllegalArgumentException ex) {
                    return "404 Not Found {\"error\":\"" + ex.getMessage() + "\"}";   // "ExceptionResolver"
                }
            }
        }
        return "404 Not Found (no handler)";
    }

    private Map<String, String> match(String pattern, String path) {   // "/users/{id}" vs "/users/7"
        String[] p = pattern.split("/"), a = path.split("/");
        if (p.length != a.length) return null;
        Map<String, String> vars = new HashMap<>();
        for (int i = 0; i < p.length; i++) {
            if (p[i].startsWith("{")) vars.put(p[i].substring(1, p[i].length() - 1), a[i]);
            else if (!p[i].equals(a[i])) return null;
        }
        return vars;
    }
}

Map<Integer, String> users = new TreeMap<>(Map.of(1, "Ravi", 2, "Anita"));
MiniDispatcherServlet ds = new MiniDispatcherServlet();
ds.register("GET", "/users", (v, b) -> users.toString());
ds.register("GET", "/users/{id}", (v, b) -> {
    String u = users.get(Integer.parseInt(v.get("id")));
    if (u == null) throw new IllegalArgumentException("user " + v.get("id") + " not found");
    return "{\"id\":" + v.get("id") + ",\"name\":\"" + u + "\"}";
});
ds.register("POST", "/users", (v, b) -> { users.put(users.size() + 1, b); return "created " + b; });

System.out.println(ds.dispatch("GET", "/users/1", null));
System.out.println(ds.dispatch("POST", "/users", "Mohan"));
System.out.println(ds.dispatch("GET", "/users", null));
System.out.println(ds.dispatch("GET", "/users/9", null));
System.out.println(ds.dispatch("DELETE", "/orders/1", null));`,
        rt: "Mini DispatcherServlet: routing + path variables",
        say: "\"Front controller: request -> HandlerMapping se controller -> HandlerAdapter call -> MessageConverter se JSON -> response.\"" },
      { n: 42, q: "What is Spring Boot architecture?",
        a: "Layered architecture: **Presentation** (`@RestController`, DTO, validation) -> **Business** (`@Service`, transactions) -> **Persistence** (`@Repository`, Spring Data JPA) -> **Database**. Har layer sirf apne neeche wali ko call karti hai. Upar se Spring Boot: auto-configuration, embedded server, starters, Actuator. Upar \"badi tasveer\" section ka diagram dekho.",
        say: "\"Controller -> Service -> Repository -> DB; Boot upar se auto-config, embedded server aur Actuator deta hai.\"" },
      { n: 43, q: "What is the Spring Boot request flow?", star: true,
        a: "Ek `GET /api/users/1` request ka safar:",
        how: [
          "Client request **embedded Tomcat** pe aati hai.",
          "**Filter chain** (Spring Security: JWT check, CORS, logging filter).",
          "**DispatcherServlet** milta hai.",
          "**HandlerMapping** batata hai: `UserController.get()`.",
          "**Interceptors** (`preHandle`).",
          "**HandlerAdapter** arguments bind karta hai (`@PathVariable`, `@RequestBody` -> Jackson), `@Valid` validation.",
          "Controller -> **Service** (business logic, `@Transactional`) -> **Repository** -> Hibernate -> DB.",
          "Return object -> **HttpMessageConverter** (Jackson) -> JSON.",
          "Exception aaya to `@RestControllerAdvice` handle karta hai.",
          "Response wapas filters se hote hue client tak.",
        ],
        say: "\"Tomcat -> Filters -> DispatcherServlet -> HandlerMapping -> Controller -> Service -> Repository -> DB, phir Jackson JSON banake response.\"" },
      { n: 44, q: "What is @Bean?",
        a: "Method-level annotation (`@Configuration` class mein): method jo object return kare, woh Spring bean ban jaata hai. Bean ka naam = method ka naam. `initMethod`, `destroyMethod` bhi de sakte ho.",
        code: j`@Configuration
public class KafkaConfig {
    @Bean(destroyMethod = "close")
    public KafkaProducer<String, String> producer(KafkaProperties props) {   // parameter bhi inject hota hai
        return new KafkaProducer<>(props.buildProducerProperties());
    }
}`,
        say: "\"Method ka return object bean ban jaata hai; mostly third-party classes ke liye.\"" },
      { n: 45, q: "Difference between @Component and @Bean?", star: true,
        table: [
          ["Point", "@Component", "@Bean"],
          ["Kahan lagta hai", "Class pe", "Method pe (@Configuration class mein)"],
          ["Detection", "Component scan se automatic", "Explicitly method likhna padta hai"],
          ["Control", "Spring khud new karta hai", "Aap object banate ho (custom logic, builder)"],
          ["Third-party class", "Nahi (source edit nahi kar sakte)", "Haan (ObjectMapper, RestClient)"],
          ["Ek class ke kai beans", "Mushkil", "Aasan (alag methods, alag config)"],
        ],
        say: "\"@Component apni class pe (auto-detect); @Bean method pe jab object banane ka control chahiye ya class third-party ho.\"" },
      { n: 46, q: "What is @Qualifier?",
        a: "Ek type ke **kai beans** hon to batao kaunsa inject karna hai (naam se).",
        code: j`public interface Notifier { void send(String msg); }

@Component("emailNotifier") public class EmailNotifier implements Notifier { ... }
@Component("smsNotifier")   public class SmsNotifier implements Notifier { ... }

@Service
public class AlertService {
    private final Notifier notifier;
    public AlertService(@Qualifier("smsNotifier") Notifier notifier) {   // SMS wala chahiye
        this.notifier = notifier;
    }
}

// Saare chahiye? List ya Map inject karo:
public AlertService(List<Notifier> all, Map<String, Notifier> byName) { }`,
        say: "\"Same type ke multiple beans mein se naam se ek chuno; @Primary se zyada specific.\"" },
      { n: 47, q: "What is @Primary?",
        a: "Ek type ke kai beans mein se **default** wala. Jahan `@Qualifier` nahi likha, wahan yeh inject hoga. `@Qualifier` hamesha `@Primary` ko override karta hai.",
        code: j`@Component
@Primary
public class EmailNotifier implements Notifier { }   // default`,
        say: "\"Default bean; @Qualifier usse upar priority leta hai.\"" },
      { n: 48, q: "What is @Value?",
        a: "Property ya expression ki value field/parameter mein inject karta hai. Default value bhi de sakte ho.",
        code: j`@Service
public class MailService {
    @Value("$~{app.mail.from}")
    private String from;

    @Value("$~{app.mail.retries:3}")              // default 3
    private int retries;

    @Value("#{'$~{app.admins}'.split(',')}")       // SpEL: list
    private List<String> admins;
}`,
        say: "\"${key:default} se property inject; bahut saari related properties ho to @ConfigurationProperties better.\"" },
      { n: 49, q: "How to read property values?",
        a: "Teen tareeke:",
        pts: [
          "`@Value(\"${key}\")`: ek-do values ke liye.",
          "**`@ConfigurationProperties(prefix = \"app\")`**: group of properties ko type-safe class/record mein bind (validation bhi). Best practice.",
          "`Environment`: `env.getProperty(\"key\")` (runtime pe dynamic).",
        ],
        code: j`app:
  payment:
    url: https://pay.example.com
    timeout: 5s
    retries: 3

// Java
@ConfigurationProperties(prefix = "app.payment")
@Validated
public record PaymentProps(@NotBlank String url, Duration timeout, int retries) { }

@SpringBootApplication
@ConfigurationPropertiesScan            // ya @EnableConfigurationProperties(PaymentProps.class)
public class App { }

@Service
public class PaymentClient {
    public PaymentClient(PaymentProps props) { /* props.url(), props.timeout() */ }
}`,
        ct: "@ConfigurationProperties (recommended)",
        say: "\"Single value @Value, group of values @ConfigurationProperties (type-safe, validated), dynamic Environment.\"" },
      { n: 50, q: "What is the Environment object?",
        a: "Spring ka interface jo **saari property sources** (properties files, env variables, system properties, command line) aur **active profiles** ka access deta hai.",
        code: j`@Component
public class Info {
    public Info(Environment env) {
        String url = env.getProperty("spring.datasource.url");
        int port = env.getProperty("server.port", Integer.class, 8080);
        boolean prod = env.acceptsProfiles(Profiles.of("prod"));
    }
}`,
        say: "\"Saari property sources aur active profiles ka ek jagah access.\"" },
      { n: 51, q: "What is a Profile?",
        a: "Environment-specific configuration ka group: **dev, test, prod**. Har environment mein alag DB, logging, beans. Code same, config alag.",
        say: "\"Environment ke hisaab se alag config/beans: dev, test, prod.\"" },
      { n: 52, q: "What is @Profile?",
        a: "Bean ko sirf tab banao jab woh profile active ho.",
        code: j`public interface StorageService { void save(byte[] file); }

@Service @Profile("dev")
public class LocalDiskStorage implements StorageService { ... }   // dev mein disk

@Service @Profile("prod")
public class S3Storage implements StorageService { ... }          // prod mein S3

@Service @Profile("!prod")                                        // prod ke alawa sab
public class FakeEmailSender implements EmailSender { ... }`,
        say: "\"Bean ko kisi profile ke saath bandh do; ! se negate.\"" },
      { n: 53, q: "How to use multiple profiles?",
        a: "Profiles activate karne ke tareeke (ek saath kai bhi: `dev,mysql`):",
        pts: [
          "`spring.profiles.active=dev` (properties mein)",
          "`java -jar app.jar --spring.profiles.active=prod`",
          "Env variable: `SPRING_PROFILES_ACTIVE=prod` (Docker/Kubernetes mein common)",
          "Profile groups: `spring.profiles.group.prod=prod-db,prod-mq`",
          "Tests: `@ActiveProfiles(\"test\")`",
        ],
        say: "\"spring.profiles.active se (file, command line ya env variable); comma se multiple.\"" },
      { n: 54, q: "What is application-dev.properties?",
        a: "Profile-specific file: sirf `dev` profile active hone pe load hoti hai, aur `application.properties` ki same keys ko **override** karti hai. Jaise H2 / local MySQL, debug logging, `show-sql=true`.",
        code: j`# application-dev.properties
spring.datasource.url=jdbc:h2:mem:devdb
spring.jpa.show-sql=true
logging.level.com.app=DEBUG`,
        say: "\"Dev profile ki file; common file ki values override karti hai.\"" },
      { n: 55, q: "What is application-prod.properties?",
        a: "Production profile ki config: real DB URL (secrets env variables / Vault se), logging WARN/INFO, `ddl-auto=validate` ya `none`, Actuator endpoints limited.",
        code: j`# application-prod.properties
spring.datasource.url=$~{DB_URL}
spring.datasource.password=$~{DB_PASSWORD}
spring.jpa.hibernate.ddl-auto=validate
logging.level.root=WARN
management.endpoints.web.exposure.include=health,info,prometheus`,
        say: "\"Prod config; secrets kabhi file mein nahi, env/Vault se.\"" },
      { n: 56, q: "How does Spring Boot load configuration?",
        a: "Boot bahut saari jagah se properties padhta hai. Same key kai jagah ho to **upar wali jeetti hai** (short list, high se low priority):",
        how: [
          "Command-line arguments (`--server.port=9090`)",
          "`SPRING_APPLICATION_JSON`, Java system properties (`-Dserver.port=9090`)",
          "OS environment variables (`SERVER_PORT=9090`)",
          "Jar ke **bahar** wali `application-{profile}.properties`, phir bahar wali `application.properties`",
          "Jar ke **andar** wali `application-{profile}.properties`, phir andar wali `application.properties`",
          "`@PropertySource`, phir default properties",
        ],
        run: j`// Spring Boot jaisi layered property lookup: pehli source jisme key mili, wahi value
List<Map.Entry<String, Map<String, String>>> sources = List.of(
    Map.entry("command line", Map.of("server.port", "9090")),
    Map.entry("env variables", Map.of("server.port", "7070", "db.password", "env-secret")),
    Map.entry("application-prod.properties", Map.of("db.url", "jdbc:mysql://prod-db/shop", "log.level", "WARN")),
    Map.entry("application.properties", Map.of("server.port", "8080", "db.url", "jdbc:h2:mem:dev",
                                                "log.level", "INFO", "app.name", "shop")));

for (String key : List.of("server.port", "db.url", "db.password", "log.level", "app.name", "missing.key")) {
    String value = null, from = null;
    for (Map.Entry<String, Map<String, String>> src : sources) {
        if (src.getValue().containsKey(key)) { value = src.getValue().get(key); from = src.getKey(); break; }
    }
    System.out.printf("%-12s = %-26s (from %s)%n", key, value, from == null ? "nowhere" : from);
}`,
        rt: "Property precedence simulation",
        say: "\"Externalized config ki ordered list: command line > env variables > profile-specific file > application.properties; upar wali override karti hai.\"" },
      { n: 57, q: "What is CommandLineRunner?",
        a: "Interface jiska `run(String... args)` method **app start hone ke turant baad** (context ready, requests se pehle) ek baar chalta hai. Use: seed data, cache warm-up, startup check.",
        code: j`@Component
@Order(1)
public class SeedData implements CommandLineRunner {
    private final RoleRepository roles;
    public SeedData(RoleRepository roles) { this.roles = roles; }

    @Override
    public void run(String... args) {
        if (roles.count() == 0) roles.saveAll(List.of(new Role("ADMIN"), new Role("USER")));
    }
}`,
        say: "\"Startup ke baad ek baar chalne wala code; raw String args milte hain.\"" },
      { n: 58, q: "What is ApplicationRunner?",
        a: "CommandLineRunner jaisa hi, par arguments **parsed `ApplicationArguments`** ke roop mein milte hain (`--name=value` options aur non-option args alag).",
        code: j`@Component
public class Startup implements ApplicationRunner {
    @Override
    public void run(ApplicationArguments args) {
        boolean dryRun = args.containsOption("dry-run");
        List<String> files = args.getNonOptionArgs();
    }
}`,
        say: "\"Same as CommandLineRunner, par parsed arguments ke saath.\"" },
      { n: 59, q: "CommandLineRunner vs ApplicationRunner?",
        table: [
          ["Point", "CommandLineRunner", "ApplicationRunner"],
          ["Method", "run(String... args)", "run(ApplicationArguments args)"],
          ["Arguments", "Raw strings", "Parsed: getOptionValues(), getNonOptionArgs()"],
          ["Order", "@Order / Ordered", "@Order / Ordered"],
        ],
        note: "Dono context refresh ke baad chalte hain; exception phenka to app start fail.",
        say: "\"Fark sirf arguments ka: raw vs parsed.\"" },
      { n: 60, q: "What is the Spring Boot lifecycle?",
        a: "Do level pe socho: **application lifecycle** aur **bean lifecycle**.",
        pts: [
          "**App events (order mein):** `ApplicationStartingEvent` -> `EnvironmentPreparedEvent` -> `ContextInitializedEvent` -> `PreparedEvent` -> `ContextRefreshedEvent` -> `StartedEvent` -> runners -> `ApplicationReadyEvent`; shutdown pe `ContextClosedEvent`.",
          "**Bean lifecycle:** instantiate (constructor) -> dependencies inject -> `Aware` callbacks -> `BeanPostProcessor` before -> **`@PostConstruct`** / `afterPropertiesSet()` -> BeanPostProcessor after (yahan **proxies** bante hain: @Transactional, @Async) -> bean use -> **`@PreDestroy`** / `destroy()` on shutdown.",
        ],
        code: j`@Component
public class CacheLoader {
    public CacheLoader(ProductRepository repo) { System.out.println("1. constructor"); }

    @PostConstruct
    public void init() { System.out.println("2. dependencies ready, warm up cache"); }

    @PreDestroy
    public void cleanup() { System.out.println("3. shutting down, flush cache"); }
}`,
        say: "\"Bean: constructor -> inject -> @PostConstruct -> use -> @PreDestroy. Proxies BeanPostProcessor mein bante hain.\"" },
    ],
  },

  // ------------------------------------------------------------ s4
  {
    title: "Level 2: Context, logging, Actuator (Q61-Q80)",
    topics: [
      { n: 61, q: "What is a Context?",
        a: "Spring ka \"context\" = IoC container ka running instance: saare beans, unki configuration, environment, events, resources sab iske andar. App ke andar har cheez ka ek registry.",
        say: "\"Running IoC container: saare beans aur unka environment.\"" },
      { n: 62, q: "What is ApplicationContext?",
        a: "Spring ka main IoC container interface. BeanFactory ki sab features + **events**, **i18n (MessageSource)**, **resource loading**, **Environment/profiles**, AOP integration, BeanPostProcessors ka automatic registration. Startup pe singletons **eagerly** bana deta hai.",
        code: j`ConfigurableApplicationContext ctx = SpringApplication.run(App.class, args);
OrderService s = ctx.getBean(OrderService.class);
String[] names = ctx.getBeanDefinitionNames();`,
        say: "\"Advanced IoC container: BeanFactory + events, i18n, environment, AOP; singletons eager.\"" },
      { n: 63, q: "BeanFactory vs ApplicationContext?",
        table: [
          ["Point", "BeanFactory", "ApplicationContext"],
          ["Level", "Basic container", "BeanFactory ka superset"],
          ["Bean creation", "Lazy (getBean pe)", "Singletons eager (startup pe)"],
          ["Events, i18n, Environment", "Nahi", "Haan"],
          ["BeanPostProcessor", "Manually register", "Automatic"],
          ["Use", "Bahut kam memory wale cases", "Har real app (Spring Boot isi ko use karta hai)"],
        ],
        say: "\"BeanFactory basic aur lazy; ApplicationContext full-featured aur eager. Hum hamesha ApplicationContext use karte hain.\"" },
      { n: 64, q: "What is Lazy Initialization?",
        a: "Bean tab banta hai jab **pehli baar zaroorat** pade, startup pe nahi. Startup fast, par pehli request slow aur config galti der se pata chalti hai.",
        code: j`# poori app lazy
spring.main.lazy-initialization=true`,
        say: "\"Pehli zaroorat pe bean banana; startup fast, par errors der se.\"" },
      { n: 65, q: "What is Eager Initialization?",
        a: "Singleton beans **startup pe hi** ban jaate hain (Spring ka default). Galti (missing bean, galat config) turant startup pe pakdi jaati hai, pehli request fast.",
        say: "\"Default: startup pe singletons banao, fail fast.\"" },
      { n: 66, q: "What is @Lazy?",
        a: "Kisi ek bean ko lazy banata hai. Injection point pe lagao to wahan **proxy** inject hota hai, asli bean pehle method call pe banta hai (circular dependency todne mein bhi kaam aata hai).",
        code: j`@Service @Lazy
public class HeavyReportService { }               // pehli zaroorat pe banega

@Service
public class Dashboard {
    public Dashboard(@Lazy HeavyReportService r) { } // proxy inject
}`,
        say: "\"Ek bean ko lazy banana; injection point pe proxy deta hai.\"" },
      { n: 67, q: "What is Spring Boot Logging?",
        a: "Boot **SLF4J** (logging API/facade) + **Logback** (implementation) default deta hai, console pe colored output, levels (TRACE < DEBUG < INFO < WARN < ERROR), file logging properties se. Code SLF4J pe likho, implementation badal sakte ho.",
        code: j`@Service
public class OrderService {
    private static final Logger log = LoggerFactory.getLogger(OrderService.class);   // ya Lombok @Slf4j

    public void place(Order o) {
        log.info("Placing order id={} amount={}", o.getId(), o.getAmount());   // {} placeholder, string concat nahi
        try { ... }
        catch (Exception e) { log.error("Order {} failed", o.getId(), e); }   // exception last argument
    }
}`,
        say: "\"SLF4J facade + Logback default; placeholders use karo, exception last argument.\"" },
      { n: 68, q: "What is the default logging framework?",
        a: "**Logback** (SLF4J ke through), `spring-boot-starter-logging` se aata hai. Log4j2 chahiye to starter-logging exclude karke `spring-boot-starter-log4j2`.",
        say: "\"Logback via SLF4J.\"" },
      { n: 69, q: "What is Logback?",
        a: "Log4j ke creator ka banaya fast logging framework. Config `logback-spring.xml` mein: appenders (console, rolling file, JSON), patterns, levels, profile-specific (`<springProfile name=\"prod\">`).",
        code: j`<configuration>
  <appender name="FILE" class="ch.qos.logback.core.rolling.RollingFileAppender">
    <file>logs/app.log</file>
    <rollingPolicy class="ch.qos.logback.core.rolling.SizeAndTimeBasedRollingPolicy">
      <fileNamePattern>logs/app-%d{yyyy-MM-dd}.%i.log</fileNamePattern>
      <maxFileSize>50MB</maxFileSize>
      <maxHistory>14</maxHistory>
    </rollingPolicy>
    <encoder><pattern>%d %-5level [%thread] %logger{36} - %msg%n</pattern></encoder>
  </appender>
  <springProfile name="prod">
    <root level="INFO"><appender-ref ref="FILE"/></root>
  </springProfile>
</configuration>`,
        ct: "logback-spring.xml",
        say: "\"Default logging implementation; logback-spring.xml se rolling files aur profile-wise config.\"" },
      { n: 70, q: "How to change logging level?",
        a: "Kai tareeke:",
        pts: [
          "`logging.level.root=WARN`, `logging.level.com.app=DEBUG`, `logging.level.org.hibernate.SQL=DEBUG`",
          "Command line: `--logging.level.com.app=TRACE`",
          "**Runtime pe bina restart** (Actuator): `POST /actuator/loggers/com.app` body `{\"configuredLevel\":\"DEBUG\"}`",
          "File mein likhna: `logging.file.name=logs/app.log`",
        ],
        say: "\"logging.level.<package>=LEVEL; production mein Actuator loggers endpoint se runtime pe badal sakte hain.\"" },
      { n: 71, q: "What is banner.txt?",
        a: "`src/main/resources/banner.txt` mein apna ASCII art / text daalo, startup pe Spring ke logo ki jagah dikhega. Placeholders: `${application.version}`, `${spring-boot.version}`.",
        say: "\"Startup banner customize karne ki file.\"" },
      { n: 72, q: "How to disable banner?",
        a: "`spring.main.banner-mode=off` (properties) ya code mein `app.setBannerMode(Banner.Mode.OFF)`.",
        say: "\"spring.main.banner-mode=off.\"" },
      { n: 73, q: "What is Actuator?", star: true,
        a: "Spring Boot ka module jo **production-ready endpoints** deta hai: app ki health, metrics, environment, beans, loggers, thread dump, heap dump, HTTP traces. Monitoring tools (Prometheus, Grafana, Kubernetes) inhe use karte hain.",
        say: "\"Production monitoring ke endpoints: health, metrics, loggers, info, prometheus.\"" },
      { n: 74, q: "Why is Actuator used?",
        a: "App ko **monitor aur manage** karne ke liye bina khud code likhe: Kubernetes liveness/readiness probes (`/actuator/health/liveness`), load balancer health check, Prometheus metrics (Micrometer), runtime pe log level badalna, production issue debug (threaddump).",
        say: "\"Monitoring, health checks, metrics aur runtime management ke liye.\"" },
      { n: 75, q: "What is the health endpoint?",
        a: "`/actuator/health`: app UP hai ya DOWN. DB, disk space, Redis, Kafka jaise components ke health indicators milake status deta hai. Apna `HealthIndicator` bhi bana sakte ho.",
        code: j`management.endpoint.health.show-details=when-authorized

@Component
public class PaymentGatewayHealth implements HealthIndicator {
    @Override
    public Health health() {
        boolean ok = pingGateway();
        return ok ? Health.up().withDetail("gateway", "reachable").build()
                  : Health.down().withDetail("gateway", "timeout").build();
    }
}`,
        say: "\"UP/DOWN status, components ke health indicators ke saath; load balancer aur Kubernetes probes use karte hain.\"" },
      { n: 76, q: "What is the info endpoint?",
        a: "`/actuator/info`: app ki jaankari (version, build time, git commit). Boot 2.5+ se default web pe exposed nahi, aur info contributors enable karne padte hain.",
        code: j`management.endpoints.web.exposure.include=health,info
management.info.env.enabled=true
info.app.name=order-service
info.app.version=1.4.2`,
        say: "\"App metadata: version, build, git info.\"" },
      { n: 77, q: "What is the metrics endpoint?",
        a: "`/actuator/metrics`: **Micrometer** ke metrics: JVM memory, GC, threads, CPU, HTTP requests (`http.server.requests`: count, latency), DB pool (HikariCP). `/actuator/metrics/jvm.memory.used` se ek metric. Prometheus ke liye `micrometer-registry-prometheus` + `/actuator/prometheus`.",
        code: j`@Service
public class OrderService {
    private final Counter ordersPlaced;
    public OrderService(MeterRegistry registry) {
        ordersPlaced = Counter.builder("orders.placed").tag("channel", "web").register(registry);
    }
    public void place() { ordersPlaced.increment(); }
}`,
        say: "\"Micrometer metrics: JVM, HTTP, DB pool aur custom business metrics; Prometheus/Grafana mein jaate hain.\"" },
      { n: 78, q: "How to enable Actuator?",
        a: "Dependency jodo, phir endpoints expose karo (default web pe sirf `health`). Production mein endpoints ko Spring Security se protect karo ya alag management port do.",
        code: j`<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-actuator</artifactId>
</dependency>

# application.properties
management.endpoints.web.exposure.include=health,info,metrics,prometheus,loggers
management.server.port=9091                 # internal port, public nahi`,
        ct: "pom.xml + properties",
        bad: ["`exposure.include=*` production mein bina security: env, heapdump jaise endpoints secrets leak kar sakte hain."],
        say: "\"starter-actuator jodo, exposure.include se endpoints kholo, security ya alag port se protect karo.\"" },
      { n: 79, q: "What is Spring Boot Starter Parent?",
        a: "`spring-boot-starter-parent`: Maven parent POM jo deta hai: dependency versions (BOM se), Java version, UTF-8 encoding, plugin configuration (`spring-boot-maven-plugin` repackage, resource filtering). Apna parent ho to `spring-boot-dependencies` BOM ko `dependencyManagement` mein import karo.",
        code: j`<parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>3.3.5</version>
</parent>

<!-- apna company parent hai? to BOM import: -->
<dependencyManagement>
  <dependencies>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-dependencies</artifactId>
      <version>3.3.5</version>
      <type>pom</type>
      <scope>import</scope>
    </dependency>
  </dependencies>
</dependencyManagement>`,
        ct: "pom.xml",
        say: "\"Parent POM jo versions, plugins aur defaults deta hai; alternative BOM import.\"" },
      { n: 80, q: "What is Dependency Management?",
        a: "Saari libraries ke **compatible versions ek jagah** (BOM: Bill of Materials) define hote hain, isliye starters mein version nahi likhna padta aur version conflicts kam hote hain. Kisi ek library ka version override: `<properties><jackson-bom.version>...</jackson-bom.version></properties>`. Conflict dekhna: `mvn dependency:tree`.",
        say: "\"BOM se tested compatible versions; hum version nahi likhte, override properties se.\"" },
    ],
  },
];
