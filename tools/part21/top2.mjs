// Part 21: Interview Q&A. Cards: most-asked questions: Spring, database. Q(id): topic.question, as in questions.json.
import * as D from "./diagrams.mjs";
import { L, Q, F, j } from "./lang.mjs";

export const cards = [
      Q("8.1", {
        a: L("Ek class banao jispe `@RestControllerAdvice` ho. Usme har exception type ke liye ek `@ExceptionHandler` method likho. Kisi bhi controller se exception nikle, Spring yahan bhejta hai aur client ko **same format ka JSON** milta hai.",
          "Create one class with `@RestControllerAdvice`. In it, write an `@ExceptionHandler` method for each type of exception. Whatever controller throws, Spring sends the exception here and the client gets **JSON in one consistent format**."),
        fig: D.exceptionFlow,
        code: j`public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String msg) { super(msg); }
}

@Slf4j
@RestControllerAdvice                                   // @ControllerAdvice + @ResponseBody
public class GlobalExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)  // 404: our own exception
    public ProblemDetail notFound(ResourceNotFoundException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)   // 400: @Valid failed
    public ProblemDetail invalid(MethodArgumentNotValidException ex) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Validation failed");
        Map<String, String> errors = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
          .forEach(e -> errors.put(e.getField(), e.getDefaultMessage()));
        pd.setProperty("errors", errors);
        return pd;
    }

    @ExceptionHandler(DataIntegrityViolationException.class)   // 409: unique key broken
    public ProblemDetail conflict(DataIntegrityViolationException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "Record already exists");
    }

    @ExceptionHandler(Exception.class)                  // 500: everything else
    public ProblemDetail other(Exception ex) {
        log.error("Unexpected error", ex);              // full detail only in the log
        return ProblemDetail.forStatusAndDetail(HttpStatus.INTERNAL_SERVER_ERROR, "Something went wrong");
    }
}

// The service only throws, the controller has no try-catch
Order o = repo.findById(id)
    .orElseThrow(() -> new ResourceNotFoundException("Order " + id + " not found"));`,
        ct: "GlobalExceptionHandler.java (Spring Boot 3)",
        after: [
          { t: "out", title: "Response: GET /orders/99", x: "HTTP/1.1 404 Not Found\nContent-Type: application/problem+json\n\n{\n  \"type\": \"about:blank\",\n  \"title\": \"Not Found\",\n  \"status\": 404,\n  \"detail\": \"Order 99 not found\",\n  \"instance\": \"/orders/99\"\n}" },
          ...F(
            ["**@ControllerAdvice vs @RestControllerAdvice?** Rest wale mein `@ResponseBody` included hai, return value JSON banti hai.", "**@ControllerAdvice vs @RestControllerAdvice?** The Rest one includes `@ResponseBody`, so the return value becomes JSON."],
            ["**Do handlers match karein to?** Sabse **specific** (closest) exception class wala chalta hai. Controller ke andar ka `@ExceptionHandler` global se pehle.", "**What if two handlers match?** The one with the most **specific** (closest) exception class runs. An `@ExceptionHandler` inside the controller goes before the global one."],
            ["**Security filter ka exception yahan aayega?** Nahi, filter DispatcherServlet se pehle chalta hai. Uske liye `AuthenticationEntryPoint` (401) aur `AccessDeniedHandler` (403).", "**Does an exception from a security filter come here?** No, filters run before the DispatcherServlet. Use `AuthenticationEntryPoint` (401) and `AccessDeniedHandler` (403)."],
            ["**ProblemDetail kya hai?** Spring 6 ka standard error format (RFC 9457). Apna `ErrorResponse` DTO bhi chalta hai.", "**What is ProblemDetail?** The standard error format in Spring 6 (RFC 9457). Your own `ErrorResponse` DTO also works."],
          ),
        ],
        bad: [
          L("Client ko stack trace ya SQL error bhejna: security problem.", "Sending a stack trace or an SQL error to the client: a security problem."),
          L("Har error pe 200 OK dena aur body mein 'error' likhna.", "Returning 200 OK for every error with 'error' in the body."),
        ],
        say: L("'Main @RestControllerAdvice class banata hoon jisme alag exceptions ke liye @ExceptionHandler methods hain: not found pe 404, validation pe 400 field errors ke saath, conflict pe 409, aur Exception.class ka fallback 500. Response ka format ek hi rehta hai, details log mein jaati hain, client ko nahi. Controllers mein try-catch nahi rehta.'",
          "'I create a @RestControllerAdvice class with @ExceptionHandler methods for different exceptions: 404 for not found, 400 with field errors for validation, 409 for conflicts, and a 500 fallback for Exception.class. The response format is always the same, and details go to the log, not to the client. Controllers have no try-catch.'") }),

      Q("11.1", {
        a: L("Spring Security **servlet filters ki chain** hai jo controller se pehle chalti hai. **Authentication** = tum kaun ho (fail: 401). **Authorization** = tum yeh kar sakte ho ya nahi (fail: 403). Office: ID card dikhana authentication, server room mein jaane ki permission authorization.",
          "Spring Security is a **chain of servlet filters** that runs before the controller. **Authentication** = who you are (failure: 401). **Authorization** = whether you may do this (failure: 403). In an office: showing your ID card is authentication, permission to enter the server room is authorization."),
        fig: D.filterChain,
        how: [
          L("Request `DelegatingFilterProxy` → `FilterChainProxy` se hoke matching `SecurityFilterChain` mein jaati hai.", "The request goes through `DelegatingFilterProxy` → `FilterChainProxy` to the matching `SecurityFilterChain`."),
          L("Authentication filter (jaise JWT filter) token ya username/password nikalta hai.", "An authentication filter (such as a JWT filter) reads the token or the username and password."),
          L("Login mein `AuthenticationManager` → `AuthenticationProvider` → `UserDetailsService` + `PasswordEncoder` verify karte hain.", "For a login, `AuthenticationManager` → `AuthenticationProvider` → `UserDetailsService` + `PasswordEncoder` verify the user."),
          L("Success pe `Authentication` object `SecurityContextHolder` mein rakha jaata hai (user + roles).", "On success the `Authentication` object is stored in `SecurityContextHolder` (user + roles)."),
          L("`AuthorizationFilter` URL rules check karta hai; `@PreAuthorize` method level pe check karta hai.", "`AuthorizationFilter` checks the URL rules; `@PreAuthorize` checks at the method level."),
          L("Pass hua to `DispatcherServlet` → controller. Request ke baad context clear.", "If it passes, the request goes to the `DispatcherServlet` → controller. After the request the context is cleared."),
        ],
        code: j`@Configuration
@EnableMethodSecurity                                    // turns on @PreAuthorize
public class SecurityConfig {

    @Bean
    SecurityFilterChain api(HttpSecurity http, JwtAuthFilter jwtFilter) throws Exception {
        return http
            .csrf(csrf -> csrf.disable())                // stateless API, no cookies
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(a -> a
                .requestMatchers("/auth/**").permitAll()
                .requestMatchers("/admin/**").hasRole("ADMIN")
                .anyRequest().authenticated())
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
            .build();
    }

    @Bean
    PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(); }
}

@Component
@RequiredArgsConstructor
public class JwtAuthFilter extends OncePerRequestFilter {
    private final JwtService jwt;

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String h = req.getHeader("Authorization");
        if (h != null && h.startsWith("Bearer ")) {
            // JwtService checks the signature and expiry, and returns empty for a bad token
            jwt.parse(h.substring(7)).ifPresent(user -> SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(user.name(), null, user.authorities())));
        }
        chain.doFilter(req, res);                        // no token: AuthorizationFilter rejects it later
    }
}

@PreAuthorize("hasRole('ADMIN') or #userId.toString() == authentication.name")
public UserDto getUser(Long userId) { ... }`,
        ct: "Spring Security 6: config + JWT filter + method security",
        table: [
          ["Point", "Authentication", "Authorization"],
          ["Question", "Who are you?", "Are you allowed?"],
          ["Order", "First", "Second"],
          ["Failure", "401 Unauthorized", "403 Forbidden"],
          ["Main classes", "AuthenticationManager, UserDetailsService", "AuthorizationFilter, @PreAuthorize"],
        ],
        after: F(
          ["**CSRF kab disable karein?** Jab auth `Authorization` header se ho. Browser cookie / session wali app mein disable mat karo.", "**When can you disable CSRF?** When authentication uses the `Authorization` header. Do not disable it in an app with browser cookies / sessions."],
          ["**hasRole vs hasAuthority?** `hasRole(\"ADMIN\")` andar `ROLE_ADMIN` check karta hai; `hasAuthority` exact string.", "**hasRole vs hasAuthority?** `hasRole(\"ADMIN\")` checks for `ROLE_ADMIN`; `hasAuthority` checks the exact string."],
          ["**JWT se logout kaise?** Access token chhota (10-15 min), refresh token revoke, zaroorat ho to Redis blacklist.", "**How do you log out with JWT?** A short access token (10 to 15 min), revoke the refresh token, and a Redis blacklist if needed."],
          ["**Password kaise store?** `BCryptPasswordEncoder` ka hash (salt included), kabhi plain ya reversible encryption nahi.", "**How do you store passwords?** As a `BCryptPasswordEncoder` hash (salt included), never plain or with reversible encryption."],
        ),
        bad: [
          L("401 aur 403 ulta bolna.", "Mixing up 401 and 403."),
          L("`WebSecurityConfigurerAdapter` bolna: Spring Security 6 mein hata diya gaya hai, ab `SecurityFilterChain` bean.", "Mentioning `WebSecurityConfigurerAdapter`: it was removed in Spring Security 6, now you define a `SecurityFilterChain` bean."),
        ],
        say: L("'Spring Security filters ki chain hai jo DispatcherServlet se pehle chalti hai. Authentication filter credentials ya JWT verify karke Authentication object SecurityContext mein rakhta hai. Phir AuthorizationFilter URL rules check karta hai aur @PreAuthorize method level pe. Authentication fail to 401, authorization fail to 403. Mere project mein stateless JWT filter tha jo UsernamePasswordAuthenticationFilter se pehle lagaya tha.'",
          "'Spring Security is a chain of filters that runs before the DispatcherServlet. An authentication filter verifies the credentials or JWT and puts an Authentication object in the SecurityContext. Then AuthorizationFilter checks URL rules, and @PreAuthorize checks at the method level. Failed authentication gives 401, failed authorization gives 403. In my project we had a stateless JWT filter placed before UsernamePasswordAuthenticationFilter.'") }),

      Q("6.1", {
        a: L("Bean ki zindagi container manage karta hai: **create → inject → init → use → destroy**. Do hooks jo real life mein kaam aate hain: `@PostConstruct` (sab dependencies milne ke baad setup) aur `@PreDestroy` (band hone se pehle cleanup).",
          "The container manages the life of a bean: **create → inject → init → use → destroy**. The two hooks you use in real life are `@PostConstruct` (setup after all dependencies are injected) and `@PreDestroy` (cleanup before shutdown)."),
        fig: D.beanLife,
        code: j`@Component
public class RateCache implements BeanNameAware, InitializingBean, DisposableBean {

    public RateCache(RateRepository repo) { System.out.println("1. constructor (dependencies injected)"); }

    @Override public void setBeanName(String name) { System.out.println("2. setBeanName: " + name); }

    @PostConstruct
    void load()                          { System.out.println("3. @PostConstruct: load the cache"); }

    @Override public void afterPropertiesSet() { System.out.println("4. afterPropertiesSet"); }

    @PreDestroy
    void close()                         { System.out.println("5. @PreDestroy: close connections"); }

    @Override public void destroy()      { System.out.println("6. DisposableBean.destroy"); }
}`,
        ct: "See every callback in the console",
        after: [
          { t: "out", x: "1. constructor (dependencies injected)\n2. setBeanName: rateCache\n3. @PostConstruct: load the cache\n4. afterPropertiesSet\n   ... application runs ...\n5. @PreDestroy: close connections\n6. DisposableBean.destroy" },
          ...F(
            ["**Constructor mein hi init kyun nahi?** Field / setter injection wali dependencies tab tak null hoti hain, aur proxy (`@Transactional`) bhi abhi nahi bana hota.", "**Why not do the init in the constructor?** Dependencies from field / setter injection are still null, and the proxy (`@Transactional`) does not exist yet."],
            ["**BeanPostProcessor kya karta hai?** Har bean ko init se pehle aur baad mein badal sakta hai. AOP proxy, `@Autowired` aur `@PostConstruct` isi se chalte hain.", "**What does a BeanPostProcessor do?** It can change every bean before and after init. AOP proxies, `@Autowired` and `@PostConstruct` are built on it."],
            ["**Prototype bean ka destroy?** Spring call **nahi** karta. Banane ke baad woh tumhari zimmedari hai.", "**Destroy for a prototype bean?** Spring does **not** call it. After creation the bean is your responsibility."],
            ["**Bean scopes?** singleton (default), prototype, aur web mein request, session, application.", "**Bean scopes?** singleton (default), prototype, and for the web request, session, application."],
            ["**Startup ke baad kaam chalana ho?** `ApplicationRunner` ya `ApplicationReadyEvent`: tab poora context ready hota hai.", "**Need to run work after startup?** `ApplicationRunner` or `ApplicationReadyEvent`: the whole context is ready by then."],
          ),
        ],
        bad: [L("`@PostConstruct` mein lamba kaam ya HTTP call: application ka startup ruk jaata hai.", "Long work or an HTTP call in `@PostConstruct`: it blocks the application startup.")],
        say: L("'Spring pehle constructor se bean banata hai, dependencies inject karta hai, Aware callbacks, phir BeanPostProcessor before, @PostConstruct, afterPropertiesSet, custom init method, phir BeanPostProcessor after, jahan AOP proxy banta hai. Ab bean ready hai. Shutdown pe @PreDestroy, destroy aur custom destroy method. Practical use: @PostConstruct mein cache warm karna aur @PreDestroy mein resources close karna.'",
          "'Spring creates the bean with its constructor, injects dependencies, calls the Aware callbacks, then BeanPostProcessor before, @PostConstruct, afterPropertiesSet, the custom init method, and BeanPostProcessor after, where AOP proxies are made. Now the bean is ready. On shutdown: @PreDestroy, destroy and the custom destroy method. In practice I use @PostConstruct to warm a cache and @PreDestroy to close resources.'") }),

      Q("8.2", {
        a: L("`DispatcherServlet` **front controller** hai: hotel ka receptionist. Har request uske paas aati hai, woh sahi controller dhundhta hai, call karwata hai aur jawab wapas bhejta hai.",
          "`DispatcherServlet` is the **front controller**: the receptionist of a hotel. Every request comes to it, it finds the right controller, has it called, and sends the answer back."),
        fig: D.requestLife,
        how: [
          L("**Tomcat** request leta hai aur ek worker thread deta hai (default max 200).", "**Tomcat** accepts the request and gives it a worker thread (200 at most by default)."),
          L("**Filters** chalte hain: logging, CORS, Spring Security.", "**Filters** run: logging, CORS, Spring Security."),
          L("**DispatcherServlet** `HandlerMapping` se poochta hai: `GET /orders/7` kis method ka hai?", "**DispatcherServlet** asks `HandlerMapping`: which method handles `GET /orders/7`?"),
          L("**Interceptors** ka `preHandle()` chalta hai.", "`preHandle()` of the **interceptors** runs."),
          L("**HandlerAdapter** arguments banata hai: `@PathVariable`, `@RequestParam`, `@RequestBody` (Jackson JSON ko object banata hai), `@Valid` check, phir method call.", "**HandlerAdapter** prepares the arguments: `@PathVariable`, `@RequestParam`, `@RequestBody` (Jackson turns JSON into an object), checks `@Valid`, then calls the method."),
          L("**Controller → Service → Repository → DB**, aur DTO return.", "**Controller → Service → Repository → DB**, and a DTO is returned."),
          L("**HttpMessageConverter** (Jackson) object ko JSON banata hai. Exception aaya to `@RestControllerAdvice`.", "**HttpMessageConverter** (Jackson) turns the object into JSON. If there is an exception, `@RestControllerAdvice` handles it."),
          L("`afterCompletion()`, response filters se hoke client tak, thread pool mein wapas.", "`afterCompletion()` runs, the response goes back through the filters to the client, and the thread returns to the pool."),
        ],
        code: j`@RestController
@RequestMapping("/orders")
@RequiredArgsConstructor
public class OrderController {
    private final OrderService service;

    @GetMapping("/{id}")                                      // found by HandlerMapping
    public OrderDto get(@PathVariable Long id) {              // argument made by HandlerAdapter
        return service.get(id);                               // written as JSON by Jackson
    }

    @PostMapping
    public ResponseEntity<OrderDto> create(@Valid @RequestBody CreateOrder req) {
        OrderDto dto = service.create(req);
        return ResponseEntity.created(URI.create("/orders/" + dto.id())).body(dto);   // 201
    }
}`,
        ct: "What each step sees in your controller",
        table: [
          ["Point", "Filter", "Interceptor"],
          ["Belongs to", "Servlet container", "Spring MVC"],
          ["Runs", "Before the DispatcherServlet", "Between the DispatcherServlet and the controller"],
          ["Knows the controller method", "No", "Yes (handler object)"],
          ["Used for", "Security, CORS, logging, compression", "Request timing, tenant checks, locale"],
        ],
        after: F(
          ["**@Controller vs @RestController?** `@RestController` = `@Controller` + `@ResponseBody`. `@Controller` view name return karta hai (HTML page).", "**@Controller vs @RestController?** `@RestController` = `@Controller` + `@ResponseBody`. A `@Controller` returns a view name (HTML page)."],
          ["**404 aur 405 kab?** URL match nahi hua to 404, URL mila par HTTP method galat to 405.", "**When do you get 404 and 405?** No matching URL: 404. The URL matches but the HTTP method is wrong: 405."],
          ["**DispatcherServlet register kaun karta hai?** Spring Boot auto-configuration (`DispatcherServletAutoConfiguration`), path `/` pe.", "**Who registers the DispatcherServlet?** Spring Boot auto-configuration (`DispatcherServletAutoConfiguration`), at the path `/`."],
        ),
        bad: [L("Filters ko DispatcherServlet ke **baad** bolna. Filter pehle, interceptor baad mein.", "Placing filters **after** the DispatcherServlet. Filters come first, interceptors later.")],
        say: L("'Request Tomcat pe aati hai, filters jaise Spring Security se guzarti hai, phir DispatcherServlet ke paas. Woh HandlerMapping se controller method dhundhta hai, HandlerAdapter arguments resolve karke method call karta hai. Controller service aur repository ko call karta hai aur DTO return karta hai, jise HttpMessageConverter yaani Jackson JSON banata hai. Exception aaye to ControllerAdvice response banata hai.'",
          "'The request reaches Tomcat, passes filters such as Spring Security, and gets to the DispatcherServlet. It finds the controller method through HandlerMapping, and HandlerAdapter resolves the arguments and calls it. The controller calls the service and repository and returns a DTO, which an HttpMessageConverter, Jackson, writes as JSON. If there is an exception, ControllerAdvice builds the response.'") }),

      Q("6.2", {
        a: L("Teeno class ko **Spring bean** banate hain. `@Component` generic hai; `@Service` aur `@Repository` usi ke special naam hain jo **layer** batate hain. Technical farak sirf `@Repository` mein hai: woh DB exceptions ko Spring ke `DataAccessException` mein **translate** karwata hai.",
          "All three make a class a **Spring bean**. `@Component` is the generic one; `@Service` and `@Repository` are special names for it that tell the **layer**. Only `@Repository` adds behaviour: DB exceptions are **translated** into Spring's `DataAccessException`."),
        fig: D.layers,
        table: [
          ["Annotation", "Layer", "Extra behaviour"],
          ["@Component", "Any (utility, mapper, scheduler)", "None"],
          ["@Service", "Business logic", "None, it shows intent"],
          ["@Repository", "Data access", "Exception translation"],
          ["@RestController", "Web", "@Controller + @ResponseBody, request mappings are detected"],
        ],
        code: j`@Component
public class CsvParser { ... }                                // helper: no special layer

@Service
@RequiredArgsConstructor
public class OrderService {                                   // business rules
    private final OrderRepository repo;
    @Transactional
    public Order place(CreateOrder req) { ... }
}

@Repository
public class ReportDao {                                      // SQL here
    private final JdbcTemplate jdbc;
    public ReportDao(JdbcTemplate jdbc) { this.jdbc = jdbc; }
}

// A JpaRepository interface does not need @Repository: Spring Data creates the bean
public interface OrderRepository extends JpaRepository<Order, Long> { }`,
        ct: "The right annotation in each layer",
        after: F(
          ["**@Service ki jagah @Component lagaya to?** Chalega. Par intent chhup jaata hai, aur AOP pointcuts jo `@Service` pe hain, match nahi honge.", "**What if you use @Component instead of @Service?** It works. But the intent is hidden, and AOP pointcuts that target `@Service` will not match."],
          ["**@Component vs @Bean?** `@Component` apni class pe, scanning se milta hai. `@Bean` method pe, `@Configuration` mein: library ki class ya jab banane ka logic chahiye.", "**@Component vs @Bean?** `@Component` goes on your own class and is found by scanning. `@Bean` goes on a method in a `@Configuration` class: for a library class, or when creation needs logic."],
          ["**Bean mil nahi raha?** Class main application ke package ke **bahar** hai: component scan wahan nahi jaata.", "**The bean is not found?** The class is **outside** the package of the main application: component scanning does not go there."],
        ),
        bad: [L("'Koi farak nahi hai' bol ke ruk jaana. **Exception translation** bolna zaroori hai.", "Stopping at 'there is no difference'. You must mention **exception translation**.")],
        say: L("'Teeno stereotype annotations hain aur component scan se bean bante hain. @Component generic hai, @Service business layer ke liye, @Repository data layer ke liye. Functional farak @Repository mein hai: persistence exceptions Spring ke unchecked DataAccessException mein translate hoti hain. Library class ke liye main @Bean use karta hoon.'",
          "'All three are stereotype annotations and become beans through component scanning. @Component is generic, @Service is for the business layer and @Repository for the data layer. The functional difference is in @Repository: persistence exceptions are translated to Spring's unchecked DataAccessException. For a library class I use @Bean.'") }),

      Q("9.1", {
        a: L("Spring tumhare bean ke aage ek **proxy** khada karta hai. Bahar se call proxy pe aati hai: woh transaction **begin** karta hai, asli method chalata hai, aur theek raha to **commit**, `RuntimeException` aaya to **rollback**.",
          "Spring puts a **proxy** in front of your bean. A call from outside reaches the proxy: it **begins** a transaction, runs the real method, and **commits** if all went well or **rolls back** on a `RuntimeException`."),
        fig: D.txProxy,
        how: [
          L("Startup pe BeanPostProcessor `@Transactional` dekhta hai aur proxy banata hai: Spring Boot mein default **CGLIB** (subclass), interface based **JDK proxy** bhi possible.", "At startup a BeanPostProcessor sees `@Transactional` and makes a proxy: **CGLIB** (a subclass) by default in Spring Boot, an interface-based **JDK proxy** is also possible."),
          L("Call aane pe `TransactionInterceptor` `PlatformTransactionManager` se transaction leta hai.", "On a call, `TransactionInterceptor` gets a transaction from the `PlatformTransactionManager`."),
          L("Connection `setAutoCommit(false)` hoke **ThreadLocal** mein bandhta hai, isliye saari repository calls wahi connection use karti hain.", "The connection gets `setAutoCommit(false)` and is bound to a **ThreadLocal**, so all repository calls use the same connection."),
          L("Method ke baad commit ya rollback, phir connection pool ko wapas.", "After the method it commits or rolls back, and the connection returns to the pool."),
        ],
        run: j`import java.lang.reflect.*;

interface PaymentService { void pay(int amount); void payAll(int... amounts); }

class PaymentServiceImpl implements PaymentService {
    public void pay(int amount) {
        if (amount < 0) throw new IllegalArgumentException("bad amount");
        System.out.println("    paid " + amount);
    }
    public void payAll(int... amounts) {
        for (int a : amounts) this.pay(a);       // self-invocation: does not pass the proxy
    }
}
static PaymentService transactional(PaymentService target) {
    return (PaymentService) Proxy.newProxyInstance(
        PaymentService.class.getClassLoader(), new Class<?>[]{PaymentService.class},
        (proxy, method, args) -> {
            System.out.println("  BEGIN " + method.getName());
            try {
                Object r = method.invoke(target, args);
                System.out.println("  COMMIT");
                return r;
            } catch (InvocationTargetException e) {
                System.out.println("  ROLLBACK: " + e.getCause().getMessage());
                throw e.getCause();
            }
        });
}
PaymentService service = transactional(new PaymentServiceImpl());
System.out.println("1) success");
service.pay(500);
System.out.println("2) RuntimeException");
try { service.pay(-1); } catch (IllegalArgumentException e) { }
System.out.println("3) self-invocation: only one BEGIN for two pay() calls");
service.payAll(10, 20);`,
        rt: "A mini @Transactional with a JDK proxy",
        code: j`// 1. Self-invocation: no new transaction, the annotation on audit() is ignored
public void process() { this.audit(); }
@Transactional(propagation = Propagation.REQUIRES_NEW)
public void audit() { ... }                 // fix: move audit() to another bean

// 2. A checked exception does NOT roll back by default
@Transactional(rollbackFor = Exception.class)
public void importFile() throws IOException { ... }

// 3. A swallowed exception: the proxy sees a normal return, so it commits
@Transactional
public void save() {
    try { repo.save(x); risky(); } catch (Exception e) { log.error("failed", e); }   // rethrow it
}`,
        ct: "Three cases where @Transactional does not do what you expect",
        after: F(
          ["**Propagation?** `REQUIRED` (default): chalu transaction mein judo, warna naya. `REQUIRES_NEW`: purana pause, naya alag transaction (audit log).", "**Propagation?** `REQUIRED` (default): join the current one, or start a new one. `REQUIRES_NEW`: pause the current one and run a separate transaction (audit log)."],
          ["**private method pe?** Kaam nahi karta: proxy use override nahi kar sakta.", "**On a private method?** It does not work: the proxy cannot override it."],
          ["**readOnly = true ka fayda?** Hibernate dirty checking skip karta hai, aur read replica pe route kar sakte ho.", "**What does readOnly = true give you?** Hibernate skips dirty checking, and you can route to a read replica."],
          ["**@Async ya naye thread mein?** Transaction ThreadLocal mein hai, doosre thread mein nahi jaata.", "**In @Async or a new thread?** The transaction is in a ThreadLocal, it does not move to another thread."],
        ),
        bad: [
          L("Transaction ke andar HTTP call: DB connection utni der pakda rehta hai aur pool khatam ho jaata hai.", "An HTTP call inside a transaction: the DB connection is held for that time, and the pool runs out."),
          L("'Har exception pe rollback hota hai' bolna. Default sirf `RuntimeException` aur `Error`.", "Saying 'every exception rolls back'. By default only `RuntimeException` and `Error` do."),
        ],
        say: L("'Spring AOP proxy se kaam karta hai. Proxy method se pehle transaction begin karta hai, connection ko thread se bind karta hai, phir commit ya RuntimeException pe rollback. Isliye self-invocation mein kaam nahi karta, kyunki this call proxy se nahi guzarti, aur private method pe bhi nahi. Checked exception ke liye rollbackFor lagana padta hai.'",
          "'It works through a Spring AOP proxy. The proxy begins a transaction before the method, binds the connection to the thread, then commits, or rolls back on a RuntimeException. That is why it does not work for self-invocation, because a this call does not pass the proxy, nor on private methods. For checked exceptions you need rollbackFor.'") }),
      Q("12.1", {
        a: L("Join do tables ki rows ko ek condition pe jodta hai. Asli sawaal: **jin rows ka match nahi hai, unka kya karna hai?** Usi se join decide hota hai.",
          "A join combines rows of two tables on a condition. The real question is: **what should happen to rows without a match?** That decides the join."),
        fig: D.joins,
        table: [
          ["Join", "Returns", "Use it for"],
          ["INNER JOIN", "Only matching rows", "Orders with their customer"],
          ["LEFT JOIN", "All left rows, NULL where no match", "All customers, even without orders"],
          ["RIGHT JOIN", "All right rows", "Rare: swap the tables and use LEFT"],
          ["FULL OUTER JOIN", "Everything from both", "Reconciling two systems (not in MySQL)"],
          ["CROSS JOIN", "Every combination (m x n)", "Size x colour variants, calendars"],
          ["SELF JOIN", "A table with itself", "Employee and manager"],
        ],
        code: j`-- customers: 1 Asha, 2 Ravi, 3 Neha
-- orders:    (id, customer_id, amount) = (10, 1, 500), (11, 1, 300), (12, 2, 900)

-- INNER: customers who have orders
SELECT c.name, o.amount
FROM customers c
JOIN orders o ON o.customer_id = c.id;

-- LEFT: every customer, with the total (0 when there is no order)
SELECT c.name, COALESCE(SUM(o.amount), 0) AS total
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;

-- Customers with NO order (interview favourite)
SELECT c.name
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.id IS NULL;

-- SELF: employee with the manager's name
SELECT e.name, m.name AS manager
FROM employees e
LEFT JOIN employees m ON m.id = e.manager_id;`,
        ct: "The 4 queries you are asked to write",
        after: [
          { t: "out", x: "INNER            LEFT + SUM        No orders\nname | amount    name | total      name\nAsha | 500       Asha | 800        Neha\nAsha | 300       Ravi | 900\nRavi | 900       Neha | 0" },
          ...F(
            ["**LEFT JOIN mein condition ON ya WHERE mein?** Right table ka filter `WHERE` mein daala to NULL rows hat jaati hain aur woh **INNER JOIN ban jaata hai**. Use `ON` mein daalo.", "**In a LEFT JOIN, does the condition go in ON or WHERE?** A filter on the right table in `WHERE` removes the NULL rows and turns it into an **INNER JOIN**. Put it in `ON`."],
            ["**WHERE vs HAVING?** `WHERE` rows ko group se pehle filter karta hai, `HAVING` groups ko baad mein.", "**WHERE vs HAVING?** `WHERE` filters rows before grouping, `HAVING` filters groups after it."],
            ["**UNION vs JOIN?** JOIN columns jodta hai (side by side), UNION rows jodta hai (neeche). `UNION` duplicates hatata hai, `UNION ALL` nahi.", "**UNION vs JOIN?** JOIN adds columns (side by side), UNION adds rows (below). `UNION` removes duplicates, `UNION ALL` does not."],
            ["**Join slow hai to?** Join columns pe index. Primary key pe hota hai, foreign key pe kai databases (jaise PostgreSQL) khud nahi banate.", "**What if a join is slow?** Index the join columns. The primary key has one; many databases (such as PostgreSQL) do not create one for a foreign key."],
          ),
        ],
        bad: [L("One-to-many join ke baad `SUM` / `COUNT` karna aur duplicate rows bhool jaana: total galat aata hai.", "Using `SUM` / `COUNT` after a one-to-many join and forgetting the repeated rows: the total is wrong.")],
        say: L("'INNER sirf matching rows, LEFT left table ki sab rows aur match na ho to NULL, RIGHT uska ulta, FULL dono taraf ki sab, CROSS har combination, aur SELF same table se. Main zyada INNER aur LEFT use karta hoon. Jaise bina order wale customers: LEFT JOIN with WHERE order id IS NULL. LEFT JOIN mein right table ka filter ON mein rakhta hoon.'",
          "'INNER returns only matching rows; LEFT returns all rows of the left table with NULL where there is no match; RIGHT is the opposite; FULL returns all rows of both; CROSS every combination; and SELF joins a table with itself. I mostly use INNER and LEFT. For example, customers without orders: a LEFT JOIN with WHERE order id IS NULL. In a LEFT JOIN I keep the filter on the right table in ON.'") }),

      Q("12.2", {
        a: L("Andaza nahi, **measure**. Pehle pata karo kaunsi query slow hai, `EXPLAIN ANALYZE` se dekho **database kya kar raha hai**, phir ek change karo aur dobara naapo. Bina index ke query = kitaab mein ek shabd dhundhne ke liye har page padhna.",
          "Do not guess, **measure**. First find which query is slow, use `EXPLAIN ANALYZE` to see **what the database is doing**, then make one change and measure again. A query without an index = reading every page of a book to find one word."),
        fig: D.slowSql,
        how: [
          L("**Dhundho:** `pg_stat_statements` (PostgreSQL), slow query log (MySQL), ya APM trace.", "**Find it:** `pg_stat_statements` (PostgreSQL), the slow query log (MySQL), or an APM trace."),
          L("**Plan dekho:** `EXPLAIN (ANALYZE, BUFFERS)`. Badi table pe `Seq Scan`, estimated aur actual rows mein bada farak, disk pe `Sort`: yeh red flags hain.", "**Look at the plan:** `EXPLAIN (ANALYZE, BUFFERS)`. Red flags: `Seq Scan` on a big table, a large gap between estimated and actual rows, a `Sort` on disk."),
          L("**Index:** `WHERE`, `JOIN`, `ORDER BY` ke columns pe. Composite mein **equality column pehle, phir range / sort**.", "**Index:** the columns in `WHERE`, `JOIN` and `ORDER BY`. In a composite index put the **equality column first, then range / sort**."),
          L("**Query sudharo:** `SELECT *` hatao, column pe function mat lagao, OFFSET ki jagah keyset pagination.", "**Rewrite the query:** drop `SELECT *`, do not wrap a column in a function, use keyset pagination instead of OFFSET."),
          L("**Phir bhi slow:** statistics update (`ANALYZE`), partitioning, summary table / materialized view, cache, read replica.", "**Still slow:** refresh statistics (`ANALYZE`), partitioning, a summary table / materialized view, a cache, a read replica."),
        ],
        code: j`-- BEFORE: function on the column + SELECT * + a big OFFSET
SELECT * FROM orders
WHERE DATE(created_at) = '2026-01-15' AND status = 'PAID'
ORDER BY created_at DESC LIMIT 20 OFFSET 100000;

-- AFTER 1: a range, so the index can be used
SELECT id, amount, created_at FROM orders
WHERE status = 'PAID'
  AND created_at >= '2026-01-15' AND created_at < '2026-01-16'
ORDER BY created_at DESC, id DESC LIMIT 20;

-- AFTER 2: composite index: equality first, then range / sort
CREATE INDEX CONCURRENTLY idx_orders_status_created      -- CONCURRENTLY: does not block writes
    ON orders (status, created_at DESC, id DESC);

-- AFTER 3: keyset pagination: continue after the last row of the previous page
SELECT id, amount, created_at FROM orders
WHERE status = 'PAID' AND (created_at, id) < ('2026-01-15 10:30:00', 98431)
ORDER BY created_at DESC, id DESC LIMIT 20;`,
        ct: "PostgreSQL: before and after",
        after: [
          { t: "out", title: "EXPLAIN ANALYZE (example, shortened)", x: "BEFORE\n Seq Scan on orders  (actual time=0.05..4180.2 rows=100020)\n   Filter: (date(created_at) = '2026-01-15' AND status = 'PAID')\n   Rows Removed by Filter: 9871020\n Execution Time: 4312.6 ms\n\nAFTER\n Index Scan using idx_orders_status_created on orders  (actual time=0.03..0.09 rows=20)\n   Index Cond: (status = 'PAID' AND ROW(created_at, id) < ROW(...))\n Execution Time: 0.14 ms" },
          ...F(
            ["**Index hai phir bhi use nahi ho raha?** Column pe function, `LIKE '%abc'`, type mismatch, ya query table ka bada hissa return karti hai (tab Seq Scan hi sasta hai).", "**The index exists but is not used?** A function on the column, `LIKE '%abc'`, a type mismatch, or the query returns a large part of the table (then a Seq Scan is cheaper)."],
            ["**Zyada index ka nuksaan?** Har INSERT / UPDATE slow, aur disk zyada. Unused index hatao.", "**What is the cost of too many indexes?** Every INSERT / UPDATE is slower, and they use disk. Remove unused ones."],
            ["**(a, b) index `WHERE b = ?` mein kaam aayega?** Normally nahi: leftmost column chahiye.", "**Does an index on (a, b) help `WHERE b = ?`?** Normally no: the leftmost column is needed."],
            ["**Covering index?** Saare columns index mein hi hon, to table padhni hi nahi padti (Index Only Scan).", "**A covering index?** All needed columns are in the index, so the table need not be read (Index Only Scan)."],
          ),
        ],
        bad: [
          L("Seedha 'index laga dunga' bolna. Pehle **EXPLAIN** bolo.", "Answering 'I will add an index' straight away. Say **EXPLAIN** first."),
          L("Laptop pe 100 rows se test karna. Production jitna data chahiye.", "Testing with 100 rows on a laptop. You need as much data as production."),
        ],
        say: L("'Pehle slow query log ya pg_stat_statements se query dhundhta hoon, phir EXPLAIN ANALYZE se plan dekhta hoon: sequential scan, galat row estimate ya sort. Phir WHERE, JOIN, ORDER BY ke hisaab se composite index, equality column pehle. SELECT star aur column pe functions hatata hoon, OFFSET ki jagah keyset pagination. Phir dobara measure. Tab bhi kam pade to partitioning, summary table ya cache.'",
          "'First I find the query with the slow query log or pg_stat_statements, then look at the plan with EXPLAIN ANALYZE: a sequential scan, wrong row estimates or a sort. Then I add a composite index for WHERE, JOIN and ORDER BY, with the equality column first. I remove SELECT star and functions on columns, and use keyset pagination instead of OFFSET. Then I measure again. If that is not enough: partitioning, a summary table or a cache.'") }),

      Q("9.2", {
        a: L("100 orders laane ki **1 query**, phir har order ke items ke liye **1-1 query**: total 101. Dukaan se 100 cheezein laane ke liye 100 chakkar lagana. Reason: association lazy load ho rahi hai loop ke andar.",
          "**1 query** loads 100 orders, then **1 query each** for the items of every order: 101 in total. Like making 100 trips to the shop for 100 things. The reason: an association is loaded lazily inside a loop."),
        fig: D.nPlusOne,
        table: [
          ["Fix", "How", "Best for"],
          ["JOIN FETCH", "Written in JPQL, one query", "You write the query anyway, need filters"],
          ["@EntityGraph", "Annotation on a repository method, one query", "Derived methods such as findByStatus"],
          ["Batch fetching", "default_batch_fetch_size: IN (?, ?, ...)", "Pagination, several collections"],
          ["DTO projection", "Select only the needed columns", "Read-only lists and reports"],
        ],
        run: j`class Db {                                        // counts the queries like Hibernate statistics
    int queries = 0;
    Map<Integer, List<String>> items = new TreeMap<>();
    Db() { for (int i = 1; i <= 100; i++) items.put(i, List.of("item-" + i)); }
    List<Integer> orders()                { queries++; return new ArrayList<>(items.keySet()); }
    List<String> itemsOf(int order)       { queries++; return items.get(order); }
    Map<Integer, List<String>> joined()   { queries++; return items; }
    Map<Integer, List<String>> itemsIn(List<Integer> ids) {
        queries++;
        Map<Integer, List<String>> r = new TreeMap<>();
        for (int id : ids) r.put(id, items.get(id));
        return r;
    }
}
Db lazy = new Db();
for (int id : lazy.orders()) lazy.itemsOf(id);          // order.getItems() in a loop
System.out.println("Lazy loop:        " + lazy.queries + " queries");

Db fetch = new Db();
fetch.joined();                                         // JOIN FETCH or @EntityGraph
System.out.println("JOIN FETCH:       " + fetch.queries + " query");

Db batch = new Db();
List<Integer> ids = batch.orders();
for (int i = 0; i < ids.size(); i += 50) batch.itemsIn(ids.subList(i, Math.min(i + 50, ids.size())));
System.out.println("Batch size 50:    " + batch.queries + " queries");`,
        rt: "Count the queries: 101 vs 1 vs 3",
        code: j`// Problem: LAZY items are loaded inside the loop
List<Order> orders = orderRepo.findByStatus(PAID);          // 1 query
orders.forEach(o -> total(o.getItems()));                   // + 1 query per order

// Fix 1: fetch join
@Query("select distinct o from Order o join fetch o.items where o.status = :s")
List<Order> findWithItems(@Param("s") Status s);

// Fix 2: entity graph, no JPQL needed (uses a LEFT JOIN)
@EntityGraph(attributePaths = {"items", "customer"})
List<Order> findByStatus(Status s);

// Fix 3: batch fetching, in application.properties
// spring.jpa.properties.hibernate.default_batch_fetch_size=50

// Fix 4: DTO projection
@Query("select new com.shop.OrderRow(o.id, c.name, o.amount) from Order o join o.customer c")
List<OrderRow> findRows();`,
        ct: "The problem and 4 fixes (Spring Data JPA)",
        after: F(
          ["**Kaise pakdoge?** SQL log (`org.hibernate.SQL=debug`), `hibernate.generate_statistics=true`, ya APM mein ek request pe same query kai baar.", "**How do you detect it?** The SQL log (`org.hibernate.SQL=debug`), `hibernate.generate_statistics=true`, or the same query many times in one request in the APM."],
          ["**EAGER kar dein to?** Fix nahi hai. JPQL query ke saath EAGER bhi N+1 deta hai, aur data hamesha load hota hai. LAZY rakho, zaroorat pe fetch karo.", "**What about making it EAGER?** That is not a fix. With a JPQL query EAGER also gives N+1, and the data is always loaded. Keep LAZY and fetch when needed."],
          ["**Fetch join + pagination?** Collection ke saath Hibernate saari rows **memory mein** laake page karta hai. Pehle IDs ka page lao, phir unka fetch join; ya batch fetching.", "**Fetch join + pagination?** With a collection, Hibernate loads all rows and pages them **in memory**. First load a page of IDs, then fetch join those; or use batch fetching."],
          ["**Do Lists ek saath fetch join?** `MultipleBagFetchException`. Ek fetch join, doosra batch se.", "**Fetch join of two Lists together?** `MultipleBagFetchException`. Fetch one with a join and the other with batching."],
        ),
        bad: [L("Sirf 'FetchType.EAGER kar dunga' bolna: yeh galat jawab hai.", "Answering only 'I will use FetchType.EAGER': that is the wrong answer.")],
        say: L("'N+1 mein list ke liye ek query aur har element ke child ke liye ek-ek query jaati hai. Main SQL log ya Hibernate statistics se pakadta hoon. Fix: custom JPQL ho to JOIN FETCH, derived method ho to @EntityGraph, pagination ho to batch fetch size, aur read-only list ke liye DTO projection. Associations LAZY hi rakhta hoon.'",
          "'With N+1 there is one query for the list and one more for the children of each element. I detect it with the SQL log or Hibernate statistics. The fix: JOIN FETCH for custom JPQL, @EntityGraph for a derived method, a batch fetch size with pagination, and a DTO projection for read-only lists. I keep associations LAZY.'") }),
];
