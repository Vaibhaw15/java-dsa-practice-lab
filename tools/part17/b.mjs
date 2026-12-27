// Part 17: section 3, the full Spring Boot + JWT project, file by file.
import * as D from "./diagrams.mjs";

const j = (s, ...v) => String.raw(s, ...v).replaceAll("$~{", "${");   // $~{ = literal ${ in code
const F = (o) => ({ tag: "PROJECT FILE", ...o });

export const sections = [
  // ------------------------------------------------------------ s3
  {
    title: "Poora project: Spring Boot + JWT (har class ka code)",
    blocks: [
      { t: "p", x: "Ab sab jodte hain. Neeche ek **complete, production-style** JWT authentication + authorization ka code hai: register, login, refresh, logout, role + permission based access, aur 401/403 ke saaf JSON errors. Har file ke saath likha hai **woh kyun hai**. (Spring Boot 3.x, Spring Security 6.x, jjwt 0.12.x.)" },
      { t: "sub", x: "Folder structure" },
      { t: "code", kind: "diagram", x: j`com.shop
├── config
│   └── SecurityConfig.java            <- filter chain, URL rules, beans (PasswordEncoder, AuthenticationManager)
├── security
│   ├── JwtService.java                <- token banana / verify karna
│   ├── JwtAuthFilter.java             <- har request pe Bearer token check
│   ├── UserPrincipal.java             <- UserDetails implementation
│   ├── CustomUserDetailsService.java  <- DB se user load
│   ├── RestAuthEntryPoint.java        <- 401 JSON
│   └── RestAccessDeniedHandler.java   <- 403 JSON
├── auth
│   ├── AuthController.java            <- /api/auth/register, login, refresh, logout
│   ├── AuthService.java
│   ├── RefreshToken.java / RefreshTokenRepository.java / RefreshTokenService.java
│   └── dto (RegisterRequest, LoginRequest, RefreshRequest, AuthResponse)
├── user
│   ├── User.java, Role.java, Permission.java
│   └── UserRepository.java
├── order
│   ├── OrderController.java           <- @PreAuthorize examples
│   └── OrderService.java              <- owner check
└── exception
    └── GlobalExceptionHandler.java` },
      D.loginSeq,
      D.requestSeq,
    ],
    topics: [
      F({ q: "1. pom.xml: dependencies",
        a: "Security starter, web, JPA, validation aur JWT ke liye **jjwt** (api compile ke liye, impl + jackson runtime pe).",
        code: j`<dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-web</artifactId></dependency>
<dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-security</artifactId></dependency>
<dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-data-jpa</artifactId></dependency>
<dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-validation</artifactId></dependency>
<dependency><groupId>org.postgresql</groupId><artifactId>postgresql</artifactId><scope>runtime</scope></dependency>
<dependency><groupId>org.projectlombok</groupId><artifactId>lombok</artifactId><optional>true</optional></dependency>

<!-- JWT -->
<dependency><groupId>io.jsonwebtoken</groupId><artifactId>jjwt-api</artifactId><version>0.12.6</version></dependency>
<dependency><groupId>io.jsonwebtoken</groupId><artifactId>jjwt-impl</artifactId><version>0.12.6</version><scope>runtime</scope></dependency>
<dependency><groupId>io.jsonwebtoken</groupId><artifactId>jjwt-jackson</artifactId><version>0.12.6</version><scope>runtime</scope></dependency>

<!-- tests: @WithMockUser, jwt() -->
<dependency><groupId>org.springframework.security</groupId><artifactId>spring-security-test</artifactId><scope>test</scope></dependency>`,
        ct: "pom.xml" }),
      F({ q: "2. application.yml: secret aur expiry",
        a: "Secret **code mein kabhi nahi**: environment variable / Vault / AWS Secrets Manager se. HS256 ke liye kam se kam **256-bit (32 byte)** secret, Base64 mein. Generate: `openssl rand -base64 32`.",
        code: j`app:
  jwt:
    secret: $~{JWT_SECRET}              # env variable se; git mein kabhi nahi
    access-token-ttl: 15m              # chhota: chori ho to nuksaan kam
    refresh-token-ttl: 7d              # lamba, DB mein, revoke ho sakta hai

spring:
  jpa:
    open-in-view: false`,
        ct: "application.yml" }),
      F({ q: "3. Permission aur Role enums (RBAC)",
        a: [
          "Har role ke andar permissions. Role se authorities ki list banti hai: saari permissions + `ROLE_<NAME>`. Isse `hasRole('ADMIN')` aur `hasAuthority('order:write')` dono kaam karte hain.",
          "Bade systems mein roles/permissions DB tables mein (user_roles, role_permissions many-to-many) rakhte hain taaki bina deploy ke badal sakein. Enum chhote/medium projects ke liye kaafi hai.",
        ],
        fig: D.rbac,
        code: j`public enum Permission {
    ORDER_READ("order:read"), ORDER_WRITE("order:write"),
    USER_READ("user:read"), USER_DELETE("user:delete");

    private final String value;
    Permission(String value) { this.value = value; }
    public String value() { return value; }
}

public enum Role {
    USER(Set.of(Permission.ORDER_READ, Permission.ORDER_WRITE)),
    ADMIN(Set.of(Permission.ORDER_READ, Permission.ORDER_WRITE, Permission.USER_READ, Permission.USER_DELETE));

    private final Set<Permission> permissions;
    Role(Set<Permission> permissions) { this.permissions = permissions; }

    public List<SimpleGrantedAuthority> authorities() {
        List<SimpleGrantedAuthority> list = new ArrayList<>();
        permissions.forEach(p -> list.add(new SimpleGrantedAuthority(p.value())));
        list.add(new SimpleGrantedAuthority("ROLE_" + name()));        // ROLE_ prefix yahin
        return list;
    }
}`,
        ct: "Permission.java + Role.java" }),
      F({ q: "4. User entity aur UserRepository",
        a: "Email unique (login id), password **hash**, role enum STRING ke roop mein (ORDINAL nahi: enum ka order badla to data kharab).",
        code: j`@Entity
@Table(name = "users")
@Getter @Setter @NoArgsConstructor
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password;                  // BCrypt hash, kabhi plain nahi

    @Enumerated(EnumType.STRING)
    private Role role = Role.USER;

    private boolean enabled = true;
}

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);
}`,
        ct: "User.java + UserRepository.java" }),
      F({ q: "5. UserPrincipal + CustomUserDetailsService",
        a: "Section 2 wala hi code: `UserPrincipal implements UserDetails` (id, email, hash, authorities) aur `CustomUserDetailsService` jo `findByEmail` se user laata hai. Inke bina `DaoAuthenticationProvider` ko pata nahi user kahan hai.",
        code: j`public class UserPrincipal implements UserDetails {
    private final Long id; private final String email; private final String password;
    private final boolean enabled; private final List<SimpleGrantedAuthority> authorities;

    public UserPrincipal(User u) {
        id = u.getId(); email = u.getEmail(); password = u.getPassword();
        enabled = u.isEnabled(); authorities = u.getRole().authorities();
    }
    public Long getId() { return id; }
    @Override public String getUsername() { return email; }
    @Override public String getPassword() { return password; }
    @Override public Collection<? extends GrantedAuthority> getAuthorities() { return authorities; }
    @Override public boolean isEnabled() { return enabled; }
}

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {
    private final UserRepository userRepository;

    @Override
    public UserDetails loadUserByUsername(String email) {
        return userRepository.findByEmail(email).map(UserPrincipal::new)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));
    }
}`,
        ct: "UserPrincipal.java + CustomUserDetailsService.java" }),
      F({ q: "6. JwtService: token banana aur verify karna", star: true,
        a: [
          "Teen kaam: **generate** (login pe), **parse + verify** (har request pe: signature aur expiry), aur claims nikaalna (username, roles).",
          "`parseSignedClaims()` khud signature aur `exp` check karta hai. Galat ho to exception: `SignatureException`, `ExpiredJwtException`, `MalformedJwtException` (sab `JwtException` ke children).",
        ],
        fig: D.jwtStructure,
        code: j`@Service
public class JwtService {
    private final SecretKey key;
    private final Duration accessTtl;

    public JwtService(@Value("$~{app.jwt.secret}") String secret,
                      @Value("$~{app.jwt.access-token-ttl}") Duration accessTtl) {
        this.key = Keys.hmacShaKeyFor(Decoders.BASE64.decode(secret));   // 256-bit se kam → WeakKeyException
        this.accessTtl = accessTtl;
    }

    public String generateAccessToken(UserPrincipal user) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(user.getUsername())                                    // "sub": email
                .claim("uid", user.getId())
                .claim("roles", user.getAuthorities().stream().map(GrantedAuthority::getAuthority).toList())
                .id(UUID.randomUUID().toString())                               // "jti": blacklist ke liye
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(accessTtl)))
                .signWith(key)                                                  // HS256
                .compact();
    }

    public Claims parse(String token) {                                         // signature + expiry check
        return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
    }

    public String extractUsername(String token) { return parse(token).getSubject(); }
    public long getAccessTtlSeconds() { return accessTtl.toSeconds(); }
}`,
        ct: "JwtService.java",
        bad: [
          "Payload mein password / PAN / sensitive data: payload sirf Base64 hai, jwt.io pe koi bhi padh lega.",
          "Secret chhota ya hardcoded (`\"secret\"`): brute force se secret mil jaaye to koi bhi ADMIN token bana lega.",
          "`alg: none` accept karna (purani libraries ki bug): hamesha `verifyWith(key)` se parse karo, `parseUnsecured` kabhi nahi.",
        ],
        say: "\"JwtService HS256 se sub, roles, jti, iat, exp wala token sign karta hai; parse karte waqt library signature aur expiry dono check karti hai.\"" }),
      F({ q: "7. JwtAuthFilter: har request ka darwaaza", star: true,
        a: [
          "`OncePerRequestFilter` extend karta hai. Har request pe: `Authorization` header padho → `Bearer ` hata ke token lo → verify → user load → **authenticated** token `SecurityContextHolder` mein daalo → `chain.doFilter()`.",
          "Token nahi hai? Kuch mat karo, bas aage bhejo. Public endpoint hoga to chal jaayega, protected hoga to `AuthorizationFilter` anonymous dekh ke 401 dilwayega. **Filter khud 401 nahi bhejta**, decision AuthorizationFilter ka hai.",
        ],
        code: j`@Component
@RequiredArgsConstructor
public class JwtAuthFilter extends OncePerRequestFilter {
    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header == null || !header.startsWith("Bearer ")) {
            chain.doFilter(request, response);                       // token nahi: aage jaane do
            return;
        }
        String token = header.substring(7);
        try {
            String email = jwtService.extractUsername(token);        // signature + expiry verify
            if (email != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                UserDetails user = userDetailsService.loadUserByUsername(email);   // disabled user / role change pakadne ke liye
                if (user.isEnabled()) {
                    var auth = UsernamePasswordAuthenticationToken.authenticated(user, null, user.getAuthorities());
                    auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(auth);
                }
            }
        } catch (JwtException | UsernameNotFoundException e) {
            request.setAttribute("auth_error", e.getMessage());     // EntryPoint message mein dikhayega
        }
        chain.doFilter(request, response);
    }
}`,
        ct: "JwtAuthFilter.java",
        pts: [
          "**DB call har request pe kyun?** Taaki disabled user ya role change turant lage. Performance chahiye to roles token ke claims se hi le lo (DB call nahi) aur expiry chhoti rakho, ya user ko cache karo. Yeh trade-off interview mein batao.",
          "`getAuthentication() == null` check: agar pehle kisi filter ne context bhar diya hai to dobara mat bharo.",
        ],
        bad: ["Exception pakad ke `response.sendError(401)` filter se hi bhej diya aur `chain.doFilter` nahi chalaya: public endpoints (login!) bhi expired token ke saath fail ho jaate hain. Context khaali chhodo, decision AuthorizationFilter / EntryPoint ka."],
        say: "\"OncePerRequestFilter jo Bearer token verify karke authenticated UsernamePasswordAuthenticationToken SecurityContext mein set karta hai; token nahi ya galat ho to context khaali chhod ke aage bhejta hai.\"" }),
      F({ q: "8. SecurityConfig: sab kuch yahan judta hai", star: true,
        a: "Line by line yaad karo, interview mein yahi file screen share pe khulwate hain:",
        code: j`@Configuration
@EnableWebSecurity
@EnableMethodSecurity                                   // @PreAuthorize / @PostAuthorize on
@RequiredArgsConstructor
public class SecurityConfig {
    private final JwtAuthFilter jwtAuthFilter;
    private final RestAuthEntryPoint authEntryPoint;
    private final RestAccessDeniedHandler accessDeniedHandler;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .csrf(AbstractHttpConfigurer::disable)                       // (1)
            .cors(Customizer.withDefaults())                             // (2)
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))   // (3)
            .authorizeHttpRequests(auth -> auth                          // (4) upar se neeche, pehla match jeetta hai
                .requestMatchers("/api/auth/**", "/v3/api-docs/**", "/swagger-ui/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/products/**").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/users/**").hasAuthority("user:delete")
                .anyRequest().authenticated())                           // baaki sab: login chahiye
            .exceptionHandling(ex -> ex                                  // (5)
                .authenticationEntryPoint(authEntryPoint)                //    401
                .accessDeniedHandler(accessDeniedHandler))               //    403
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);   // (6)
        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(); }      // (7)

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();                       // (8) login service mein chahiye
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {          // (2) frontend ka origin
        CorsConfiguration c = new CorsConfiguration();
        c.setAllowedOrigins(List.of("http://localhost:3000", "https://shop.example.com"));
        c.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        c.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", c);
        return source;
    }
}`,
        ct: "SecurityConfig.java (Spring Security 6 lambda DSL)",
        how: [
          "**(1) CSRF off:** token header mein jaata hai (cookie mein nahi), to browser khud se attach nahi karta, CSRF ka khatra nahi. (Cookie mein token rakhte ho to CSRF on rakho.)",
          "**(2) CORS:** React app alag origin (port 3000) se call karta hai. Security mein `.cors()` zaroori, warna preflight `OPTIONS` hi 401/403 kha jaata hai.",
          "**(3) STATELESS:** server koi HttpSession nahi banayega; har request ko token se pehchaano.",
          "**(4) URL rules:** specific pehle, generic (`anyRequest`) sabse aakhir mein. `anyRequest()` ke baad koi rule nahi likh sakte.",
          "**(5) Exception handling:** default HTML / khaali response ki jagah apna JSON 401/403.",
          "**(6) JWT filter** username/password filter se pehle, taaki authorization tak context bhar jaaye.",
          "**(7) PasswordEncoder** aur ek `UserDetailsService` bean (CustomUserDetailsService) dekh ke Boot khud `DaoAuthenticationProvider` bana deta hai. Apna provider chahiye to `@Bean AuthenticationProvider` do.",
          "**(8) AuthenticationManager** ko bean banaya taaki AuthService login pe `authenticate()` call kar sake.",
        ],
        bad: [
          "Purana `WebSecurityConfigurerAdapter` extend karna: Spring Security 6 mein **hata diya gaya**. Ab `SecurityFilterChain` bean.",
          "`.authorizeRequests()` / `.antMatchers()` / `.and()` chaining: purana API. Ab `authorizeHttpRequests` + `requestMatchers` + lambda.",
          "`anyRequest().permitAll()` pehle likh diya: neeche ke saare rules bekaar.",
        ],
        say: "\"Stateless JWT config: csrf off, cors on, STATELESS session, URL rules specific se generic, custom entry point aur access denied handler, JWT filter UsernamePasswordAuthenticationFilter se pehle, BCrypt encoder aur AuthenticationManager bean.\"" }),
      F({ q: "9. DTOs: request aur response",
        a: "Entity kabhi request/response mein nahi. Validation DTO pe (`@Valid`). Response mein password / hash kabhi nahi.",
        code: j`public record RegisterRequest(
        @NotBlank String name,
        @Email @NotBlank String email,
        @Size(min = 8, max = 72) String password) {}             // BCrypt 72 bytes tak hi padhta hai

public record LoginRequest(@Email @NotBlank String email, @NotBlank String password) {}

public record RefreshRequest(@NotBlank String refreshToken) {}

public record AuthResponse(String accessToken, String refreshToken, String tokenType, long expiresIn) {
    public AuthResponse(String access, String refresh, long expiresIn) { this(access, refresh, "Bearer", expiresIn); }
}`,
        ct: "dto/*.java" }),
      F({ q: "10. AuthService: register, login, refresh, logout", star: true,
        a: "Saara business logic yahan, controller patla.",
        code: j`@Service
@RequiredArgsConstructor
public class AuthService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        if (userRepository.existsByEmail(req.email()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");   // 409
        User user = new User();
        user.setName(req.name());
        user.setEmail(req.email().toLowerCase());
        user.setPassword(passwordEncoder.encode(req.password()));      // HASH
        user.setRole(Role.USER);                                         // role client se KABHI nahi
        userRepository.save(user);
        return issueTokens(new UserPrincipal(user));
    }

    public AuthResponse login(LoginRequest req) {
        Authentication auth = authenticationManager.authenticate(        // galat → BadCredentialsException
                UsernamePasswordAuthenticationToken.unauthenticated(req.email().toLowerCase(), req.password()));
        return issueTokens((UserPrincipal) auth.getPrincipal());
    }

    @Transactional
    public AuthResponse refresh(RefreshRequest req) {
        RefreshToken next = refreshTokenService.rotate(req.refreshToken());   // validate + purana revoke + naya
        return new AuthResponse(jwtService.generateAccessToken(new UserPrincipal(next.getUser())),
                next.getToken(), jwtService.getAccessTtlSeconds());
    }

    @Transactional
    public void logout(String refreshToken) { refreshTokenService.revoke(refreshToken); }

    private AuthResponse issueTokens(UserPrincipal user) {
        String access = jwtService.generateAccessToken(user);
        String refresh = refreshTokenService.create(user.getId()).getToken();
        return new AuthResponse(access, refresh, jwtService.getAccessTtlSeconds());
    }
}`,
        ct: "AuthService.java",
        bad: ["Register request mein `role` field le liya: koi bhi `\"role\":\"ADMIN\"` bhej ke admin ban jaayega (**mass assignment / privilege escalation**). Role server decide karta hai."],
        say: "\"Register pe email unique check, BCrypt hash, default USER role; login AuthenticationManager se; dono pe access + refresh token.\"" }),
      F({ q: "11. AuthController",
        a: "`/api/auth/**` SecurityConfig mein `permitAll` hai, isliye bina token ke chalta hai.",
        code: j`@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(req));
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) { return authService.login(req); }

    @PostMapping("/refresh")
    public AuthResponse refresh(@Valid @RequestBody RefreshRequest req) { return authService.refresh(req); }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@Valid @RequestBody RefreshRequest req) {
        authService.logout(req.refreshToken());
        return ResponseEntity.noContent().build();                     // 204
    }
}

// "/me" jaisa endpoint /api/auth/** mein MAT rakho (woh permitAll hai). Alag controller, URL rule se protected:
@RestController
public class UserController {
    @GetMapping("/api/users/me")                                       // anyRequest().authenticated()
    public Map<String, Object> me(@AuthenticationPrincipal UserPrincipal me) {
        return Map.of("id", me.getId(), "email", me.getUsername(), "authorities", me.getAuthorities());
    }
}`,
        ct: "AuthController.java" }),
      F({ q: "12. RestAuthEntryPoint (401) aur RestAccessDeniedHandler (403)", star: true,
        a: [
          "Default mein Spring 401 pe khaali body / login page redirect bhejta hai. REST API ko **JSON** chahiye. Yeh do classes `ExceptionTranslationFilter` use karta hai (section 4 ka diagram dekho).",
          "**AuthenticationEntryPoint:** user anonymous hai (token nahi / galat / expired) → 401. **AccessDeniedHandler:** user logged in hai par permission nahi → 403.",
        ],
        code: j`@Component
@RequiredArgsConstructor
public class RestAuthEntryPoint implements AuthenticationEntryPoint {
    private final ObjectMapper mapper;

    @Override
    public void commence(HttpServletRequest req, HttpServletResponse res, AuthenticationException ex) throws IOException {
        Object reason = req.getAttribute("auth_error");               // JwtAuthFilter ne rakha (e.g. "JWT expired")
        res.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        res.setContentType(MediaType.APPLICATION_JSON_VALUE);
        res.setHeader("WWW-Authenticate", "Bearer");
        mapper.writeValue(res.getOutputStream(), Map.of(
                "status", 401, "error", "Unauthorized",
                "message", reason != null ? reason : "Authentication required",
                "path", req.getRequestURI()));
    }
}

@Component
@RequiredArgsConstructor
public class RestAccessDeniedHandler implements AccessDeniedHandler {
    private final ObjectMapper mapper;

    @Override
    public void handle(HttpServletRequest req, HttpServletResponse res, AccessDeniedException ex) throws IOException {
        res.setStatus(HttpServletResponse.SC_FORBIDDEN);
        res.setContentType(MediaType.APPLICATION_JSON_VALUE);
        mapper.writeValue(res.getOutputStream(), Map.of(
                "status", 403, "error", "Forbidden",
                "message", "You do not have permission", "path", req.getRequestURI()));
    }
}`,
        ct: "RestAuthEntryPoint.java + RestAccessDeniedHandler.java",
        say: "\"EntryPoint unauthenticated ke liye 401 JSON, AccessDeniedHandler authenticated-but-not-allowed ke liye 403 JSON; dono ExceptionTranslationFilter call karta hai.\"" }),
      F({ q: "13. GlobalExceptionHandler: login aur @PreAuthorize ki exceptions", star: true,
        a: [
          "Ek important baat: `AuthService.login()` **controller ke andar** chalta hai, filter mein nahi. To `BadCredentialsException` `ExceptionTranslationFilter` tak nahi, **@RestControllerAdvice** tak jaati hai. Use yahan 401 banao.",
          "`@PreAuthorize` fail ho to `AccessDeniedException` bhi controller ke andar se aati hai. Agar aapke advice mein `@ExceptionHandler(Exception.class)` hai to woh ise pakad ke **500** bana dega! Isliye AccessDeniedException / AuthenticationException ko explicitly handle karo (ya rethrow karo taaki security ka handler 403 de).",
        ],
        code: j`@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler({ BadCredentialsException.class, UsernameNotFoundException.class })
    public ResponseEntity<Map<String, Object>> badCredentials(AuthenticationException ex) {
        return body(HttpStatus.UNAUTHORIZED, "Invalid email or password");     // kaunsa galat, mat batao
    }

    @ExceptionHandler({ DisabledException.class, LockedException.class })
    public ResponseEntity<Map<String, Object>> disabled(AuthenticationException ex) {
        return body(HttpStatus.UNAUTHORIZED, "Account disabled or locked");
    }

    @ExceptionHandler(AccessDeniedException.class)                              // @PreAuthorize fail
    public ResponseEntity<Map<String, Object>> denied(AccessDeniedException ex) {
        return body(HttpStatus.FORBIDDEN, "You do not have permission");
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> other(Exception ex) {
        return body(HttpStatus.INTERNAL_SERVER_ERROR, "Something went wrong");
    }

    private ResponseEntity<Map<String, Object>> body(HttpStatus s, String msg) {
        return ResponseEntity.status(s).body(Map.of("status", s.value(), "error", s.getReasonPhrase(), "message", msg));
    }
}`,
        ct: "GlobalExceptionHandler.java",
        bad: ["Generic `Exception` handler ki wajah se @PreAuthorize ka 403, 500 ban gaya. Interview ka favourite \"production bug\" sawaal."],
        say: "\"Filter ki exceptions EntryPoint / AccessDeniedHandler handle karte hain, controller ke andar wali (login ka BadCredentials, @PreAuthorize ka AccessDenied) @RestControllerAdvice; generic handler 403 ko 500 na bana de.\"" }),
      F({ q: "14. OrderController + OrderService: authorization use karna", star: true,
        a: "Teeno level ek saath: URL rule (`anyRequest().authenticated()`), method rule (`@PreAuthorize`), aur data rule (owner check service mein).",
        code: j`@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {
    private final OrderService orderService;

    @GetMapping("/my")
    @PreAuthorize("hasAuthority('order:read')")
    public List<OrderDto> myOrders(@AuthenticationPrincipal UserPrincipal me) {
        return orderService.findByUser(me.getId());                    // userId token se, URL se nahi
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('order:read')")
    public OrderDto get(@PathVariable Long id, @AuthenticationPrincipal UserPrincipal me) {
        return orderService.getForUser(id, me);
    }

    @PostMapping
    @PreAuthorize("hasAuthority('order:write')")
    public ResponseEntity<OrderDto> create(@Valid @RequestBody CreateOrderRequest req, @AuthenticationPrincipal UserPrincipal me) {
        return ResponseEntity.status(HttpStatus.CREATED).body(orderService.create(req, me.getId()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        orderService.delete(id);
        return ResponseEntity.noContent().build();
    }
}

@Service
@RequiredArgsConstructor
public class OrderService {
    private final OrderRepository orderRepository;

    public OrderDto getForUser(Long id, UserPrincipal me) {
        Order order = orderRepository.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        boolean admin = me.getAuthorities().contains(new SimpleGrantedAuthority("ROLE_ADMIN"));
        if (!order.getUserId().equals(me.getId()) && !admin)
            throw new AccessDeniedException("Not your order");          // IDOR se bachav → 403 (ya 404 taaki existence bhi na dikhe)
        return OrderDto.from(order);
    }
}`,
        ct: "OrderController.java + OrderService.java" }),
      F({ q: "15. Test karna: curl aur MockMvc",
        a: "Manual testing ke liye curl / Postman, aur automated ke liye `spring-security-test`.",
        code: j`# register
curl -X POST localhost:8080/api/auth/register -H "Content-Type: application/json" \
     -d '{"name":"Ravi","email":"ravi@x.com","password":"secret123"}'

# login → accessToken copy karo
curl -X POST localhost:8080/api/auth/login -H "Content-Type: application/json" \
     -d '{"email":"ravi@x.com","password":"secret123"}'

# protected API
curl localhost:8080/api/orders/my -H "Authorization: Bearer eyJhbGciOiJIUzI1NiJ9..."     # 200
curl localhost:8080/api/orders/my                                                         # 401
curl -X DELETE localhost:8080/api/orders/5 -H "Authorization: Bearer <USER token>"        # 403`,
        ct: "curl",
        codes: [{ t: "MockMvc security tests", x: j`@WebMvcTest(OrderController.class)
@Import(SecurityConfig.class)
class OrderControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean OrderService orderService;
    @MockitoBean JwtService jwtService;
    @MockitoBean UserDetailsService userDetailsService;

    @Test
    void noToken_401() throws Exception {
        mvc.perform(get("/api/orders/my")).andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(authorities = "order:read")                  // fake logged-in user
    void withPermission_200() throws Exception {
        mvc.perform(get("/api/orders/my")).andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "USER")
    void userCannotDelete_403() throws Exception {
        mvc.perform(delete("/api/orders/5")).andExpect(status().isForbidden());
    }
}` }],
        pts: [
          "`@WithMockUser(roles = \"ADMIN\")` → authority `ROLE_ADMIN`. `@WithUserDetails(\"ravi@x.com\")` → aapke UserDetailsService se asli user.",
          "Resource server (OAuth2) ke liye: `mvc.perform(get(...).with(jwt().authorities(...)))`.",
        ] }),
    ],
    end: [
      { t: "method", name: "⭐ Interview-ready answer: \"JWT implementation start se end tak explain karo\"", tag: "VERY HIGH" },
      { t: "p", x: "Yeh sawaal aise aata hai: **\"Aapne project mein JWT authentication kaise implement kiya? Start se end tak batao.\"** Neeche ka jawab **8 steps** mein hai, usi order mein jismein request chalti hai. Har step mein **kya kiya + kaunsi class + kyun**. Bolte waqt pehle chhota version (30 sec) bolo, phir interviewer \"detail mein batao\" bole to 8 steps." },

      { t: "sub", x: "Pehle 30 second ka chhota jawab (opening)" },
      { t: "remember", x: "\"Humne **Spring Security 6 ke saath stateless JWT authentication** banaya. User register karta hai to password **BCrypt** se hash hokar save hota hai. Login pe **AuthenticationManager** credentials verify karta hai aur hum ek **short-lived access token** (15 min) aur ek **refresh token** (7 din, DB mein) dete hain. Uske baad har request mein client `Authorization: Bearer <token>` bhejta hai, hamara **JwtAuthFilter** token ka signature aur expiry verify karke **SecurityContext** mein user set karta hai, aur phir **URL rules aur @PreAuthorize** se authorization hota hai. Fail hone pe 401 ya 403 JSON milta hai.\"" },

      { t: "sub", x: "Phir detail mein: 8 steps (yahi order yaad rakho)" },

      { t: "label", x: "Step 1: Setup aur dependencies" },
      { t: "p", x: "\"Sabse pehle maine `spring-boot-starter-security` aur JWT ke liye **jjwt** library (api, impl, jackson) add ki. Starter add karte hi saare endpoints protected ho jaate hain, isliye apna config likhna zaroori tha. JWT ka **secret key** maine code mein nahi rakha, `application.yml` mein environment variable se aata hai (`JWT_SECRET`), kam se kam 256-bit, Base64 mein. Access token ki expiry 15 minute aur refresh token ki 7 din config mein rakhi.\"" },

      { t: "label", x: "Step 2: User model, roles aur UserDetails" },
      { t: "p", x: "\"`User` entity mein email (unique, login id), password (**BCrypt hash**), role aur enabled flag hai. Roles ke liye `Role` enum hai jisme har role ke andar permissions hain, jaise USER ke paas `order:read`, `order:write`, aur ADMIN ke paas `user:delete` bhi. Spring Security hamari entity ko seedha nahi samajhta, isliye maine **UserPrincipal** class banayi jo `UserDetails` implement karti hai: username, hashed password, authorities (`ROLE_USER` + permissions) aur user id. Phir **CustomUserDetailsService** banaya jiska `loadUserByUsername(email)` repository se user laake UserPrincipal deta hai, na mile to `UsernameNotFoundException`.\"" },

      { t: "label", x: "Step 3: Register" },
      { t: "p", x: "\"`POST /api/auth/register` pe request DTO `@Valid` se validate hota hai. Email pehle se hai to **409 Conflict**. Password ko `passwordEncoder.encode()` se **BCrypt hash** karke save karte hain: BCrypt mein random salt aur slow cost factor hota hai, isliye brute force mushkil. Role hamesha server pe **USER** set hota hai, client se kabhi nahi lete, warna koi bhi `role: ADMIN` bhej dega.\"" },

      { t: "label", x: "Step 4: Login aur token banana" },
      { t: "p", x: "\"`POST /api/auth/login` pe email-password se ek **unauthenticated** `UsernamePasswordAuthenticationToken` banta hai aur `AuthenticationManager.authenticate()` ko jaata hai. Andar **ProviderManager** use **DaoAuthenticationProvider** ko deta hai, jo `UserDetailsService` se user laata hai aur `PasswordEncoder.matches(raw, hash)` se password check karta hai. Galat password pe `BadCredentialsException` aati hai jise hamara `@RestControllerAdvice` **401 \"Invalid email or password\"** bana deta hai (kaunsa galat hai, nahi batate)." },
      { t: "p", x: "Sahi hone pe **JwtService** access token banata hai: claims mein `sub` (email), user id, roles, `jti` (unique id), `iat` aur `exp`, aur use **HS256** se secret key ke saath **sign** karta hai. Saath mein ek random **refresh token** banta hai jiska **hash** DB mein save hota hai. Response mein `accessToken`, `refreshToken`, `tokenType: Bearer` aur `expiresIn` jaata hai.\"" },

      { t: "label", x: "Step 5: Har request pe JwtAuthFilter" },
      { t: "p", x: "\"Client har request mein header bhejta hai: `Authorization: Bearer <accessToken>`. Maine **JwtAuthFilter** banaya jo `OncePerRequestFilter` extend karta hai, taaki ek request pe ek hi baar chale. Use security chain mein `addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class)` se lagaya." },
      { t: "p", x: "Filter ka kaam: header nahi hai ya `Bearer ` se shuru nahi hota to request aage bhej do. Hai to token nikaalo, `jwtService.extractUsername()` se parse karo: jjwt khud **signature aur expiry** verify karta hai, galat ho to `JwtException`. Sahi hai to user load karo aur **3-argument** `UsernamePasswordAuthenticationToken(user, null, authorities)` (yaani authenticated) banake `SecurityContextHolder` mein set karo. Token galat ho to filter khud 401 nahi bhejta, bas context khaali chhod deta hai. Decision aage AuthorizationFilter leta hai. Isse login jaise public endpoints expired token ke saath bhi chalte rehte hain.\"" },

      { t: "label", x: "Step 6: SecurityConfig aur authorization" },
      { t: "p", x: "\"`SecurityConfig` mein ek `SecurityFilterChain` bean hai: **CSRF disable**, kyunki token header mein jaata hai, cookie mein nahi. **CORS** enable hai sirf frontend origin ke liye. Session **STATELESS** hai, server koi session nahi rakhta. URL rules: `/api/auth/**` permitAll, `/api/admin/**` sirf ADMIN, baaki sab `authenticated()`. Specific rules pehle, `anyRequest` aakhir mein. `PasswordEncoder` (BCrypt) aur `AuthenticationManager` ke beans bhi yahin hain." },
      { t: "p", x: "Authorization **teen level** pe hai: (1) URL rules jo **AuthorizationFilter** check karta hai, (2) `@EnableMethodSecurity` ke saath methods pe `@PreAuthorize(\"hasAuthority('order:write')\")`, (3) service mein **owner check**: user id token se lete hain aur `findByIdAndUserId` jaisi query lagate hain, taaki koi doosre ka order na dekh sake (IDOR).\"" },

      { t: "label", x: "Step 7: Error handling (401 vs 403)" },
      { t: "p", x: "\"Default mein Spring HTML ya khaali response deta hai, to maine do classes banayi. **RestAuthEntryPoint** (`AuthenticationEntryPoint`): user anonymous hai, yaani token nahi, galat ya expired, to **401** JSON. **RestAccessDeniedHandler** (`AccessDeniedHandler`): user logged in hai par permission nahi, to **403** JSON. Dono ko **ExceptionTranslationFilter** call karta hai. Controller ke andar wali exceptions (login ka `BadCredentialsException`, `@PreAuthorize` ka `AccessDeniedException`) `@RestControllerAdvice` mein handle ki, dhyan rakha ki generic `Exception` handler 403 ko 500 na bana de.\"" },

      { t: "label", x: "Step 8: Refresh token aur logout" },
      { t: "p", x: "\"Access token 15 minute ka hai, taaki chori ho to nuksaan kam ho. Expire hone pe client `POST /api/auth/refresh` pe refresh token bhejta hai. Hum DB mein uska hash dhundte hain, check karte hain ki revoked ya expired to nahi, phir **rotation** karte hain: purana revoke, naya refresh token aur naya access token. Agar koi **pehle se revoked** token dobara aaye to samajh jaate hain ki woh chori hua tha (**reuse detection**) aur us user ke saare refresh tokens revoke kar dete hain. **Logout** pe refresh token revoke hota hai, aur zaroorat ho to access token ka `jti` Redis blacklist mein uski bachi expiry tak daal dete hain.\"" },

      { t: "sub", x: "Closing line (trade-offs batao, senior lagoge)" },
      { t: "p", x: "\"JWT ka fayda: **stateless**, koi bhi server instance sirf key se verify kar leta hai, to scaling aasan. Nuksaan: token **revoke karna mushkil** hai, isliye short expiry, refresh rotation aur blacklist use kiya. Payload sirf **Base64** hai, encrypted nahi, isliye usme sensitive data nahi daalte. Aage microservices mein jaayenge to **RS256** aur Keycloak jaise auth server pe shift karenge, taaki services ko sirf public key chahiye.\"" },

      { t: "sub", x: "Ek line ka flow (white-board pe likho)" },
      { t: "code", kind: "diagram", x: j`REGISTER : DTO @Valid → email exists? 409 → BCrypt encode → save (role = USER)
LOGIN    : AuthController → AuthenticationManager → DaoAuthenticationProvider
           → UserDetailsService + PasswordEncoder.matches → JwtService (access 15m + refresh 7d)
REQUEST  : Bearer token → JwtAuthFilter (signature + exp) → SecurityContextHolder
           → AuthorizationFilter (URL rules) → @PreAuthorize → owner check → Controller
ERRORS   : anonymous → AuthenticationEntryPoint 401 | no permission → AccessDeniedHandler 403
REFRESH  : /refresh → DB hash check → rotate (purana revoke) → naya access + refresh
LOGOUT   : refresh revoke + jti blacklist (Redis, TTL = bachi expiry)` },

      { t: "sub", x: "Iske baad aane wale cross-questions (taiyaar raho)" },
      { t: "table", rows: [
        ["Interviewer poochega", "Tum bolo"],
        ["JWT ke 3 parts?", "header.payload.signature, teeno Base64URL"],
        ["Token kahan verify hota hai?", "JwtAuthFilter mein; jjwt parseSignedClaims() signature + exp check karta hai"],
        ["Filter kis class ko extend karta hai, kyun?", "OncePerRequestFilter: ek request pe sirf ek baar chale"],
        ["Filter chain mein kahan lagaya?", "addFilterBefore(UsernamePasswordAuthenticationFilter.class)"],
        ["Password check kaun karta hai?", "DaoAuthenticationProvider, PasswordEncoder.matches() se (UserDetailsService sirf user laata hai)"],
        ["CSRF disable kyun?", "Token header mein hai; browser khud attach nahi karta"],
        ["Session STATELESS kyun?", "Har request token se pehchani jaati hai; server pe state nahi, scaling aasan"],
        ["Token expire ho gaya to?", "401 → client /refresh se naya token leta hai"],
        ["Logout kaise?", "Refresh token revoke + jti blacklist"],
        ["Token chori ho gaya?", "Short expiry, refresh rotation + reuse detection, saare tokens revoke"],
        ["Role badla, token mein purana role?", "Filter har request pe user DB/cache se load karta hai, ya tokenVersion++"],
        ["Secret kahan rakha?", "Env variable / Vault, 256-bit; code ya git mein nahi"],
        ["HS256 ya RS256?", "Monolith mein HS256; microservices mein RS256 (public key se verify)"],
      ] },
      { t: "mistakes", items: [
        "Steps ka order ulta bolna (pehle filter, phir login). Hamesha **Register → Login → Request → Authorization → Errors → Refresh/Logout**.",
        "\"JWT encrypted hai\" bolna. Woh sirf **signed** hai.",
        "\"UserDetailsService password check karta hai\" bolna.",
        "Sirf class names ratt ke bolna, \"kyun\" na batana. Har step ke saath ek \"kyunki...\" zaroor jodo.",
      ] },
      { t: "remember", x: "Yaad karne ki trick: **\"R-L-F-C-E-R\"**: **R**egister (BCrypt) → **L**ogin (AuthManager + JwtService) → **F**ilter (JwtAuthFilter → SecurityContext) → **C**onfig/authorization (URL + @PreAuthorize + owner) → **E**rrors (401/403) → **R**efresh/logout. Interview mein bolne se pehle yeh 6 akshar dimaag mein laao." },
    ],
  },
];
