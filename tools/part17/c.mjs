// Part 17: sections 4-8 (authorization, refresh/logout, session/CSRF/CORS/OAuth2, mini Spring Security, revision).
import * as D from "./diagrams.mjs";

const j = (s, ...v) => String.raw(s, ...v).replaceAll("$~{", "${");   // $~{ = literal ${ in code
const S = (o) => ({ tag: "SCENARIO", ...o });

export const sections = [
  // ------------------------------------------------------------ s4
  {
    title: "Authorization deep dive: URL, method aur data level",
    blocks: [
      { t: "p", x: "Authentication ne bata diya **kaun** hai. Ab har request pe decide karna hai ki **yeh kaam** karne do ya nahi. Spring mein yeh teen jagah hota hai, aur achha design teeno use karta hai (ek layer bhool jaao to doosri bacha leti hai)." },
      D.authzLayers,
    ],
    topics: [
      { q: "URL-based authorization: authorizeHttpRequests", star: true,
        a: [
          "`SecurityFilterChain` mein `authorizeHttpRequests` se rules. Yeh `AuthorizationFilter` (chain ka aakhri filter) chalata hai, jo andar `AuthorizationManager` se `AuthorizationDecision` (granted true/false) leta hai.",
          "**Rules upar se neeche check hote hain, pehla match jeetta hai.** Isliye specific rules pehle, `anyRequest()` sabse aakhir mein.",
        ],
        table: [
          ["Method", "Matlab"],
          ["permitAll()", "Sab aa sakte hain, login ke bina bhi"],
          ["denyAll()", "Koi nahi"],
          ["authenticated()", "Koi bhi logged-in user"],
          ["anonymous()", "Sirf bina login wale (e.g. /register)"],
          ["hasRole(\"ADMIN\")", "Authority ROLE_ADMIN chahiye"],
          ["hasAnyRole(\"ADMIN\", \"MANAGER\")", "In mein se koi ek role"],
          ["hasAuthority(\"order:write\")", "Exact authority / permission"],
          ["hasAnyAuthority(...)", "In mein se koi ek authority"],
          ["access(authorizationManager)", "Apna custom logic (e.g. IP, time, header)"],
        ],
        code: j`.authorizeHttpRequests(auth -> auth
    .requestMatchers("/api/auth/**").permitAll()
    .requestMatchers(HttpMethod.GET, "/api/products/**").permitAll()          // sirf GET public
    .requestMatchers(HttpMethod.POST, "/api/products/**").hasAnyRole("ADMIN", "SELLER")
    .requestMatchers("/api/admin/**").hasRole("ADMIN")
    .requestMatchers("/actuator/health").permitAll()
    .requestMatchers("/actuator/**").hasRole("OPS")
    .requestMatchers("/internal/**").access((authentication, ctx) ->          // custom rule
            new AuthorizationDecision(ctx.getRequest().getRemoteAddr().startsWith("10.")))
    .anyRequest().authenticated())`,
        bad: [
          "`.requestMatchers(\"/api/**\").authenticated()` pehle aur `/api/admin/**` baad mein: admin rule kabhi nahi chalega (pehla match jeet gaya), har logged-in user admin API chala lega.",
          "Sirf URL rules pe bharosa: naya endpoint galat path pe bana, rule miss. Isliye method security bhi lagao.",
        ],
        say: "\"authorizeHttpRequests ke rules AuthorizationFilter check karta hai, pehla match jeetta hai, isliye specific pehle aur anyRequest().authenticated() aakhir mein.\"" },
      { q: "Method security: @PreAuthorize, @PostAuthorize, @Secured", star: true,
        a: [
          "`@EnableMethodSecurity` lagao (Spring Security 6; purana `@EnableGlobalMethodSecurity` deprecated). Ab service / controller methods pe annotation. Yeh **AOP proxy** se kaam karta hai: method call se pehle (ya baad) proxy check karta hai, fail → `AccessDeniedException` → 403.",
        ],
        table: [
          ["Annotation", "Kab check", "Example"],
          ["@PreAuthorize", "Method se pehle (SpEL)", "@PreAuthorize(\"hasRole('ADMIN')\")"],
          ["@PostAuthorize", "Method ke baad, returnObject dekh ke", "@PostAuthorize(\"returnObject.userId == authentication.principal.id\")"],
          ["@PreFilter / @PostFilter", "Collection filter karna", "@PostFilter(\"filterObject.owner == authentication.name\")"],
          ["@Secured", "Pehle, sirf role list (SpEL nahi)", "@Secured(\"ROLE_ADMIN\") (securedEnabled = true)"],
          ["@RolesAllowed", "JSR-250 standard", "@RolesAllowed(\"ADMIN\") (jsr250Enabled = true)"],
        ],
        code: j`@Service
public class UserService {

    @PreAuthorize("hasRole('ADMIN')")
    public void deleteUser(Long id) { ... }

    // khud ka profile ya admin: #id = method parameter, authentication.principal = UserPrincipal
    @PreAuthorize("hasRole('ADMIN') or #id == authentication.principal.id")
    public UserDto getProfile(Long id) { ... }

    // DB se laane ke baad check (data pe depend karta hai)
    @PostAuthorize("returnObject.ownerEmail == authentication.name")
    public DocumentDto getDocument(Long docId) { ... }

    // complex logic: bean method call karo
    @PreAuthorize("@orderSecurity.canCancel(#orderId, authentication)")
    public void cancel(Long orderId) { ... }
}

@Component("orderSecurity")
@RequiredArgsConstructor
public class OrderSecurity {
    private final OrderRepository repo;
    public boolean canCancel(Long orderId, Authentication auth) {
        UserPrincipal me = (UserPrincipal) auth.getPrincipal();
        return repo.findById(orderId)
                   .map(o -> o.getUserId().equals(me.getId()) && o.getStatus() == OrderStatus.PLACED)
                   .orElse(false);
    }
}`,
        bad: [
          "**Self-invocation:** same class ke andar `this.deleteUser()` call kiya to proxy bypass, `@PreAuthorize` nahi chalega (bilkul `@Transactional` jaisa).",
          "`private` method pe annotation: proxy private methods intercept nahi karta.",
          "`#id` kaam nahi kar raha: parameter names ke liye `-parameters` compiler flag chahiye (Spring Boot plugin by default deta hai), ya `@P(\"id\")`.",
        ],
        say: "\"@EnableMethodSecurity se @PreAuthorize SpEL ke saath; AOP proxy se chalta hai isliye self-invocation aur private methods pe nahi lagta; complex rules ke liye @bean.method() SpEL mein.\"" },
      { q: "Owner check (IDOR): sabse common real bug", star: true,
        a: [
          "**IDOR (Insecure Direct Object Reference):** Ravi logged in hai aur `GET /api/orders/101` uska order hai. Woh URL mein `102` likh deta hai, aur server de deta hai, kyunki check sirf \"logged in hai?\" ka tha. Role check bhi pass (USER hai). Yeh **data-level authorization** ki kami hai. OWASP Top 10 mein #1 (Broken Access Control).",
        ],
        pts: [
          "**Fix 1:** query hi user ke hisaab se: `findByIdAndUserId(id, me.getId())`. Na mile to 404.",
          "**Fix 2:** service mein check: `order.getUserId().equals(me.getId()) || admin`, warna `AccessDeniedException`.",
          "**Fix 3:** `@PostAuthorize(\"returnObject.userId == authentication.principal.id\")`.",
          "User id **token se** lo (`@AuthenticationPrincipal`), request body / URL se nahi. `GET /api/users/{id}/orders` ki jagah `GET /api/orders/my`.",
          "Sequential ids ki jagah UUID se guess karna mushkil hota hai, par **yeh fix nahi hai**, sirf extra parda.",
        ],
        code: j`public interface OrderRepository extends JpaRepository<Order, Long> {
    Optional<Order> findByIdAndUserId(Long id, Long userId);            // doosre ka order milega hi nahi
}

public OrderDto getMyOrder(Long id, UserPrincipal me) {
    return orderRepository.findByIdAndUserId(id, me.getId())
            .map(OrderDto::from)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));   // 404: existence bhi mat batao
}`,
        say: "\"Role check kaafi nahi; har resource pe owner check karta hoon, user id token se leta hoon aur query mein hi userId filter lagata hoon, taaki IDOR na ho.\"" },
      { q: "Role hierarchy: ADMIN ko USER ke saare access kaise milein?",
        a: "Har jagah `hasAnyRole('USER', 'ADMIN')` likhne ki jagah hierarchy define karo: `ROLE_ADMIN > ROLE_MANAGER > ROLE_USER`. Ab ADMIN ke paas automatically MANAGER aur USER ke access bhi.",
        code: j`@Bean
static RoleHierarchy roleHierarchy() {
    return RoleHierarchyImpl.fromHierarchy("""
            ROLE_ADMIN > ROLE_MANAGER
            ROLE_MANAGER > ROLE_USER
            """);
}
// method security ke liye bhi (Spring Security 6.2+ isko khud utha leta hai, purane versions mein expression handler mein set karo)`,
        say: "\"RoleHierarchy bean se ADMIN > MANAGER > USER, taaki higher role ko lower ke access khud mil jaayein.\"" },
      { q: "401 vs 403: andar kaun decide karta hai?", star: true,
        a: [
          "`AuthorizationFilter` (ya `@PreAuthorize`) access deny karta hai → `AccessDeniedException`. Usse theek pehle khada `ExceptionTranslationFilter` ise pakadta hai aur dekhta hai ki user **anonymous** hai ya nahi.",
        ],
        fig: D.exceptionFlow,
        pts: [
          "Anonymous (token nahi / invalid / expired) → `AuthenticationEntryPoint.commence()` → **401**. (Form login app mein yahi login page pe redirect karta hai.)",
          "Logged in, par permission nahi → `AccessDeniedHandler.handle()` → **403**.",
          "Filter chain ke **bahar** (controller ke andar) aayi exception ExceptionTranslationFilter tak tabhi pahunchti hai jab `@RestControllerAdvice` use na pakde (section 3, file 13).",
        ],
        say: "\"ExceptionTranslationFilter AccessDeniedException pakad ke dekhta hai: anonymous hai to AuthenticationEntryPoint se 401, warna AccessDeniedHandler se 403.\"" },
      { q: "Runnable: authorization rules, role hierarchy aur owner check",
        a: "Neeche ka program teeno layers chhote roop mein chalata hai: URL rules (pehla match jeetta hai), role hierarchy, aur service mein permission + owner check. Har call ka status dekho.",
        run: j`record User(long id, String name, Set<String> authorities) {}
class AccessDeniedException extends RuntimeException { AccessDeniedException(String m) { super(m); } }

record Rule(String method, String pattern, String needs) {          // needs: permitAll | authenticated | ROLE_X
    boolean matches(String m, String path) {
        boolean methodOk = method.equals("*") || method.equals(m);
        boolean pathOk = pattern.endsWith("/**") ? path.startsWith(pattern.substring(0, pattern.length() - 2)) : path.equals(pattern);
        return methodOk && pathOk;
    }
}

class RoleHierarchy {                                               // ROLE_ADMIN > ROLE_USER
    static Set<String> expand(Set<String> auths) {
        Set<String> all = new TreeSet<>(auths);
        if (all.contains("ROLE_ADMIN")) all.add("ROLE_USER");
        return all;
    }
}

class AuthorizationFilter {                                         // Layer 1: URL rules
    final List<Rule> rules;
    AuthorizationFilter(List<Rule> rules) { this.rules = rules; }
    String check(User user, String method, String path) {           // null = allowed
        for (Rule r : rules) {
            if (!r.matches(method, path)) continue;                 // pehla match jeetta hai
            if (r.needs().equals("permitAll")) return null;
            if (user == null) return "401";
            if (r.needs().equals("authenticated")) return null;
            return RoleHierarchy.expand(user.authorities()).contains(r.needs()) ? null : "403";
        }
        return user == null ? "401" : null;                         // anyRequest().authenticated()
    }
}

record Order(long id, long ownerId, String item) {}

class OrderService {                                                // Layer 2 + 3
    final Map<Long, Order> orders = Map.of(1L, new Order(1, 10, "Laptop"), 2L, new Order(2, 20, "Phone"));
    Order get(User me, long id) {
        if (!me.authorities().contains("order:read")) throw new AccessDeniedException("@PreAuthorize: order:read missing");
        Order o = orders.get(id);
        boolean admin = me.authorities().contains("ROLE_ADMIN");
        if (o.ownerId() != me.id() && !admin) throw new AccessDeniedException("owner check: not your order");
        return o;
    }
}

AuthorizationFilter filter = new AuthorizationFilter(List.of(
        new Rule("*", "/api/auth/**", "permitAll"),
        new Rule("GET", "/api/products/**", "permitAll"),
        new Rule("*", "/api/admin/**", "ROLE_ADMIN"),
        new Rule("*", "/api/orders/**", "ROLE_USER")));
OrderService service = new OrderService();

User ravi = new User(10, "ravi", Set.of("ROLE_USER", "order:read"));
User asha = new User(99, "asha", Set.of("ROLE_ADMIN", "order:read"));      // USER role hierarchy se milega
User guest = new User(30, "guest", Set.of("ROLE_USER"));                   // order:read nahi

Object[][] calls = {
        {null, "GET", "/api/products/5", 0L},
        {null, "GET", "/api/orders/1", 1L},
        {ravi, "GET", "/api/orders/1", 1L},
        {ravi, "GET", "/api/orders/2", 2L},
        {ravi, "DELETE", "/api/admin/users/20", 0L},
        {asha, "DELETE", "/api/admin/users/20", 0L},
        {asha, "GET", "/api/orders/2", 2L},
        {guest, "GET", "/api/orders/1", 1L},
};
for (Object[] c : calls) {
    User u = (User) c[0];
    String m = (String) c[1], path = (String) c[2];
    long orderId = (Long) c[3];
    String status = filter.check(u, m, path);
    String result;
    if (status != null) result = status + (status.equals("401") ? " Unauthorized (login karo)" : " Forbidden (URL rule)");
    else if (orderId > 0) {
        try { result = "200 " + service.get(u, orderId); }
        catch (AccessDeniedException e) { result = "403 Forbidden (" + e.getMessage() + ")"; }
    } else result = "200 OK";
    System.out.printf("%-9s %-6s %-21s -> %s%n", u == null ? "anonymous" : u.name(), m, path, result);
}`,
        rt: "Authorization: URL rules + role hierarchy + @PreAuthorize + owner check" },
    ],
  },

  // ------------------------------------------------------------ s5
  {
    title: "Refresh token, logout aur token revoke",
    blocks: [
      { t: "p", x: "JWT ki sabse badi kamzori: ek baar diya to **expiry tak valid**, server use wapas nahi le sakta (koi session nahi). Isliye do token: **access token chhota** (5-15 min) aur **refresh token lamba** (7-30 din) jo **DB mein** rehta hai aur revoke ho sakta hai." },
      D.refreshSeq,
    ],
    topics: [
      { q: "Access token vs refresh token", star: true,
        table: [
          ["", "Access token", "Refresh token"],
          ["Kaam", "Har API call pe pehchaan", "Sirf naya access token lena"],
          ["Format", "JWT (self-contained)", "Random string (UUID / 256-bit), opaque"],
          ["Life", "5-15 minute", "7-30 din"],
          ["Server pe store?", "Nahi (stateless)", "Haan, DB / Redis (hash karke)"],
          ["Kahan bhejte hain", "Authorization: Bearer header, har request", "Sirf /api/auth/refresh pe (httpOnly cookie best)"],
          ["Chori ho to", "Max 15 min nuksaan", "Revoke karo; rotation se pakda jaata hai"],
        ],
        say: "\"Chhota stateless access token har request ke liye, lamba DB-backed refresh token sirf renew ke liye; isse JWT ka revoke problem kaafi had tak solve hota hai.\"" },
      { q: "RefreshToken entity aur service (rotation + reuse detection)", star: true,
        a: [
          "**Rotation:** har refresh pe purana token revoke, naya do. **Reuse detection:** agar koi *pehle se revoked* token dobara aaye, matlab woh chori hua tha (asli user aur chor dono ke paas same token). Us user ki **saari** refresh tokens (family) revoke kar do, sabko dobara login karna padega.",
          "DB mein token ka **SHA-256 hash** rakho, raw nahi (DB leak ho to tokens kaam ke nahi), bilkul password ki tarah.",
        ],
        code: j`@Entity
@Getter @Setter
public class RefreshToken {
    @Id @GeneratedValue private Long id;
    @Column(unique = true, nullable = false) private String tokenHash;      // raw nahi, hash
    @ManyToOne(fetch = FetchType.LAZY) private User user;
    private Instant expiresAt;
    private boolean revoked;
    @Transient private String token;                                        // sirf naya banate waqt client ko dene ke liye
}

@Service
@RequiredArgsConstructor
public class RefreshTokenService {
    private final RefreshTokenRepository repo;
    private final UserRepository users;
    @Value("$~{app.jwt.refresh-token-ttl}") private Duration ttl;
    private final SecureRandom random = new SecureRandom();

    @Transactional
    public RefreshToken create(Long userId) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String raw = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        RefreshToken rt = new RefreshToken();
        rt.setTokenHash(sha256(raw));
        rt.setUser(users.getReferenceById(userId));
        rt.setExpiresAt(Instant.now().plus(ttl));
        repo.save(rt);
        rt.setToken(raw);
        return rt;
    }

    @Transactional
    public RefreshToken rotate(String raw) {
        RefreshToken rt = repo.findByTokenHash(sha256(raw))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid refresh token"));
        if (rt.isRevoked()) {                                               // REUSE = chori
            repo.revokeAllForUser(rt.getUser().getId());
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh token reuse detected");
        }
        if (rt.getExpiresAt().isBefore(Instant.now()))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh token expired");
        rt.setRevoked(true);                                                // rotation
        return create(rt.getUser().getId());
    }

    @Transactional
    public void revoke(String raw) { repo.findByTokenHash(sha256(raw)).ifPresent(t -> t.setRevoked(true)); }

    private static String sha256(String s) {
        try {
            byte[] d = MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(d);
        } catch (NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }
}

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {
    Optional<RefreshToken> findByTokenHash(String tokenHash);
    @Modifying @Query("update RefreshToken r set r.revoked = true where r.user.id = :userId")
    void revokeAllForUser(Long userId);
}`,
        ct: "RefreshToken.java + RefreshTokenService.java + RefreshTokenRepository.java",
        run: j`class RefreshToken {
    final String token, user, family; final long expiresAt; boolean revoked;
    RefreshToken(String token, String user, String family, long expiresAt) {
        this.token = token; this.user = user; this.family = family; this.expiresAt = expiresAt;
    }
}

class RefreshTokenService {
    final Map<String, RefreshToken> db = new HashMap<>();
    long now = 0;
    int counter = 0;

    String create(String user, String family) {
        String t = "rt-" + (++counter);                       // real: SecureRandom 256-bit, DB mein hash
        db.put(t, new RefreshToken(t, user, family, now + 7 * 24 * 3600));
        return t;
    }

    String rotate(String token) {
        RefreshToken rt = db.get(token);
        if (rt == null) return "401 unknown token";
        if (rt.revoked) {                                     // purana token dobara aaya = chori!
            db.values().stream().filter(x -> x.family.equals(rt.family)).forEach(x -> x.revoked = true);
            return "401 REUSE DETECTED: poori family revoke, " + rt.user + " dobara login kare";
        }
        if (now > rt.expiresAt) return "401 refresh token expired: dobara login";
        rt.revoked = true;                                    // rotation
        return "200 naya access token + refresh " + create(rt.user, rt.family);
    }
}

RefreshTokenService svc = new RefreshTokenService();
String t1 = svc.create("ravi", "fam-ravi");
System.out.println("login           -> refresh " + t1);
String r1 = svc.rotate(t1);
System.out.println("refresh(" + t1 + ")   -> " + r1);
String t2 = r1.substring(r1.lastIndexOf(' ') + 1);
System.out.println("attacker(" + t1 + ")  -> " + svc.rotate(t1));      // chura hua purana token
System.out.println("ravi(" + t2 + ")      -> " + svc.rotate(t2));      // family revoke ho chuki

String a1 = svc.create("amit", "fam-amit");
svc.now += 8 * 24 * 3600;                                               // 8 din baad
System.out.println("amit(" + a1 + ") 8 din baad -> " + svc.rotate(a1));`,
        rt: "Refresh token rotation + reuse detection",
        say: "\"Refresh token DB mein hash karke, har use pe rotate; revoked token dobara aaye to reuse detect karke user ki saari tokens revoke.\"" },
      { q: "JWT mein logout kaise karoge? (stateless hai to?)", star: true,
        a: "Access token ko server \"delete\" nahi kar sakta. Options, simple se strong:",
        how: [
          "**Client se token hata do** + **refresh token DB mein revoke** (`/api/auth/logout`). Access token max 15 min aur chalega: zyaadatar apps ke liye kaafi.",
          "**Blacklist (denylist):** logout pe access token ka `jti` Redis mein daalo, TTL = token ki bachi expiry. JwtAuthFilter har request pe check kare. Thoda state wapas aata hai, par sirf logged-out tokens ka.",
          "**Token version:** User table mein `tokenVersion` rakho, token mein claim `ver`. \"Sab devices se logout\" / password change pe version++ → saare purane tokens invalid (filter compare kare).",
          "**Bahut chhoti expiry** (2-5 min) + refresh: revoke ki zaroorat kam.",
        ],
        code: j`// logout: jti ko Redis mein, bachi hui life tak
public void logout(String accessToken, String refreshToken) {
    Claims c = jwtService.parse(accessToken);
    Duration left = Duration.between(Instant.now(), c.getExpiration().toInstant());
    if (!left.isNegative()) redis.opsForValue().set("bl:" + c.getId(), "1", left);
    refreshTokenService.revoke(refreshToken);
}

// JwtAuthFilter mein verify ke baad
if (Boolean.TRUE.equals(redis.hasKey("bl:" + claims.getId()))) {
    throw new JwtException("Token revoked");                 // → 401
}`,
        ct: "Access token blacklist (Redis)",
        say: "\"Logout pe refresh token revoke karta hoon aur access token ka jti Redis blacklist mein uski bachi expiry tak; sab devices ke liye tokenVersion.\"" },
      { q: "Frontend pe token kahan rakhein?",
        table: [
          ["Jagah", "Fayda", "Khatra"],
          ["localStorage", "Aasan, refresh pe bhi rehta hai", "XSS: koi bhi script padh legi"],
          ["Memory (JS variable)", "XSS se thoda safe, page band = gaya", "Refresh pe chala jaata hai (refresh token se dobara lo)"],
          ["httpOnly + Secure + SameSite cookie", "JS padh hi nahi sakti (XSS safe)", "CSRF ka dhyaan (SameSite=Strict/Lax + CSRF token)"],
        ],
        note: "**Best practice (SPA):** access token **memory** mein, refresh token **httpOnly Secure SameSite cookie** mein (path `/api/auth/refresh`). Mobile app: secure storage (Keychain / Android Keystore).",
        say: "\"Access token memory mein, refresh token httpOnly secure cookie mein; localStorage XSS ke liye risky.\"" },
    ],
  },

  // ------------------------------------------------------------ s6
  {
    title: "Session vs JWT, CSRF, CORS aur OAuth2 / OIDC",
    blocks: [D.sessionVsJwt],
    topics: [
      { q: "Session-based vs JWT authentication", star: true,
        table: [
          ["Point", "Session (stateful)", "JWT (stateless)"],
          ["User info kahan", "Server (memory / Redis)", "Token ke andar (client ke paas)"],
          ["Client kya bhejta hai", "Cookie: JSESSIONID", "Authorization: Bearer <jwt>"],
          ["Scaling", "Sticky session ya shared store chahiye", "Koi bhi instance verify kar le (sirf key)"],
          ["Logout / revoke", "Aasan: session delete", "Mushkil: expiry / blacklist / refresh"],
          ["Size", "Chhota cookie (id)", "Bada token (claims)"],
          ["CSRF", "Khatra (cookie auto-send)", "Header mein ho to nahi"],
          ["Best for", "Server-rendered web app, ek domain", "REST API, SPA, mobile, microservices"],
        ],
        say: "\"Session mein state server pe hoti hai, revoke aasan par scaling ke liye shared store; JWT self-contained, scale aasan par revoke mushkil, isliye short expiry + refresh token.\"" },
      { q: "CSRF kya hai aur JWT API mein disable kyun karte hain?", star: true,
        a: [
          "**Cross-Site Request Forgery:** aap bank.com pe logged in ho (cookie browser mein). Aap evil.com kholte ho jisme hidden form `POST bank.com/transfer` hai. Browser **cookie khud attach** kar deta hai, to bank ko lagta hai request aapne bheji.",
          "Spring ka bachav: har state-changing request (POST/PUT/DELETE) mein ek **CSRF token** chahiye jo evil.com ko pata nahi ho sakta (`CsrfFilter` check karta hai).",
          "**JWT in header:** browser `Authorization` header khud se nahi lagata, evil.com aapka token padh bhi nahi sakta. Isliye CSRF ka attack hi nahi banta → `csrf.disable()` theek hai.",
          "**Par** agar JWT / session **cookie** mein hai → CSRF **on** rakho (`CookieCsrfTokenRepository`) + `SameSite` cookie.",
        ],
        say: "\"CSRF browser ke auto-sent cookies ka misuse hai; JWT header mein hai to browser khud nahi bhejta, isliye stateless API mein disable; cookie-based auth mein on.\"" },
      { q: "CORS kya hai aur Spring Security ke saath kya problem aati hai?",
        a: [
          "Browser ka rule (**Same-Origin Policy**): `localhost:3000` (React) ka JS `localhost:8080` (API) ko call kare to browser pehle **preflight** `OPTIONS` request bhejta hai: \"kya yeh origin allowed hai?\" Server `Access-Control-Allow-Origin` header se haan bole tabhi asli request jaati hai.",
          "CORS **security feature nahi** jo server ko bachaye: yeh browser user ko bachata hai. Postman / curl pe CORS hota hi nahi.",
          "**Spring problem:** preflight `OPTIONS` mein token nahi hota → security filter 401 de deta hai → browser mein \"CORS error\". Fix: `http.cors(Customizer.withDefaults())` + `CorsConfigurationSource` bean (section 3, file 8). Isse `CorsFilter` security chain mein auth se pehle lagta hai.",
        ],
        bad: ["`allowedOrigins(\"*\")` ke saath `allowCredentials(true)`: allowed nahi (browser reject). Exact origins likho ya `allowedOriginPatterns`."],
        say: "\"CORS browser ka same-origin rule hai; Security mein .cors() enable karke CorsConfigurationSource do, warna preflight OPTIONS 401 kha jaata hai.\"" },
      { q: "OAuth2 aur OpenID Connect (\"Login with Google\")", star: true,
        a: [
          "**OAuth2 = authorization ka protocol** (delegation): \"yeh app meri taraf se mera Google Drive padh sakta hai\", bina password diye. **OpenID Connect (OIDC) = OAuth2 ke upar authentication**: ek `id_token` (JWT) bhi milta hai jisme user kaun hai (sub, email, name).",
          "**4 roles:** Resource Owner (user), Client (aapki app), Authorization Server (Google / Keycloak / Okta: token deta hai), Resource Server (API jo token dekh ke data deta hai).",
        ],
        fig: D.oauthSeq,
        table: [
          ["Grant type", "Kab"],
          ["Authorization Code (+ PKCE)", "Web / SPA / mobile pe user login. PKCE public clients (SPA, mobile) ke liye zaroori"],
          ["Client Credentials", "Service-to-service (koi user nahi), e.g. order-service → payment-service"],
          ["Refresh Token", "Naya access token"],
          ["Implicit / Password", "Deprecated (OAuth 2.1 mein hata diye), mat use karo"],
        ],
        codes: [
          { t: "Spring Boot: Google login (OAuth2 Client)", x: j`# application.yml
spring:
  security:
    oauth2:
      client:
        registration:
          google:
            client-id: $~{GOOGLE_CLIENT_ID}
            client-secret: $~{GOOGLE_CLIENT_SECRET}
            scope: openid, email, profile

// SecurityConfig
http.authorizeHttpRequests(a -> a.requestMatchers("/").permitAll().anyRequest().authenticated())
    .oauth2Login(o -> o.successHandler(oauthSuccessHandler));   // success pe user save + apna JWT bhi de sakte ho` },
          { t: "Spring Boot: Resource Server (Keycloak / Auth0 ka JWT verify)", x: j`# application.yml: public keys (JWKS) issuer se khud aa jaati hain
spring:
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: https://auth.example.com/realms/shop

// SecurityConfig: apna JwtAuthFilter likhne ki zaroorat hi nahi
http.authorizeHttpRequests(a -> a.anyRequest().authenticated())
    .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()));   // BearerTokenAuthenticationFilter + JwtAuthenticationProvider` },
        ],
        say: "\"OAuth2 delegated authorization hai, OIDC uske upar id_token se authentication; user login ke liye Authorization Code + PKCE, service-to-service ke liye Client Credentials; Spring mein oauth2Login aur oauth2ResourceServer.\"" },
      { q: "HS256 vs RS256: JWT kis key se sign karein?",
        table: [
          ["", "HS256 (HMAC)", "RS256 / ES256 (asymmetric)"],
          ["Key", "Ek shared secret", "Private key sign, public key verify"],
          ["Kaun verify kar sakta hai", "Jiske paas secret (woh sign bhi kar sakta hai!)", "Koi bhi public key se, sign sirf auth server"],
          ["Kab", "Ek hi app khud token banaye aur khud verify kare (monolith)", "Microservices, Keycloak/Auth0, third parties"],
          ["Key share", "Har service mein secret = risk", "JWKS endpoint pe public keys, rotation aasan"],
        ],
        say: "\"Monolith mein HS256 theek; microservices mein RS256 kyunki services ko sirf public key chahiye, sign sirf auth server kar sakta hai.\"" },
      { q: "Microservices mein authentication kaise karoge?", star: true,
        how: [
          "Ek **Authorization Server** (Keycloak / Auth0 / apna auth-service) login karke RS256 JWT deta hai.",
          "**API Gateway** (Spring Cloud Gateway) har request pe token verify karta hai (signature, expiry), rate limit lagata hai, aur token aage forward karta hai.",
          "Har microservice khud bhi **resource server** hai: `oauth2ResourceServer().jwt()` se JWKS public key se verify karti hai (zero trust: gateway pe andha bharosa nahi) aur apni authorization (`@PreAuthorize`) karti hai.",
          "Service-to-service call (koi user nahi): **Client Credentials** grant se service ka apna token. User ki taraf se call: user token propagate (Feign `RequestInterceptor` se `Authorization` header aage).",
        ],
        say: "\"Central auth server RS256 JWT deta hai, gateway verify karke forward karta hai, har service resource server ki tarah JWKS se khud verify karke apni authorization karti hai; service-to-service ke liye client credentials.\"" },
    ],
  },

  // ------------------------------------------------------------ s7
  {
    title: "Mini Spring Security: poora flow ek program mein (Run karo)",
    blocks: [
      { t: "p", x: "Yeh program Spring Security ka **chhota model** hai: asli class names, asli order. Run karke har line ka output padho, phir neeche ki table se milao ki asli Spring mein kaunsi class yahi kaam karti hai. Ek baar yeh samajh aa gaya to interview mein \"internal flow batao\" pe atkoge nahi." },
      { t: "table", rows: [
        ["Demo mein", "Asli Spring Security", "Kaam"],
        ["Chain.next()", "FilterChainProxy / FilterChain.doFilter()", "Filters ek ke baad ek"],
        ["SecurityContextHolderFilter", "SecurityContextHolderFilter", "Request ke baad context clear"],
        ["JwtAuthFilter", "Aapka OncePerRequestFilter", "Bearer token → Authentication"],
        ["ExceptionTranslationFilter", "ExceptionTranslationFilter", "AccessDenied → 401 ya 403"],
        ["AuthorizationFilter", "AuthorizationFilter + AuthorizationManager", "URL rules"],
        ["AuthenticationManager", "ProviderManager + DaoAuthenticationProvider", "Login pe password check"],
        ["PasswordEncoder", "BCryptPasswordEncoder", "Salted hash"],
        ["JwtService", "jjwt Jwts.builder() / parser()", "HS256 sign / verify"],
        ["DispatcherServlet.handle()", "DispatcherServlet + @RestController", "Asli kaam"],
      ] },
    ],
    end: [
      { t: "code", kind: "run", title: "Mini Spring Security: login, JWT, filter chain, 401 / 403, tampering, expiry", x: j`import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.nio.charset.StandardCharsets;

record Request(String method, String path, String bearer, String body) {}
record Response(int status, String body) {}
class AuthenticationException extends RuntimeException { AuthenticationException(String m) { super(m); } }
class AccessDeniedException extends RuntimeException { AccessDeniedException(String m) { super(m); } }

record UserDetails(String username, String passwordHash, Set<String> authorities) {}
record Authentication(UserDetails principal, Set<String> authorities) {}

class SecurityContextHolder {                                       // ThreadLocal
    private static final ThreadLocal<Authentication> CTX = new ThreadLocal<>();
    static Authentication get() { return CTX.get(); }
    static void set(Authentication a) { CTX.set(a); }
    static void clear() { CTX.remove(); }
}

class Clock { static long now = 1_700_000_000L; }                  // fixed time (demo)

class PasswordEncoder {                                             // BCrypt jaisa: salt + hash
    static String encode(String raw) {
        byte[] salt = new byte[8];
        new SecureRandom().nextBytes(salt);
        String s = Base64.getEncoder().encodeToString(salt);
        return s + "$" + sha(s + raw);
    }
    static boolean matches(String raw, String stored) {
        int i = stored.indexOf('$');
        return MessageDigest.isEqual(sha(stored.substring(0, i) + raw).getBytes(), stored.substring(i + 1).getBytes());
    }
    static String sha(String x) {
        try { return Base64.getEncoder().encodeToString(MessageDigest.getInstance("SHA-256").digest(x.getBytes(StandardCharsets.UTF_8))); }
        catch (Exception e) { throw new IllegalStateException(e); }
    }
}

class UserDetailsService {
    static final Map<String, UserDetails> DB = new HashMap<>();
    static UserDetails loadUserByUsername(String u) {
        UserDetails d = DB.get(u);
        if (d == null) throw new AuthenticationException("user not found");
        return d;
    }
}

class AuthenticationManager {                                       // ProviderManager + DaoAuthenticationProvider
    static Authentication authenticate(String username, String password) {
        UserDetails u;
        try { u = UserDetailsService.loadUserByUsername(username); }
        catch (AuthenticationException e) { throw new AuthenticationException("Bad credentials"); }
        if (!PasswordEncoder.matches(password, u.passwordHash())) throw new AuthenticationException("Bad credentials");
        return new Authentication(u, u.authorities());
    }
}

class JwtService {
    static final byte[] KEY = "demo-secret-key-at-least-256-bits-long!!".getBytes(StandardCharsets.UTF_8);
    static final Base64.Encoder B64 = Base64.getUrlEncoder().withoutPadding();
    static String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(KEY, "HmacSHA256"));
            return B64.encodeToString(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) { throw new IllegalStateException(e); }
    }
    static String generate(UserDetails u) {
        String h = B64.encodeToString("{\"alg\":\"HS256\"}".getBytes(StandardCharsets.UTF_8));
        String p = B64.encodeToString(("{\"sub\":\"" + u.username() + "\",\"exp\":" + (Clock.now + 900) + "}").getBytes(StandardCharsets.UTF_8));
        return h + "." + p + "." + sign(h + "." + p);
    }
    static String extractUsername(String token) {                   // signature + expiry verify
        String[] p = token.split("\\.");
        if (p.length != 3 || !MessageDigest.isEqual(sign(p[0] + "." + p[1]).getBytes(), p[2].getBytes()))
            throw new AuthenticationException("invalid signature");
        String json = new String(Base64.getUrlDecoder().decode(p[1]), StandardCharsets.UTF_8);
        if (Clock.now > Long.parseLong(json.replaceAll(".*\"exp\":(\\d+).*", "$1"))) throw new AuthenticationException("token expired");
        return json.replaceAll(".*\"sub\":\"([^\"]+)\".*", "$1");
    }
}

interface Filter { Response doFilter(Request req, Chain chain); }

class Chain {                                                       // FilterChainProxy
    private final List<Filter> filters; private final Function<Request, Response> servlet; private int pos = 0;
    Chain(List<Filter> filters, Function<Request, Response> servlet) { this.filters = filters; this.servlet = servlet; }
    Response next(Request req) { return pos < filters.size() ? filters.get(pos++).doFilter(req, this) : servlet.apply(req); }
}

class SecurityContextHolderFilter implements Filter {
    public Response doFilter(Request req, Chain chain) {
        try { return chain.next(req); }
        finally { SecurityContextHolder.clear(); }                  // request khatam: context saaf
    }
}

class JwtAuthFilter implements Filter {
    public Response doFilter(Request req, Chain chain) {
        if (req.bearer() != null) {
            try {
                UserDetails u = UserDetailsService.loadUserByUsername(JwtService.extractUsername(req.bearer()));
                SecurityContextHolder.set(new Authentication(u, u.authorities()));
            } catch (AuthenticationException e) {
                System.out.println("    [JwtAuthFilter] token reject: " + e.getMessage() + " (context khaali)");
            }
        }
        return chain.next(req);                                     // hamesha aage bhejo
    }
}

class ExceptionTranslationFilter implements Filter {
    public Response doFilter(Request req, Chain chain) {
        try { return chain.next(req); }
        catch (AccessDeniedException e) {
            if (SecurityContextHolder.get() == null) return new Response(401, "Unauthorized: login karo");   // AuthenticationEntryPoint
            return new Response(403, "Forbidden: " + e.getMessage());                                       // AccessDeniedHandler
        }
    }
}

class AuthorizationFilter implements Filter {
    public Response doFilter(Request req, Chain chain) {
        Authentication a = SecurityContextHolder.get();
        if (req.path().startsWith("/api/auth/")) return chain.next(req);                        // permitAll
        if (a == null) throw new AccessDeniedException("anonymous");                            // authenticated()
        if (req.path().startsWith("/api/admin/") && !a.authorities().contains("ROLE_ADMIN"))
            throw new AccessDeniedException("ROLE_ADMIN chahiye");                              // hasRole("ADMIN")
        return chain.next(req);
    }
}

class DispatcherServlet {
    static Response handle(Request req) {
        return switch (req.method() + " " + req.path()) {
            case "POST /api/auth/login" -> login(req.body().split(":"));
            case "GET /api/orders" -> new Response(200, "orders of " + SecurityContextHolder.get().principal().username());
            case "DELETE /api/admin/users/7" -> new Response(200, "user 7 deleted by " + SecurityContextHolder.get().principal().username());
            default -> new Response(404, "Not found");
        };
    }
    static Response login(String[] cred) {                          // AuthController
        try {
            Authentication a = AuthenticationManager.authenticate(cred[0], cred[1]);
            return new Response(200, JwtService.generate(a.principal()));
        } catch (AuthenticationException e) { return new Response(401, "Invalid email or password"); }
    }
}

static Response call(String label, Request req) {
    List<Filter> securityFilterChain = List.of(new SecurityContextHolderFilter(), new JwtAuthFilter(),
            new ExceptionTranslationFilter(), new AuthorizationFilter());
    Response r = new Chain(securityFilterChain, DispatcherServlet::handle).next(req);
    String body = r.body().length() > 48 ? r.body().substring(0, 48) + "..." : r.body();
    System.out.printf("%-28s -> %d %s%n", label, r.status(), body);
    return r;
}

UserDetailsService.DB.put("ravi@x.com", new UserDetails("ravi@x.com", PasswordEncoder.encode("secret123"), Set.of("ROLE_USER")));
UserDetailsService.DB.put("asha@x.com", new UserDetails("asha@x.com", PasswordEncoder.encode("admin@123"), Set.of("ROLE_USER", "ROLE_ADMIN")));

call("login ravi (galat password)", new Request("POST", "/api/auth/login", null, "ravi@x.com:wrong"));
String ravi = call("login ravi", new Request("POST", "/api/auth/login", null, "ravi@x.com:secret123")).body();
call("GET orders (no token)", new Request("GET", "/api/orders", null, null));
call("GET orders (ravi token)", new Request("GET", "/api/orders", ravi, null));
call("DELETE user (ravi token)", new Request("DELETE", "/api/admin/users/7", ravi, null));
String asha = call("login asha", new Request("POST", "/api/auth/login", null, "asha@x.com:admin@123")).body();
call("DELETE user (asha token)", new Request("DELETE", "/api/admin/users/7", asha, null));

String[] p = ravi.split("\\.");
String fakePayload = Base64.getUrlEncoder().withoutPadding().encodeToString("{\"sub\":\"asha@x.com\",\"exp\":9999999999}".getBytes());
call("forged token (sub = asha)", new Request("DELETE", "/api/admin/users/7", p[0] + "." + fakePayload + "." + p[2], null));

Clock.now += 16 * 60;                                               // 16 minute baad
call("GET orders (expired token)", new Request("GET", "/api/orders", ravi, null));
System.out.println("context after requests = " + SecurityContextHolder.get());` },
      { t: "remember", x: "Output padhte waqt dekho: (1) galat password pe **login controller** 401 deta hai, (2) bina token **AuthorizationFilter** anonymous dekh ke 401, (3) USER token se admin API **403**, (4) payload badla to **signature** fail, (5) 15 min baad **expiry** fail, (6) har request ke baad context **null** (ThreadLocal saaf)." },
    ],
  },

  // ------------------------------------------------------------ s8
  {
    title: "Interview: bolne ki script, rapid-fire aur scenarios",
    blocks: [
      D.wholePicture,
      { t: "sub", x: "\"Apne project mein security kaise implement ki?\" (60 second)" },
      { t: "p", x: "\"Humare project mein **Spring Security 6 ke saath stateless JWT** authentication hai. User register karta hai to password **BCrypt** se hash hokar save hota hai aur default role USER milta hai. Login pe `AuthenticationManager` (ProviderManager) `DaoAuthenticationProvider` ko call karta hai, jo hamari `CustomUserDetailsService` se user laake `PasswordEncoder.matches()` se password check karta hai. Sahi hone pe hum **15 minute ka access token** (HS256 signed JWT: sub, roles, exp) aur **7 din ka refresh token** dete hain jo DB mein hash karke rakha hai aur har use pe rotate hota hai." },
      { t: "p", x: "Har request pe hamara **JwtAuthFilter** (`OncePerRequestFilter`, `UsernamePasswordAuthenticationFilter` se pehle) Bearer token ka signature aur expiry verify karke `SecurityContextHolder` mein authenticated token set karta hai. Authorization teen level pe hai: `SecurityFilterChain` mein **URL rules**, service methods pe **@PreAuthorize** (roles aur permissions jaise `order:write`), aur **owner check** taaki koi doosre ka data na dekh sake. Unauthenticated pe custom **AuthenticationEntryPoint 401** JSON deta hai, permission na ho to **AccessDeniedHandler 403**. CSRF disabled hai kyunki token header mein jaata hai, session STATELESS hai, aur CORS sirf hamare frontend origin ke liye open hai.\"" },
      { t: "sub", x: "Rapid-fire (ek line ke jawab)" },
      { t: "table", rows: [
        ["Sawaal", "Jawab"],
        ["Spring Security kis pe bana hai?", "Servlet filters (DelegatingFilterProxy → FilterChainProxy → SecurityFilterChain)"],
        ["Current user kaise milega?", "SecurityContextHolder.getContext().getAuthentication() / @AuthenticationPrincipal"],
        ["SecurityContextHolder default strategy?", "ThreadLocal (MODE_THREADLOCAL)"],
        ["Password check kaun karta hai?", "DaoAuthenticationProvider, PasswordEncoder.matches() se (UserDetailsService nahi)"],
        ["UserDetailsService ka method?", "loadUserByUsername(String) → UserDetails, na mile to UsernameNotFoundException"],
        ["hasRole vs hasAuthority?", "hasRole('X') = hasAuthority('ROLE_X')"],
        ["@PreAuthorize enable kaise?", "@EnableMethodSecurity"],
        ["WebSecurityConfigurerAdapter?", "Spring Security 6 mein removed; SecurityFilterChain bean"],
        ["401 kaun bhejta hai? 403?", "AuthenticationEntryPoint / AccessDeniedHandler (ExceptionTranslationFilter call karta hai)"],
        ["JWT ke 3 hisse?", "header.payload.signature (Base64URL)"],
        ["JWT encrypted hota hai?", "Nahi, sirf signed (JWS). Encryption chahiye to JWE"],
        ["Login pe galat password exception?", "BadCredentialsException"],
        ["JWT filter kis class ko extend karta hai?", "OncePerRequestFilter"],
        ["CSRF kab disable?", "Stateless API jisme token header mein ho"],
        ["BCrypt default strength?", "10 (2^10 rounds)"],
        ["OAuth2 vs OIDC?", "OAuth2 = authorization (access_token), OIDC = authentication (id_token)"],
        ["Service-to-service grant?", "Client Credentials"],
      ] },
    ],
    topics: [
      S({ q: "Kisi ka access token chori ho gaya. Kya karoge?", star: true,
        a: "Access token chhota hai (15 min), to nuksaan limited. Turant: us user ke **refresh tokens revoke** (ya tokenVersion++), access token ka `jti` **blacklist** karo. Rokne ke liye: HTTPS only, token memory / httpOnly cookie mein (localStorage nahi), XSS se bachav (CSP, output encoding), refresh rotation + reuse detection, aur suspicious IP / device pe alert.",
        say: "\"Short expiry se damage limited; refresh tokens revoke, jti blacklist, aur rotation + reuse detection se aage ki chori pakdi jaati hai.\"" }),
      S({ q: "Admin ne user ka role USER se ADMIN (ya ulta) kiya, par token mein purana role hai.",
        a: "Agar roles **token ke claims** se lete ho to expiry tak purana role chalega. Options: (1) filter mein har request pe `loadUserByUsername` (DB / cache se fresh roles, hamare project jaisa), (2) role change pe `tokenVersion++` taaki purana token invalid, (3) access token expiry chhoti. Permission **hataana** zyada critical hai, to wahan turant revoke karo.",
        say: "\"Roles DB/cache se fresh load karta hoon ya role change pe tokenVersion badha ke purane tokens invalid karta hoon.\"" }),
      S({ q: "Password change / reset ke baad baaki devices ka kya?",
        a: "Password change pe us user ki **saari refresh tokens revoke** + `tokenVersion++` (saare access tokens bhi invalid). Reset link: random token (DB mein hash), **15-30 min expiry, ek baar use**, aur response hamesha same (\"agar email registered hai to link bhej diya\") taaki email enumeration na ho.",
        say: "\"Password change pe saari sessions/refresh tokens revoke aur tokenVersion++; reset token single-use, short expiry, hashed.\"" }),
      S({ q: "Login endpoint pe brute force / credential stuffing attack aa raha hai.",
        a: "IP + username pe **rate limiting** (Bucket4j / Redis / API gateway), N galat attempts ke baad **account lock** temporary (`isAccountNonLocked`) ya exponential delay, **CAPTCHA**, MFA, aur generic error message (\"Invalid email or password\"). BCrypt khud bhi har guess slow karta hai. Monitoring: failed login events (`AuthenticationFailureBadCredentialsEvent`) pe alert.",
        say: "\"Rate limiting, temporary lockout, CAPTCHA / MFA, generic errors aur failed-login monitoring.\"" }),
      S({ q: "JWT secret leak ho gaya!",
        a: "Ab koi bhi kisi ka bhi token (ADMIN bhi) bana sakta hai. Turant: **naya secret** deploy (saare purane tokens invalid, sab dobara login), refresh tokens revoke, logs audit. Aage ke liye: secret Vault / Secrets Manager mein, **key rotation** with `kid` header (do keys ek saath valid kuch der), aur bade systems mein **RS256** (private key sirf auth server pe).",
        say: "\"Secret rotate karke sab tokens invalidate, audit; aage ke liye vault, kid ke saath key rotation, aur RS256.\"" }),
      S({ q: "\"Sab devices se logout\" feature kaise banaoge?",
        a: "User ki saari refresh tokens DB mein revoke (`revokeAllForUser`) + user ka `tokenVersion++`. JwtAuthFilter token ke `ver` claim ko DB/cache wale version se compare kare: kam hai to reject (401). Har device ki refresh token alag row (device name, IP, last used) rakho to \"active sessions\" list bhi dikha sakte ho.",
        say: "\"Saare refresh tokens revoke aur tokenVersion++, filter version compare karta hai.\"" }),
    ],
    end: [
      { t: "sub", x: "Security checklist (project review mein bolo)" },
      { t: "ul", items: [
        "Password: BCrypt / Argon2, kabhi plain / MD5 nahi. Min length, breached-password check.",
        "HTTPS everywhere; HSTS header.",
        "JWT: strong secret env/vault se, short expiry, `exp` check, payload mein sensitive data nahi, `alg` fix.",
        "Refresh token: DB mein hash, rotation, reuse detection, logout pe revoke.",
        "Authorization: URL + method + owner check (IDOR). Role client se kabhi nahi lena.",
        "Errors: generic login errors, 401 / 403 JSON, stack trace bahar nahi.",
        "CORS: exact origins. CSRF: cookie-based auth mein on.",
        "Rate limit login, account lockout, audit logs (kaun, kab, kahan se).",
        "Actuator / Swagger production mein protected.",
      ] },
      { t: "mistakes", items: [
        "\"Authentication aur authorization same hain\" ya 401/403 ulta bolna.",
        "\"UserDetailsService password check karta hai\": nahi, DaoAuthenticationProvider karta hai.",
        "\"JWT encrypted hai\": nahi, sirf signed; payload koi bhi padh sakta hai.",
        "JWT filter mein 2-arg `UsernamePasswordAuthenticationToken` (unauthenticated) set karna.",
        "`hasRole('ROLE_ADMIN')` likhna ya DB mein `ROLE_` prefix bhool jaana.",
        "Generic `@ExceptionHandler(Exception.class)` jo AccessDeniedException ko 500 bana de.",
        "Same class se `@PreAuthorize` method call (proxy bypass).",
        "Rules ka galat order (`anyRequest()` / broad matcher pehle).",
      ] },
      { t: "remember", x: "Poora part ek line mein: **\"Filter chain mein JwtAuthFilter token verify karke SecurityContext bharta hai; login pe AuthenticationManager → DaoAuthenticationProvider → UserDetailsService + BCrypt; AuthorizationFilter aur @PreAuthorize permission check karte hain; anonymous = 401, no permission = 403.\"**" },
    ],
  },
];
