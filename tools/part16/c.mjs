// Part 16: sections 9-11 (Level 5: security, caching + microservices, docker + testing + deploy).
const j = (s, ...v) => String.raw(s, ...v).replaceAll("$~{", "${");   // $~{ = literal ${ in code

export const sections = [
  // ------------------------------------------------------------ s9
  {
    title: "Level 5: Spring Security + JWT (Q161-Q176)",
    topics: [
      { n: 161, q: "What is Spring Boot Security?",
        a: "Spring Boot mein `spring-boot-starter-security` jodte hi Spring Security **auto-configure** ho jaata hai: saare endpoints protected, ek default user (`user` + console pe random password), form login + HTTP Basic, CSRF protection, security headers. Phir hum `SecurityFilterChain` bean se apne rules dete hain.",
        say: "\"Starter jodte hi secure-by-default; SecurityFilterChain bean se customize.\"" },
      { n: 162, q: "What is Spring Security?",
        a: "Spring ka framework jo **authentication, authorization** aur common attacks (CSRF, session fixation, clickjacking) se protection deta hai. Andar se yeh **Servlet filters ki chain** hai (`DelegatingFilterProxy` -> `FilterChainProxy` -> `SecurityFilterChain`), jo DispatcherServlet se **pehle** chalti hai.",
        code: j`@Configuration
@EnableWebSecurity
@EnableMethodSecurity                                    // @PreAuthorize ke liye
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http, JwtAuthFilter jwtFilter) throws Exception {
        return http
            .csrf(csrf -> csrf.disable())                // stateless REST + JWT (cookies nahi)
            .cors(Customizer.withDefaults())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/auth/**", "/actuator/health").permitAll()
                .requestMatchers(HttpMethod.DELETE, "/api/**").hasRole("ADMIN")
                .requestMatchers("/api/admin/**").hasAuthority("ADMIN_WRITE")
                .anyRequest().authenticated())
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
            .build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(); }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration cfg) throws Exception {
        return cfg.getAuthenticationManager();
    }
}`,
        ct: "SecurityConfig (Spring Boot 3 / Security 6 style)",
        say: "\"Filter chain based framework for authentication, authorization aur attack protection; DispatcherServlet se pehle chalta hai.\"" },
      { n: 163, q: "What is Authentication?",
        a: "**\"Tum kaun ho?\"** User ki pehchaan verify karna: username/password, OTP, JWT token, OAuth2 (Google login). Spring mein `AuthenticationManager` -> `AuthenticationProvider` (e.g. `DaoAuthenticationProvider` = UserDetailsService + PasswordEncoder). Fail = **401**.",
        say: "\"Identity verify karna; fail pe 401.\"" },
      { n: 164, q: "What is Authorization?",
        a: "**\"Tumhe kya karne ki permission hai?\"** Authentication ke baad, roles/authorities ke basis pe access decide karna. URL level (`authorizeHttpRequests`) ya method level (`@PreAuthorize(\"hasRole('ADMIN')\")`). Fail = **403**.",
        code: j`@PreAuthorize("hasRole('ADMIN') or #userId == authentication.principal.id")
public UserDto getProfile(Long userId) { ... }`,
        say: "\"Permission check; fail pe 403.\"" },
      { n: 165, q: "Authentication vs Authorization?", star: true,
        table: [
          ["Point", "Authentication", "Authorization"],
          ["Sawaal", "Kaun ho?", "Kya kar sakte ho?"],
          ["Kab", "Pehle", "Authentication ke baad"],
          ["Kaise", "Password, OTP, JWT, OAuth2", "Roles, authorities, policies"],
          ["Fail status", "401 Unauthorized", "403 Forbidden"],
          ["Example", "Office gate pe ID card check", "Server room mein jaane ki permission"],
        ],
        say: "\"Authentication = identity (401), Authorization = permission (403); pehle authentication.\"" },
      { n: 166, q: "What is JWT?", star: true,
        a: [
          "**JSON Web Token**: ek compact, signed token jisme user ki info (claims) hoti hai. Format: `header.payload.signature` (teeno Base64URL).",
          "**Header:** algorithm (HS256 / RS256). **Payload:** claims: `sub` (user), `roles`, `iat` (issued at), `exp` (expiry). **Signature:** header + payload ko secret key se sign: koi payload badle to signature match nahi karega.",
          "Payload **encrypted nahi**, sirf encoded hai: koi bhi decode karke padh sakta hai. Password / sensitive data kabhi mat daalo.",
        ],
        say: "\"Signed, self-contained token: header.payload.signature; stateless auth ke liye; payload readable hai, isliye secret data nahi.\"" },
      { n: 167, q: "How does JWT work?", star: true,
        a: "Flow:",
        how: [
          "Client `POST /api/auth/login` (username, password).",
          "Server `AuthenticationManager` se verify karta hai, phir JWT banata hai (sub, roles, exp) aur secret se sign karta hai.",
          "Client token store karta hai aur har request mein header bhejta hai: `Authorization: Bearer <token>`.",
          "Server ka **JWT filter** (OncePerRequestFilter) token nikalta hai, **signature aur expiry verify** karta hai, user load karke `SecurityContextHolder` mein Authentication set karta hai.",
          "Aage authorization rules apply hote hain. Server pe koi session nahi (**stateless**), isliye horizontally scale karna aasan.",
          "Short-lived access token (15 min) + long-lived **refresh token** (DB mein, revoke ho sake).",
        ],
        run: j`import javax.crypto.Mac;
import java.security.MessageDigest;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;

class Jwt {
    static final byte[] SECRET = "my-256-bit-secret-key-for-demo-only!!".getBytes(StandardCharsets.UTF_8);
    static final Base64.Encoder ENC = Base64.getUrlEncoder().withoutPadding();

    static String sign(String data) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(SECRET, "HmacSHA256"));
        return ENC.encodeToString(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
    }

    static String create(String user, String roles, long now, long ttl) throws Exception {
        String header = ENC.encodeToString("{\"alg\":\"HS256\",\"typ\":\"JWT\"}".getBytes(StandardCharsets.UTF_8));
        String payload = ENC.encodeToString(("{\"sub\":\"" + user + "\",\"roles\":\"" + roles + "\",\"exp\":" + (now + ttl) + "}")
                .getBytes(StandardCharsets.UTF_8));
        return header + "." + payload + "." + sign(header + "." + payload);
    }

    // JWT filter ka kaam: signature + expiry check
    static String verify(String token, long now) throws Exception {
        String[] p = token.split("\\.");
        if (p.length != 3) return "401: malformed token";
        if (!MessageDigest.isEqual(sign(p[0] + "." + p[1]).getBytes(), p[2].getBytes())) return "401: invalid signature (tampered)";
        String json = new String(Base64.getUrlDecoder().decode(p[1]), StandardCharsets.UTF_8);
        long exp = Long.parseLong(json.replaceAll(".*\"exp\":(\\d+).*", "$1"));
        if (now > exp) return "401: token expired";
        return "200: authenticated " + json;
    }
}

long now = 1_700_000_000L;
String token = Jwt.create("ravi", "ROLE_USER", now, 900);       // 15 min
String[] parts = token.split("\\.");
System.out.println("header  = " + new String(Base64.getUrlDecoder().decode(parts[0])));
System.out.println("payload = " + new String(Base64.getUrlDecoder().decode(parts[1])) + "   <- koi bhi padh sakta hai!");
System.out.println(Jwt.verify(token, now + 60));

String fakePayload = Base64.getUrlEncoder().withoutPadding()
        .encodeToString(("{\"sub\":\"ravi\",\"roles\":\"ROLE_ADMIN\",\"exp\":" + (now + 900) + "}").getBytes());
System.out.println(Jwt.verify(parts[0] + "." + fakePayload + "." + parts[2], now + 60));   // role badla
System.out.println(Jwt.verify(token, now + 1000));                                         // 15 min baad`,
        rt: "JWT banao, verify karo, tampering aur expiry pakdo (HmacSHA256)",
        codes: [{ t: "JwtService (jjwt library)", x: j`@Service
public class JwtService {
    @Value("$~{app.jwt.secret}") private String secret;              // env / vault se, code mein nahi
    @Value("$~{app.jwt.ttl:15m}") private Duration ttl;

    private SecretKey key() { return Keys.hmacShaKeyFor(Decoders.BASE64.decode(secret)); }

    public String generate(UserDetails user) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(user.getUsername())
                .claim("roles", user.getAuthorities().stream().map(GrantedAuthority::getAuthority).toList())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(ttl)))
                .signWith(key())
                .compact();
    }

    public String extractUsername(String token) {
        return Jwts.parser().verifyWith(key()).build()
                   .parseSignedClaims(token).getPayload().getSubject();   // signature + expiry check, warna exception
    }
}` }],
        say: "\"Login pe signed token, har request mein Bearer header, filter signature aur expiry verify karke SecurityContext set karta hai. Stateless; refresh token se renewal.\"" },
      { n: 168, q: "What is a Filter?",
        a: "Servlet API ka component jo request ko **controller se pehle** aur response ko **baad mein** intercept karta hai (logging, auth, CORS, request id, compression). Chain mein chalte hain: `chain.doFilter()` se aage bhejo. Filter (Servlet level, Spring ke bahar bhi) vs **Interceptor** (Spring MVC level, handler pata hota hai).",
        code: j`@Component
@Order(1)
public class RequestIdFilter implements Filter {
    @Override
    public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain) throws IOException, ServletException {
        String id = UUID.randomUUID().toString();
        MDC.put("requestId", id);                         // logs mein request id
        ((HttpServletResponse) res).setHeader("X-Request-Id", id);
        try { chain.doFilter(req, res); }                 // aage bhejo
        finally { MDC.clear(); }
    }
}`,
        say: "\"Request/response ko controller se pehle-baad intercept karne wala servlet component; Security isi pe bani hai.\"" },
      { n: 169, q: "What is OncePerRequestFilter?",
        a: "Spring ka base filter jo guarantee karta hai ki ek request pe filter **sirf ek baar** chale (forward/include/error dispatch pe dobara nahi). JWT filter ise extend karta hai.",
        code: j`@Component
@RequiredArgsConstructor
public class JwtAuthFilter extends OncePerRequestFilter {
    private final JwtService jwt;
    private final UserDetailsService users;

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String header = req.getHeader("Authorization");
        if (header == null || !header.startsWith("Bearer ")) { chain.doFilter(req, res); return; }

        String username = jwt.extractUsername(header.substring(7));          // invalid -> exception
        if (username != null && SecurityContextHolder.getContext().getAuthentication() == null) {
            UserDetails user = users.loadUserByUsername(username);
            var auth = new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities());
            auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(req));
            SecurityContextHolder.getContext().setAuthentication(auth);      // logged in for this request
        }
        chain.doFilter(req, res);
    }
}`,
        say: "\"Har request pe ek hi baar chalne wala filter; JWT validation isi mein.\"" },
      { n: 170, q: "What is SecurityContext?",
        a: "Current request ke logged-in user ki **Authentication** rakhta hai. `SecurityContextHolder` ise **ThreadLocal** mein store karta hai (default), isliye same thread mein kahin bhi access. `@Async` / naye threads mein by default nahi jaata.",
        code: j`Authentication auth = SecurityContextHolder.getContext().getAuthentication();
String username = auth.getName();

@GetMapping("/me")                                         // controller mein seedha
public UserDto me(@AuthenticationPrincipal UserDetails user) { ... }`,
        say: "\"Current user ka Authentication, ThreadLocal mein, SecurityContextHolder se access.\"" },
      { n: 171, q: "What is UserDetails?",
        a: "Spring Security ka interface jo user represent karta hai: `getUsername()`, `getPassword()`, `getAuthorities()`, `isEnabled()`, `isAccountNonLocked()`... Apni User entity ise implement kar sakti hai ya `User.withUsername(...)` builder.",
        say: "\"Security ke liye user ka standard roop: username, password, authorities, status flags.\"" },
      { n: 172, q: "What is UserDetailsService?",
        a: "Interface with ek method `loadUserByUsername(String)`: DB se user laake `UserDetails` return karo (nahi mila to `UsernameNotFoundException`). `DaoAuthenticationProvider` isse user laata hai aur PasswordEncoder se password match karta hai.",
        code: j`@Service
@RequiredArgsConstructor
public class AppUserDetailsService implements UserDetailsService {
    private final UserRepository repo;

    @Override
    public UserDetails loadUserByUsername(String email) {
        AppUser u = repo.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));
        return User.withUsername(u.getEmail())
                .password(u.getPasswordHash())                // BCrypt hash
                .roles(u.getRole().name())                    // "ADMIN" -> ROLE_ADMIN
                .disabled(!u.isActive())
                .build();
    }
}`,
        say: "\"Username se user load karne ka contract; authentication provider ise use karta hai.\"" },
      { n: 173, q: "What is a Password Encoder?",
        a: "Password ko **one-way hash** mein badalta hai (`encode`) aur login pe match karta hai (`matches(raw, hash)`). Plain text password kabhi store nahi karte. `DelegatingPasswordEncoder` hash ke aage `{bcrypt}` prefix lagake algorithm badalna aasan banata hai.",
        say: "\"Password ko one-way hash karta hai aur match karta hai; plain text kabhi nahi.\"" },
      { n: 174, q: "What is BCrypt?",
        a: "Password hashing algorithm: har password ke saath **random salt** (same password ke alag hash), aur **cost factor / strength** (default 10) se jaan-boojh ke slow, taaki brute force mehenga ho. Hash ke andar hi salt aur cost store hote hain: `$2a$10$...`. Alternatives: Argon2, PBKDF2, SCrypt.",
        code: j`PasswordEncoder enc = new BCryptPasswordEncoder(12);
String hash = enc.encode("secret123");      // $2a$12$Kx... (har baar alag)
enc.matches("secret123", hash);             // true
enc.matches("wrong", hash);                 // false`,
        say: "\"Salted, adaptive (slow) hash; same password ke alag hashes; brute force mushkil.\"" },
      { n: 175, q: "What is a Role?",
        a: "User ka **group / job title**: ADMIN, USER, MANAGER. Spring mein role bhi ek authority hai jiske aage `ROLE_` prefix hota hai. `hasRole(\"ADMIN\")` andar `ROLE_ADMIN` check karta hai.",
        say: "\"Coarse-grained group (ADMIN, USER); ROLE_ prefix wali authority.\"" },
      { n: 176, q: "What is an Authority?",
        a: "Fine-grained **permission**: `ORDER_READ`, `ORDER_DELETE`. `GrantedAuthority` interface. `hasAuthority(\"ORDER_DELETE\")` exact string match (koi prefix nahi). Common design: role ke andar kai authorities.",
        table: [
          ["", "Role", "Authority"],
          ["Granularity", "Coarse (job)", "Fine (action)"],
          ["Example", "ROLE_ADMIN", "PRODUCT_DELETE"],
          ["Check", "hasRole('ADMIN')", "hasAuthority('PRODUCT_DELETE')"],
        ],
        say: "\"Authority = specific permission; role = ROLE_ prefix wali authority jo group dikhati hai.\"" },
    ],
  },

  // ------------------------------------------------------------ s10
  {
    title: "Level 5: Caching, Redis, microservices (Q177-Q190)",
    topics: [
      { n: 177, q: "What is Spring Boot Caching?",
        a: "Mehenge method calls (DB, remote API) ka result **cache** mein rakhna, agli baar same input pe seedha cache se. Spring ka **cache abstraction** (`@EnableCaching` + annotations) provider-independent hai: ConcurrentHashMap (default), Caffeine (local), Redis (distributed). AOP proxy se kaam karta hai (self-invocation pe nahi).",
        code: j`@SpringBootApplication
@EnableCaching
public class App { }

spring.cache.type=redis
spring.cache.redis.time-to-live=10m`,
        say: "\"Annotation-based cache abstraction; provider pluggable (Caffeine local, Redis distributed).\"" },
      { n: 178, q: "What is @Cacheable?",
        a: "Method call se pehle cache check: **key mili to method chalta hi nahi**, cached value return. Nahi mili to method chalao aur result cache mein daalo.",
        code: j`@Service
public class ProductService {
    @Cacheable(value = "products", key = "#id", unless = "#result == null")
    public ProductDto get(Long id) {
        return repo.findById(id).map(ProductDto::from).orElse(null);   // sirf cache miss pe
    }

    @CachePut(value = "products", key = "#result.id")                 // hamesha chalao + cache update
    public ProductDto update(Long id, UpdateRequest r) { ... }
}`,
        run: j`class ProductRepo {
    int dbCalls = 0;
    String findById(int id) { dbCalls++; System.out.println("   DB query for product " + id); return "Product-" + id; }
}

class CachingProxy {                              // @Cacheable / @CacheEvict ka andar ka kaam
    private final Map<Integer, String> cache = new HashMap<>();
    private final ProductRepo repo;
    CachingProxy(ProductRepo repo) { this.repo = repo; }

    String get(int id) {                          // @Cacheable("products")
        if (cache.containsKey(id)) { System.out.println("cache HIT  " + id); return cache.get(id); }
        System.out.println("cache MISS " + id);
        String v = repo.findById(id);
        cache.put(id, v);
        return v;
    }
    void update(int id) {                         // @CacheEvict(key = "#id")
        System.out.println("update " + id + " -> evict from cache");
        cache.remove(id);
    }
}

ProductRepo repo = new ProductRepo();
CachingProxy service = new CachingProxy(repo);
service.get(1); service.get(1); service.get(2); service.get(1);
service.update(1);
service.get(1);
System.out.println("DB calls = " + repo.dbCalls + " (6 requests)");`,
        rt: "@Cacheable + @CacheEvict simulation",
        say: "\"Cache hit pe method skip; key SpEL se; null results ke liye unless.\"" },
      { n: 179, q: "What is @CacheEvict?",
        a: "Data badla/delete hua to cache se **purani entry hatao** (stale data se bachne ke liye). `allEntries = true` se poora cache saaf. `beforeInvocation = true` se method se pehle.",
        code: j`@CacheEvict(value = "products", key = "#id")
public void delete(Long id) { repo.deleteById(id); }

@CacheEvict(value = "products", allEntries = true)
@Scheduled(fixedRate = 3_600_000)
public void clearHourly() { }`,
        say: "\"Update/delete pe stale entries hatana; allEntries se poora cache.\"" },
      { n: 180, q: "What is Redis?",
        a: "**In-memory key-value data store** (bahut fast, sub-millisecond). Data structures: String, Hash, List, Set, Sorted Set, Streams. Use: **distributed cache** (kai app instances ek hi cache share karein), session store, rate limiting, leaderboard, distributed lock, pub/sub. Persistence (RDB/AOF) bhi optional.",
        say: "\"Fast in-memory key-value store; microservices mein shared cache, sessions, rate limiting, locks.\"" },
      { n: 181, q: "How to integrate Redis with Spring Boot?",
        a: "Steps:",
        how: [
          "`spring-boot-starter-data-redis` (Lettuce client) + `spring-boot-starter-cache`.",
          "Connection properties do.",
          "`@EnableCaching` + `spring.cache.type=redis` se `@Cacheable` Redis mein jayega (cached class Serializable ho ya JSON serializer configure karo).",
          "Seedha use: `RedisTemplate` / `StringRedisTemplate`.",
        ],
        code: j`spring.data.redis.host=localhost
spring.data.redis.port=6379
spring.cache.type=redis
spring.cache.redis.time-to-live=10m

@Configuration
public class RedisConfig {
    @Bean
    public RedisCacheConfiguration cacheConfig() {
        return RedisCacheConfiguration.defaultCacheConfig()
                .entryTtl(Duration.ofMinutes(10))
                .serializeValuesWith(RedisSerializationContext.SerializationPair
                        .fromSerializer(new GenericJackson2JsonRedisSerializer()));   // JSON, Java serialization nahi
    }
}

@Service
@RequiredArgsConstructor
public class OtpService {
    private final StringRedisTemplate redis;
    public void save(String phone, String otp) { redis.opsForValue().set("otp:" + phone, otp, Duration.ofMinutes(5)); }
    public String get(String phone) { return redis.opsForValue().get("otp:" + phone); }
}`,
        say: "\"starter-data-redis + cache.type=redis; TTL aur JSON serializer configure; direct kaam ke liye RedisTemplate.\"" },
      { n: 182, q: "What are Microservices?", star: true,
        a: [
          "Application ko **chhote, independent services** mein todna, har ek ek business capability (user, order, payment) ka owner, **apna database**, alag deploy aur scale. Aapas mein REST/gRPC ya messaging (Kafka) se baat.",
          "Fayde: independent deploy/scale, team autonomy, fault isolation, alag tech. Nuksaan: distributed complexity (network failures, data consistency, monitoring, testing).",
        ],
        table: [
          ["Point", "Monolith", "Microservices"],
          ["Deploy", "Ek unit", "Har service alag"],
          ["Scale", "Poora app", "Sirf zaroori service"],
          ["Database", "Ek shared", "Har service ka apna"],
          ["Failure", "Ek bug poora app gira sakta hai", "Isolation (circuit breaker ke saath)"],
          ["Complexity", "Code mein", "Network / operations mein"],
        ],
        after: [{ t: "p", x: "Spring Cloud tools: **Eureka** (discovery), **Spring Cloud Gateway**, **OpenFeign**, **Spring Cloud LoadBalancer**, **Resilience4j**, **Config Server**, **Micrometer Tracing** (Zipkin)." }],
        say: "\"Business capability ke hisaab se independently deployable services, har ek ka apna DB; trade-off: distributed complexity.\"" },
      { n: 183, q: "What is Eureka Server?",
        a: "Netflix Eureka (Spring Cloud) ka **service registry**: har service start pe apna naam + address register karti hai aur heartbeat bhejti hai. Doosri services naam se (`payment-service`) address dhundhti hain, hard-coded IP nahi. (Kubernetes mein aam taur pe Kubernetes Service / DNS yahi kaam karta hai.)",
        code: j`@SpringBootApplication
@EnableEurekaServer
public class DiscoveryServer { }

server.port=8761
eureka.client.register-with-eureka=false
eureka.client.fetch-registry=false`,
        say: "\"Service registry: services register karti hain, naam se ek-doosre ko dhundhti hain.\"" },
      { n: 184, q: "What is Eureka Client?",
        a: "Woh microservice jo Eureka Server pe **register** hoti hai aur registry se doosri services ka address leti hai. `spring-cloud-starter-netflix-eureka-client` jodo, server URL do: auto-register.",
        code: j`spring.application.name=order-service
eureka.client.service-url.defaultZone=http://localhost:8761/eureka`,
        say: "\"Registry pe register hone wali aur usse lookup karne wali service.\"" },
      { n: 185, q: "What is an API Gateway?", star: true,
        a: "Saare clients ke liye **single entry point**: request ko sahi microservice pe route karta hai, aur cross-cutting kaam ek jagah: authentication (JWT validate), rate limiting, CORS, logging, request/response transform, load balancing. Spring Cloud Gateway (reactive), ya Kong, AWS API Gateway, Nginx.",
        code: j`spring:
  cloud:
    gateway:
      routes:
        - id: orders
          uri: lb://order-service            # lb = Eureka se load-balanced
          predicates:
            - Path=/api/orders/**
          filters:
            - StripPrefix=1
            - name: RequestRateLimiter
              args:
                redis-rate-limiter.replenishRate: 10
                redis-rate-limiter.burstCapacity: 20`,
        ct: "Spring Cloud Gateway (application.yml)",
        say: "\"Single entry point: routing, auth, rate limiting, logging ek jagah; clients ko internal services nahi dikhti.\"" },
      { n: 186, q: "What is Load Balancing?",
        a: "Requests ko ek service ke **kai instances mein baantna** taaki load barabar ho aur ek instance gire to baaki sambhal lein. **Server-side:** Nginx, AWS ALB, Kubernetes Service. **Client-side:** Spring Cloud LoadBalancer (Ribbon ki jagah) registry se instances leke khud choose karta hai. Algorithms: round robin, random, least connections, weighted.",
        run: j`class RoundRobinBalancer {
    private final List<String> instances;
    private int next = 0;
    RoundRobinBalancer(List<String> instances) { this.instances = new ArrayList<>(instances); }

    synchronized String choose() {
        String s = instances.get(next % instances.size());
        next++;
        return s;
    }
    synchronized void markDown(String s) { instances.remove(s); System.out.println("!! " + s + " failed health check, removed"); }
}

RoundRobinBalancer lb = new RoundRobinBalancer(List.of("order-1:8081", "order-2:8082", "order-3:8083"));
for (int i = 1; i <= 4; i++) System.out.println("request " + i + " -> " + lb.choose());
lb.markDown("order-2:8082");
for (int i = 5; i <= 8; i++) System.out.println("request " + i + " -> " + lb.choose());`,
        rt: "Client-side round robin load balancer",
        code: j`@Bean
@LoadBalanced                                       // service name se call, instances mein baantega
public RestClient.Builder restClientBuilder() { return RestClient.builder(); }

restClientBuilder.build().get().uri("http://payment-service/api/pay/{id}", id).retrieve().body(PaymentDto.class);`,
        say: "\"Traffic ko instances mein baantna; server-side (Nginx/ALB/K8s) ya client-side (Spring Cloud LoadBalancer).\"" },
      { n: 187, q: "What is Feign Client?",
        a: "**Declarative HTTP client** (Spring Cloud OpenFeign): sirf interface likho aur annotations lagao, implementation runtime pe ban jaati hai. Eureka + LoadBalancer ke saath service naam se call, Resilience4j ke saath fallback. (Naye projects mein Spring 6 ka `@HttpExchange` interface bhi option hai.)",
        say: "\"Interface + annotations se REST client; boilerplate HTTP code nahi.\"" },
      { n: 188, q: "What is @FeignClient?",
        a: "Interface ko Feign client mark karta hai. `@EnableFeignClients` main class pe.",
        code: j`@SpringBootApplication
@EnableFeignClients
public class OrderServiceApp { }

@FeignClient(name = "payment-service", fallback = PaymentClientFallback.class)
public interface PaymentClient {
    @PostMapping("/api/payments")
    PaymentResponse pay(@RequestBody PaymentRequest req);

    @GetMapping("/api/payments/{id}")
    PaymentResponse status(@PathVariable("id") Long id);
}

@Component
class PaymentClientFallback implements PaymentClient {
    public PaymentResponse pay(PaymentRequest r) { return PaymentResponse.pending(); }   // service down
    public PaymentResponse status(Long id) { return PaymentResponse.unknown(id); }
}

spring.cloud.openfeign.client.config.payment-service.connect-timeout=2000
spring.cloud.openfeign.client.config.payment-service.read-timeout=3000`,
        say: "\"Service naam + interface methods = remote calls; timeouts aur fallback zaroor configure.\"" },
      { n: 189, q: "What is a Circuit Breaker?", star: true,
        a: [
          "Bijli ke circuit breaker jaisa: koi downstream service baar-baar fail ho rahi ho to uski calls **rok do** (fail fast + fallback), taaki threads atke nahi aur failure poore system mein na faile (**cascading failure**).",
          "States: **CLOSED** (normal, calls jaati hain, failures gine jaate hain) -> failure rate threshold paar = **OPEN** (calls turant fallback) -> wait duration ke baad **HALF_OPEN** (kuch trial calls) -> success = CLOSED, fail = phir OPEN.",
        ],
        run: j`enum State { CLOSED, OPEN, HALF_OPEN }

class CircuitBreaker {
    private State state = State.CLOSED;
    private int failures = 0, openCalls = 0;
    private final int threshold = 3, waitCalls = 2;     // asli mein: failure rate % aur wait duration

    String call(boolean serviceUp) {
        if (state == State.OPEN) {
            if (++openCalls <= waitCalls) return "[OPEN] fallback: 'Payment pending, try later' (service not called)";
            state = State.HALF_OPEN;
        }
        if (serviceUp) {
            String prev = state.toString();
            state = State.CLOSED; failures = 0;
            return "[" + prev + "] success -> CLOSED";
        }
        failures++;
        String prev = state.toString();
        if (state == State.HALF_OPEN || failures >= threshold) {
            state = State.OPEN; openCalls = 0;
            return "[" + prev + "] failure #" + failures + " -> OPEN";
        }
        return "[CLOSED] failure #" + failures;
    }
}

CircuitBreaker cb = new CircuitBreaker();
boolean[] serviceUp = { true, false, false, false, false, false, false, true, true, true, true };
for (int i = 0; i < serviceUp.length; i++)
    System.out.println("call " + (i + 1) + " (payment " + (serviceUp[i] ? "UP" : "DOWN") + "): " + cb.call(serviceUp[i]));`,
        rt: "Circuit breaker state machine",
        say: "\"Failing service ko call karna band karke fallback do: CLOSED -> OPEN -> HALF_OPEN; cascading failure rokta hai. Resilience4j se implement.\"" },
      { n: 190, q: "What is Resilience4j?",
        a: "Lightweight fault-tolerance library (Hystrix ki jagah). Modules: **CircuitBreaker**, **Retry**, **RateLimiter**, **Bulkhead** (concurrent calls limit), **TimeLimiter** (timeout). Spring Boot mein annotations + properties.",
        code: j`@Service
public class PaymentGateway {
    @CircuitBreaker(name = "payment", fallbackMethod = "fallback")
    @Retry(name = "payment")
    @TimeLimiter(name = "payment")                 // CompletableFuture return type ke saath
    public CompletableFuture<PaymentResponse> pay(PaymentRequest r) {
        return CompletableFuture.supplyAsync(() -> client.pay(r));
    }
    private CompletableFuture<PaymentResponse> fallback(PaymentRequest r, Throwable t) {
        return CompletableFuture.completedFuture(PaymentResponse.pending());
    }
}

resilience4j.circuitbreaker.instances.payment.sliding-window-size=10
resilience4j.circuitbreaker.instances.payment.failure-rate-threshold=50
resilience4j.circuitbreaker.instances.payment.wait-duration-in-open-state=10s
resilience4j.circuitbreaker.instances.payment.permitted-number-of-calls-in-half-open-state=3
resilience4j.retry.instances.payment.max-attempts=3
resilience4j.retry.instances.payment.wait-duration=500ms`,
        bad: ["Non-idempotent call (payment POST) pe blind retry: double charge. Idempotency key ke saath hi retry."],
        say: "\"CircuitBreaker, Retry, RateLimiter, Bulkhead, TimeLimiter; annotations + config; retry sirf idempotent operations pe.\"" },
    ],
  },

  // ------------------------------------------------------------ s11
  {
    title: "Level 5: Docker, testing, deployment (Q191-Q200)",
    topics: [
      { n: 191, q: "What is Docker?",
        a: "App ko uski saari zaroorat (JRE, libraries, config) ke saath ek **container image** mein pack karna, jo har jagah same chale (\"mere machine pe chal raha tha\" problem khatam). Container VM se halka hai (host OS kernel share karta hai). **Image** = template, **container** = chalti hui image.",
        say: "\"App + runtime ko portable image mein pack karna; har environment mein same behaviour.\"" },
      { n: 192, q: "How to deploy Spring Boot in Docker?",
        a: "Do tareeke: **Dockerfile** (multi-stage, layered jar) ya bina Dockerfile `mvn spring-boot:build-image` (Cloud Native Buildpacks).",
        code: j`# ---- build stage ----
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app
COPY mvnw pom.xml ./
COPY .mvn .mvn
RUN ./mvnw dependency:go-offline              # dependencies ki layer cache hoti hai
COPY src src
RUN ./mvnw package -DskipTests && java -Djarmode=layertools -jar target/*.jar extract

# ---- run stage (sirf JRE, chhoti image) ----
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd -r spring
USER spring                                    # root nahi
COPY --from=build /app/dependencies/ ./
COPY --from=build /app/spring-boot-loader/ ./
COPY --from=build /app/snapshot-dependencies/ ./
COPY --from=build /app/application/ ./
EXPOSE 8080
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75"
ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS org.springframework.boot.loader.launch.JarLauncher"]`,
        ct: "Dockerfile (multi-stage + layered jar)",
        codes: [{ t: "Commands + docker-compose", x: j`docker build -t order-service:1.0 .
docker run -d -p 8080:8080 -e SPRING_PROFILES_ACTIVE=prod -e DB_URL=jdbc:mysql://db:3306/shop order-service:1.0

# bina Dockerfile
./mvnw spring-boot:build-image -Dspring-boot.build-image.imageName=order-service:1.0

# docker-compose.yml
services:
  app:
    image: order-service:1.0
    ports: ["8080:8080"]
    environment:
      SPRING_PROFILES_ACTIVE: prod
      DB_URL: jdbc:mysql://db:3306/shop
    depends_on: [db]
  db:
    image: mysql:8
    environment:
      MYSQL_DATABASE: shop
      MYSQL_ROOT_PASSWORD: secret` }],
        say: "\"Multi-stage Dockerfile (JDK se build, JRE pe run), layered jar for caching, non-root user; config env variables se.\"" },
      { n: 193, q: "What is Spring Boot Testing?",
        a: "`spring-boot-starter-test` deta hai: **JUnit 5**, **Mockito**, **AssertJ**, Hamcrest, JSONassert, Spring Test (MockMvc). Plus **test slices** (sirf ek layer load karo, fast) aur full context tests.",
        table: [
          ["Annotation", "Kya load hota hai", "Kab"],
          ["(koi nahi) + Mockito", "Kuch nahi, plain unit test", "Service logic"],
          ["@WebMvcTest", "Sirf web layer (controllers, advice, filters)", "Controller tests"],
          ["@DataJpaTest", "JPA repositories + embedded DB, har test rollback", "Repository queries"],
          ["@JsonTest", "Jackson", "JSON serialization"],
          ["@SpringBootTest", "Poora context", "Integration tests"],
        ],
        say: "\"starter-test: JUnit 5, Mockito, AssertJ, MockMvc; test slices layer-wise fast tests ke liye.\"" },
      { n: 194, q: "What is @SpringBootTest?",
        a: "**Poora application context** load karta hai (sab beans): integration testing ke liye. `webEnvironment = RANDOM_PORT` se asli server start karke HTTP calls. Slow hai, isliye kam aur meaningful tests.",
        code: j`@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Testcontainers
class OrderFlowIT {
    @Container @ServiceConnection
    static PostgreSQLContainer<?> db = new PostgreSQLContainer<>("postgres:16");   // asli DB Docker mein

    @Autowired TestRestTemplate rest;

    @Test
    void createsOrder() {
        ResponseEntity<OrderDto> res = rest.postForEntity("/api/orders", new OrderRequest(1L, 2), OrderDto.class);
        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(res.getBody().quantity()).isEqualTo(2);
    }
}`,
        say: "\"Full context integration test; Testcontainers ke saath asli DB.\"" },
      { n: 195, q: "What is @WebMvcTest?",
        a: "Sirf **web layer** load (controller, `@ControllerAdvice`, filters, converters); services/repositories nahi, unhe mock karo. `MockMvc` se HTTP request simulate. Fast.",
        code: j`@WebMvcTest(ProductController.class)
class ProductControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean ProductService service;            // Boot 3.4+ (pehle @MockBean)

    @Test
    void returnsProduct() throws Exception {
        when(service.get(1L)).thenReturn(new ProductResponse(1L, "Pen", 10));

        mvc.perform(get("/api/v1/products/1"))
           .andExpect(status().isOk())
           .andExpect(jsonPath("$.name").value("Pen"));
    }

    @Test
    void validationFails() throws Exception {
        mvc.perform(post("/api/v1/products").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"\"}"))
           .andExpect(status().isBadRequest());
    }
}`,
        say: "\"Controller slice test with MockMvc; service mocked.\"" },
      { n: 196, q: "What is Mockito?",
        a: "Mocking framework: asli dependency ki jagah **fake object** jiska behaviour hum set karte hain (`when(...).thenReturn(...)`) aur verify karte hain ki call hua (`verify(...)`). Unit test ko DB/network se alag karta hai.",
        code: j`@ExtendWith(MockitoExtension.class)
class OrderServiceTest {
    @Mock OrderRepository repo;
    @Mock PaymentClient payment;
    @InjectMocks OrderService service;               // mocks constructor se inject

    @Test
    void placesOrderAndCharges() {
        when(repo.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));
        when(payment.pay(any())).thenReturn(PaymentResponse.success());

        Order o = service.place(new OrderRequest(1L, 2));

        assertThat(o.getStatus()).isEqualTo(Status.PAID);
        verify(payment, times(1)).pay(any());
        verifyNoMoreInteractions(payment);
    }

    @Test
    void paymentFailureThrows() {
        when(payment.pay(any())).thenThrow(new PaymentException("declined"));
        assertThatThrownBy(() -> service.place(new OrderRequest(1L, 2))).isInstanceOf(PaymentException.class);
    }
}`,
        say: "\"Dependencies ke fake objects: stub (when/thenReturn) aur verify; fast isolated unit tests.\"" },
      { n: 197, q: "What is @MockBean?",
        a: "Spring **context ke andar** kisi bean ko Mockito mock se replace karta hai (`@WebMvcTest` / `@SpringBootTest` mein). Spring Boot 3.4 se deprecated: naya **`@MockitoBean`** (aur `@MockitoSpyBean`). Plain unit test mein `@Mock` use karo (Spring ki zaroorat nahi). Har alag mock combination naya context banata hai: tests slow.",
        table: [
          ["", "@Mock", "@MockBean / @MockitoBean"],
          ["Spring context", "Nahi chahiye", "Context ka bean replace"],
          ["Speed", "Bahut fast", "Context load (slow)"],
          ["Use", "Unit tests", "Slice / integration tests"],
        ],
        say: "\"Context ke bean ko mock se replace; Boot 3.4+ mein @MockitoBean; unit test mein @Mock.\"" },
      { n: 198, q: "What is Integration Testing?",
        a: "Kai components ko **saath milake** test karna: controller -> service -> repository -> asli (ya Testcontainers) DB, Kafka, Redis. Wiring, queries, transactions, serialization ki galti pakadta hai jo unit tests nahi pakadte.",
        say: "\"Components ko saath test karna, asli infrastructure (Testcontainers) ke saath.\"" },
      { n: 199, q: "What is Unit Testing?",
        a: "Ek **chhoti unit** (ek class/method) ko akele test karna, dependencies mock karke. Fast (milliseconds), bahut saare. **Test pyramid:** bahut unit tests, kam integration, sabse kam end-to-end.",
        table: [
          ["", "Unit", "Integration"],
          ["Scope", "Ek class", "Kai layers + infra"],
          ["Dependencies", "Mock", "Real / Testcontainers"],
          ["Speed", "ms", "Seconds"],
          ["Pakadta hai", "Logic bugs", "Wiring, SQL, config bugs"],
        ],
        say: "\"Ek unit isolation mein, mocks ke saath; test pyramid ka base.\"" },
      { n: 200, q: "How to deploy Spring Boot in production?", star: true,
        a: "Typical production setup aur checklist:",
        pts: [
          "**Build:** CI (GitHub Actions/Jenkins) mein test, `mvn package`, Docker image, registry (ECR/Docker Hub) mein push, version tag.",
          "**Run:** Kubernetes / ECS / VM. Kai instances load balancer ke peeche (zero-downtime **rolling** / blue-green deploy).",
          "**Config & secrets:** profiles + env variables, Kubernetes Secrets / Vault / AWS Secrets Manager; code mein kabhi nahi.",
          "**Health:** Actuator liveness/readiness probes (`management.endpoint.health.probes.enabled=true`), **graceful shutdown** (`server.shutdown=graceful`).",
          "**Observability:** structured (JSON) logs centralised (ELK/Loki), metrics (Micrometer -> Prometheus -> Grafana), tracing (OpenTelemetry/Zipkin), alerts.",
          "**JVM:** container-aware memory (`-XX:MaxRAMPercentage=75`), sahi heap, GC logs.",
          "**DB:** migrations Flyway/Liquibase (`ddl-auto=validate`), connection pool size tune (HikariCP).",
          "**Security:** HTTPS (load balancer pe TLS), Actuator protected, dependencies scan (OWASP / Snyk), non-root container.",
        ],
        code: j`server.shutdown=graceful
spring.lifecycle.timeout-per-shutdown-phase=30s
management.endpoint.health.probes.enabled=true
spring.jpa.hibernate.ddl-auto=validate
spring.datasource.hikari.maximum-pool-size=20
logging.structured.format.console=ecs          # Boot 3.4+: JSON logs

# Kubernetes deployment (short)
livenessProbe:  { httpGet: { path: /actuator/health/liveness,  port: 8080 } }
readinessProbe: { httpGet: { path: /actuator/health/readiness, port: 8080 } }
resources: { requests: { cpu: 500m, memory: 512Mi }, limits: { memory: 1Gi } }`,
        ct: "Production essentials",
        say: "\"CI/CD se Docker image, Kubernetes pe multiple instances, config/secrets externalized, Actuator probes, graceful shutdown, Flyway migrations, centralized logs + metrics + tracing.\"" },
    ],
  },
];
