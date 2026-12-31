// Part 21: Interview Q&A. Cards: REST APIs & Spring MVC. Q(id): topic.question, as in questions.json.
import * as D from "./diagrams.mjs";
import { L, Q, F, j } from "./lang.mjs";

export const cards = [
  Q("8.3", {
    r: ["API versioning", "URI /v1 (most common), header, param, media type; version only for breaking changes"],
    a: L("Purane mobile apps toote bina API badalna. **Sirf breaking change** pe naya version: field hatana ya type badalna. Naya optional field add karna breaking nahi hai.",
      "Changing the API without breaking old mobile apps. A new version **only for a breaking change**: removing a field or changing a type. Adding an optional field is not breaking."),
    table: [
      ["Way", "Example", "Good / bad"],
      ["URI", "/api/v1/users", "Clear, easy to test and cache. Most used"],
      ["Request parameter", "/users?version=2", "Easy, but easy to forget"],
      ["Header", "X-API-Version: 2", "Clean URL, harder to test in a browser"],
      ["Media type", "Accept: application/vnd.shop.v2+json", "Very RESTful, complex"],
    ],
    code: j`@RestController @RequestMapping("/api/v1/users")
class UserControllerV1 { @GetMapping("/{id}") UserV1 get(@PathVariable Long id) { ... } }

@RestController @RequestMapping("/api/v2/users")
class UserControllerV2 { @GetMapping("/{id}") UserV2 get(@PathVariable Long id) { ... } }   // same service, new DTO

@GetMapping(value = "/users/{id}", headers = "X-API-Version=2")                 // header
@GetMapping(value = "/users/{id}", params = "version=2")                        // parameter
@GetMapping(value = "/users/{id}", produces = "application/vnd.shop.v2+json")   // media type`,
    ct: "All four in Spring",
    after: F(["**Purana version kab band?** `Deprecation` / `Sunset` header, clients ko date batao, usage metric 0 ho tab hatao.", "**When do you remove the old version?** Send the `Deprecation` / `Sunset` header, tell clients a date, remove it when the usage metric is 0."],
      ["**Service layer bhi do?** Nahi, sirf controller + DTO. Business logic ek.", "**Two service layers too?** No, only the controller + DTO. One business logic."],
      ["**Spring mein built-in?** Spring Framework 7 / Boot 4 mein `version` attribute mapping annotations mein aa gaya hai.", "**Built into Spring?** Spring Framework 7 / Boot 4 added a `version` attribute to the mapping annotations."]),
    say: L("'URI versioning use karta hoon, /api/v1, kyunki clear hai aur gateway pe routing aasan. Naya version sirf breaking change pe, v1 aur v2 ke alag DTO par same service. Purane ko deprecation notice aur usage metrics dekh ke hatata hoon.'", "'I use URI versioning, /api/v1, because it is clear and easy to route at the gateway. A new version only for breaking changes, with different DTOs but the same service. I remove the old one after a deprecation notice and when metrics show no use.'") }),

  Q("8.4", {
    r: ["Validation", "Bean Validation on the DTO + @Valid + handler for MethodArgumentNotValidException = 400"],
    a: L("DTO fields pe rules likho, controller mein `@Valid`. Galat data service tak **pahunchta hi nahi**, client ko 400 aur har field ka message milta hai.", "Write rules on the DTO fields and put `@Valid` in the controller. Bad data **never reaches** the service, and the client gets a 400 with a message per field."),
    code: j`// needs spring-boot-starter-validation
public record CreateUser(
    @NotBlank(message = "Name is required") String name,
    @NotBlank @Email String email,
    @Min(18) int age,
    @Valid @NotNull AddressDto address) { }          // @Valid again: check the nested object

@PostMapping("/users")
UserDto create(@Valid @RequestBody CreateUser body) { return service.create(body); }

@RestControllerAdvice
class Errors {
    @ExceptionHandler(MethodArgumentNotValidException.class)
    ProblemDetail invalid(MethodArgumentNotValidException ex) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Validation failed");
        pd.setProperty("errors", ex.getBindingResult().getFieldErrors().stream()
            .collect(Collectors.toMap(FieldError::getField, e -> String.valueOf(e.getDefaultMessage()), (a, b) -> a)));
        return pd;
    }
}
// {"status":400,"detail":"Validation failed","errors":{"email":"must be a well-formed email address"}}

@Constraint(validatedBy = PanValidator.class)        // your own rule
@Target(FIELD) @Retention(RUNTIME)
public @interface Pan {
    String message() default "Invalid PAN";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}
class PanValidator implements ConstraintValidator<Pan, String> {
    public boolean isValid(String v, ConstraintValidatorContext c) { return v == null || v.matches("[A-Z]{5}[0-9]{4}[A-Z]"); }
}`,
    ct: "DTO, controller, error response, custom rule",
    table: [
      ["Annotation", "null", "\"\"", "\"  \""],
      ["@NotNull", "Fails", "OK", "OK"],
      ["@NotEmpty", "Fails", "Fails", "OK"],
      ["@NotBlank", "Fails", "Fails", "Fails"],
    ],
    after: F(["**`@Valid` vs `@Validated`?** `@Validated` Spring ka hai aur **groups** support karta hai (create vs update).", "**`@Valid` vs `@Validated`?** `@Validated` is from Spring and supports **groups** (create vs update)."],
      ["**'Email already exists' yahan?** Nahi, woh business rule hai: service + unique constraint, 409.", "**'Email already exists' here?** No, that is a business rule: service + unique constraint, 409."]),
    say: L("'Request DTO pe Bean Validation annotations aur controller mein @Valid. Fail hone pe MethodArgumentNotValidException aata hai, jise @RestControllerAdvice field-wise messages ke saath 400 mein badalta hai. Special rules ke liye custom ConstraintValidator.'", "'Bean Validation annotations on the request DTO and @Valid in the controller. On failure a MethodArgumentNotValidException is thrown, which @RestControllerAdvice turns into a 400 with messages per field. For special rules I write a custom ConstraintValidator.'") }),

  Q("8.5", {
    r: ["PUT vs PATCH", "Replace the whole resource (idempotent) vs change some fields"],
    a: L("**PUT** = poora form dobara bharo. **PATCH** = sirf ek field sudharo. PUT mein jo field nahi bheja woh `null` / default ho jaata hai.", "**PUT** = fill in the whole form again. **PATCH** = correct one field. With PUT, a field you do not send becomes `null` / default."),
    table: [
      ["Point", "PUT", "PATCH"],
      ["Body", "The complete resource", "Only the changes"],
      ["Missing field", "Cleared", "Unchanged"],
      ["Idempotent", "Yes", "Not guaranteed (add 10 to the balance is not)"],
      ["Resource does not exist", "May create it (201)", "Usually 404"],
    ],
    code: j`@PutMapping("/users/{id}")
UserDto replace(@PathVariable Long id, @Valid @RequestBody UserRequest full) { return service.replace(id, full); }

public record UserPatch(@Size(min = 1) String name, @Email String email) { }     // null = not sent

@PatchMapping("/users/{id}")
UserDto update(@PathVariable Long id, @Valid @RequestBody UserPatch p) { return service.patch(id, p); }

@Transactional
public UserDto patch(Long id, UserPatch p) {
    User u = repo.findById(id).orElseThrow(() -> new NotFoundException("User " + id));
    if (p.name() != null)  u.setName(p.name());
    if (p.email() != null) u.setEmail(p.email());
    return UserDto.from(u);                          // dirty checking saves it
}`,
    ct: "Both endpoints",
    after: F(["**PATCH mein field ko null karna ho to?** Upar wale code se nahi pata chalta 'nahi bheja' ya 'null bheja'. `JsonNullable`, `Map<String, Object>` ya JSON Merge Patch use karo.", "**How do you set a field to null with PATCH?** The code above cannot tell 'not sent' from 'sent null'. Use `JsonNullable`, a `Map<String, Object>` or JSON Merge Patch."]),
    say: L("'PUT poora resource replace karta hai aur idempotent hai. PATCH partial update hai, sirf bheje gaye fields badalta hai, aur idempotent hona zaroori nahi. Profile ka ek field badalna ho to PATCH.'", "'PUT replaces the whole resource and is idempotent. PATCH is a partial update that changes only the fields sent, and need not be idempotent. To change one field of a profile I use PATCH.'") }),

  Q("8.6", {
    r: ["@Controller vs @RestController", "View name (HTML) vs @Controller + @ResponseBody (JSON)"],
    a: L("`@RestController` = `@Controller` + `@ResponseBody`. `@Controller` ka return `String` **view ka naam** hai (HTML page), `@RestController` ka return seedha **body** (JSON).", "`@RestController` = `@Controller` + `@ResponseBody`. A `String` returned from `@Controller` is a **view name** (an HTML page), from `@RestController` it is the **body** itself."),
    code: j`@Controller
class PageController {
    @GetMapping("/home")
    String home(Model model) { model.addAttribute("name", "Asha"); return "home"; }   // templates/home.html

    @GetMapping("/api/ping") @ResponseBody
    String ping() { return "pong"; }                                                  // body
}

@RestController
class UserController {
    @GetMapping("/api/users/{id}")
    UserDto get(@PathVariable Long id) { return service.get(id); }    // Jackson writes the JSON
}`,
    ct: "Page vs data",
    after: F(["**JSON kaun banata hai?** `HttpMessageConverter` (Jackson), `Accept` header dekh ke.", "**Who creates the JSON?** An `HttpMessageConverter` (Jackson), according to the `Accept` header."]),
    say: L("'@Controller server-side HTML views ke liye, ViewResolver view name ko template se jodta hai. @RestController har method pe @ResponseBody lagata hai, to object message converter se JSON ban ke jaata hai.'", "'@Controller is for server-side HTML views; the ViewResolver maps the view name to a template. @RestController adds @ResponseBody to every method, so the object goes out as JSON through a message converter.'") }),

  Q("8.7", {
    r: ["HTML from @RestController", "Yes: String body with produces = text/html, or ModelAndView"],
    a: L("**Haan.** HTML ka `String` do aur `produces = \"text/html\"` batao, ya `ModelAndView` return karo: woh `@ResponseBody` ke bawajood view resolve karta hai.", "**Yes.** Return the HTML as a `String` with `produces = \"text/html\"`, or return a `ModelAndView`, which resolves a view even with `@ResponseBody`."),
    code: j`@RestController
class ReceiptController {
    @GetMapping(value = "/receipt", produces = MediaType.TEXT_HTML_VALUE)
    String receipt() { return "<h1>Paid</h1>"; }

    @GetMapping("/invoice")
    ModelAndView invoice() { return new ModelAndView("invoice", Map.of("total", 500)); }   // templates/invoice.html
}`,
    ct: "Two ways",
    after: F(["**Karna chahiye?** Chhoti cheez theek (payment receipt). Poore pages ke liye `@Controller`.", "**Should you?** Fine for something small (a payment receipt). For real pages use `@Controller`."],
      ["**Security?** User ka input HTML mein jodna = XSS. Escape karo (`HtmlUtils.htmlEscape`), ya Thymeleaf jo khud karta hai.", "**Security?** User input put into HTML = XSS. Escape it (`HtmlUtils.htmlEscape`), or use Thymeleaf, which does it for you."]),
    say: L("'Haan, produces text/html ke saath String, ya ModelAndView return karke. Par pages ke liye @Controller hi sahi design hai.'", "'Yes, a String with produces text/html, or a ModelAndView. But for pages @Controller is the right design.'") }),

  Q("8.8", {
    r: ["Frontend to backend", "HTTPS + JSON over REST, JWT in the header, CORS, WebSocket for live updates"],
    a: L("React **HTTP request** bhejta hai (Axios / fetch), backend **JSON** deta hai. Interviewer dekhna chahta hai ki tum poora raasta jaante ho: URL, token, CORS, errors.", "React sends an **HTTP request** (Axios / fetch), the backend returns **JSON**. The interviewer checks that you know the whole path: URL, token, CORS, errors."),
    how: [
      L("Browser HTTPS se request bhejta hai: `Authorization: Bearer <token>` aur JSON body.", "The browser sends a request over HTTPS: `Authorization: Bearer <token>` and a JSON body."),
      L("Alag origin ho (`localhost:3000` → `localhost:8080`) to browser pehle **preflight OPTIONS** bhejta hai: CORS allow karna padta hai.", "With a different origin (`localhost:3000` → `localhost:8080`) the browser first sends a **preflight OPTIONS**: CORS must allow it."),
      L("Nginx / API gateway → Spring Security filter → controller → service → DB.", "Nginx / API gateway → Spring Security filter → controller → service → DB."),
      L("Response: status code + JSON. Frontend 401 pe login, 400 pe field errors dikhata hai.", "The response: status code + JSON. The frontend shows the login page on 401 and field errors on 400."),
    ],
    code: j`@Bean
CorsConfigurationSource cors() {
    CorsConfiguration c = new CorsConfiguration();
    c.setAllowedOrigins(List.of("https://shop.example.com"));      // never "*" together with credentials
    c.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE"));
    c.setAllowedHeaders(List.of("Authorization", "Content-Type"));
    UrlBasedCorsConfigurationSource s = new UrlBasedCorsConfigurationSource();
    s.registerCorsConfiguration("/api/**", c);
    return s;
}   // plus http.cors(Customizer.withDefaults()) in the security config`,
    ct: "CORS in Spring Security",
    after: F(["**Live updates (chat, order status)?** WebSocket (dono taraf), SSE (sirf server se), ya simple polling.", "**Live updates (chat, order status)?** WebSocket (both ways), SSE (server only), or simple polling."],
      ["**Postman mein chalta hai, browser mein CORS error?** CORS sirf browser check karta hai.", "**It works in Postman but the browser shows a CORS error?** Only browsers enforce CORS."]),
    say: L("'Frontend REST APIs ko HTTPS pe Axios se call karta hai, JWT Authorization header mein, data JSON mein. Alag origin ke liye backend pe CORS configure hai. Real-time cheezon ke liye WebSocket ya SSE.'", "'The frontend calls REST APIs over HTTPS with Axios, the JWT in the Authorization header and JSON data. CORS is configured on the backend for the other origin. For real-time features, WebSocket or SSE.'") }),

  Q("8.9", {
    r: ["Data binding", "Argument resolvers: Jackson for @RequestBody, WebDataBinder for params"],
    a: L("Controller chalne se pehle har parameter ke liye ek **HandlerMethodArgumentResolver** kaam karta hai. JSON body ko **Jackson** object banata hai; query / form fields ko **WebDataBinder**.", "Before the controller runs, a **HandlerMethodArgumentResolver** handles each parameter. **Jackson** turns the JSON body into an object; **WebDataBinder** handles query and form fields."),
    table: [
      ["You write", "Data from", "Done by"],
      ["@RequestBody OrderDto", "JSON body", "HttpMessageConverter (Jackson)"],
      ["@PathVariable Long id", "URL path", "Type converter"],
      ["@RequestParam LocalDate from", "Query string", "Type converter"],
      ["SearchFilter f (or @ModelAttribute)", "Query string / form fields", "WebDataBinder: constructor or setters"],
      ["@RequestHeader, @CookieValue", "Headers, cookies", "Type converter"],
      ["Pageable, Principal", "page, size, sort / security", "Special resolvers"],
    ],
    code: j`public record OrderFilter(Status status, @DateTimeFormat(iso = ISO.DATE) LocalDate from) { }

@GetMapping("/orders")                          // /orders?status=PAID&from=2026-01-01&page=0
Page<OrderDto> search(OrderFilter filter, Pageable page) { return service.search(filter, page); }

@Component                                      // your own type: "12.50 INR" -> Money
class MoneyConverter implements Converter<String, Money> {
    public Money convert(String s) { return Money.parse(s); }
}`,
    ct: "Binding a filter object, a custom converter",
    after: F(["**Galat JSON?** `HttpMessageNotReadableException` → 400. Galat type (`id=abc`) → `MethodArgumentTypeMismatchException` → 400.", "**Broken JSON?** `HttpMessageNotReadableException` → 400. Wrong type (`id=abc`) → `MethodArgumentTypeMismatchException` → 400."],
      ["**Entity ko seedha bind kyun nahi?** Attacker `role=ADMIN` bhej dega (**mass assignment**). DTO use karo.", "**Why not bind an entity directly?** An attacker can send `role=ADMIN` (**mass assignment**). Use a DTO."]),
    say: L("'HandlerAdapter har parameter ke liye argument resolver dhundta hai. @RequestBody Jackson message converter se, params aur path variables type converters se, aur form / query object WebDataBinder se bharta hai. Uske baad @Valid chalta hai, phir controller method.'", "'The HandlerAdapter finds an argument resolver for each parameter. @RequestBody uses the Jackson message converter, params and path variables use type converters, and a form / query object is filled by WebDataBinder. Then @Valid runs, then the controller method.'") }),

  Q("8.10", {
    r: ["Controller best practices", "Thin controller, DTOs, right status codes, validation, pagination"],
    a: L("Controller **receptionist** hai: request leta hai, check karta hai, sahi service ko deta hai. Business logic andar nahi.", "The controller is a **receptionist**: it takes the request, checks it and passes it to the right service. No business logic inside."),
    pts: [
      L("Patla controller: logic service mein, `@Transactional` bhi service pe.", "Thin controller: logic in the service, `@Transactional` on the service too."),
      L("URL mein noun, plural: `/orders/7/items`. Verb HTTP method hai.", "Plural nouns in the URL: `/orders/7/items`. The HTTP method is the verb."),
      L("Entity nahi, **DTO** in / out. `@Valid` lagao.", "**DTOs** in and out, never entities. Use `@Valid`."),
      L("List hamesha **paginated**, max size ke saath.", "Lists are always **paginated**, with a maximum size."),
      L("Ek error format, `@RestControllerAdvice` se.", "One error format, through `@RestControllerAdvice`."),
      L("OpenAPI (springdoc) se documentation.", "Documentation with OpenAPI (springdoc)."),
    ],
    table: [
      ["Status", "When"],
      ["200 / 201 / 202 / 204", "OK / created + Location header / accepted for later / no body"],
      ["400 / 401 / 403", "Bad input / not logged in / not allowed"],
      ["404 / 409 / 422", "Not found / conflict or duplicate / business rule failed"],
      ["429 / 500 / 503", "Too many requests / our bug / temporarily down"],
    ],
    code: j`@PostMapping
ResponseEntity<OrderDto> create(@Valid @RequestBody CreateOrder body) {
    OrderDto o = service.create(body);
    return ResponseEntity.created(URI.create("/api/v1/orders/" + o.id())).body(o);
}`,
    ct: "201 with a Location header",
    bad: [L("Har case mein `200 OK` aur body mein `\"success\": false`. Monitoring aur clients dono dhokha khaate hain.", "Always returning `200 OK` with `\"success\": false` in the body. It misleads both monitoring and clients.")],
    say: L("'Controller patla rakhta hoon: validate, service call, sahi status. DTOs use karta hoon, entities expose nahi karta, resource-based URLs, pagination, global exception handler aur OpenAPI docs.'", "'I keep controllers thin: validate, call the service, return the right status. I use DTOs and never expose entities, resource-based URLs, pagination, a global exception handler and OpenAPI docs.'") }),

  Q("8.11", {
    r: ["Idempotent methods", "GET, HEAD, OPTIONS, PUT, DELETE yes; POST, PATCH no; matters for retries"],
    a: L("**Idempotent** = ek baar karo ya das baar, server ki final state same. Lift ka button: baar-baar dabaane se lift do baar nahi aati. Zaroori kyunki **network timeout pe client retry karta hai**.",
      "**Idempotent** = do it once or ten times, the final state on the server is the same. Like a lift button: pressing it again does not bring two lifts. It matters because **clients retry after a network timeout**."),
    table: [
      ["Method", "Safe (reads only)", "Idempotent"],
      ["GET, HEAD, OPTIONS", "Yes", "Yes"],
      ["PUT", "No", "Yes: sets the same value"],
      ["DELETE", "No", "Yes: gone stays gone (2nd call may return 404)"],
      ["POST", "No", "No: creates a second order"],
      ["PATCH", "No", "Not guaranteed"],
    ],
    run: j`Map<Integer, String> users = new TreeMap<>();
int[] nextId = {1};

for (int i = 0; i < 3; i++) users.put(7, "Asha");            // PUT /users/7, retried 3 times
System.out.println("after 3 PUT:    " + users);

for (int i = 0; i < 3; i++) users.put(nextId[0]++, "Ravi");  // POST /users, retried 3 times
System.out.println("after 3 POST:   " + users);

Map<String, Integer> done = new HashMap<>();                 // POST with an Idempotency-Key
for (int i = 0; i < 3; i++) done.computeIfAbsent("key-abc", k -> { users.put(nextId[0], "Neha"); return nextId[0]++; });
System.out.println("POST with key:  " + users);

for (int i = 0; i < 3; i++) users.remove(7);                 // DELETE /users/7
System.out.println("after 3 DELETE: " + users);`,
    rt: "The same call three times",
    after: F(["**POST ko idempotent kaise?** Client `Idempotency-Key` header bheje, server use UNIQUE rakhe (**Q10.1**).", "**How do you make POST idempotent?** The client sends an `Idempotency-Key` header, the server stores it as UNIQUE (**Q10.1**)."]),
    say: L("'GET, PUT, DELETE idempotent hain, POST nahi, PATCH guaranteed nahi. Zaroori isliye ki timeout pe client ya gateway retry karta hai; idempotent na ho to double order ya payment ho sakta hai. POST ke liye Idempotency-Key use karta hoon.'", "'GET, PUT and DELETE are idempotent, POST is not and PATCH is not guaranteed. It matters because a client or gateway retries after a timeout; otherwise you can get a double order or payment. For POST I use an Idempotency-Key.'") }),

  Q("8.12", {
    r: ["Filter, sort, paginate", "Query params + Pageable + Specification; whitelist sort, cap size"],
    a: L("`GET /products?category=book&minPrice=100&sort=price,desc&page=0&size=20`. Filters optional hain, isliye **Specification** (dynamic WHERE); page aur sort `Pageable` se.", "`GET /products?category=book&minPrice=100&sort=price,desc&page=0&size=20`. Filters are optional, so use a **Specification** (dynamic WHERE); page and sort come through `Pageable`."),
    code: j`public record ProductFilter(String category, BigDecimal minPrice, String q) { }

interface ProductRepo extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> { }

@GetMapping("/products")
Page<ProductDto> search(ProductFilter f, @PageableDefault(size = 20, sort = "id") Pageable page) {
    Set<String> allowed = Set.of("id", "price", "name");
    page.getSort().forEach(o -> { if (!allowed.contains(o.getProperty())) throw new BadRequestException("sort: " + o.getProperty()); });
    return repo.findAll(spec(f), page).map(ProductDto::from);
}

static Specification<Product> spec(ProductFilter f) {
    return (root, query, cb) -> {
        List<Predicate> p = new ArrayList<>();
        if (f.category() != null) p.add(cb.equal(root.get("category"), f.category()));
        if (f.minPrice() != null) p.add(cb.ge(root.get("price"), f.minPrice()));
        if (f.q() != null)        p.add(cb.like(cb.lower(root.get("name")), "%" + f.q().toLowerCase() + "%"));
        return cb.and(p.toArray(Predicate[]::new));
    };
}
// application.properties:  spring.data.web.pageable.max-page-size=100`,
    ct: "Filter + sort + page",
    after: F(["**Page 50,000 slow kyun?** OFFSET saari pichli rows padhta hai. Keyset pagination: `WHERE id > :last` (**Q12.10**).", "**Why is page 50,000 slow?** OFFSET reads all the earlier rows. Use keyset pagination: `WHERE id > :last` (**Q12.10**)."],
      ["**Total count mehenga?** `Slice` use karo: count query nahi chalti.", "**Is the total count expensive?** Use a `Slice`: it runs no count query."],
      ["**Text search `%word%`?** Index use nahi hota. PostgreSQL trigram / full-text ya Elasticsearch.", "**Text search with `%word%`?** It cannot use a normal index. Use PostgreSQL trigram / full-text or Elasticsearch."]),
    say: L("'Filters query params mein ek DTO se, Specification se dynamic query, Pageable se page aur sort. Max page size aur sort fields whitelist. Bada data ho to keyset pagination aur filter columns pe composite index.'", "'Filters come as query params in a DTO, a Specification builds the dynamic query, Pageable gives page and sort. I cap the page size and whitelist the sort fields. For large data, keyset pagination and a composite index on the filter columns.'") }),

  Q("8.13", {
    r: ["API / REST principles", "Client-server, stateless, cacheable, uniform interface, layered"],
    a: L("**API** = do programs ke beech baat karne ka contract (waiter jo order kitchen tak le jaata hai). **REST** = HTTP pe API banane ka **style**: resources URL se, kaam HTTP method se.", "**API** = a contract for two programs to talk (the waiter who takes your order to the kitchen). **REST** = a **style** for APIs over HTTP: URLs for resources, HTTP methods for actions."),
    table: [
      ["Principle", "Meaning"],
      ["Client-server", "UI and backend change independently"],
      ["Stateless", "Every request carries everything (token); the server keeps no session"],
      ["Cacheable", "Responses say if they can be cached (ETag, Cache-Control)"],
      ["Uniform interface", "Resources + standard methods + standard status codes"],
      ["Layered system", "The client does not know about gateways and load balancers"],
      ["Code on demand", "Optional: the server sends scripts"],
    ],
    after: F(["**Stateless ka fayda?** Koi bhi server koi bhi request le sakta hai: horizontal scaling aasan.", "**What is the benefit of stateless?** Any server can take any request: easy horizontal scaling."],
      ["**HATEOAS?** Response mein agle links dena. Practice mein kam log karte hain.", "**HATEOAS?** Links to the next actions in the response. Few teams do it in practice."]),
    say: L("'REST ek architectural style hai jisme resources URLs se identify hote hain aur HTTP methods se operate. Main principles: client-server, stateless, cacheable, uniform interface aur layered system. Stateless hone se horizontal scaling aasan hoti hai.'", "'REST is an architectural style where resources are identified by URLs and handled with HTTP methods. The main principles are client-server, stateless, cacheable, uniform interface and a layered system. Being stateless makes horizontal scaling easy.'") }),

  Q("8.14", {
    r: ["MVC", "Model = data, View = display, Controller = connects them"],
    a: L("Kaam teen hisson mein baanto: **Model** (data + rules), **View** (dikhana), **Controller** (request leke dono ko jodna). Restaurant: kitchen, plate, waiter.", "Split the work into three: **Model** (data + rules), **View** (display), **Controller** (takes the request and connects them). A restaurant: kitchen, plate, waiter."),
    table: [
      ["Part", "In Spring", "Job"],
      ["Model", "Service, entity, Model object", "Data and business rules"],
      ["View", "Thymeleaf / JSP; for REST: the JSON", "How it looks"],
      ["Controller", "@Controller, @RestController", "Request in, response out"],
    ],
    after: F(["**Fayda?** UI badlo to logic nahi badalta, aur alag-alag test hota hai.", "**The benefit?** The UI can change without the logic, and each part is tested alone."],
      ["**React ke saath View kahan?** View browser mein; backend sirf JSON deta hai.", "**Where is the View with React?** In the browser; the backend only returns JSON."],
      ["**Aur kahan use hota hai?** Django, Rails, ASP.NET, Laravel.", "**Where else is it used?** Django, Rails, ASP.NET, Laravel."]),
    say: L("'MVC concerns alag karta hai: model data aur business logic, view presentation, controller request handle karke dono ko connect karta hai. Spring MVC mein DispatcherServlet front controller hai.'", "'MVC separates concerns: the model has data and business logic, the view the presentation, the controller handles the request and connects them. In Spring MVC the DispatcherServlet is the front controller.'") }),

  Q("8.15", {
    r: ["GET vs POST", "Read, in the URL, cacheable, safe vs create, in the body, not idempotent"],
    a: L("GET **padhne** ke liye, POST server pe kuch **badalne / banane** ke liye.", "GET is for **reading**, POST for **creating or changing** something on the server."),
    table: [
      ["Point", "GET", "POST"],
      ["Data in", "URL (query string)", "Body"],
      ["Cached / bookmarked", "Yes", "No, by default"],
      ["Idempotent", "Yes", "No"],
      ["Size", "Limited by servers (about 8 KB URL)", "Large (server limit)"],
      ["Refresh the page", "Harmless", "The browser asks: send again?"],
    ],
    after: F(["**POST GET se secure hai?** Dono HTTPS mein encrypted. Par GET ka URL logs aur browser history mein jaata hai, isliye password / token URL mein kabhi nahi.", "**Is POST more secure than GET?** With HTTPS both are encrypted. But a GET URL ends up in logs and browser history, so never put a password / token in a URL."],
      ["**Bada search filter?** `POST /search` chalta hai, bas cache nahi hoga.", "**A large search filter?** `POST /search` is acceptable, but it is not cached."]),
    say: L("'GET data read karta hai, params URL mein, cacheable aur idempotent. POST body mein data bhejta hai, naya resource banata hai, idempotent nahi. Sensitive data kabhi URL mein nahi, kyunki URL logs mein aata hai.'", "'GET reads data, with params in the URL, cacheable and idempotent. POST sends data in the body, creates a resource and is not idempotent. Sensitive data never goes in a URL because URLs are logged.'") }),

  Q("8.16", {
    r: ["REST vs SOAP", "Style with JSON, light vs XML protocol with WSDL and WS-Security"],
    a: L("REST postcard jaisa halka; SOAP **registered letter**: bhaari, par strict contract aur formal security.", "REST is light like a postcard; SOAP is a **registered letter**: heavy, but with a strict contract and formal security."),
    table: [
      ["Point", "REST", "SOAP"],
      ["What", "Architectural style", "Protocol"],
      ["Format", "JSON, XML, anything", "XML only"],
      ["Contract", "OpenAPI (optional)", "WSDL (required)"],
      ["Transport", "HTTP", "HTTP, JMS, SMTP"],
      ["Security", "HTTPS + OAuth2 / JWT", "WS-Security: signs parts of the message"],
      ["Errors", "HTTP status codes", "SOAP Fault, usually with status 500"],
      ["Used in", "Web, mobile, microservices", "Banks, insurance, old enterprise systems"],
    ],
    after: F(["**Spring mein SOAP call?** `WebServiceTemplate` ya WSDL se generated client.", "**A SOAP call in Spring?** `WebServiceTemplate` or a client generated from the WSDL."]),
    say: L("'REST lightweight architectural style hai, mostly JSON over HTTP, stateless aur cacheable. SOAP XML-based protocol hai, WSDL contract aur WS-Security ke saath, jo banks jaise legacy systems mein milta hai. Naye APIs ke liye REST.'", "'REST is a lightweight architectural style, mostly JSON over HTTP, stateless and cacheable. SOAP is an XML-based protocol with a WSDL contract and WS-Security, found in legacy systems such as banks. For new APIs I choose REST.'") }),

  Q("8.17", {
    r: ["Payment gateway", "Order on our side, verify signature, webhook = truth, UNIQUE event id, reconcile"],
    a: L("Golden rule: **browser pe bharosa mat karo, webhook pe karo** (signature verify karke). Amount hamesha **apne DB** se. Aur webhook do baar aayega, yeh maan ke chalo.", "The golden rule: **do not trust the browser, trust the webhook** (after checking its signature). The amount always comes from **your own DB**. And assume the webhook will arrive twice."),
    fig: D.paymentHook,
    code: j`@PostMapping("/webhooks/razorpay")
ResponseEntity<Void> webhook(@RequestBody String rawBody,                      // raw text: needed for the signature
                             @RequestHeader("X-Razorpay-Signature") String signature,
                             @RequestHeader("X-Razorpay-Event-Id") String eventId) throws Exception {
    if (!valid(rawBody, signature)) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
    service.handle(eventId, rawBody);
    return ResponseEntity.ok().build();                                        // slow work: queue it
}

boolean valid(String body, String signature) throws Exception {
    Mac mac = Mac.getInstance("HmacSHA256");
    mac.init(new SecretKeySpec(webhookSecret.getBytes(UTF_8), "HmacSHA256"));
    String expected = HexFormat.of().formatHex(mac.doFinal(body.getBytes(UTF_8)));
    return MessageDigest.isEqual(expected.getBytes(UTF_8), signature.getBytes(UTF_8));   // constant-time compare
}

@Transactional
public void handle(String eventId, String body) {
    if (events.insertIfAbsent(eventId) == 0) return;          // UNIQUE(event_id): a duplicate
    Event e = parse(body);
    payments.markPaid(e.orderId());                           // UPDATE ... SET status='PAID' WHERE status='CREATED'
}`,
    ct: "Webhook: signature + duplicate check",
    table: [
      ["Failure", "What to do"],
      ["User closes the browser", "The webhook still marks it paid"],
      ["Webhook lost or late", "A job every few minutes asks the gateway for CREATED orders"],
      ["Our create call times out", "Retry with the same receipt / idempotency key"],
      ["Paid, but the item is out of stock", "Refund, also idempotent"],
      ["Money taken, status failed", "Daily reconciliation with the settlement report"],
    ],
    after: F(["**`failed` ke baad `captured` aa sakta hai?** Haan, events order mein aane ki guarantee nahi. State machine rakho: PAID se peeche mat jao.", "**Can `captured` arrive after `failed`?** Yes, the order of events is not guaranteed. Keep a state machine: never go back from PAID."],
      ["**Card number save?** Kabhi nahi: PCI-DSS. Gateway ka token rakho.", "**Store card numbers?** Never: PCI-DSS. Keep the token of the gateway."]),
    say: L("'Backend amount ke saath order banata hai, frontend checkout kholta hai, aur final status signed webhook se set hota hai. Signature HMAC se verify, event id UNIQUE rakh ke duplicates ignore. Missed webhooks ke liye status-check job aur daily reconciliation.' Maine Cashfree ke saath yahi pattern use kiya (**Part 18**).", "'The backend creates the order with the amount, the frontend opens the checkout, and the final status comes from the signed webhook. I verify the signature with HMAC and ignore duplicates with a UNIQUE event id. For missed webhooks there is a status-check job and a daily reconciliation.' I used this pattern with Cashfree (**Part 18**).") }),

  Q("8.18", {
    r: ["Filter vs interceptor", "Servlet level, can wrap the request vs Spring MVC level, knows the handler"],
    a: L("**Filter** building ke gate pe (Tomcat), har request pe. **Interceptor** controller ke darwaze pe (Spring MVC), use pata hai kaunsa method chalega. Request **badalni** ho to filter: request ko wrapper mein lapeto.",
      "A **filter** stands at the gate of the building (Tomcat), for every request. An **interceptor** stands at the door of the controller (Spring MVC) and knows which method will run. To **change** a request use a filter: wrap it."),
    fig: D.filterVs,
    table: [
      ["Point", "Filter", "HandlerInterceptor"],
      ["From", "Servlet API", "Spring MVC"],
      ["Runs", "Before the DispatcherServlet", "After the handler is found"],
      ["Methods", "doFilter (before + after)", "preHandle, postHandle, afterCompletion"],
      ["Can replace the request / response", "Yes, with a wrapper", "No"],
      ["Knows the controller method", "No", "Yes (HandlerMethod)"],
      ["Use", "Security, CORS, compression, trace ID", "Permission by annotation, timing, locale"],
    ],
    code: j`@Component
class TenantFilter extends OncePerRequestFilter {               // changes the request
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        var wrapped = new HttpServletRequestWrapper(req) {
            @Override public String getHeader(String name) {
                return "X-Tenant".equalsIgnoreCase(name) ? tenantOf(req.getServerName()) : super.getHeader(name);
            }
            @Override public Enumeration<String> getHeaders(String name) {      // @RequestHeader reads this one
                return "X-Tenant".equalsIgnoreCase(name) ? Collections.enumeration(List.of(getHeader(name))) : super.getHeaders(name);
            }
        };
        chain.doFilter(wrapped, res);
    }
}

@Component
class AuditInterceptor implements HandlerInterceptor {
    public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) {
        if (handler instanceof HandlerMethod m && m.hasMethodAnnotation(Audited.class)) log.info("audit {}", m.getMethod().getName());
        return true;                                             // false = stop here
    }
}
@Configuration
class WebConfig implements WebMvcConfigurer {
    @Autowired AuditInterceptor audit;
    public void addInterceptors(InterceptorRegistry r) { r.addInterceptor(audit).addPathPatterns("/api/**"); }
}`,
    ct: "A filter that changes a header, an interceptor that reads the handler",
    after: F(["**JSON body badalni ho?** `RequestBodyAdvice` sabse saaf. Filter mein stream **ek hi baar** padh sakte ho, isliye wrapper mein cache karna padta hai.", "**To change the JSON body?** `RequestBodyAdvice` is cleanest. In a filter the stream can be read **only once**, so a wrapper must cache it."],
      ["**Order?** Filter → interceptor preHandle → AOP → controller → wapas ulte order mein.", "**The order?** Filter → interceptor preHandle → AOP → controller → then back in reverse."],
      ["**Filter ka exception `@RestControllerAdvice` pakadta hai?** Nahi, woh DispatcherServlet se bahar hai.", "**Does `@RestControllerAdvice` catch an exception from a filter?** No, a filter is outside the DispatcherServlet."]),
    say: L("'Filter servlet container level pe hai, DispatcherServlet se pehle, aur request ko wrapper se modify kar sakta hai: security, logging. Interceptor Spring MVC mein hai aur handler method jaanta hai. Request badalni ho to filter mein HttpServletRequestWrapper, body ke liye RequestBodyAdvice.'", "'A filter works at the servlet container level, before the DispatcherServlet, and can modify the request with a wrapper: security, logging. An interceptor is inside Spring MVC and knows the handler method. To change a request I use a filter with an HttpServletRequestWrapper, and RequestBodyAdvice for the body.'") }),

  Q("8.19", {
    r: ["JSP implicit objects", "9 ready objects: request, response, session, application, out..."],
    a: L("JSP page servlet mein badalta hai, aur container 9 variables **pehle se bana ke** deta hai; declare nahi karna padta. Purani technology hai, par service companies mein poochte hain.", "A JSP page becomes a servlet, and the container gives 9 variables **ready-made**; you do not declare them. It is old technology, but service companies still ask it."),
    table: [
      ["Object", "Type", "Use"],
      ["request", "HttpServletRequest", "Parameters, attributes of this request"],
      ["response", "HttpServletResponse", "Redirect, headers, cookies"],
      ["session", "HttpSession", "Data of one user over many requests"],
      ["application", "ServletContext", "Data shared by all users"],
      ["out", "JspWriter", "Write to the page"],
      ["config", "ServletConfig", "Init parameters of this page"],
      ["pageContext", "PageContext", "Access to all scopes"],
      ["page", "Object (this)", "The servlet itself"],
      ["exception", "Throwable", "Only in an error page (isErrorPage=\"true\")"],
    ],
    note: L("Scope chhote se bada: `page` < `request` < `session` < `application`.", "Scopes from small to large: `page` < `request` < `session` < `application`."),
    after: F(["**forward vs redirect?** `forward`: server ke andar, same request, URL same. `sendRedirect`: browser naya request bhejta hai, URL badalta hai.", "**forward vs redirect?** `forward`: inside the server, the same request, the same URL. `sendRedirect`: the browser sends a new request and the URL changes."]),
    say: L("'Container 9 implicit objects deta hai: request, response, session, application, out, config, pageContext, page aur exception. exception sirf error page mein milta hai. Aaj hum REST + React ya Thymeleaf use karte hain.'", "'The container gives 9 implicit objects: request, response, session, application, out, config, pageContext, page and exception. exception is available only in an error page. Today we use REST + React or Thymeleaf.'") }),
];
