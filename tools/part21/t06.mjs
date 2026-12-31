// Part 21: Interview Q&A. Cards: Spring Core. Q(id): topic.question, as in questions.json.
import * as D from "./diagrams.mjs";
import { L, Q, F, j } from "./lang.mjs";

export const cards = [
  Q("6.3", {
    r: ["IoC and DI", "IoC = the container controls objects; DI = how it passes the dependencies"],
    a: L("**IoC (principle):** object banane aur jodne ka control tumse container ke paas. **DI (tareeka):** container dependency ko constructor / setter se **de deta hai**, tum `new` nahi karte. Jaise restaurant: tum order dete ho, kitchen khud nahi chalate.",
      "**IoC (the principle):** control over creating and connecting objects moves from you to the container. **DI (the technique):** the container **hands over** the dependency through a constructor / setter, you do not call `new`. Like a restaurant: you order, you do not run the kitchen."),
    fig: D.iocPic,
    how: [
      L("Startup pe component scan classes dhundta hai (`@Component`, `@Bean`) aur **BeanDefinition** banata hai.", "At startup, component scanning finds the classes (`@Component`, `@Bean`) and creates a **BeanDefinition** for each."),
      L("Container constructor dekhta hai, uske parameter types ke beans pehle banata hai, phir reflection se object.", "The container looks at the constructor, creates the beans for its parameter types first, then the object by reflection."),
      L("Zaroorat ho to proxy lagta hai (`@Transactional`), aur singleton cache mein rakh diya jaata hai.", "It adds a proxy if needed (`@Transactional`) and keeps the object in the singleton cache."),
    ],
    run: j`interface Repo { String find(); }
class MySqlRepo implements Repo { public String find() { return "order from MySQL"; } }
class OrderService {
    private final Repo repo;
    OrderService(Repo repo) { this.repo = repo; }            // only asks for a Repo
    String load() { return repo.find(); }
}
class MiniContainer {                                        // what Spring does, in 10 lines
    private final Map<Class<?>, Object> beans = new HashMap<>();
    private final Map<Class<?>, Class<?>> impl = new HashMap<>();
    <T> void register(Class<T> type, Class<? extends T> c) { impl.put(type, c); }
    <T> T get(Class<T> type) throws Exception {
        if (beans.containsKey(type)) return type.cast(beans.get(type));          // singleton
        var ctor = impl.get(type).getDeclaredConstructors()[0];
        ctor.setAccessible(true);
        Object[] args = new Object[ctor.getParameterCount()];
        for (int i = 0; i < args.length; i++) args[i] = get(ctor.getParameterTypes()[i]);   // dependencies first
        Object bean = ctor.newInstance(args);
        beans.put(type, bean);
        return type.cast(bean);
    }
}
MiniContainer ctx = new MiniContainer();
ctx.register(OrderService.class, OrderService.class);
ctx.register(Repo.class, MySqlRepo.class);
System.out.println(ctx.get(OrderService.class).load());
System.out.println("same object: " + (ctx.get(OrderService.class) == ctx.get(OrderService.class)));`,
    rt: "A tiny IoC container",
    after: F(
      ["**BeanFactory vs ApplicationContext?** BeanFactory basic aur lazy; ApplicationContext uske upar events, AOP, i18n, aur singletons startup pe.", "**BeanFactory vs ApplicationContext?** BeanFactory is basic and lazy; ApplicationContext adds events, AOP, i18n and creates singletons at startup."],
      ["**Circular dependency (A ↔ B)?** Constructor injection mein startup fail. Design theek karo: teesri class nikaalo. `@Lazy` sirf patch hai.", "**A circular dependency (A ↔ B)?** With constructor injection startup fails. Fix the design: extract a third class. `@Lazy` is only a patch."],
    ),
    say: L("'IoC principle hai: object creation aur lifecycle ka control Spring container ke paas. DI usko implement karne ka tareeka hai: container constructor se dependencies pass karta hai. Fayda: loose coupling aur test mein mock dena aasan.'", "'IoC is the principle: the Spring container controls object creation and lifecycle. DI is how it is implemented: the container passes the dependencies through the constructor. The benefit is loose coupling, and it is easy to pass mocks in tests.'") }),

  Q("6.4", {
    r: ["Types of DI", "Constructor (prefer: final, testable), setter (optional), field (avoid)"],
    a: L("**Constructor injection use karo.** Object hamesha poora banta hai, fields `final` rehti hain, aur test mein bina Spring ke `new` kar sakte ho.", "**Use constructor injection.** The object is always complete, fields stay `final`, and in a test you can call `new` without Spring."),
    table: [
      ["Type", "Good", "Problem"],
      ["Constructor", "final, required dependencies, easy tests, finds cycles at startup", "Long constructor = the class does too much (a useful warning)"],
      ["Setter", "Optional dependency, can change", "Object can exist without it: NullPointerException"],
      ["Field (@Autowired)", "Short", "No final, hidden dependencies, tests need reflection"],
    ],
    code: j`@Service
@RequiredArgsConstructor                         // Lombok writes the constructor
public class OrderService {
    private final OrderRepository repo;          // required
    private final PaymentClient payment;
}

@Service
public class ReportService {
    private MailSender mail;
    @Autowired(required = false)                 // setter: optional dependency
    public void setMail(MailSender mail) { this.mail = mail; }
}

// Unit test without Spring: only possible with a constructor
OrderService s = new OrderService(mock(OrderRepository.class), mock(PaymentClient.class));`,
    ct: "Constructor, setter, and the test",
    after: F(["**Constructor pe `@Autowired` zaroori hai?** Ek hi constructor ho to nahi (Spring 4.3+).", "**Is `@Autowired` needed on the constructor?** Not if there is only one (Spring 4.3+)."]),
    say: L("'Teen types: constructor, setter, field. Main constructor injection prefer karta hoon: fields final, dependencies clear, test mein mock pass karna aasan aur circular dependency startup pe pakdi jaati hai. Setter sirf optional dependency ke liye.'", "'Three types: constructor, setter and field. I prefer constructor injection: fields are final, dependencies are clear, mocks are easy to pass in tests and circular dependencies are found at startup. Setter only for optional ones.'") }),

  Q("6.5", {
    r: ["@Primary vs @Qualifier", "Default choice vs an exact choice; two @Primary = startup error"],
    a: L("Do beans ek hi interface ke hon to Spring confuse: `NoUniqueBeanDefinitionException`. `@Primary` = **default wala**. `@Qualifier(\"name\")` = **mujhe yahi chahiye**, aur yeh `@Primary` se jeetta hai.",
      "If two beans implement one interface, Spring cannot decide: `NoUniqueBeanDefinitionException`. `@Primary` = **the default one**. `@Qualifier(\"name\")` = **I want exactly this**, and it beats `@Primary`."),
    code: j`public interface PaymentGateway { void pay(BigDecimal amount); }

@Component("razorpay") @Primary                         // default
class RazorpayGateway implements PaymentGateway { ... }

@Component("cashfree")
class CashfreeGateway implements PaymentGateway { ... }

@Service
class PayoutService {
    private final PaymentGateway gateway;
    PayoutService(@Qualifier("cashfree") PaymentGateway gateway) { this.gateway = gateway; }
}

@Service
class PaymentService {                                  // choose at runtime: inject all of them
    private final Map<String, PaymentGateway> gateways; // bean name -> bean
    PaymentService(Map<String, PaymentGateway> gateways) { this.gateways = gateways; }

    void pay(String type, BigDecimal amount) {
        PaymentGateway g = gateways.get(type);
        if (g == null) throw new IllegalArgumentException("Unknown gateway " + type);
        g.pay(amount);
    }
}`,
    ct: "@Primary, @Qualifier, and choosing at runtime",
    how: [
      L("Type se dhundo. Ek mila to wahi.", "Look up by type. One found: use it."),
      L("Kai mile: `@Qualifier` hai to wahi.", "Several found: `@Qualifier` decides, if present."),
      L("Nahi to `@Primary`, phir parameter ka **naam** bean ke naam se match karo.", "Otherwise `@Primary`, then match the parameter **name** with the bean name."),
      L("Tab bhi clear nahi: startup fail.", "Still unclear: startup fails."),
    ],
    after: F(["**Do `@Primary` hue to?** `NoUniqueBeanDefinitionException`: 'more than one primary bean found'. `@Qualifier` lagaya ho to problem nahi.", "**Two beans with `@Primary`?** `NoUniqueBeanDefinitionException`: 'more than one primary bean found'. No problem where a `@Qualifier` is used."],
      ["**Sab implementations chahiye?** `List<PaymentGateway>` inject karo; order `@Order` se.", "**Need all implementations?** Inject `List<PaymentGateway>`; the order comes from `@Order`."]),
    say: L("'Spring type se dhundta hai; kai beans hon to @Qualifier, phir @Primary, phir parameter name dekhta hai, warna NoUniqueBeanDefinitionException. Do @Primary bhi error hai. Runtime pe choose karna ho to Map of beans inject karke strategy pattern use karta hoon.'", "'Spring looks up by type; with several beans it checks @Qualifier, then @Primary, then the parameter name, otherwise NoUniqueBeanDefinitionException. Two @Primary beans are also an error. To choose at runtime I inject a Map of the beans and use the strategy pattern.'") }),

  Q("6.6", {
    r: ["Is a singleton bean thread-safe?", "Not automatically; keep it stateless, state goes in locals, DB or Atomic"],
    a: L("**Nahi, Spring thread safety nahi deta.** Ek hi object pe saare request threads chalte hain. Bean **stateless** ho (sirf final dependencies) to safe hai, kyunki local variables har thread ke apne stack pe hote hain.",
      "**No, Spring does not give thread safety.** All request threads use one object. If the bean is **stateless** (only final dependencies) it is safe, because local variables live on each thread's own stack."),
    run: j`import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

class BadService {                                   // a field shared by all requests
    private String user;
    String handle(String u, CountDownLatch aSet, CountDownLatch bSet) throws Exception {
        if (u.equals("B")) aSet.await();
        user = u;
        if (u.equals("A")) { aSet.countDown(); bSet.await(); } else bSet.countDown();
        return "Hello " + user;
    }
}
class GoodService {
    final AtomicLong total = new AtomicLong();              // shared on purpose, and atomic
    String handle(String u) { String user = u; total.incrementAndGet(); return "Hello " + user; }   // local variable
}
ExecutorService pool = Executors.newFixedThreadPool(2);
CountDownLatch aSet = new CountDownLatch(1), bSet = new CountDownLatch(1);
BadService bad = new BadService();
Future<String> a = pool.submit(() -> bad.handle("A", aSet, bSet));
Future<String> b = pool.submit(() -> bad.handle("B", aSet, bSet));
System.out.println("bad:  user A sees '" + a.get() + "'");
GoodService good = new GoodService();
System.out.println("good: user A sees '" + pool.submit(() -> good.handle("A")).get() + "', total " + good.total);
pool.shutdown();`,
    rt: "User A sees user B's name",
    table: [
      ["Shared data", "Use"],
      ["Data of one request", "Local variables, method parameters"],
      ["A counter", "AtomicLong, or a Micrometer counter"],
      ["A cache", "ConcurrentHashMap, Caffeine, Redis"],
      ["Business data (stock, balance)", "The database: atomic UPDATE or @Version"],
      ["Several pods", "The DB or Redis: a Java lock works in one JVM only"],
    ],
    after: F(["**Prototype scope se theek ho jaayega?** Zaroorat nahi, mehenga hai. Stateless banana sahi fix hai.", "**Would prototype scope fix it?** Not needed, and costly. Making the bean stateless is the right fix."]),
    say: L("'Singleton bean apne aap thread-safe nahi hota. Main services stateless rakhta hoon: sirf final dependencies, request ka data local variables mein. Shared state chahiye to Atomic ya ConcurrentHashMap, aur multiple instances ho to state DB ya Redis mein.'", "'A singleton bean is not automatically thread-safe. I keep services stateless: only final dependencies, request data in local variables. If shared state is needed, Atomic or ConcurrentHashMap, and with several instances the state goes to the DB or Redis.'") }),

  Q("6.7", {
    r: ["Bean scopes", "singleton (default), prototype, request, session, application, websocket"],
    a: L("Scope batata hai ek bean ke **kitne objects** banenge aur kitni der jiyenge. Default **singleton**: ek container mein ek.", "The scope says **how many objects** of a bean exist and how long they live. The default is **singleton**: one per container."),
    table: [
      ["Scope", "One object per", "Use"],
      ["singleton", "Container", "Services, repositories (almost everything)"],
      ["prototype", "Each request to the container", "Objects with state, such as a builder"],
      ["request", "HTTP request", "Correlation ID, current user"],
      ["session", "HTTP session", "Shopping cart (server-side web app)"],
      ["application", "ServletContext", "Rare"],
      ["websocket", "WebSocket session", "Chat connection"],
    ],
    code: j`@Component
@Scope(ConfigurableBeanFactory.SCOPE_PROTOTYPE)
public class ReportBuilder { }

@Component
@RequestScope                       // = @Scope("request", proxyMode = TARGET_CLASS)
public class RequestContext { private String correlationId; }`,
    ct: "Setting a scope",
    after: F(["**Prototype ka `@PreDestroy`?** Nahi chalta: Spring bana ke de deta hai, phir bhool jaata hai. Safai tumhari.", "**`@PreDestroy` of a prototype?** It is not called: Spring hands the object over and forgets it. Cleanup is your job."]),
    say: L("'Default singleton hai, ek per container. Prototype har baar naya, aur web scopes request, session, application. Services stateless hoti hain isliye singleton. Prototype ka destroy callback Spring call nahi karta.'", "'The default is singleton, one per container. Prototype gives a new one each time, and the web scopes are request, session and application. Services are stateless, so singleton fits. Spring does not call the destroy callback of a prototype.'") }),

  Q("6.8", {
    r: ["Prototype / session bean in a singleton", "Injected only once; use a scoped proxy or ObjectProvider"],
    a: L("Problem: singleton **ek hi baar** banta hai, to injection bhi ek hi baar. Prototype bean andar phas ke 'singleton' ban jaata hai. Fix: **proxy** ya **ObjectProvider**.",
      "The problem: a singleton is created **once**, so injection happens once. The prototype gets stuck inside and behaves like a singleton. The fix: a **proxy** or an **ObjectProvider**."),
    fig: D.scopedProxy,
    code: j`@Service
@RequiredArgsConstructor
public class ReportService {
    private final ObjectProvider<ReportBuilder> builders;   // prototype bean

    public Report create() {
        ReportBuilder b = builders.getObject();             // a fresh one on every call
        return b.build();
    }
}

// Session / request scope: a scoped proxy, the usual way
@Component
@SessionScope                                               // proxyMode = TARGET_CLASS is included
public class Cart { private final List<Item> items = new ArrayList<>(); }

// Third way: Spring overrides this method
@Component
public abstract class InvoiceService {
    @Lookup protected abstract ReportBuilder newBuilder();
}`,
    ct: "ObjectProvider, scoped proxy, @Lookup",
    after: F(
      ["**Session bean bina proxy ke?** Startup pe hi error: koi session active nahi hai.", "**A session bean without a proxy?** An error at startup: there is no active session."],
      ["**Prototype + scoped proxy?** Har **method call** pe naya object, jo aksar nahi chahiye. Isliye prototype ke liye `ObjectProvider`.", "**Prototype + scoped proxy?** A new object on every **method call**, usually not what you want. So use `ObjectProvider` for prototypes."],
    ),
    say: L("'Singleton mein injection ek baar hota hai, isliye prototype bhi ek hi reh jaata hai. Fresh instance ke liye ObjectProvider.getObject ya @Lookup. Request aur session scope ke liye scoped proxy, jo har call pe current request ya session ka object dhundta hai.'", "'Injection into a singleton happens once, so the prototype also stays the same. For a fresh instance I use ObjectProvider.getObject or @Lookup. For request and session scope a scoped proxy, which finds the object of the current request or session on every call.'") }),

  Q("6.9", {
    r: ["What is a bean?", "An object created, wired and managed by the Spring container"],
    a: L("Woh object jise **Spring container banata, jodta aur manage** karta hai. `new User()` se bana object bean nahi hai: Spring use jaanta hi nahi, isliye usme `@Autowired` ya `@Transactional` kaam nahi karega.",
      "An object that the **Spring container creates, connects and manages**. An object from `new User()` is not a bean: Spring does not know it, so `@Autowired` or `@Transactional` do not work in it."),
    code: j`@Service                                  // 1. your own class: annotation + component scan
public class OrderService { }

@Configuration
public class AppConfig {
    @Bean                                 // 2. a class you cannot annotate (from a library)
    public RestClient paymentClient(RestClient.Builder builder) {
        return builder.baseUrl("https://pay.example.com").build();
    }
}`,
    ct: "Two ways to define a bean",
    table: [
      ["Point", "@Component", "@Bean"],
      ["Written on", "Class", "Method in a @Configuration class"],
      ["Object created by", "Spring (reflection)", "Your code"],
      ["Default name", "Class name: orderService", "Method name: paymentClient"],
      ["Use", "Your classes", "Library classes, or special setup"],
    ],
    after: F(["**Entity ya DTO bean hai?** Nahi. Har row / request ka data alag hai; unhe JPA, Jackson ya tum banate ho.", "**Is an entity or DTO a bean?** No. Each row / request has its own data; JPA, Jackson or you create them."]),
    say: L("'Bean woh object hai jiska creation, dependency injection aur lifecycle Spring container manage karta hai. Apni classes ke liye @Component family, library classes ke liye @Bean method.'", "'A bean is an object whose creation, dependency injection and lifecycle are managed by the Spring container. For my own classes I use the @Component family, for library classes a @Bean method.'") }),

  Q("6.10", {
    r: ["Two beans, same name", "Scanning: ConflictingBeanDefinitionException; Boot forbids overriding"],
    a: L("Spring Boot mein **startup fail** hota hai. Do case hain: do classes same naam ki (alag packages), ya do `@Bean` methods same naam ke.", "In Spring Boot **startup fails**. There are two cases: two classes with the same name (in different packages), or two `@Bean` methods with the same name."),
    table: [
      ["Case", "Result", "Fix"],
      ["Two @Component classes, same simple name", "ConflictingBeanDefinitionException", "@Service(\"billingUserService\")"],
      ["Two @Bean, same name, different config classes", "BeanDefinitionOverrideException (Boot 2.1+)", "Rename one"],
      ["Same, in plain Spring", "The last one silently wins", "Rename one"],
    ],
    note: L("`spring.main.allow-bean-definition-overriding=true` error band kar deta hai, par **kaunsa bean jeeta yeh load order pe** depend karta hai. Production mein mat lagao.", "`spring.main.allow-bean-definition-overriding=true` removes the error, but **which bean wins depends on load order**. Do not use it in production."),
    after: F(["**Library ka bean replace karna ho?** Boot ke auto-config beans `@ConditionalOnMissingBean` se bante hain, to apna `@Bean` likhna kaafi hai.", "**Want to replace a library bean?** Boot's auto-config beans use `@ConditionalOnMissingBean`, so writing your own `@Bean` is enough."]),
    say: L("'Spring Boot mein app start nahi hoti: component scan mein ConflictingBeanDefinitionException, @Bean methods mein BeanDefinitionOverrideException. Fix unique naam dena hai, overriding flag on karna nahi. Same type par alag naam ho to woh @Primary / @Qualifier ka case hai.'", "'In Spring Boot the app does not start: ConflictingBeanDefinitionException for component scanning, BeanDefinitionOverrideException for @Bean methods. The fix is a unique name, not the overriding flag. Same type with different names is the @Primary / @Qualifier case.'") }),

  Q("6.11", {
    r: ["Singleton pattern vs Spring singleton", "One per class loader, by code vs one per container, by config"],
    a: L("**Pattern:** class khud ensure karti hai ki uska ek hi object bane (private constructor). **Spring:** class normal hai, container ek **bean definition ka ek object** rakhta hai. Tum chaho to `new` bhi kar sakte ho.",
      "**Pattern:** the class itself makes sure only one object exists (private constructor). **Spring:** the class is normal, the container keeps **one object per bean definition**. You can still call `new`."),
    table: [
      ["Point", "Singleton pattern", "Spring singleton"],
      ["One per", "Class loader", "Container, per bean name"],
      ["Who ensures it", "The class (private constructor)", "The container"],
      ["Testing", "Hard: global static state", "Easy: inject a mock"],
      ["Two objects of the class", "Not possible", "Yes: two @Bean methods"],
    ],
    after: F(["**Do ApplicationContext hon to?** Do objects: har container ka apna.", "**With two ApplicationContexts?** Two objects: one for each container."],
      ["**Thread-safe?** Dono mein state ho to tumhari zimmedari (**Q6.6**).", "**Thread-safe?** In both, shared state is your responsibility (**Q6.6**)."]),
    say: L("'Design pattern mein class khud ek instance per classloader ensure karti hai, private constructor se. Spring singleton ek instance per bean per container hai, class ko pata bhi nahi. Isliye Spring wala testable hai.'", "'In the design pattern the class itself ensures one instance per class loader with a private constructor. A Spring singleton is one instance per bean per container, and the class does not even know. That is why the Spring one is testable.'") }),

  Q("6.12", {
    r: ["Spring vs MVC vs Boot", "Core framework; its web module; auto-configuration on top"],
    a: L("Teeno muqable mein nahi, **ek ke upar ek** hain. Spring = engine, Spring MVC = us engine ka web hissa, Spring Boot = ready-to-drive gaadi.", "They do not compete, they are **layers**. Spring = the engine, Spring MVC = its web part, Spring Boot = the car that is ready to drive."),
    table: [
      ["", "Spring", "Spring MVC", "Spring Boot"],
      ["What", "Core framework", "Web module of Spring", "Tool to set up Spring quickly"],
      ["Gives", "IoC, DI, AOP, transactions", "DispatcherServlet, @Controller", "Auto-config, starters, embedded Tomcat, Actuator"],
      ["Without Boot", "You write the config", "You set up the DispatcherServlet and deploy a WAR", "-"],
    ],
    after: F(["**Boot app mein MVC kahan hai?** `spring-boot-starter-web` andar Spring MVC + Jackson + Tomcat laata hai.", "**Where is MVC in a Boot app?** `spring-boot-starter-web` brings Spring MVC + Jackson + Tomcat."]),
    say: L("'Spring core framework hai jo IoC, DI aur AOP deta hai. Spring MVC uska web module hai, DispatcherServlet pe based. Spring Boot in dono ke upar auto-configuration, starters aur embedded server deta hai taaki app jaldi production-ready bane.'", "'Spring is the core framework with IoC, DI and AOP. Spring MVC is its web module, based on the DispatcherServlet. Spring Boot adds auto-configuration, starters and an embedded server on top, so the app is production-ready quickly.'") }),
];
