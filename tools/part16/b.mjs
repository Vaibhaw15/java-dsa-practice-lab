// Part 16: sections 5-8 (Level 3 REST, Level 4 JPA/Hibernate).
const j = (s, ...v) => String.raw(s, ...v).replaceAll("$~{", "${");   // $~{ = literal ${ in code

export const sections = [
  // ------------------------------------------------------------ s5
  {
    title: "Level 3: REST API basics (Q81-Q100)",
    topics: [
      { n: 81, q: "What is a REST API?", star: true,
        a: [
          "**REST (Representational State Transfer)**: HTTP pe API design ka style. Har cheez ek **resource** (`/users/7`), HTTP methods se action (GET padho, POST banao, PUT/PATCH badlo, DELETE hatao), data aam taur pe JSON.",
          "Principles: **stateless** (har request mein poori jaankari, server session nahi rakhta), client-server, cacheable, uniform interface, layered system.",
        ],
        table: [
          ["Action", "Method", "URL", "Success status"],
          ["Sab users", "GET", "/api/users", "200 OK"],
          ["Ek user", "GET", "/api/users/7", "200 OK / 404"],
          ["Naya user", "POST", "/api/users", "201 Created + Location header"],
          ["Poora update", "PUT", "/api/users/7", "200 OK / 204"],
          ["Partial update", "PATCH", "/api/users/7", "200 OK"],
          ["Delete", "DELETE", "/api/users/7", "204 No Content"],
        ],
        after: [{ t: "p", x: "**Idempotent** = ek hi request kitni baar bhejo, result same: GET, PUT, DELETE idempotent hain; POST nahi (har baar naya record)." }],
        say: "\"Resources + HTTP methods + stateless + JSON. URL mein noun (users), verb nahi (getUsers).\"" },
      { n: 82, q: "What is @GetMapping?",
        a: "`@RequestMapping(method = GET)` ka shortcut: data **padhne** ke liye.",
        code: j`@GetMapping("/{id}")
public UserDto getUser(@PathVariable Long id) { return service.find(id); }

@GetMapping                                    // GET /api/users?page=0&size=20
public Page<UserDto> list(Pageable pageable) { return service.list(pageable); }`,
        say: "\"HTTP GET handle karta hai; read-only, idempotent.\"" },
      { n: 83, q: "What is @PostMapping?",
        a: "HTTP POST: naya resource **banana**. Body `@RequestBody` se, response `201 Created` + `Location` header best practice.",
        code: j`@PostMapping
public ResponseEntity<UserDto> create(@Valid @RequestBody CreateUserRequest req) {
    UserDto saved = service.create(req);
    URI location = URI.create("/api/users/" + saved.id());
    return ResponseEntity.created(location).body(saved);      // 201
}`,
        say: "\"Naya resource; 201 Created return karo.\"" },
      { n: 84, q: "What is @PutMapping?",
        a: "HTTP PUT: resource ko **poora replace/update**. Idempotent. Partial update ke liye `@PatchMapping`.",
        code: j`@PutMapping("/{id}")
public UserDto update(@PathVariable Long id, @Valid @RequestBody UpdateUserRequest req) {
    return service.update(id, req);
}

@PatchMapping("/{id}/email")
public UserDto changeEmail(@PathVariable Long id, @RequestBody Map<String, String> body) {
    return service.changeEmail(id, body.get("email"));
}`,
        say: "\"PUT poora update (idempotent), PATCH partial.\"" },
      { n: 85, q: "What is @DeleteMapping?",
        a: "HTTP DELETE: resource hatao. Aam taur pe `204 No Content`.",
        code: j`@DeleteMapping("/{id}")
public ResponseEntity<Void> delete(@PathVariable Long id) {
    service.delete(id);
    return ResponseEntity.noContent().build();      // 204
}`,
        say: "\"Resource delete; 204 No Content.\"" },
      { n: 86, q: "What is @RequestMapping?",
        a: "General mapping annotation: class level pe **base path**, method level pe path + method + `consumes`/`produces`/`params`/`headers` conditions.",
        code: j`@RestController
@RequestMapping("/api/v1/orders")                 // base path
public class OrderController {

    @RequestMapping(value = "/{id}", method = RequestMethod.GET, produces = "application/json")
    public OrderDto get(@PathVariable Long id) { ... }
}`,
        say: "\"Generic mapping; class pe base URL ke liye use karte hain.\"" },
      { n: 87, q: "@RequestMapping vs @GetMapping?",
        a: "`@GetMapping` = `@RequestMapping(method = RequestMethod.GET)` (composed annotation, Spring 4.3+). `@GetMapping` sirf method pe; `@RequestMapping` class pe bhi aur kai HTTP methods ek saath bhi. `@RequestMapping` bina method ke **saare** methods accept karta hai (galti se bhi).",
        say: "\"@GetMapping specific aur readable shortcut; @RequestMapping class-level base path ke liye.\"" },
      { n: 88, q: "What is @PathVariable?",
        a: "URL ke **path ka hissa** method parameter mein: `/users/{id}` -> `id`. Resource ki pehchaan ke liye.",
        code: j`@GetMapping("/users/{userId}/orders/{orderId}")
public OrderDto get(@PathVariable Long userId, @PathVariable("orderId") Long id) { ... }`,
        say: "\"URL path se value; resource identify karne ke liye.\"" },
      { n: 89, q: "What is @RequestParam?",
        a: "**Query string** (`?key=value`) ya form data se value. Filter, search, pagination ke liye. `required`, `defaultValue` de sakte ho.",
        code: j`// GET /products?category=books&minPrice=100&sort=price
@GetMapping("/products")
public List<ProductDto> search(@RequestParam String category,
                               @RequestParam(defaultValue = "0") int minPrice,
                               @RequestParam(required = false) String sort,
                               @RequestParam List<String> tags) { ... }   // ?tags=a&tags=b`,
        say: "\"Query parameters ke liye: filtering, sorting, paging; optional/default ho sakte hain.\"" },
      { n: 90, q: "@PathVariable vs @RequestParam?", star: true,
        table: [
          ["Point", "@PathVariable", "@RequestParam"],
          ["Kahan se", "URL path: /users/7", "Query string: /users?role=admin"],
          ["Use", "Resource identify (kaunsa)", "Filter / sort / page (kaise)"],
          ["Optional", "Aam taur pe required", "required=false, defaultValue"],
          ["Example", "GET /orders/101", "GET /orders?status=PAID&page=2"],
        ],
        say: "\"PathVariable resource ki identity, RequestParam filtering options.\"" },
      { n: 91, q: "What is @RequestBody?",
        a: "HTTP request ki **body (JSON)** ko Java object mein convert karta hai (Jackson, `HttpMessageConverter` ke through). Aam taur pe `@Valid` ke saath.",
        code: j`public record CreateUserRequest(@NotBlank String name, @Email String email, @Min(18) int age) { }

@PostMapping("/users")
public UserDto create(@Valid @RequestBody CreateUserRequest req) { ... }
// Body: {"name":"Ravi","email":"ravi@x.com","age":25}`,
        say: "\"JSON body ko object mein deserialize karta hai (Jackson).\"" },
      { n: 92, q: "What is @ResponseBody?",
        a: "Method ka return value **view name nahi, seedha response body** hai (JSON mein convert). `@RestController` mein har method pe already laga hota hai.",
        say: "\"Return value ko JSON body banata hai; @RestController mein built-in.\"" },
      { n: 93, q: "What is ResponseEntity?",
        a: "Poora HTTP response represent karta hai: **status code + headers + body**.",
        code: j`@GetMapping("/{id}")
public ResponseEntity<UserDto> get(@PathVariable Long id) {
    return service.findOptional(id)
            .map(ResponseEntity::ok)                               // 200 + body
            .orElse(ResponseEntity.notFound().build());            // 404
}

return ResponseEntity.status(HttpStatus.ACCEPTED)
        .header("X-Request-Id", requestId)
        .body(result);`,
        say: "\"Status, headers aur body teeno control karne ke liye.\"" },
      { n: 94, q: "Why is ResponseEntity used?",
        a: "Jab sirf body kaafi nahi: sahi **status code** (201, 204, 404), custom **headers** (Location, caching, pagination total), ya conditional response chahiye. Simple 200 + body ke liye seedha object return karna bhi theek hai.",
        say: "\"Proper status codes aur headers ke liye; REST semantics follow karne ke liye.\"" },
      { n: 95, q: "What is an HTTP status code?",
        a: "Server ka 3-digit jawab jo batata hai request ka kya hua. Families: **1xx** info, **2xx** success, **3xx** redirect, **4xx** client ki galti, **5xx** server ki galti.",
        say: "\"Request ka result: 2xx success, 4xx client error, 5xx server error.\"" },
      { n: 96, q: "Common HTTP status codes?", star: true,
        table: [
          ["Code", "Matlab", "Kab"],
          ["200 OK", "Success", "GET / PUT success"],
          ["201 Created", "Naya bana", "POST success"],
          ["204 No Content", "Success, body nahi", "DELETE success"],
          ["400 Bad Request", "Galat input", "Validation fail, galat JSON"],
          ["401 Unauthorized", "Login nahi / token galat", "Authentication fail"],
          ["403 Forbidden", "Login hai par permission nahi", "Authorization fail"],
          ["404 Not Found", "Resource nahi mila", "Galat id"],
          ["405 Method Not Allowed", "Method support nahi", "POST on GET-only endpoint"],
          ["409 Conflict", "State conflict", "Duplicate email, version conflict"],
          ["415 Unsupported Media Type", "Content-Type galat", "JSON ki jagah text bheja"],
          ["422 Unprocessable Entity", "Syntax sahi, business rule fail", "Insufficient balance"],
          ["429 Too Many Requests", "Rate limit", "Throttling"],
          ["500 Internal Server Error", "Server pe exception", "Bug"],
          ["502 / 503 / 504", "Bad gateway / unavailable / timeout", "Downstream service down ya slow"],
        ],
        say: "\"401 = kaun ho pata nahi (authentication), 403 = pata hai par allowed nahi (authorization).\"" },
      { n: 97, q: "What is JSON?",
        a: "**JavaScript Object Notation**: lightweight text format, key-value pairs aur arrays. Human-readable, language-independent, REST APIs ka default format.",
        code: j`{
  "id": 7,
  "name": "Ravi",
  "active": true,
  "roles": ["USER", "ADMIN"],
  "address": { "city": "Pune", "pin": "411001" }
}`,
        ct: "JSON",
        say: "\"Lightweight key-value text format; REST ka default.\"" },
      { n: 98, q: "What is Jackson?",
        a: "Java ki JSON library (`com.fasterxml.jackson`). `spring-boot-starter-web` ke saath aati hai. Java object <-> JSON (serialization / deserialization). Spring isse `MappingJackson2HttpMessageConverter` ke through use karta hai.",
        say: "\"Default JSON library; object ko JSON aur JSON ko object.\"" },
      { n: 99, q: "How does Spring Boot convert objects to JSON?",
        a: "Controller object return karta hai -> DispatcherServlet `Accept` header aur return type dekhta hai -> sahi **HttpMessageConverter** chunta hai (`MappingJackson2HttpMessageConverter`) -> Jackson ka `ObjectMapper` getters/fields padh ke JSON likhta hai. Request mein ulta: `Content-Type: application/json` + `@RequestBody` -> JSON se object.",
        pts: [
          "Global settings: `spring.jackson.default-property-inclusion=non_null`, `spring.jackson.serialization.write-dates-as-timestamps=false`.",
          "Customize: `Jackson2ObjectMapperBuilderCustomizer` bean.",
        ],
        say: "\"HttpMessageConverter (Jackson) Accept/Content-Type dekh ke object <-> JSON karta hai.\"" },
      { n: 100, q: "What is ObjectMapper?",
        a: "Jackson ki main class: `writeValueAsString(obj)` (object -> JSON), `readValue(json, Type.class)` (JSON -> object). Spring Boot ek configured `ObjectMapper` bean deta hai: use inject karo, `new ObjectMapper()` mat karo (warna Boot ki settings aur modules jaise JavaTimeModule miss).",
        code: j`@Service
public class AuditService {
    private final ObjectMapper mapper;
    public AuditService(ObjectMapper mapper) { this.mapper = mapper; }   // Boot wala bean

    public String toJson(Order o) throws JsonProcessingException {
        return mapper.writeValueAsString(o);
    }
    public Order fromJson(String json) throws JsonProcessingException {
        return mapper.readValue(json, Order.class);
    }
    public List<Order> list(String json) throws JsonProcessingException {
        return mapper.readValue(json, new TypeReference<List<Order>>() {});   // generics
    }
}`,
        say: "\"Jackson ki core class; Boot ka configured bean inject karo, new mat karo.\"" },
    ],
  },

  // ------------------------------------------------------------ s6
  {
    title: "Level 3: Validation, exceptions, CORS, DTO (Q101-Q120)",
    topics: [
      { n: 101, q: "What is @JsonIgnore?",
        a: "Field ko JSON mein **shamil mat karo** (serialize aur deserialize dono mein). Password, internal fields, ya bidirectional relation ki infinite recursion todne ke liye.",
        code: j`public class User {
    private Long id;
    private String email;
    @JsonIgnore
    private String password;               // response mein kabhi nahi
}
// Sirf likhne (request) mein allow, padhne (response) mein nahi:
@JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
private String password;`,
        say: "\"Field ko JSON se bahar rakhta hai; secrets aur recursion ke liye. Asli solution DTO hai.\"" },
      { n: 102, q: "What is @JsonProperty?",
        a: "JSON key ka **naam badalna** (Java `firstName` <-> JSON `first_name`), required mark karna, ya access (read/write only) set karna.",
        code: j`public record UserDto(
    @JsonProperty("user_id") Long id,
    @JsonProperty("first_name") String firstName) { }
// -> {"user_id":1,"first_name":"Ravi"}
// Poori app snake_case: spring.jackson.property-naming-strategy=SNAKE_CASE`,
        say: "\"JSON field ka naam/access control karta hai.\"" },
      { n: 103, q: "What is Validation?",
        a: "Input data sahi hai ya nahi check karna, business logic tak pahunchne se pehle. Spring Boot **Jakarta Bean Validation** (Hibernate Validator) use karta hai: `spring-boot-starter-validation` jodo, fields pe constraints lagao, `@Valid` se trigger karo. Fail hone pe `MethodArgumentNotValidException` -> 400.",
        code: j`<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-validation</artifactId>
</dependency>`,
        ct: "pom.xml",
        say: "\"Bean Validation annotations + @Valid; fail pe 400 with field errors.\"" },
      { n: 104, q: "What is @Valid?",
        a: "Object pe validation **trigger** karta hai (`@RequestBody`, `@ModelAttribute`, nested objects pe bhi). Path/query params validate karne ke liye class pe `@Validated` lagao.",
        code: j`public record OrderRequest(
    @NotNull Long productId,
    @Min(1) @Max(10) int quantity,
    @Valid @NotNull AddressDto address) { }       // nested bhi validate

@RestController
@Validated                                          // path/query params ke liye
public class OrderController {
    @PostMapping("/orders")
    public OrderDto create(@Valid @RequestBody OrderRequest req) { ... }

    @GetMapping("/orders/{id}")
    public OrderDto get(@PathVariable @Positive Long id) { ... }
}`,
        say: "\"Validation trigger; groups chahiye to @Validated.\"" },
      { n: 105, q: "What is @NotNull?",
        a: "Value `null` nahi honi chahiye. Khaali string `\"\"` allowed hai.",
        say: "\"Sirf null reject; empty allowed.\"" },
      { n: 106, q: "What is @NotBlank?",
        a: "Sirf String ke liye: null nahi, aur trim karke khaali nahi (`\"\"`, `\"   \"` reject).",
        table: [
          ["Annotation", "null", "\"\"", "\"   \"", "Kis pe"],
          ["@NotNull", "reject", "OK", "OK", "Koi bhi type"],
          ["@NotEmpty", "reject", "reject", "OK", "String, Collection, Map, array"],
          ["@NotBlank", "reject", "reject", "reject", "Sirf String"],
        ],
        say: "\"NotNull < NotEmpty < NotBlank (sabse strict, sirf String).\"" },
      { n: 107, q: "What is @Size?",
        a: "String / collection / array ki length range: `@Size(min = 2, max = 50)`. Numbers ke liye `@Min`, `@Max`, `@Positive`, `@DecimalMin`. Aur: `@Email`, `@Pattern(regexp = ...)`, `@Past`, `@Future`.",
        code: j`public record SignupRequest(
    @NotBlank @Size(min = 3, max = 20) String username,
    @NotBlank @Email String email,
    @Size(min = 8, message = "Password must be at least 8 characters") String password,
    @Pattern(regexp = "^[6-9]\\d{9}$", message = "Invalid mobile") String mobile,
    @Size(max = 5) List<String> tags) { }`,
        say: "\"Length/size limit; numbers ke liye @Min/@Max.\"" },
      { n: 108, q: "What is Global Exception Handling?", star: true,
        a: "Saare controllers ki exceptions **ek jagah** handle karna (`@RestControllerAdvice` + `@ExceptionHandler`), taaki har jagah try-catch na likhna pade aur client ko **consistent error format** mile (status, message, timestamp, field errors).",
        code: j`public record ApiError(int status, String error, String message, Map<String, String> fields, Instant timestamp) { }

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiError> notFound(ResourceNotFoundException ex) {
        return build(HttpStatus.NOT_FOUND, ex.getMessage(), null);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)       // @Valid fail
    public ResponseEntity<ApiError> invalid(MethodArgumentNotValidException ex) {
        Map<String, String> fields = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
          .forEach(e -> fields.put(e.getField(), e.getDefaultMessage()));
        return build(HttpStatus.BAD_REQUEST, "Validation failed", fields);
    }

    @ExceptionHandler(Exception.class)                              // baaki sab
    public ResponseEntity<ApiError> other(Exception ex) {
        log.error("Unexpected error", ex);
        return build(HttpStatus.INTERNAL_SERVER_ERROR, "Something went wrong", null);   // stack trace client ko nahi
    }

    private ResponseEntity<ApiError> build(HttpStatus s, String msg, Map<String, String> fields) {
        return ResponseEntity.status(s).body(new ApiError(s.value(), s.getReasonPhrase(), msg, fields, Instant.now()));
    }
}`,
        after: [{ t: "p", x: "Spring Boot 3 mein standard format **ProblemDetail** (RFC 7807/9457) bhi hai: `spring.mvc.problemdetails.enabled=true`, ya handler se `ProblemDetail.forStatusAndDetail(...)` return karo." }],
        say: "\"@RestControllerAdvice + @ExceptionHandler se central handling, consistent error JSON, internal details hide.\"" },
      { n: 109, q: "What is @ExceptionHandler?",
        a: "Method jo kisi specific exception ko handle karke response banata hai. Controller ke andar ho to sirf us controller ke liye, `@ControllerAdvice` mein ho to sab ke liye. Sabse specific exception type wala handler chuna jaata hai.",
        say: "\"Specific exception ka handler method; advice mein lagao to global.\"" },
      { n: 110, q: "What is @ControllerAdvice?",
        a: "Global component jo saare controllers pe apply hota hai: `@ExceptionHandler`, `@InitBinder`, `@ModelAttribute`. `basePackages` / `assignableTypes` se scope limit kar sakte ho. MVC (view) apps mein use; REST ke liye `@RestControllerAdvice`.",
        say: "\"Global controller helper, mostly exception handling ke liye.\"" },
      { n: 111, q: "What is @RestControllerAdvice?",
        a: "`@ControllerAdvice + @ResponseBody`: handler methods ka return value JSON body banta hai. REST APIs mein global exception handling ke liye yahi use hota hai.",
        say: "\"@ControllerAdvice + @ResponseBody: JSON error responses.\"" },
      { n: 112, q: "What is a Custom Exception?",
        a: "Apne domain ki exception: `ResourceNotFoundException`, `InsufficientBalanceException`, `DuplicateEmailException`. Error saaf batati hai aur global handler mein alag HTTP status pe map hoti hai.",
        say: "\"Business error ko naam dena aur sahi HTTP status pe map karna.\"" },
      { n: 113, q: "How to create a Custom Exception?",
        a: "`RuntimeException` extend karo (Spring mein unchecked prefer karte hain, aur `@Transactional` default rollback bhi RuntimeException pe hota hai), phir global handler mein map karo. Chhote cases mein `@ResponseStatus` ya `ResponseStatusException`.",
        code: j`public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String resource, Object id) {
        super(resource + " not found with id " + id);
    }
}

// Service
public User find(Long id) {
    return repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("User", id));
}

// Quick options
@ResponseStatus(HttpStatus.CONFLICT)
public class DuplicateEmailException extends RuntimeException { ... }

throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your order");`,
        say: "\"RuntimeException extend karo, global handler mein HTTP status map karo.\"" },
      { n: 114, q: "What is CORS?",
        a: [
          "**Cross-Origin Resource Sharing**: browser ki security rule (Same-Origin Policy) ke mutabik `http://localhost:3000` (React) ka JavaScript `http://localhost:8080` (API) ko call nahi kar sakta jab tak server **allow na kare** (`Access-Control-Allow-Origin` header).",
          "Browser pehle **preflight** `OPTIONS` request bhejta hai (non-simple requests: PUT, DELETE, JSON, custom headers). CORS sirf browsers mein lagta hai; Postman/curl pe nahi.",
        ],
        say: "\"Browser ki cross-origin restriction; server headers se batata hai kaunse origins allowed hain.\"" },
      { n: 115, q: "What is @CrossOrigin?",
        a: "Controller ya method level pe CORS allow karna.",
        code: j`@RestController
@CrossOrigin(origins = "http://localhost:3000", methods = { RequestMethod.GET, RequestMethod.POST })
@RequestMapping("/api/products")
public class ProductController { }`,
        say: "\"Ek controller/method ke liye CORS; global config better hai.\"" },
      { n: 116, q: "How to enable CORS globally?",
        a: "`WebMvcConfigurer` mein mapping. Spring Security use ho rahi hai to security config mein bhi `.cors()` enable karo, warna preflight security filter pe hi 401/403 de dega.",
        code: j`@Configuration
public class WebConfig implements WebMvcConfigurer {
    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins("https://shop.com", "http://localhost:3000")
                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(true)
                .maxAge(3600);
    }
}

// Spring Security ke saath
http.cors(Customizer.withDefaults());     // CorsConfigurationSource bean use karega`,
        bad: ["`allowedOrigins(\"*\")` ke saath `allowCredentials(true)`: allowed nahi (error). Specific origins do, ya `allowedOriginPatterns`."],
        say: "\"WebMvcConfigurer.addCorsMappings se global; Security ho to http.cors() bhi.\"" },
      { n: 117, q: "What is a DTO?",
        a: "**Data Transfer Object**: sirf data le jaane wala simple object (API request/response ke liye), entity se alag. Java 16+ mein `record` perfect hai.",
        code: j`public record UserResponse(Long id, String name, String email) {
    public static UserResponse from(User u) {             // entity -> DTO
        return new UserResponse(u.getId(), u.getName(), u.getEmail());
    }
}
public record CreateUserRequest(@NotBlank String name, @Email String email, @Size(min = 8) String password) { }
// Bade projects mein MapStruct mapping generate karta hai`,
        say: "\"API ke liye data carrier; entity ko seedha expose nahi karte.\"" },
      { n: 118, q: "Why is DTO used?", star: true,
        pts: [
          "**Security:** entity ke sensitive fields (password, internal flags) bahar nahi jaate. Mass-assignment se bachav (client `role=ADMIN` nahi bhej sakta).",
          "**Decoupling:** DB schema badle to API contract nahi tootega.",
          "**Lazy loading problems** se bachav: entity serialize karne pe `LazyInitializationException` ya infinite recursion (bidirectional relations).",
          "Har use case ke hisaab se shape: create request, update request, list response alag.",
          "Validation request DTO pe, entity clean.",
        ],
        a: "Main wajah:",
        say: "\"Security, decoupling aur lazy-loading/recursion issues se bachne ke liye; API contract DB schema se alag.\"" },
      { n: 119, q: "Entity vs DTO?",
        table: [
          ["Point", "Entity", "DTO"],
          ["Represent", "DB table (@Entity)", "API ka data (request/response)"],
          ["Managed by", "JPA / Hibernate (persistence context)", "Koi nahi, plain object"],
          ["Relations / lazy loading", "Haan", "Nahi (flat data)"],
          ["Validation", "DB constraints", "Input validation (@Valid)"],
          ["Badalta hai jab", "Schema badle", "API contract badle"],
          ["Layer", "Service / Repository", "Controller boundary"],
        ],
        say: "\"Entity = DB ka roop, DTO = API ka roop; controller entity return nahi karta.\"" },
      { n: 120, q: "What is API Versioning?",
        a: "Purane clients ko tode bina API mein breaking changes lana. Tareeke:",
        pts: [
          "**URI:** `/api/v1/users`, `/api/v2/users` (sabse common, simple, cache-friendly).",
          "**Request param:** `/api/users?version=2`.",
          "**Header:** `X-API-Version: 2`.",
          "**Media type (content negotiation):** `Accept: application/vnd.shop.v2+json`.",
        ],
        code: j`@RestController
@RequestMapping("/api/v1/users")
public class UserControllerV1 { ... }

@RestController
@RequestMapping("/api/v2/users")              // naya response format
public class UserControllerV2 { ... }

@GetMapping(value = "/users", headers = "X-API-Version=2")   // header versioning`,
        say: "\"URI versioning (/v1, /v2) sabse common; header/media-type versioning cleaner URL ke liye. Purana version deprecate karke time do.\"" },
    ],
    end: [
      { t: "sub", x: "Poora CRUD controller ek jagah (Level 3 ka saar)" },
      { t: "code", kind: "syntax", title: "Production-style REST controller", x: j`@RestController
@RequestMapping("/api/v1/products")
@RequiredArgsConstructor                                         // Lombok: constructor injection
public class ProductController {
    private final ProductService service;

    @GetMapping
    public Page<ProductResponse> list(@RequestParam(required = false) String category,
                                      @PageableDefault(size = 20, sort = "name") Pageable pageable) {
        return service.list(category, pageable);
    }

    @GetMapping("/{id}")
    public ProductResponse get(@PathVariable Long id) {
        return service.get(id);                                   // not found -> exception -> 404 (advice)
    }

    @PostMapping
    public ResponseEntity<ProductResponse> create(@Valid @RequestBody CreateProductRequest req) {
        ProductResponse p = service.create(req);
        return ResponseEntity.created(URI.create("/api/v1/products/" + p.id())).body(p);
    }

    @PutMapping("/{id}")
    public ProductResponse update(@PathVariable Long id, @Valid @RequestBody UpdateProductRequest req) {
        return service.update(id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}` },
    ],
  },

  // ------------------------------------------------------------ s7
  {
    title: "Level 4: JPA, Hibernate, repositories (Q121-Q140)",
    topics: [
      { n: 121, q: "What is JPA?",
        a: "**Jakarta Persistence API**: Java objects ko relational DB mein save/load karne ki **specification** (rules + interfaces + annotations: `@Entity`, `EntityManager`, JPQL). Khud kuch nahi karta; implementation chahiye (Hibernate, EclipseLink). Boot 3 mein package `jakarta.persistence` (pehle `javax.persistence`).",
        say: "\"ORM ki specification; Hibernate uska implementation.\"" },
      { n: 122, q: "What is Hibernate?",
        a: "Sabse popular **ORM framework** aur JPA ka implementation (Spring Boot ka default). SQL generate karta hai, caching (first/second level), lazy loading, dirty checking, dialects (MySQL, PostgreSQL) deta hai.",
        say: "\"JPA ka default implementation; SQL generate karta hai aur object-table mapping sambhalta hai.\"" },
      { n: 123, q: "JPA vs Hibernate?",
        table: [
          ["Point", "JPA", "Hibernate"],
          ["Kya hai", "Specification (interface)", "Implementation (framework)"],
          ["Main API", "EntityManager", "Session (EntityManager bhi implement karta hai)"],
          ["Query language", "JPQL", "HQL (JPQL ka superset)"],
          ["Extra features", "Standard hi", "Extra: @BatchSize, filters, 2nd-level cache options, natural id"],
        ],
        note: "Code JPA annotations/interfaces pe likho taaki provider badal sako; Hibernate-specific features sirf zaroorat pe.",
        say: "\"JPA rules hain, Hibernate un rules ko follow karne wala engine.\"" },
      { n: 124, q: "What is ORM?",
        a: "**Object-Relational Mapping**: Java class <-> table, object <-> row, field <-> column, references <-> foreign keys. SQL aur JDBC boilerplate (ResultSet mapping) ki jagah objects ke saath kaam.",
        say: "\"Objects ko tables se map karna taaki SQL/JDBC boilerplate na likhna pade.\"" },
      { n: 125, q: "What is an Entity?",
        a: "Woh Java class jo DB table ko represent kare aur JPA manage kare. Zaroori: `@Entity`, `@Id`, **no-arg constructor** (public/protected), class `final` nahi (proxies ke liye).",
        code: j`@Entity
@Table(name = "products", indexes = @Index(columnList = "category"))
public class Product {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(precision = 10, scale = 2)
    private BigDecimal price;

    @Enumerated(EnumType.STRING)             // ORDINAL nahi: enum order badla to data kharab
    private Category category;

    @Version                                  // optimistic locking
    private Integer version;

    @CreationTimestamp
    private Instant createdAt;

    protected Product() { }                   // JPA ke liye
    // getters / setters
}`,
        say: "\"Table ko represent karne wali managed class: @Entity, @Id, no-arg constructor.\"" },
      { n: 126, q: "What is @Entity?",
        a: "Class ko JPA entity mark karta hai (persistence ke liye managed). Entity naam JPQL mein use hota hai (`@Entity(name = \"...\")`).",
        say: "\"Class ko JPA managed entity banata hai.\"" },
      { n: 127, q: "What is @Table?",
        a: "Table ka naam, schema, unique constraints, indexes batata hai. Na lagao to table ka naam class ke naam se (Boot ki naming strategy se `snake_case`).",
        code: j`@Table(name = "app_users", uniqueConstraints = @UniqueConstraint(columnNames = "email"))`,
        say: "\"Table ka naam aur constraints customize karta hai.\"" },
      { n: 128, q: "What is @Id?",
        a: "Primary key field. Har entity mein zaroori. Composite key ke liye `@EmbeddedId` ya `@IdClass`.",
        say: "\"Primary key mark karta hai.\"" },
      { n: 129, q: "What is @GeneratedValue?",
        a: "Primary key ki value **automatic generate** karo; `strategy` batata hai kaise.",
        say: "\"Primary key auto-generate; strategy se tareeka.\"" },
      { n: 130, q: "What is GenerationType?",
        a: "Enum jo id generation ka tareeka batata hai: `@GeneratedValue(strategy = GenerationType.X)`.",
        say: "\"Id generation strategy ka enum.\"" },
      { n: 131, q: "Types of GenerationType?",
        table: [
          ["Type", "Kaise", "Note"],
          ["AUTO (default)", "Provider decide kare", "Hibernate 6 mein aksar SEQUENCE"],
          ["IDENTITY", "DB auto-increment column", "MySQL common; JDBC batch inserts disable ho jaate hain"],
          ["SEQUENCE", "DB sequence (allocationSize se ek baar mein kai ids)", "PostgreSQL/Oracle; batching ke liye best"],
          ["TABLE", "Alag table mein counter", "Slow, avoid"],
          ["UUID (JPA 3.1)", "UUID generate", "Distributed systems, guess nahi ho sakta"],
        ],
        say: "\"AUTO, IDENTITY, SEQUENCE, TABLE, UUID; bulk insert performance ke liye SEQUENCE better, IDENTITY batching tod deta hai.\"" },
      { n: 132, q: "What is a Repository?",
        a: "Data access layer ka abstraction. Spring Data mein sirf **interface** likho, implementation Spring runtime pe (proxy) bana deta hai: CRUD, paging, aur method naam se queries.",
        code: j`public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);                         // derived query
    List<User> findByActiveTrueAndCityOrderByNameAsc(String city);
    boolean existsByEmail(String email);
    long countByRole(Role role);
    List<User> findTop5ByOrderByCreatedAtDesc();
}`,
        say: "\"Interface likho, Spring Data implementation aur method-name queries bana deta hai.\"" },
      { n: 133, q: "What is JpaRepository?",
        a: "Spring Data JPA ka sabse feature-rich interface: CRUD + paging/sorting + JPA-specific methods (`flush()`, `saveAndFlush()`, `saveAll()`, `deleteAllInBatch()`, `getReferenceById()`), aur `List` return types.",
        say: "\"CRUD + paging + JPA-specific (flush, batch delete) sab ek saath.\"" },
      { n: 134, q: "What is CrudRepository?",
        a: "Basic CRUD interface: `save`, `saveAll`, `findById`, `findAll`, `existsById`, `count`, `deleteById`, `delete`. `findAll` `Iterable` deta hai (`ListCrudRepository` `List` deta hai).",
        say: "\"Basic CRUD operations wala base interface.\"" },
      { n: 135, q: "JpaRepository vs CrudRepository?",
        table: [
          ["Point", "CrudRepository", "JpaRepository"],
          ["Features", "Sirf CRUD", "CRUD + paging/sorting + JPA extras"],
          ["findAll return", "Iterable", "List"],
          ["flush / saveAndFlush / batch delete", "Nahi", "Haan"],
          ["Store", "Koi bhi Spring Data store (Mongo, Redis...)", "Sirf JPA"],
        ],
        note: "Hierarchy (Spring Data 3): `JpaRepository` extends `ListCrudRepository` + `ListPagingAndSortingRepository` (+ `QueryByExampleExecutor`).",
        say: "\"JpaRepository, CrudRepository ka JPA-specific superset hai; JPA project mein JpaRepository.\"" },
      { n: 136, q: "What is PagingAndSortingRepository?",
        a: "`findAll(Pageable)` aur `findAll(Sort)` deta hai. Bade data ko pages mein laana zaroori hai (poori table memory mein mat lao). Spring Data 3 mein yeh CrudRepository extend nahi karta, isliye dono saath extend karte hain (ya JpaRepository).",
        code: j`Pageable p = PageRequest.of(0, 20, Sort.by("price").descending());
Page<Product> page = productRepo.findAll(p);
page.getContent(); page.getTotalElements(); page.getTotalPages();

Page<Product> books = productRepo.findByCategory(Category.BOOKS, p);   // derived + paging
// Slice<T>: next page hai ya nahi, total count query nahi chalti (fast)`,
        say: "\"Pageable aur Sort support; bade results ke liye pagination.\"" },
      { n: 137, q: "What is @Query?",
        a: "Repository method pe **apni query** likho (JPQL by default, `nativeQuery = true` se SQL). Jab method naam bahut lamba ho jaaye ya join/aggregation chahiye.",
        code: j`public interface OrderRepository extends JpaRepository<Order, Long> {

    @Query("SELECT o FROM Order o WHERE o.customer.id = :customerId AND o.status = :status")
    List<Order> findByCustomerAndStatus(@Param("customerId") Long id, @Param("status") Status status);

    @Query("SELECT new com.app.dto.SalesSummary(o.status, COUNT(o), SUM(o.total)) FROM Order o GROUP BY o.status")
    List<SalesSummary> summary();                                    // DTO projection

    @Modifying(clearAutomatically = true)
    @Transactional
    @Query("UPDATE Order o SET o.status = 'CANCELLED' WHERE o.createdAt < :cutoff AND o.status = 'PENDING'")
    int cancelOld(@Param("cutoff") Instant cutoff);                   // update/delete ke liye @Modifying
}`,
        say: "\"Custom JPQL/SQL repository method pe; update/delete ke liye @Modifying.\"" },
      { n: 138, q: "What is JPQL?",
        a: "**Java Persistence Query Language**: SQL jaisi, par **entities aur fields** pe likhi jaati hai (tables/columns pe nahi). Database-independent: Hibernate dialect ke hisaab se SQL bana deta hai.",
        code: j`SELECT u FROM User u WHERE u.email = :email                  -- User = entity, email = field
SELECT o FROM Order o JOIN FETCH o.items WHERE o.id = :id      -- relation navigation`,
        ct: "JPQL",
        say: "\"Entity-based, DB-independent query language.\"" },
      { n: 139, q: "JPQL vs SQL?",
        table: [
          ["Point", "JPQL", "SQL (native)"],
          ["Kis pe", "Entity class + fields", "Tables + columns"],
          ["DB independent", "Haan", "Nahi (DB specific)"],
          ["Result", "Entities / DTOs (managed)", "Rows (map karna padta hai)"],
          ["DB-specific features", "Limited", "Sab (window functions, JSON ops, hints)"],
          ["Validation", "Startup pe query check", "Runtime pe hi pata"],
        ],
        say: "\"JPQL portable aur entity-based; native SQL DB-specific features aur complex reports ke liye.\"" },
      { n: 140, q: "What is a native query?",
        a: "Seedha database ka SQL: `@Query(value = \"...\", nativeQuery = true)`. Complex reporting, DB-specific functions, performance tuning ke liye. Result interface projection ya DTO mein le sakte ho.",
        code: j`public interface ProductStats { String getCategory(); Long getTotal(); }

@Query(value = """
        SELECT category, COUNT(*) AS total
        FROM products
        WHERE created_at > NOW() - INTERVAL 30 DAY
        GROUP BY category
        """, nativeQuery = true)
List<ProductStats> lastMonthStats();`,
        say: "\"DB ka raw SQL; powerful par portability chali jaati hai.\"" },
    ],
  },

  // ------------------------------------------------------------ s8
  {
    title: "Level 4: Transactions, relationships, N+1 (Q141-Q160)",
    topics: [
      { n: 141, q: "What is @Transactional?", star: true,
        a: [
          "Method (ya class) ko **ek transaction** mein chalata hai: sab kuch successful to **commit**, exception aaya to **rollback**. Spring ise **AOP proxy** se implement karta hai: proxy method se pehle transaction shuru karta hai, baad mein commit/rollback.",
          "Defaults: propagation `REQUIRED`, isolation DB ka default, rollback sirf **RuntimeException aur Error** pe (checked exception pe **nahi**, jab tak `rollbackFor` na do).",
        ],
        code: j`@Service
public class TransferService {
    @Transactional(rollbackFor = Exception.class)                  // checked pe bhi rollback
    public void transfer(Long fromId, Long toId, BigDecimal amount) {
        Account from = repo.findById(fromId).orElseThrow();
        Account to = repo.findById(toId).orElseThrow();
        from.debit(amount);                                         // dirty checking: save() ki zaroorat nahi
        to.credit(amount);
        if (amount.compareTo(LIMIT) > 0) throw new LimitExceededException();   // dono rollback
    }

    @Transactional(readOnly = true)                                 // read queries: flush off, optimizations
    public AccountDto get(Long id) { ... }
}`,
        run: j`import java.lang.reflect.*;

interface AccountService { void transfer(int amount); void outer(); }

class AccountServiceImpl implements AccountService {
    public void transfer(int amount) {
        System.out.println("   debit + credit " + amount);
        if (amount > 1000) throw new IllegalStateException("limit exceeded");
    }
    public void outer() {
        System.out.println("   outer() calls this.transfer(5000) directly");
        transfer(5000);                       // SELF-INVOCATION: proxy bypass!
    }
}

// Spring @Transactional jaisa proxy (JDK dynamic proxy)
AccountService real = new AccountServiceImpl();
AccountService proxy = (AccountService) Proxy.newProxyInstance(
    AccountService.class.getClassLoader(), new Class<?>[]{AccountService.class},
    (p, method, callArgs) -> {
        System.out.println("BEGIN transaction (" + method.getName() + ")");
        try {
            Object r = method.invoke(real, callArgs);
            System.out.println("COMMIT");
            return r;
        } catch (InvocationTargetException e) {
            System.out.println("ROLLBACK because " + e.getCause().getMessage());
            throw e.getCause();
        }
    });

proxy.transfer(500);
try { proxy.transfer(5000); } catch (IllegalStateException e) { System.out.println("caller got: " + e.getMessage()); }
System.out.println("-- self-invocation demo --");
try { proxy.outer(); } catch (IllegalStateException e) { System.out.println("caller got: " + e.getMessage()); }
System.out.println("Note: inner transfer() ne apna BEGIN nahi dikhaya: this.transfer() proxy se nahi guzra");`,
        rt: "@Transactional proxy simulation (commit, rollback, self-invocation)",
        bad: [
          "**Self-invocation:** same class ke andar `this.method()` call pe `@Transactional` kaam nahi karta (proxy bypass). Doosri bean mein move karo.",
          "`private` / `final` method pe `@Transactional`: proxy intercept nahi karta.",
          "Checked exception pe rollback expect kiya: default nahi hota, `rollbackFor` do.",
          "Exception ko catch karke nigal liya: proxy ko pata hi nahi chala, commit ho gaya.",
          "Controller pe transaction / bahut lamba transaction (HTTP call andar): DB connection der tak pakda rehta hai.",
        ],
        say: "\"Proxy-based declarative transaction: RuntimeException pe rollback, checked pe nahi. Self-invocation aur private methods pe kaam nahi karta.\"" },
      { n: 142, q: "What is a Transaction?",
        a: "Operations ka **ek unit** jo ya to **poora** hoga ya **bilkul nahi**. Bank transfer: debit aur credit dono, ya koi nahi.",
        say: "\"All-or-nothing unit of work.\"" },
      { n: 143, q: "What is ACID?",
        table: [
          ["Letter", "Matlab", "Example"],
          ["A: Atomicity", "Sab ya kuch nahi", "Debit hua to credit bhi, warna dono rollback"],
          ["C: Consistency", "Rules (constraints) hamesha valid", "Balance negative nahi, FK sahi"],
          ["I: Isolation", "Parallel transactions ek-doosre ko gadbad na karein", "Do log ek saath same seat book na karein"],
          ["D: Durability", "Commit ho gaya to crash ke baad bhi rahega", "Power cut ke baad bhi transfer saved"],
        ],
        note: "Isolation levels: READ_UNCOMMITTED (dirty read possible) < READ_COMMITTED (PostgreSQL/Oracle default) < REPEATABLE_READ (MySQL InnoDB default) < SERIALIZABLE (sabse safe, sabse slow).",
        say: "\"Atomicity, Consistency, Isolation, Durability.\"" },
      { n: 144, q: "What is Lazy Loading?",
        a: "Related data **tab load hota hai jab access ho**: `order.getItems()` call karne pe query chalti hai. Hibernate proxy/collection wrapper deta hai. Transaction/session band hone ke baad access kiya to **`LazyInitializationException`**.",
        say: "\"Related data access pe load; session band ho to LazyInitializationException.\"" },
      { n: 145, q: "What is Eager Loading?",
        a: "Parent ke saath related data **turant** load (join ya extra query). Zaroorat na ho tab bhi load hota hai, performance kharab aur N+1 ka source.",
        say: "\"Parent ke saath turant load; zyada data, careful.\"" },
      { n: 146, q: "What is @OneToOne?",
        a: "Ek row ka doosri table ki ek row se rishta: User <-> Profile. Default fetch **EAGER**. FK owning side pe (`@JoinColumn`).",
        code: j`@Entity
public class User {
    @Id @GeneratedValue private Long id;

    @OneToOne(cascade = CascadeType.ALL, fetch = FetchType.LAZY, orphanRemoval = true)
    @JoinColumn(name = "profile_id")                 // FK users table mein
    private Profile profile;
}`,
        say: "\"Ek-ek rishta; default EAGER, LAZY set karna better.\"" },
      { n: 147, q: "What is @OneToMany?",
        a: "Ek parent ke kai children: Order -> OrderItems. Default fetch **LAZY**. Aam taur pe bidirectional with `mappedBy` (FK child table mein).",
        code: j`@Entity
public class Order {
    @Id @GeneratedValue private Long id;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OrderItem> items = new ArrayList<>();

    public void addItem(OrderItem i) { items.add(i); i.setOrder(this); }   // dono side sync
    public void removeItem(OrderItem i) { items.remove(i); i.setOrder(null); }
}`,
        say: "\"Ek parent, kai children; default LAZY; mappedBy se bidirectional.\"" },
      { n: 148, q: "What is @ManyToOne?",
        a: "Kai children ek parent ki taraf: OrderItem -> Order. **Owning side** (FK column yahin, `@JoinColumn`). Default fetch **EAGER**: hamesha `LAZY` set karo.",
        code: j`@Entity
public class OrderItem {
    @Id @GeneratedValue private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id")                   // FK order_items table mein
    private Order order;
}`,
        say: "\"Owning side jahan FK hota hai; default EAGER, LAZY karo.\"" },
      { n: 149, q: "What is @ManyToMany?",
        a: "Dono taraf kai: Student <-> Course. **Join table** banti hai. `Set` use karo (List pe Hibernate delete+reinsert karta hai). Join table mein extra column chahiye (enrolledAt) to alag entity banao (do `@ManyToOne`).",
        code: j`@Entity
public class Student {
    @ManyToMany
    @JoinTable(name = "student_course",
               joinColumns = @JoinColumn(name = "student_id"),
               inverseJoinColumns = @JoinColumn(name = "course_id"))
    private Set<Course> courses = new HashSet<>();
}

@Entity
public class Course {
    @ManyToMany(mappedBy = "courses")
    private Set<Student> students = new HashSet<>();
}`,
        bad: ["`@ManyToMany` pe `CascadeType.REMOVE`: ek student delete kiya to courses bhi (aur doosre students ke links) ud jaate hain."],
        say: "\"Join table wala rishta; extra columns ho to alag entity.\"" },
      { n: 150, q: "What is mappedBy?",
        a: "Bidirectional relation mein **inverse (non-owning) side** pe likha jaata hai: \"FK ka maalik doosri side ka yeh field hai\". Isse Hibernate do baar FK manage nahi karta (extra join table / extra updates nahi). `mappedBy` ki value = owning side ke field ka naam.",
        say: "\"Inverse side batata hai ki relation owning side ka kaunsa field manage karta hai; FK wahi.\"" },
      { n: 151, q: "What is Cascade?",
        a: "Parent pe kiya operation **children pe bhi** apply: Order save kiya to items bhi save. `orphanRemoval = true`: collection se hataya child DB se bhi delete.",
        say: "\"Parent ka operation children tak propagate.\"" },
      { n: 152, q: "Types of Cascade?",
        table: [
          ["CascadeType", "Kya propagate hota hai"],
          ["PERSIST", "persist() / naya save"],
          ["MERGE", "merge() / detached update"],
          ["REMOVE", "Delete"],
          ["REFRESH", "DB se dobara load"],
          ["DETACH", "Persistence context se alag"],
          ["ALL", "Sab upar wale"],
        ],
        note: "Rule: cascade **parent -> child** (composition: Order -> Items) pe lagao, `@ManyToOne` (child -> parent) pe kabhi nahi.",
        say: "\"PERSIST, MERGE, REMOVE, REFRESH, DETACH, ALL; sirf parent se child ki taraf.\"" },
      { n: 153, q: "What is Fetch Type?",
        a: "Related data **kab load ho**: `FetchType.LAZY` ya `FetchType.EAGER`. Defaults: `@ManyToOne` / `@OneToOne` = **EAGER**, `@OneToMany` / `@ManyToMany` = **LAZY**.",
        say: "\"LAZY ya EAGER; ToOne default EAGER, ToMany default LAZY.\"" },
      { n: 154, q: "LAZY vs EAGER?", star: true,
        table: [
          ["Point", "LAZY", "EAGER"],
          ["Kab load", "Access pe", "Parent ke saath turant"],
          ["Performance", "Achha (sirf zaroori data)", "Faltu data + N+1 risk"],
          ["Risk", "LazyInitializationException", "Bhaari queries, memory"],
          ["Default", "@OneToMany, @ManyToMany", "@ManyToOne, @OneToOne"],
        ],
        note: "Best practice: **sab LAZY rakho**, jahan saath mein data chahiye wahan query level pe fetch karo (`JOIN FETCH`, `@EntityGraph`, DTO projection).",
        say: "\"Default sab LAZY, use case ke hisaab se JOIN FETCH / EntityGraph; EAGER mapping level pe avoid.\"" },
      { n: 155, q: "What is Hibernate Lifecycle?", star: true,
        a: "Entity ke 4 states:",
        table: [
          ["State", "Matlab", "Kaise pahunche"],
          ["Transient (New)", "new kiya, Hibernate ko pata nahi, DB mein nahi", "new Product()"],
          ["Persistent (Managed)", "Persistence context mein, changes auto-save (dirty checking)", "persist(), find(), query result"],
          ["Detached", "Pehle managed tha, ab context band/alag", "Transaction khatam, detach(), clear()"],
          ["Removed", "Delete ke liye mark, commit pe DELETE", "remove()"],
        ],
        after: [{ t: "code", kind: "diagram", x: j`   new          persist()          commit/close          merge()
 Transient ----------> Persistent ----------------> Detached ---------> Persistent
                          |  ^
                 remove() |  | persist() (again)
                          v  |
                        Removed ---- commit ----> DELETE in DB` }],
        say: "\"Transient, Persistent (managed), Detached, Removed; managed entity ke changes commit pe khud save hote hain.\"" },
      { n: 156, q: "What is Persistence Context?",
        a: "Managed entities ka **first-level cache** (har transaction / EntityManager ka apna). Ek transaction mein same id do baar `find()` karo to doosri baar DB query nahi chalti; ek row ka ek hi object (identity guarantee). Dirty checking bhi yahin hoti hai.",
        say: "\"Transaction-scoped first-level cache of managed entities; identity guarantee aur dirty checking.\"" },
      { n: 157, q: "What is EntityManager?",
        a: "JPA ka main interface jo persistence context se baat karta hai: `persist`, `find`, `merge`, `remove`, `createQuery`, `flush`, `detach`. Spring Data repositories andar se isi ko use karti hain. Inject: `@PersistenceContext private EntityManager em;` (thread-safe proxy milta hai).",
        code: j`@Repository
public class ReportDao {
    @PersistenceContext
    private EntityManager em;

    public List<Order> bigOrders(BigDecimal min) {
        return em.createQuery("SELECT o FROM Order o WHERE o.total > :min", Order.class)
                 .setParameter("min", min)
                 .setMaxResults(100)
                 .getResultList();
    }
}`,
        say: "\"Persistence context ka API: persist, find, merge, remove, query.\"" },
      { n: 158, q: "What is Dirty Checking?",
        a: "Managed entity load hote waqt Hibernate uska **snapshot** rakhta hai. Flush/commit pe current values ko snapshot se compare karta hai, jo badla uska **UPDATE khud** chala deta hai. Isliye transaction ke andar `save()` call ki zaroorat nahi.",
        run: j`class Product {
    Long id; String name; int price;
    Product(Long id, String name, int price) { this.id = id; this.name = name; this.price = price; }
    Object[] state() { return new Object[]{ name, price }; }
}

class MiniPersistenceContext {
    private final Map<Long, Product> managed = new LinkedHashMap<>();
    private final Map<Long, Object[]> snapshots = new HashMap<>();
    int queries = 0;

    Product find(Long id) {
        if (managed.containsKey(id)) { System.out.println("find(" + id + "): from 1st-level cache"); return managed.get(id); }
        queries++;
        System.out.println("find(" + id + "): SELECT * FROM product WHERE id=" + id);
        Product p = new Product(id, "Phone-" + id, 10000 * id.intValue());
        managed.put(id, p);
        snapshots.put(id, p.state());           // snapshot at load time
        return p;
    }

    void flush() {                              // commit pe
        for (Product p : managed.values()) {
            if (!Arrays.equals(p.state(), snapshots.get(p.id))) {
                queries++;
                System.out.println("flush: UPDATE product SET name='" + p.name + "', price=" + p.price + " WHERE id=" + p.id);
                snapshots.put(p.id, p.state());
            } else System.out.println("flush: product " + p.id + " unchanged, no SQL");
        }
    }
}

MiniPersistenceContext tx = new MiniPersistenceContext();
Product a = tx.find(1L);
Product b = tx.find(2L);
Product again = tx.find(1L);                    // cache hit
System.out.println("same object? " + (a == again));
a.price = 8999;                                 // sirf setter, save() nahi
tx.flush();
System.out.println("total SQL statements = " + tx.queries);`,
        rt: "Dirty checking + first-level cache simulation",
        say: "\"Load pe snapshot, flush pe compare, badle hue fields ka UPDATE automatic.\"" },
      { n: 159, q: "What is the N+1 Problem?", star: true,
        a: [
          "Ek query parents laane ke liye (**1**), phir har parent ke children ke liye **ek-ek query (N)**. 100 orders = 101 queries. Lazy collection ko loop mein access karne se (ya EAGER `@ManyToOne` se) hota hai.",
          "Pehchan: `spring.jpa.show-sql=true` / Hibernate statistics mein ek jaisi bahut saari SELECT queries.",
        ],
        code: j`List<Order> orders = orderRepo.findAll();            // 1 query
for (Order o : orders) {
    System.out.println(o.getItems().size());            // har order pe 1 query -> N
}`,
        ct: "N+1 kaise hota hai",
        run: j`class Db {
    int queries = 0;
    Map<Integer, List<String>> items = Map.of(1, List.of("pen", "book"), 2, List.of("bag"), 3, List.of("cap", "mug", "tee"));
    List<Integer> findAllOrders() { queries++; System.out.println("SQL: SELECT * FROM orders"); return List.of(1, 2, 3); }
    List<String> findItems(int orderId) {
        queries++; System.out.println("SQL: SELECT * FROM items WHERE order_id=" + orderId);
        return items.get(orderId);
    }
    Map<Integer, List<String>> findOrdersWithItems() {      // JOIN FETCH
        queries++; System.out.println("SQL: SELECT o.*, i.* FROM orders o JOIN items i ON i.order_id = o.id");
        return new TreeMap<>(items);
    }
}

Db db = new Db();
System.out.println("== Lazy loading in a loop (N+1) ==");
for (int id : db.findAllOrders()) System.out.println("order " + id + " -> " + db.findItems(id));
System.out.println("queries = " + db.queries);

db.queries = 0;
System.out.println("== JOIN FETCH ==");
db.findOrdersWithItems().forEach((id, it) -> System.out.println("order " + id + " -> " + it));
System.out.println("queries = " + db.queries);`,
        rt: "N+1 vs JOIN FETCH (query count)",
        say: "\"1 query parents ki + N queries children ki. JOIN FETCH, @EntityGraph, batch fetching ya DTO projection se solve.\"" },
      { n: 160, q: "How to solve the N+1 Problem?", star: true,
        a: "Tareeke (use case ke hisaab se):",
        pts: [
          "**JOIN FETCH** (JPQL): ek query mein parent + children.",
          "**@EntityGraph:** repository method pe batao kaunse relations saath laane hain.",
          "**Batch fetching:** `@BatchSize(size = 50)` ya `spring.jpa.properties.hibernate.default_batch_fetch_size=50`: N queries ki jagah N/50 (`WHERE order_id IN (...)`).",
          "**DTO projection:** sirf zaroori columns ek query mein.",
          "Mapping mein `@ManyToOne(fetch = LAZY)`.",
          "Pagination + collection JOIN FETCH = Hibernate memory mein paging karta hai (warning HHH90003004). Wahan pehle ids page karo, phir fetch karo, ya batch size.",
        ],
        code: j`public interface OrderRepository extends JpaRepository<Order, Long> {

    @Query("SELECT DISTINCT o FROM Order o JOIN FETCH o.items WHERE o.status = :status")
    List<Order> findWithItems(@Param("status") Status status);          // 1 query

    @EntityGraph(attributePaths = { "items", "customer" })
    List<Order> findByCustomerId(Long customerId);                       // 1 query with joins

    @Query("SELECT new com.app.dto.OrderSummary(o.id, c.name, SIZE(o.items)) FROM Order o JOIN o.customer c")
    List<OrderSummary> summaries();                                      // DTO projection
}

# application.properties: batch fetching globally
spring.jpa.properties.hibernate.default_batch_fetch_size=50`,
        say: "\"JOIN FETCH ya @EntityGraph se ek query; bade collections ke liye batch size; read-only screens ke liye DTO projection.\"" },
    ],
  },
];
