// Part 21: Interview Q&A. Cards: Security. Q(id): topic.question, as in questions.json.
import { jwtStructure, rbac, authVsAuthz, oauthSeq, loginSeq } from "../part17/diagrams.mjs";
import { L, Q, F, j, cap } from "./lang.mjs";

export const cards = [
  Q("11.2", {
    r: ["JWT end to end", "Login gives a signed token; a filter verifies it on every request"],
    a: L("Login pe server ek **signed** pass deta hai. Har request mein client woh pass dikhata hai; server signature check karta hai, **DB ya session dekhe bina**.", "At login the server gives a **signed** pass. The client shows it on every request; the server checks the signature **without a DB or session lookup**."),
    fig: [cap(jwtStructure, "JWT ke teen hisse: header, payload, signature. Payload sirf encoded hai, encrypted nahi", "The three parts of a JWT: header, payload, signature. The payload is only encoded, not encrypted"),
      cap(loginSeq, "Login: password check, phir token", "Login: check the password, then return the token")],
    how: [
      L("`POST /login`: `AuthenticationManager` BCrypt se password check karta hai.", "`POST /login`: the `AuthenticationManager` checks the password with BCrypt."),
      L("Access token (15 min) + refresh token (7 din) milta hai.", "The client gets an access token (15 min) + a refresh token (7 days)."),
      L("Client har request mein `Authorization: Bearer <token>` bhejta hai.", "The client sends `Authorization: Bearer <token>` with every request."),
      L("`JwtAuthFilter` signature + expiry check karke `SecurityContext` bharta hai.", "The `JwtAuthFilter` checks signature + expiry and fills the `SecurityContext`."),
      L("Access token expire: `/refresh` se naya. Logout: refresh token delete.", "Access token expired: get a new one from `/refresh`. Logout: delete the refresh token."),
    ],
    code: j`@Component @RequiredArgsConstructor
class JwtAuthFilter extends OncePerRequestFilter {
    private final JwtService jwt;
    private final UserDetailsService users;

    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String h = req.getHeader("Authorization");
        if (h != null && h.startsWith("Bearer ")) {
            try {
                String email = jwt.verifyAndGetSubject(h.substring(7));          // signature + expiry
                UserDetails u = users.loadUserByUsername(email);
                var auth = new UsernamePasswordAuthenticationToken(u, null, u.getAuthorities());
                SecurityContextHolder.getContext().setAuthentication(auth);
            } catch (JwtException e) { SecurityContextHolder.clearContext(); }   // later: 401
        }
        chain.doFilter(req, res);
    }
}

@Bean
SecurityFilterChain api(HttpSecurity http, JwtAuthFilter jwtFilter) throws Exception {
    return http.csrf(c -> c.disable())                                           // no cookies: no CSRF
        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(a -> a.requestMatchers("/api/auth/**").permitAll()
            .requestMatchers("/api/admin/**").hasRole("ADMIN").anyRequest().authenticated())
        .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
        .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class).build();
}`,
    ct: "Filter + configuration",
    run: j`import javax.crypto.*;
import javax.crypto.spec.*;

class Jwt {
    static final byte[] KEY = "a-very-long-secret-key-of-32-bytes!".getBytes();
    static String b64(byte[] b) { return Base64.getUrlEncoder().withoutPadding().encodeToString(b); }
    static String sign(String data) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(KEY, "HmacSHA256"));
        return b64(mac.doFinal(data.getBytes()));
    }
    static String create(String payload) throws Exception {
        String data = b64("{\"alg\":\"HS256\"}".getBytes()) + "." + b64(payload.getBytes());
        return data + "." + sign(data);
    }
    static boolean valid(String token) throws Exception {
        int dot = token.lastIndexOf('.');
        return java.security.MessageDigest.isEqual(sign(token.substring(0, dot)).getBytes(), token.substring(dot + 1).getBytes());
    }
}
String t = Jwt.create("{\"sub\":\"asha\",\"role\":\"USER\"}");
System.out.println("valid:    " + Jwt.valid(t));
System.out.println("readable: " + new String(Base64.getUrlDecoder().decode(t.split("\\.")[1])));    // no key needed!
String[] p = t.split("\\.");
String hacked = p[0] + "." + Jwt.b64("{\"sub\":\"asha\",\"role\":\"ADMIN\"}".getBytes()) + "." + p[2];
System.out.println("hacked:   " + Jwt.valid(hacked));`,
    rt: "Why a changed token is rejected",
    after: F(["**Token chori ho gaya?** Expiry chhoti rakho, refresh token rotate karo, zaroorat ho to `jti` ki Redis blacklist.", "**A stolen token?** Keep the expiry short, rotate refresh tokens, and if needed a Redis blacklist of the `jti`."],
      ["**Browser mein kahan rakhein?** Refresh token `HttpOnly, Secure, SameSite` cookie mein; access token memory mein. `localStorage` XSS se chori ho sakta hai.", "**Where in the browser?** The refresh token in an `HttpOnly, Secure, SameSite` cookie; the access token in memory. `localStorage` can be stolen by XSS."],
      ["**Poora project?** **Part 17** mein har class ka code hai.", "**The whole project?** **Part 17** has the code of every class."]),
    say: L("'Login pe credentials verify karke short-lived access token aur refresh token deta hoon. Custom OncePerRequestFilter har request pe signature aur expiry check karke SecurityContext set karta hai, phir URL ya method level authorization. Payload readable hota hai isliye sensitive data nahi. Logout refresh token revoke karke.'", "'At login I verify the credentials and return a short-lived access token and a refresh token. A custom OncePerRequestFilter checks signature and expiry on each request and sets the SecurityContext, then URL or method level authorization runs. The payload is readable, so no sensitive data in it. Logout revokes the refresh token.'") }),

  Q("11.3", {
    r: ["RBAC", "User has roles, roles have permissions; check on URL and method"],
    a: L("Permission seedha user ko nahi, **role** ko do; user ko role do. Naya manager aaya? Ek role, 20 permissions apne aap.", "Give permissions to a **role**, not to the user directly; then give the user a role. A new manager? One role, 20 permissions at once."),
    fig: cap(rbac, "User → role → permission", "User → role → permission"),
    code: j`users(id, email, password)   roles(id, name)   permissions(id, name)       -- order:read, order:refund
user_roles(user_id, role_id) role_permissions(role_id, permission_id)

// authorities = ROLE_ADMIN + order:refund ...
Set<GrantedAuthority> authorities = new HashSet<>();
for (Role r : user.getRoles()) {
    authorities.add(new SimpleGrantedAuthority("ROLE_" + r.getName()));
    r.getPermissions().forEach(p -> authorities.add(new SimpleGrantedAuthority(p.getName())));
}

.requestMatchers("/api/admin/**").hasRole("ADMIN")              // URL level

@PreAuthorize("hasAuthority('order:refund')")                    // method level (@EnableMethodSecurity)
public void refund(Long orderId) { ... }

@PreAuthorize("hasRole('ADMIN') or #userId == principal.id")     // data level
public List<Order> ordersOf(Long userId) { ... }`,
    ct: "Tables, authorities, checks",
    after: F(["**hasRole vs hasAuthority?** `hasRole('ADMIN')` khud `ROLE_` jodta hai; `hasAuthority` exact text.", "**hasRole vs hasAuthority?** `hasRole('ADMIN')` adds `ROLE_` itself; `hasAuthority` uses the exact text."],
      ["**Code mein role check ya permission?** Permission: naya role aane pe code nahi badalta.", "**Check roles or permissions in code?** Permissions: the code does not change when a new role comes."],
      ["**RBAC kaafi nahi?** 'Sirf apne department ka data': ABAC / data-level check.", "**RBAC is not enough?** 'Only data of my own department': ABAC / a check at data level."]),
    say: L("'Users ko roles aur roles ko permissions milti hain, many-to-many tables se. Login pe woh GrantedAuthority ban ke SecurityContext mein aati hain, aur main requestMatchers aur @PreAuthorize se check karta hoon. Ownership ka check alag se data level pe.'", "'Users get roles and roles get permissions, through many-to-many tables. At login they become GrantedAuthority objects in the SecurityContext, and I check them with requestMatchers and @PreAuthorize. Ownership is checked separately at data level.'") }),

  Q("11.4", {
    r: ["Secure REST APIs", "HTTPS, auth, authorization per object, validation, rate limit, no leaks"],
    a: L("Ek taala kaafi nahi: **layers** mein socho, bahar se andar.", "One lock is not enough: think in **layers**, from outside to inside."),
    table: [
      ["Layer", "What to do"],
      ["Transport", "HTTPS only, HSTS"],
      ["Authentication", "JWT / OAuth2, short expiry"],
      ["Authorization", "Role + ownership check: is this order yours? (IDOR / BOLA)"],
      ["Input", "@Valid, parameterized queries, size limits"],
      ["Output", "DTOs, no password, no stack trace"],
      ["Abuse", "Rate limit, login lockout"],
      ["Operations", "Audit log, dependency scan, secrets in a vault"],
    ],
    code: j`// Most common API hole: GET /orders/8 shows somebody else's order
Order o = repo.findByIdAndUserId(orderId, currentUserId)
              .orElseThrow(() -> new NotFoundException("Order " + orderId));   // 404, do not reveal that it exists`,
    ct: "Ownership check",
    after: F(["**CORS security hai?** API ko nahi bachata, sirf browser ka rule hai. curl pe koi asar nahi.", "**Is CORS security?** It does not protect the API, it is only a rule for browsers. curl ignores it."],
      ["**CSRF kab band?** Token `Authorization` header mein ho to. Cookie se auth ho to CSRF on rakho.", "**When can CSRF protection be off?** When the token is in the `Authorization` header. With cookie authentication keep it on."]),
    say: L("'HTTPS, JWT ya OAuth2 authentication, role aur object-level authorization, input validation, parameterized queries, rate limiting, aur error mein internal detail nahi. Sabse common galti ownership check bhoolna hai, isliye query mein hi user id lagata hoon.'", "'HTTPS, JWT or OAuth2 authentication, role and object-level authorization, input validation, parameterized queries, rate limiting and no internal details in errors. The most common mistake is forgetting the ownership check, so I put the user ID into the query itself.'") }),

  Q("11.5", {
    r: ["Authentication vs authorization", "Who are you (401) vs what may you do (403)"],
    a: L("**Authentication:** tum kaun ho? (airport pe ID card). **Authorization:** tum kahan ja sakte ho? (boarding pass: business lounge ya nahi).", "**Authentication:** who are you? (your ID at the airport). **Authorization:** where may you go? (the boarding pass: business lounge or not)."),
    fig: cap(authVsAuthz, "Pehle pehchaan, phir permission", "First identity, then permission"),
    table: [
      ["Point", "Authentication", "Authorization"],
      ["Question", "Who are you?", "What are you allowed to do?"],
      ["Order", "First", "After it"],
      ["On failure", "401 Unauthorized", "403 Forbidden"],
      ["How", "Password, OTP, JWT, OAuth2 login", "Roles, permissions, ownership"],
      ["In Spring Security", "AuthenticationManager", "AuthorizationManager, @PreAuthorize"],
    ],
    say: L("'Authentication identity verify karta hai, fail ho to 401. Authorization check karta hai ki us user ko yeh action allowed hai ya nahi, fail ho to 403. Spring Security mein pehle authentication filter, phir AuthorizationFilter.'", "'Authentication verifies the identity and fails with 401. Authorization checks if that user may do the action and fails with 403. In Spring Security the authentication filter runs first, then the AuthorizationFilter.'") }),

  Q("11.6", {
    r: ["Security in microservices", "Identity provider, token checked in gateway and each service, mTLS"],
    a: L("**Zero trust:** 'network ke andar hai to safe hai' mat maano. Ek identity provider token deta hai, gateway check karta hai, aur **har service phir se** check karti hai.", "**Zero trust:** do not assume 'inside the network is safe'. One identity provider issues tokens, the gateway checks them, and **every service checks again**."),
    how: [
      L("Login ek jagah: Keycloak / Auth0 / Cognito, OAuth2 + OIDC.", "Login in one place: Keycloak / Auth0 / Cognito with OAuth2 + OIDC."),
      L("Gateway: TLS, signature, rate limit.", "Gateway: TLS, signature, rate limit."),
      L("Har service **resource server**: public key (JWKS) se token locally verify, apni authorization khud.", "Each service is a **resource server**: it verifies the token locally with the public key (JWKS) and does its own authorization."),
      L("Service-to-service: `client_credentials` token, aur mTLS (service mesh).", "Service to service: a `client_credentials` token, plus mTLS (service mesh)."),
      L("Kubernetes network policies: DB tak sirf uski service.", "Kubernetes network policies: only its own service can reach a DB."),
    ],
    code: j`spring.security.oauth2.resourceserver.jwt.issuer-uri=https://auth.example.com/realms/shop

@Bean
SecurityFilterChain api(HttpSecurity http) throws Exception {
    return http.authorizeHttpRequests(a -> a.requestMatchers(HttpMethod.POST, "/orders").hasAuthority("SCOPE_orders.write")
                                            .anyRequest().authenticated())
               .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults())).build();
}`,
    ct: "Each service as a resource server",
    after: F(["**HS256 ya RS256?** RS256: sirf auth server ke paas private key, services ke paas public. HS256 mein har service token bana sakti hai.", "**HS256 or RS256?** RS256: only the auth server has the private key, services have the public one. With HS256 every service could create tokens."]),
    say: L("'Central identity provider OAuth2 se RS256 signed JWT deta hai. Gateway aur har service JWKS se locally validate karti hai aur apni authorization karti hai. Service-to-service client credentials aur mTLS, secrets vault mein.'", "'A central identity provider issues RS256-signed JWTs with OAuth2. The gateway and every service validate them locally with JWKS and do their own authorization. Service to service: client credentials and mTLS, with secrets in a vault.'") }),

  Q("11.7", {
    r: ["Protect PII", "Collect less, mask in logs, encrypt columns, TLS, access control + audit"],
    a: L("PII = jisse insaan pehchana jaaye: naam, phone, Aadhaar, PAN. Pehla rule: **jo chahiye nahi, lo hi mat**.", "PII = data that identifies a person: name, phone, Aadhaar, PAN. First rule: **do not collect what you do not need**."),
    table: [
      ["Where", "How"],
      ["Logs", "Mask: ******3210. Never log request bodies, tokens, passwords"],
      ["Database", "Disk encryption + column encryption (AES-GCM, key in KMS). Passwords: BCrypt hash"],
      ["In transit", "TLS 1.2+, also between services and to the DB"],
      ["API", "DTO with masked fields; not in URLs"],
      ["Access", "Least privilege, audit who read it"],
      ["Test data", "Anonymized, never a production copy"],
    ],
    run: j`class Mask {
    static String phone(String s) { return s.replaceAll("\\d(?=\\d{4})", "*"); }
    static String email(String s) { return s.replaceAll("(?<=.)[^@](?=[^@]*@)", "*"); }
}
record Customer(String name, String phone, String email) {
    @Override public String toString() { return "Customer[" + Mask.phone(phone) + ", " + Mask.email(email) + "]"; }
}
System.out.println("log: " + new Customer("Asha", "9876543210", "asha@x.com"));   // safe even by mistake`,
    rt: "Mask in toString()",
    code: j`@Converter
class PanConverter implements AttributeConverter<String, String> {       // encrypts one column
    public String convertToDatabaseColumn(String plain) { return Crypto.encrypt(plain); }
    public String convertToEntityAttribute(String db)   { return Crypto.decrypt(db); }
}
@Convert(converter = PanConverter.class) private String pan;`,
    ct: "Column encryption with JPA",
    after: F(["**Encrypted column pe search?** Alag column mein HMAC (blind index) rakho aur usse dhundo.", "**Search on an encrypted column?** Keep an HMAC (blind index) in another column and search by that."],
      ["**Hashing vs encryption?** Hash wapas nahi hota (password); encryption key se khulta hai (PAN).", "**Hashing vs encryption?** A hash cannot be reversed (password); encryption can be opened with the key (PAN)."]),
    say: L("'Logs mein masking, DB mein sensitive columns AES-GCM se encrypted aur keys KMS mein, transit mein TLS. Passwords BCrypt hash. Access least privilege aur audited, aur jo data zaroori nahi woh collect hi nahi karte.'", "'Masking in logs, sensitive DB columns encrypted with AES-GCM and keys in KMS, TLS in transit. Passwords are BCrypt hashes. Access is least privilege and audited, and we do not collect data we do not need.'") }),

  Q("11.8", {
    r: ["SQL injection", "Input becomes SQL code; parameters keep it as data"],
    a: L("User ka input SQL ka **code** ban jaata hai. Parameterized query mein SQL pehle parse hoti hai, value baad mein **sirf data** ki tarah jaati hai.", "User input becomes part of the SQL **code**. With a parameterized query the SQL is parsed first and the value is sent later as **data only**."),
    run: j`String input = "x' OR '1'='1";

String bad = "SELECT * FROM users WHERE name = '" + input + "'";
System.out.println(bad);                                              // returns every user!

String sql = "SELECT * FROM users WHERE name = ?";                    // the structure is fixed
System.out.println(sql + "   param[1] = " + input);                   // looks for a user with this odd name`,
    rt: "What the database receives",
    code: j`PreparedStatement ps = con.prepareStatement("SELECT * FROM users WHERE name = ?");
ps.setString(1, input);

@Query("select u from User u where u.name = :name") List<User> find(@Param("name") String name);     // JPA: safe

@Query(value = "...")  +  string concatenation / em.createNativeQuery("... '" + input + "'")         // NOT safe

String column = Map.of("name", "name", "date", "created_at").getOrDefault(sort, "id");               // ORDER BY: whitelist`,
    ct: "Safe and unsafe",
    after: F(["**JPA use karte hain to safe hain?** Sirf jab parameters use karo. String jodi hui JPQL / native query phir bhi vulnerable.", "**Are we safe because we use JPA?** Only with parameters. A JPQL / native query built from strings is still vulnerable."],
      ["**Table ya column ka naam parameter ho sakta hai?** Nahi, whitelist karo.", "**Can a table or column name be a parameter?** No, use a whitelist."],
      ["**Aur bachav?** DB user ko kam permissions: app ko `DROP` ki zaroorat nahi.", "**More protection?** Few permissions for the DB user: the app does not need `DROP`."]),
    say: L("'SQL injection tab hota hai jab user input string concatenation se query ka hissa ban jaata hai. PreparedStatement mein query pehle compile hoti hai aur input sirf value ki tarah bind hota hai, isliye structure nahi badal sakta. ORDER BY jaise identifiers whitelist karta hoon.'", "'SQL injection happens when user input becomes part of the query through string concatenation. With a PreparedStatement the query is compiled first and the input is bound only as a value, so it cannot change the structure. Identifiers such as ORDER BY columns I whitelist.'") }),

  Q("11.9", {
    r: ["Security in your project", "Tell one real flow: login, token, roles, storage, logout"],
    a: L("Theory nahi, **apna flow kahani ki tarah**: login → token → har request → roles → logout / lockout. Jo khud kiya wahi bolo.", "Not theory: **tell your own flow as a story**: login → token → each request → roles → logout / lockout. Say only what you did yourself."),
    how: [
      L("**Login:** Spring Security + BCrypt, galat attempts pe lockout.", "**Login:** Spring Security + BCrypt, lockout after wrong attempts."),
      L("**Tokens:** chhota access token, refresh token Redis mein TTL ke saath.", "**Tokens:** a short access token, the refresh token in Redis with a TTL."),
      L("**Authorization:** tenant + role, `@PreAuthorize`.", "**Authorization:** tenant + role, `@PreAuthorize`."),
      L("**Secrets:** AWS KMS / Secrets Manager.", "**Secrets:** AWS KMS / Secrets Manager."),
      L("**Ek challenge:** jaise logout ke baad token ka valid rehna, aur tumne kaise solve kiya.", "**One challenge:** for example a token that stays valid after logout, and how you solved it."),
    ],
    after: F(["**Session ki jagah JWT kyun?** Kai services / pods, shared session nahi chahiye tha.", "**Why JWT instead of sessions?** Several services / pods, and no need for a shared session."],
      ["**Kya better karte?** Ek honest jawab ready rakho, jaise RS256 + key rotation.", "**What would you improve?** Have an honest answer ready, such as RS256 + key rotation."]),
    say: L("'Multi-tenant auth service mein Spring Security + JWT use kiya: login pe tenant aur roles wala access token, refresh token Redis mein TTL ke saath, logout pe revoke. Role-based access @PreAuthorize se, kai galat attempts pe account lockout, aur keys AWS KMS mein.' Detail **Part 18** mein.", "'In a multi-tenant auth service I used Spring Security + JWT: at login an access token with tenant and roles, the refresh token in Redis with a TTL, revoked at logout. Role-based access with @PreAuthorize, account lockout after several wrong attempts, and keys in AWS KMS.' Details are in **Part 18**.") }),

  Q("11.10", {
    r: ["Role annotations", "@PreAuthorize (SpEL, best), @Secured (Spring), @RolesAllowed (JSR-250)"],
    a: L("Teeno method pe role check lagate hain. **`@PreAuthorize`** use karo: expressions likh sakte ho.", "All three check roles on a method. Use **`@PreAuthorize`**: it supports expressions."),
    table: [
      ["Annotation", "From", "Expressions", "Turn on with"],
      ["@PreAuthorize(\"hasRole('ADMIN')\")", "Spring", "Yes", "@EnableMethodSecurity"],
      ["@Secured(\"ROLE_ADMIN\")", "Spring", "No", "securedEnabled = true"],
      ["@RolesAllowed(\"ADMIN\")", "Jakarta standard", "No", "jsr250Enabled = true"],
    ],
    code: j`@Configuration
@EnableMethodSecurity(securedEnabled = true, jsr250Enabled = true)
class MethodSecurityConfig { }

@PreAuthorize("hasRole('MANAGER') and #amount < 10000")
public void approve(Long id, int amount) { }

@PostAuthorize("returnObject.ownerId == authentication.name")     // checked after the method ran
public Document load(Long id) { }`,
    ct: "Method security",
    after: F(["**Kaam nahi kar raha?** `@EnableMethodSecurity` nahi lagaya, ya same class ke andar se call (proxy).", "**It does not work?** `@EnableMethodSecurity` is missing, or the call comes from the same class (proxy)."]),
    say: L("'Main @PreAuthorize use karta hoon kyunki SpEL se role, permission aur method arguments check ho sakte hain. @Secured aur @RolesAllowed sirf role list lete hain. @EnableMethodSecurity zaroori hai aur yeh proxy se chalta hai.'", "'I use @PreAuthorize because SpEL can check roles, permissions and method arguments. @Secured and @RolesAllowed only take a list of roles. @EnableMethodSecurity is required, and it works through a proxy.'") }),

  Q("11.11", {
    r: ["Secure a database", "Private network, least privilege, encryption, secrets manager, backups, audit"],
    a: L("Do sawaal: **kaun pahunch sakta hai** aur **pahunch gaya to kya dekh sakta hai**.", "Two questions: **who can reach it**, and **what can they see once inside**."),
    pts: [
      L("**Network:** private subnet, security group mein sirf app allowed, public IP nahi.", "**Network:** private subnet, only the app allowed in the security group, no public IP."),
      L("**Users:** har service ka alag user, sirf apne schema pe `SELECT, INSERT, UPDATE`. Migration ka alag user.", "**Users:** a separate user per service with `SELECT, INSERT, UPDATE` on its own schema only. Another user for migrations."),
      L("**Encryption:** disk pe (KMS), connection pe TLS, sensitive columns alag se.", "**Encryption:** on disk (KMS), TLS for connections, sensitive columns in addition."),
      L("**Password:** Secrets Manager, rotation ke saath.", "**Password:** Secrets Manager, with rotation."),
      L("**Backup:** encrypted, aur restore ka **test**. **Audit** log + patches.", "**Backups:** encrypted, and **test** the restore. **Audit** log + patches."),
    ],
    code: j`CREATE USER order_app WITH PASSWORD '...';
GRANT USAGE ON SCHEMA orders TO order_app;
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA orders TO order_app;   -- no DELETE, no DROP`,
    ct: "Least privilege (PostgreSQL)",
    say: L("'DB private network mein, sirf app ke security group se access. Har service ka least-privilege user, credentials Secrets Manager mein rotation ke saath, encryption at rest aur TLS, audit logging aur tested backups. App side pe parameterized queries.'", "'The DB is in a private network, reachable only from the app's security group. A least-privilege user per service, credentials in Secrets Manager with rotation, encryption at rest and TLS, audit logging and tested backups. In the app, parameterized queries.'") }),

  Q("11.12", {
    r: ["Secure a web application", "HTTPS, validate input, escape output, headers, patched libraries; OWASP"],
    a: L("OWASP Top 10 = sabse common web security galtiyon ki list. Poori list nahi, 4-5 **bachav ke saath** bolo.", "The OWASP Top 10 = the most common web security mistakes. Do not recite it all, give 4 or 5 **with the protection**."),
    table: [
      ["Risk", "Example", "Protection"],
      ["Broken access control", "/orders/8 of another user", "Ownership check on the server"],
      ["Injection", "' OR '1'='1", "Parameterized queries"],
      ["XSS", "<script> in a comment", "Escape output, Content-Security-Policy"],
      ["Cryptographic failures", "Plain passwords, HTTP", "BCrypt, TLS"],
      ["Misconfiguration", "Open actuator, default password", "Close by default"],
      ["Vulnerable components", "Old Log4j", "Dependabot, OWASP dependency check"],
      ["Authentication failures", "Unlimited login attempts", "Rate limit, MFA"],
      ["SSRF", "App fetches a URL given by the user", "Allow-list of hosts"],
    ],
    after: F(["**XSS vs CSRF?** XSS: attacker ka script tumhari site pe chalta hai. CSRF: doosri site user ke browser se tumhari site pe request bhejti hai (cookie ke saath).", "**XSS vs CSRF?** XSS: the attacker's script runs on your site. CSRF: another site makes the user's browser send a request to yours (with the cookie)."],
      ["**CSRF ka bachav?** CSRF token + `SameSite` cookie.", "**CSRF protection?** A CSRF token + `SameSite` cookies."]),
    say: L("'HTTPS har jagah, server-side input validation, parameterized queries, output escaping aur CSP XSS ke liye, CSRF token agar cookie auth ho, har object pe access check, security headers, aur dependencies ka scan. OWASP Top 10 ko checklist ki tarah use karta hoon.'", "'HTTPS everywhere, server-side input validation, parameterized queries, output escaping and CSP against XSS, CSRF tokens with cookie authentication, an access check on every object, security headers and dependency scans. I use the OWASP Top 10 as a checklist.'") }),

  Q("11.13", {
    r: ["Basic Authentication", "Base64(user:password) in every request; only over HTTPS"],
    a: L("Har request mein `Authorization: Basic base64(user:password)`. **Base64 encryption nahi hai**, koi bhi khol sakta hai, isliye sirf HTTPS pe.", "Every request carries `Authorization: Basic base64(user:password)`. **Base64 is not encryption**, anyone can decode it, so use it only over HTTPS."),
    run: j`String header = "Basic " + Base64.getEncoder().encodeToString("asha:secret".getBytes());
System.out.println(header);
System.out.println(new String(Base64.getDecoder().decode(header.substring(6))));     // no key needed`,
    rt: "Encode and decode",
    code: j`http.httpBasic(Customizer.withDefaults());        // Spring Security
curl -u asha:secret https://api.example.com/health`,
    ct: "Spring and curl",
    table: [
      ["Good for", "Not good for"],
      ["Internal tools, Prometheus scraping /actuator", "Public or mobile APIs"],
      ["Quick tests", "No logout, no expiry; the password travels every time"],
    ],
    after: F(["**Slow kyun hota hai?** Har request pe BCrypt check.", "**Why can it be slow?** A BCrypt check on every request."]),
    say: L("'Client har request mein username:password Base64 karke Authorization header mein bhejta hai. Simple hai, par expiry aur logout nahi, isliye sirf HTTPS pe internal use ke liye. Public APIs ke liye OAuth2 ya JWT.'", "'The client sends username:password in Base64 in the Authorization header with every request. It is simple but has no expiry or logout, so only over HTTPS and for internal use. For public APIs, OAuth2 or JWT.'") }),

  Q("11.14", {
    r: ["OAuth 2.0 vs JWT", "Framework to get a token vs a token format; often used together"],
    a: L("Muqabla hi galat hai: **OAuth2 = token lene ka process**, **JWT = token ka format**. OAuth2 aksar JWT hi deta hai.", "They do not compete: **OAuth2 = the process to get a token**, **JWT = a token format**. OAuth2 often returns a JWT."),
    fig: cap(oauthSeq, "Authorization Code flow: 'Login with Google'", "Authorization Code flow: 'Login with Google'"),
    table: [
      ["Point", "OAuth 2.0", "JWT"],
      ["What", "Authorization framework", "Signed token format"],
      ["Decides", "Who gives which app which access", "How the data is carried and checked"],
      ["Expiry", "expires_in + refresh token", "exp claim"],
      ["Scopes", "scope=orders.read", "scope claim"],
      ["Revoke", "At the auth server", "Hard before exp: keep it short"],
    ],
    codes: [{ t: "Service to service: client credentials", x: j`spring.security.oauth2.client.registration.stock.provider=auth
spring.security.oauth2.client.registration.stock.client-id=order-service
spring.security.oauth2.client.registration.stock.client-secret=$~{STOCK_SECRET}
spring.security.oauth2.client.registration.stock.authorization-grant-type=client_credentials
spring.security.oauth2.client.registration.stock.scope=stock.read
spring.security.oauth2.client.provider.auth.token-uri=https://auth.example.com/token

@Bean                                       // Spring Security 6.4+: gets, caches and renews the token
RestClient stockClient(RestClient.Builder b, OAuth2AuthorizedClientManager manager) {
    var oauth = new OAuth2ClientHttpRequestInterceptor(manager);
    oauth.setClientRegistrationIdResolver(request -> "stock");
    return b.baseUrl("http://stock").requestInterceptor(oauth).build();
}` }],
    after: F(["**Grant types?** Authorization Code + PKCE (user), Client Credentials (service), Refresh Token. Password aur Implicit purane, mat use karo.", "**The grant types?** Authorization Code + PKCE (user), Client Credentials (service), Refresh Token. Password and Implicit are outdated, do not use them."],
      ["**OIDC?** OAuth2 ke upar login layer: `id_token` batata hai user kaun hai.", "**OIDC?** A login layer on top of OAuth2: the `id_token` tells who the user is."]),
    say: L("'OAuth2 authorization framework hai jo batata hai client access token kaise lega; JWT token ka format hai. Users ke liye authorization code + PKCE, service-to-service ke liye client credentials with scopes. Access token short-lived, refresh token se naya.'", "'OAuth2 is an authorization framework that says how a client gets an access token; JWT is a token format. For users authorization code + PKCE, for service to service client credentials with scopes. The access token is short-lived and renewed with a refresh token.'") }),
];
