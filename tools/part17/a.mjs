// Part 17: Authentication & Authorization. Sections 0-2 (big picture, filter chain, core classes).
import * as D from "./diagrams.mjs";

const j = (s, ...v) => String.raw(s, ...v).replaceAll("$~{", "${");   // $~{ = literal ${ in code

export const intro = {
  num: 17,
  title: "AUTHENTICATION & AUTHORIZATION",
  subtitle: "Spring Security + JWT poori detail mein: har class kya karti hai, kaun kisko call karta hai, poora project code, diagrams, aur interview mein bolne ki script",
  intro: [
    "Badi tasveer: AuthN vs AuthZ, 401 vs 403, filter chain (diagrams ke saath)",
    "Har core class: Authentication, SecurityContextHolder, UserDetails, UserDetailsService, PasswordEncoder, AuthenticationManager, AuthenticationProvider",
    "Poora Spring Boot + JWT project (entity se controller tak har file), refresh token, logout, OAuth2",
    "Runnable demos: mini Spring Security (login, JWT, filter chain, 401/403), authorization rules, refresh token rotation",
  ],
};

export const sections = [
  // ------------------------------------------------------------ s0
  {
    title: "Badi tasveer: Authentication vs Authorization",
    blocks: [
      { t: "p", x: "Security ke do sawaal hain aur hamesha **isi order** mein poochhe jaate hain: **(1) Tum kaun ho?** = Authentication (AuthN). **(2) Tum kya kar sakte ho?** = Authorization (AuthZ). Pehle pehchaan, phir permission. Bina pehchaan ke permission ka sawaal hi nahi uthta." },
      D.authVsAuthz,
      { t: "sub", x: "Ek line mein farq (yeh table ratt lo)" },
      { t: "table", rows: [
        ["Point", "Authentication (AuthN)", "Authorization (AuthZ)"],
        ["Sawaal", "Tum kaun ho?", "Tum kya kar sakte ho?"],
        ["Kab", "Sabse pehle", "Authentication ke baad"],
        ["Input", "Credentials: password, OTP, token, fingerprint", "Roles / permissions / owner / policy"],
        ["Spring classes", "AuthenticationManager, AuthenticationProvider, UserDetailsService, PasswordEncoder", "AuthorizationFilter, AuthorizationManager, @PreAuthorize"],
        ["Fail hua to", "401 Unauthorized (AuthenticationEntryPoint)", "403 Forbidden (AccessDeniedHandler)"],
        ["Real life", "Airport pe ID + boarding pass check", "Business lounge mein sirf business class wale"],
      ] },
      { t: "remember", x: "**401 ka naam \"Unauthorized\" hai par matlab \"Unauthenticated\"** (HTTP ki purani naming galti). 401 = login karo / token galat. 403 = login ho, par yeh kaam tumhare liye nahi." },
      { t: "sub", x: "Authenticate karne ke tareeke" },
      { t: "table", rows: [
        ["Tareeka", "Kaise", "Kahan use"],
        ["Form login + session", "Username/password, server session banata hai, browser ko JSESSIONID cookie", "Server-rendered web apps (Thymeleaf, JSP)"],
        ["HTTP Basic", "Har request mein Authorization: Basic base64(user:pass)", "Internal tools, testing (sirf HTTPS pe)"],
        ["JWT (Bearer token)", "Login pe signed token, har request mein Authorization: Bearer ...", "REST APIs, SPA (React/Angular), mobile apps"],
        ["OAuth2 / OpenID Connect", "Google / GitHub / Keycloak se login; app ko token milta hai", "Social login, SSO, microservices"],
        ["API key", "Header mein fixed key (X-API-KEY)", "Server-to-server, public APIs"],
        ["MFA / OTP", "Password + OTP / authenticator app", "Banking, admin panels"],
      ] },
      { t: "p", x: "Is part mein focus **Spring Boot 3 + Spring Security 6 + JWT** pe hai, kyunki interview mein 90% yahi poocha jaata hai (\"apne project mein security kaise implement ki?\"). Session, OAuth2 aur baaki tareeke bhi section 6 mein hain." },
      { t: "sub", x: "Is part ko kaise padhein" },
      { t: "ol", items: [
        "Section 1-2: Spring Security andar se kaise bana hai (filter chain + core classes). Har class ka kaam ek line mein yaad karo.",
        "Section 3: poora JWT project, har file ka code aur kyun. Yahi apne project mein copy karo.",
        "Section 4-6: authorization deep dive, refresh token / logout, session vs JWT, CSRF, CORS, OAuth2.",
        "Section 7: ek runnable program jo poori Spring Security ko chhote roop mein chalata hai. Run karke output padho.",
        "Section 8: interview script, rapid-fire sawaal, scenarios aur ek tasveer wala revision.",
      ] },
    ],
  },

  // ------------------------------------------------------------ s1
  {
    title: "Spring Security architecture: filter chain",
    blocks: [
      { t: "p", x: "Spring Security ka sabse bada secret: **yeh poora ka poora Servlet Filters pe bana hai.** Request aapke controller tak pahunchne se pehle filters ki ek line (chain) se guzarti hai. Har filter ek kaam karta hai: koi token padhta hai, koi CSRF check karta hai, koi decide karta hai ki andar jaane do ya nahi." },
      D.filterChain,
      { t: "remember", x: "Order yaad rakhne ki trick: **\"Context → CORS → CSRF → Logout → Login (JWT) → Anonymous → Exception → Authorization\"**. Pehle pehchaan banao (JWT filter), sabse aakhir mein permission check (AuthorizationFilter), aur ExceptionTranslationFilter uske theek pehle khada hai taaki uski exception pakad sake." },
    ],
    topics: [
      { q: "Filter kya hota hai aur Spring Security filters pe kyun bana hai?", star: true,
        a: [
          "**Filter** Servlet API ka component hai (`jakarta.servlet.Filter`) jo request ko **DispatcherServlet se pehle** pakadta hai. Woh request ko aage bhej sakta hai (`chain.doFilter()`), ya wahin rok ke response bhej sakta hai (401/403).",
          "Security ko controller se pehle hona chahiye: agar request galat hai to Spring MVC, controller, service tak jaane ka matlab hi nahi. Isliye Spring Security **servlet filter level** pe kaam karta hai. Yeh Spring MVC pe depend nahi karta.",
        ],
        table: [
          ["", "Filter", "HandlerInterceptor"],
          ["Level", "Servlet (Tomcat)", "Spring MVC (DispatcherServlet ke andar)"],
          ["Kab chalta hai", "DispatcherServlet se pehle", "Controller method se pehle / baad"],
          ["Handler pata hai?", "Nahi", "Haan (kaunsa controller method)"],
          ["Security ke liye", "Haan (Spring Security yahin)", "Nahi"],
        ],
        say: "\"Spring Security servlet filters ki chain hai jo DispatcherServlet se pehle chalti hai, isliye galat request controller tak pahunchti hi nahi.\"" },
      { q: "DelegatingFilterProxy aur FilterChainProxy kya hain?", star: true,
        a: [
          "**Problem:** Tomcat sirf apne registered servlet filters jaanta hai, Spring beans ko nahi. Aur security filters ko Spring beans chahiye (UserDetailsService, JwtService...).",
          "**DelegatingFilterProxy:** ek normal servlet filter jo Tomcat mein register hota hai. Iska kaam bas itna: Spring context se `springSecurityFilterChain` naam ka bean dhundo aur kaam usko de do. Yeh Tomcat aur Spring ke beech ka **pul (bridge)** hai.",
          "**FilterChainProxy:** woh `springSecurityFilterChain` bean. Isme ek ya zyada **SecurityFilterChain** hoti hain. Request ka URL dekh ke **pehli matching chain** chunta hai aur uske filters chalata hai. Yeh firewall (`HttpFirewall`: galat URL, `..` wagairah block) bhi lagata hai aur request ke baad SecurityContext saaf karta hai.",
          "**SecurityFilterChain:** aapka config (`@Bean SecurityFilterChain`), jisme filters ki list hoti hai: kaunsa URL public, kaunsa protected, JWT filter kahan.",
        ],
        pts: [
          "Spring Boot mein yeh sab **auto-configure** hota hai: aapko sirf `SecurityFilterChain` bean likhna hai.",
          "Ek app mein **multiple chains** ho sakti hain (e.g. `/api/**` ke liye JWT stateless, `/admin/**` ke liye form login). `securityMatcher` + `@Order` se.",
        ],
        code: j`@Bean
@Order(1)                                                   // pehle yeh check hogi
SecurityFilterChain apiChain(HttpSecurity http) throws Exception {
    http.securityMatcher("/api/**")                          // sirf /api/** ke liye
        .csrf(csrf -> csrf.disable())
        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(a -> a.anyRequest().authenticated())
        .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()));
    return http.build();
}

@Bean
@Order(2)                                                   // baaki sab (web pages)
SecurityFilterChain webChain(HttpSecurity http) throws Exception {
    http.authorizeHttpRequests(a -> a.requestMatchers("/", "/login").permitAll().anyRequest().authenticated())
        .formLogin(Customizer.withDefaults());
    return http.build();
}`,
        ct: "Do SecurityFilterChain: API ke liye JWT, web ke liye form login",
        say: "\"Tomcat mein DelegatingFilterProxy register hota hai jo FilterChainProxy bean ko delegate karta hai; FilterChainProxy URL match karke sahi SecurityFilterChain ke filters chalata hai.\"" },
      { q: "spring-boot-starter-security add karte hi kya hota hai?",
        a: "Bina ek line config ke, **secure by default**:",
        pts: [
          "**Saare endpoints protected** ho jaate hain (har request ko authentication chahiye).",
          "Ek default user banta hai: username `user`, password **console mein print** hota hai (`Using generated security password: ...`). `spring.security.user.name/password` se badlo.",
          "**Form login** page (`/login`) aur **HTTP Basic** dono on.",
          "CSRF protection on, session fixation protection, security headers (`X-Frame-Options`, `X-Content-Type-Options`, cache-control).",
          "Jaise hi aap apna `SecurityFilterChain` bean ya `UserDetailsService` bean banate ho, Boot ka default **hat jaata hai** (back off) aur aapka config chalta hai.",
        ],
        code: j`<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-security</artifactId>
</dependency>`,
        ct: "pom.xml",
        say: "\"Starter se sab endpoints protected, generated password wala default user, form login + basic, CSRF aur headers; apna SecurityFilterChain bean do to default hat jaata hai.\"" },
      { q: "Custom filter chain mein kaise jodte hain? addFilterBefore kyun?",
        a: [
          "`http.addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class)`: hamara JWT filter username/password filter se **pehle** lagao, taaki AuthorizationFilter tak pahunchne se pehle SecurityContext bhar chuka ho.",
          "Options: `addFilterBefore`, `addFilterAfter`, `addFilterAt` (same position). Custom filter `OncePerRequestFilter` extend karta hai: ek request pe sirf **ek baar** chalega (forward / error dispatch pe dobara nahi).",
        ],
        bad: [
          "JWT filter ko `@Component` bana ke chhod diya: Spring Boot use **servlet container mein bhi** register kar deta hai, to woh do baar chalega (ek baar security chain mein, ek baar bahar). Fix: `FilterRegistrationBean` se `setEnabled(false)`, ya filter ko `@Component` na banao aur config mein `new` karo. `OncePerRequestFilter` ki wajah se zyaadatar nuksaan nahi hota, par jaanna zaroori hai.",
        ],
        code: j`@Bean
FilterRegistrationBean<JwtAuthFilter> disableAutoRegistration(JwtAuthFilter filter) {
    FilterRegistrationBean<JwtAuthFilter> reg = new FilterRegistrationBean<>(filter);
    reg.setEnabled(false);                 // sirf security chain mein chalega
    return reg;
}`,
        ct: "Optional: @Component filter ka double registration rokna",
        say: "\"OncePerRequestFilter extend karke addFilterBefore(UsernamePasswordAuthenticationFilter.class) se chain mein lagaya, taaki authorization se pehle context set ho.\"" },
    ],
  },

  // ------------------------------------------------------------ s2
  {
    title: "Core classes: ek-ek karke (kaun kya karta hai)",
    blocks: [
      { t: "p", x: "Interview mein \"Spring Security ka internal flow batao\" ka matlab hai yeh 8 classes aur unka order. Pehle tasveer dekho, phir har class detail mein." },
      D.authArch,
      { t: "ol", items: [
        "Controller (JWT app) ya `UsernamePasswordAuthenticationFilter` (form login) email + password se ek **unauthenticated** `UsernamePasswordAuthenticationToken` banata hai.",
        "Use `AuthenticationManager.authenticate()` ko deta hai. Asal implementation `ProviderManager` hai.",
        "`ProviderManager` apne providers se poochta hai: `supports(token)`? Username/password ke liye `DaoAuthenticationProvider` haan bolta hai.",
        "`DaoAuthenticationProvider` `UserDetailsService.loadUserByUsername(email)` call karta hai.",
        "Jo `UserDetails` aaya (DB wala BCrypt hash + roles), uska password `PasswordEncoder.matches(raw, hash)` se check hota hai. Account locked / disabled / expired bhi yahin check hota hai.",
        "Match hua to ek **authenticated** token banta hai: principal = UserDetails, authorities = roles, credentials erase.",
        "Woh `SecurityContextHolder` mein jaata hai (form login), ya JWT app mein uske basis pe token banta hai.",
      ] },
      { t: "remember", x: "Chain yaad karo: **Filter/Controller → Manager → Provider → UserDetailsService → PasswordEncoder → Authentication → SecurityContext.** \"Manager ke paas providers hain, provider user laata hai aur password milata hai.\"" },
    ],
    topics: [
      { q: "Authentication interface aur UsernamePasswordAuthenticationToken", star: true,
        a: [
          "`Authentication` Spring Security ka **sabse central object** hai. Do jagah use hota hai: (1) login se **pehle**: \"yeh credentials check karo\" (unauthenticated), (2) login ke **baad**: \"yeh user logged in hai, yeh roles hain\" (authenticated).",
          "`UsernamePasswordAuthenticationToken` iska sabse common implementation hai. Iske **do constructor** hain aur interview mein yahi poocha jaata hai:",
        ],
        pts: [
          "`new UsernamePasswordAuthenticationToken(email, password)`: 2 args → `authenticated = false`. Login request ke liye.",
          "`new UsernamePasswordAuthenticationToken(userDetails, null, authorities)`: 3 args → `authenticated = true`. JWT filter isi se context bharta hai. (Static helpers: `unauthenticated(...)`, `authenticated(...)`.)",
          "Methods: `getPrincipal()` (kaun: UserDetails ya username), `getCredentials()` (password; login ke baad null / erase), `getAuthorities()` (roles), `getDetails()` (IP, session id), `isAuthenticated()`, `getName()`.",
        ],
        code: j`// login ke waqt (controller / service)
Authentication request = UsernamePasswordAuthenticationToken.unauthenticated(email, password);
Authentication result  = authenticationManager.authenticate(request);   // galat → BadCredentialsException

// JWT filter mein (token pehle hi verify ho chuka)
var auth = UsernamePasswordAuthenticationToken.authenticated(userDetails, null, userDetails.getAuthorities());
auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));     // IP, session id
SecurityContextHolder.getContext().setAuthentication(auth);`,
        bad: ["JWT filter mein 2-arg constructor use kiya: token `authenticated=false` rahega aur AuthorizationFilter use logged-in nahi maanega (403/401)."],
        say: "\"Authentication object principal, credentials aur authorities rakhta hai; 2-arg token unauthenticated (login request), 3-arg authenticated (JWT filter mein).\"" },
      { q: "SecurityContextHolder aur SecurityContext kya hain?", star: true,
        a: [
          "**SecurityContextHolder** woh jagah hai jahan \"abhi kaun logged in hai\" rakha jaata hai. Default strategy **ThreadLocal**: har request apne thread pe chalti hai, to har request ka apna alag context. Isliye kisi bhi layer (service, repository, aspect) mein bina parameter pass kiye current user mil jaata hai.",
          "**SecurityContext** ek chhota sa dabba hai jisme sirf ek cheez hai: `Authentication`.",
        ],
        fig: D.contextNesting,
        pts: [
          "Request khatam → `SecurityContextHolderFilter` / `FilterChainProxy` context **clear** karta hai (thread pool mein thread dobara use hota hai, purana user leak nahi hona chahiye).",
          "Session-based app mein context `HttpSessionSecurityContextRepository` se session mein save / load hota hai. JWT (STATELESS) mein har request pe filter dobara banata hai.",
          "`@Async` / naye thread mein context **nahi jaata** (ThreadLocal). Fix: `DelegatingSecurityContextExecutor` / `DelegatingSecurityContextRunnable`, ya strategy `MODE_INHERITABLETHREADLOCAL` (thread pools ke saath risky).",
        ],
        codes: [{ t: "Current user nikalne ke 3 tareeke", x: j`// 1. Controller mein sabse saaf: @AuthenticationPrincipal
@GetMapping("/me")
public UserDto me(@AuthenticationPrincipal UserPrincipal me) { return new UserDto(me.getId(), me.getUsername()); }

// 2. Kahin bhi (service, aspect)
Authentication auth = SecurityContextHolder.getContext().getAuthentication();
String email = auth.getName();
boolean admin = auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));

// 3. Controller param: java.security.Principal ya Authentication
@GetMapping("/hello")
public String hello(Principal principal) { return "Hi " + principal.getName(); }` }],
        say: "\"SecurityContextHolder ThreadLocal mein SecurityContext rakhta hai jisme Authentication hota hai; har request ka apna, request ke baad clear; @Async mein manually propagate karna padta hai.\"" },
      { q: "GrantedAuthority kya hai? Role aur authority mein farq?", star: true,
        a: [
          "`GrantedAuthority` ek permission ka naam hai (bas ek String: `getAuthority()`). Common implementation `SimpleGrantedAuthority`.",
          "Spring ke liye **role bhi ek authority hi hai**, bas uske naam ke aage `ROLE_` prefix hota hai. `hasRole('ADMIN')` andar se `hasAuthority('ROLE_ADMIN')` check karta hai.",
        ],
        table: [
          ["", "Role", "Authority / permission"],
          ["Matlab", "Bada group / job title", "Ek specific kaam"],
          ["Example", "ROLE_ADMIN, ROLE_USER", "order:read, user:delete"],
          ["Check", "hasRole('ADMIN') (ROLE_ khud lagta hai)", "hasAuthority('order:read')"],
          ["Kab", "Simple apps", "Fine-grained control (role ke andar permissions)"],
        ],
        bad: [
          "DB mein `ADMIN` save kiya (prefix ke bina) aur `hasRole('ADMIN')` lagaya: kaam nahi karega, kyunki woh `ROLE_ADMIN` dhundta hai. Ya to authority banate waqt `\"ROLE_\" + role` lagao, ya `hasAuthority('ADMIN')` use karo.",
          "`hasRole('ROLE_ADMIN')` likha: Spring 6 mein exception (`ROLE_` khud lagta hai, dobara mat likho).",
        ],
        say: "\"GrantedAuthority ek permission string hai; role bhi authority hai bas ROLE_ prefix ke saath, isliye hasRole('ADMIN') = hasAuthority('ROLE_ADMIN').\"" },
      { q: "UserDetails interface: Spring ko user kaisa dikhna chahiye", star: true,
        a: [
          "Aapki `User` entity mein kuch bhi ho sakta hai (name, phone, address). Spring Security ko sirf kuch cheezein chahiye, aur woh **UserDetails** interface ke through maangta hai. Yeh aapke user aur Spring ke beech ka **adapter** hai.",
        ],
        pts: [
          "`getUsername()`: unique login id (email bhi ho sakta hai).",
          "`getPassword()`: DB wala **hashed** password (BCrypt).",
          "`getAuthorities()`: roles / permissions.",
          "`isEnabled()`, `isAccountNonLocked()`, `isAccountNonExpired()`, `isCredentialsNonExpired()`: koi `false` → login fail (`DisabledException`, `LockedException`...). Spring 6 mein inke default `true` hain.",
          "Ready-made: `org.springframework.security.core.userdetails.User.withUsername(...).password(...).roles(...).build()`. Par apni class banao to `id` jaisi extra cheezein rakh sakte ho (owner check ke liye kaam aata hai).",
        ],
        code: j`public class UserPrincipal implements UserDetails {
    private final Long id;
    private final String email;
    private final String password;               // BCrypt hash
    private final boolean enabled;
    private final Collection<? extends GrantedAuthority> authorities;

    public UserPrincipal(User user) {             // entity → UserDetails
        this.id = user.getId();
        this.email = user.getEmail();
        this.password = user.getPassword();
        this.enabled = user.isEnabled();
        this.authorities = user.getRole().authorities();     // ROLE_USER + permissions
    }

    public Long getId() { return id; }
    @Override public String getUsername() { return email; }
    @Override public String getPassword() { return password; }
    @Override public Collection<? extends GrantedAuthority> getAuthorities() { return authorities; }
    @Override public boolean isEnabled() { return enabled; }
}`,
        ct: "UserPrincipal (apna UserDetails, id ke saath)",
        bad: ["Entity ko hi `implements UserDetails` bana diya aur use JSON mein return kar diya: password hash bahar chala gaya. Entity, UserDetails aur DTO alag rakho."],
        say: "\"UserDetails Spring ka user contract hai: username, hashed password, authorities aur account flags; maine apna UserPrincipal banaya jisme id bhi hai.\"" },
      { q: "UserDetailsService: user kahan se aayega", star: true,
        a: [
          "Ek hi method: `UserDetails loadUserByUsername(String username)`. Kaam: username se user **load** karna (DB, LDAP, memory). User na mile to `UsernameNotFoundException`.",
          "Yeh **password check nahi karta**, sirf user laata hai. Password `DaoAuthenticationProvider` + `PasswordEncoder` check karte hain. (Interview mein yeh galti mat karna.)",
          "Built-in: `InMemoryUserDetailsManager` (testing), `JdbcUserDetailsManager` (fixed tables). Real project mein apna, JPA repository ke saath.",
        ],
        code: j`@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {
    private final UserRepository userRepository;

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        return userRepository.findByEmail(email)
                .map(UserPrincipal::new)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + email));
    }
}`,
        bad: ["User nahi mila to client ko \"user not found\" bata diya: attacker valid emails dhoondh lega (user enumeration). Spring isliye `UsernameNotFoundException` ko bhi `BadCredentialsException` (\"Bad credentials\") bana deta hai (`hideUserNotFoundExceptions = true`)."],
        say: "\"UserDetailsService sirf username se user load karta hai; password check DaoAuthenticationProvider PasswordEncoder se karta hai.\"" },
      { q: "PasswordEncoder aur BCrypt: password kaise save hota hai", star: true,
        a: [
          "Password **kabhi plain text mein nahi**, aur encrypt bhi nahi (encrypt = wapas decrypt ho sakta hai). **Hash** karte hain: ek-tarfa. Login pe naye password ko hash karke purane hash se milate hain.",
          "Simple SHA-256 / MD5 kyun nahi? Woh **bahut fast** hain: GPU ek second mein arabon guess kar leta hai, aur bina salt ke same password = same hash (rainbow tables). **BCrypt** mein (1) har password ka random **salt**, (2) jaan-boojh ke **slow** (cost factor), isliye brute force mehenga.",
        ],
        fig: D.bcrypt,
        pts: [
          "`encode(raw)` → hash (registration / password change pe). `matches(raw, hash)` → boolean (login pe). `upgradeEncoding(hash)` → purana weak hash upgrade karna hai?",
          "`BCryptPasswordEncoder(strength)`: default 10. Zyada = slow + secure (har +1 = double time). Target: ~100ms per hash.",
          "Alternatives: `Argon2PasswordEncoder` (memory-hard, sabse modern), `SCryptPasswordEncoder`, `Pbkdf2PasswordEncoder`.",
          "`PasswordEncoderFactories.createDelegatingPasswordEncoder()`: hash ke aage `{bcrypt}` / `{argon2}` id lagata hai, taaki algorithm badalne pe purane hash bhi chalte rahein (migration).",
        ],
        code: j`@Bean
public PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder();              // ya PasswordEncoderFactories.createDelegatingPasswordEncoder()
}

// registration
user.setPassword(passwordEncoder.encode(request.password()));     // "$2a$10$N9qo8u..."

// login (DaoAuthenticationProvider andar yahi karta hai)
boolean ok = passwordEncoder.matches("secret123", user.getPassword());`,
        bad: [
          "`passwordEncoder.encode(raw).equals(storedHash)` se compare kiya: hamesha false (har encode mein naya salt). Hamesha `matches()`.",
          "Registration pe encode bhool gaye aur plain password save ho gaya: login pe `matches` fail (\"Encoded password does not look like BCrypt\").",
        ],
        say: "\"Password BCrypt se hash hota hai: random salt + slow cost factor; encode registration pe, matches login pe; hash decrypt nahi hota.\"" },
      { q: "AuthenticationManager aur ProviderManager", star: true,
        a: [
          "`AuthenticationManager` ek interface hai, ek method: `Authentication authenticate(Authentication)`. Teen hi result: authenticated object lautao, exception phenko (`BadCredentialsException`, `DisabledException`, `LockedException`), ya `null` (\"main decide nahi kar sakta\").",
          "**ProviderManager** iska asli implementation hai. Iske paas `AuthenticationProvider` ki **list** hoti hai. Har provider se poochta hai `supports(tokenType)`? Jo support kare usse authenticate karwata hai. Koi na kar sake to **parent** AuthenticationManager se poochta hai. Success ke baad credentials erase karta hai.",
          "Kyun aisa design? Ek app mein kai tarah ka login ho sakta hai (password, OTP, API key, LDAP): har ek ka apna provider, manager sabko sambhalta hai (**Strategy pattern**).",
        ],
        code: j`@Bean
public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
    return config.getAuthenticationManager();    // Boot ka bana hua ProviderManager (DaoAuthenticationProvider ke saath)
}

// AuthService mein use
Authentication auth = authenticationManager.authenticate(
        UsernamePasswordAuthenticationToken.unauthenticated(req.email(), req.password()));
UserPrincipal user = (UserPrincipal) auth.getPrincipal();`,
        ct: "AuthenticationManager ko bean bana ke login mein use karna",
        say: "\"AuthenticationManager interface hai, ProviderManager uska implementation jo providers ki list mein se supports() karne wale ko kaam deta hai.\"" },
      { q: "AuthenticationProvider aur DaoAuthenticationProvider", star: true,
        a: [
          "**AuthenticationProvider** asli verification karta hai. Do methods: `authenticate(Authentication)` aur `supports(Class<?> authType)`.",
          "**DaoAuthenticationProvider** username/password wala built-in provider: `UserDetailsService` se user laata hai, account flags check karta hai, `PasswordEncoder.matches()` se password check karta hai. Agar context mein ek hi `UserDetailsService` aur ek `PasswordEncoder` bean hai, to Boot yeh provider **khud bana deta hai**.",
          "Custom provider kab: OTP login, API key, legacy system / external auth server se verify karna.",
        ],
        code: j`// OTP se login: apna provider + apna token type
public class OtpAuthenticationToken extends AbstractAuthenticationToken {
    private final String phone; private final String otp;
    public OtpAuthenticationToken(String phone, String otp) { super(null); this.phone = phone; this.otp = otp; setAuthenticated(false); }
    @Override public Object getCredentials() { return otp; }
    @Override public Object getPrincipal() { return phone; }
}

@Component
@RequiredArgsConstructor
public class OtpAuthenticationProvider implements AuthenticationProvider {
    private final OtpService otpService;
    private final UserDetailsService userDetailsService;

    @Override
    public Authentication authenticate(Authentication auth) {
        String phone = (String) auth.getPrincipal();
        if (!otpService.verify(phone, (String) auth.getCredentials()))
            throw new BadCredentialsException("Invalid OTP");
        UserDetails user = userDetailsService.loadUserByUsername(phone);
        return UsernamePasswordAuthenticationToken.authenticated(user, null, user.getAuthorities());
    }

    @Override
    public boolean supports(Class<?> type) { return OtpAuthenticationToken.class.isAssignableFrom(type); }
}`,
        ct: "Custom AuthenticationProvider (OTP login)",
        run: j`import java.security.MessageDigest;
import java.security.SecureRandom;
import java.nio.charset.StandardCharsets;

interface GrantedAuthority { String getAuthority(); }
record SimpleGrantedAuthority(String role) implements GrantedAuthority { public String getAuthority() { return role; } }
record UserDetails(String username, String password, List<GrantedAuthority> authorities, boolean enabled) {}
interface UserDetailsService { UserDetails loadUserByUsername(String username); }

class UsernameNotFoundException extends RuntimeException { UsernameNotFoundException(String m) { super(m); } }
class BadCredentialsException extends RuntimeException { BadCredentialsException(String m) { super(m); } }
class DisabledException extends RuntimeException { DisabledException(String m) { super(m); } }

interface PasswordEncoder { String encode(String raw); boolean matches(String raw, String encoded); }

// BCrypt ki jagah salted SHA-256 (sirf demo ke liye; real app mein BCrypt)
class DemoPasswordEncoder implements PasswordEncoder {
    private final SecureRandom random = new SecureRandom();
    public String encode(String raw) {
        byte[] salt = new byte[8];
        random.nextBytes(salt);                                 // har baar naya salt
        return Base64.getEncoder().encodeToString(salt) + "$" + hash(salt, raw);
    }
    public boolean matches(String raw, String encoded) {
        String[] p = encoded.split("\\$");
        byte[] salt = Base64.getDecoder().decode(p[0]);        // salt hash ke andar hi save hai
        return MessageDigest.isEqual(hash(salt, raw).getBytes(), p[1].getBytes());
    }
    private String hash(byte[] salt, String raw) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            md.update(salt);
            return Base64.getEncoder().encodeToString(md.digest(raw.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) { throw new IllegalStateException(e); }
    }
}

class Authentication {
    final Object principal; final Object credentials; final List<GrantedAuthority> authorities; final boolean authenticated;
    private Authentication(Object p, Object c, List<GrantedAuthority> a, boolean ok) { principal = p; credentials = c; authorities = a; authenticated = ok; }
    static Authentication unauthenticated(String user, String pwd) { return new Authentication(user, pwd, List.of(), false); }
    static Authentication authenticated(UserDetails u) { return new Authentication(u, null, u.authorities(), true); }  // credentials erase
    String getName() { return principal instanceof UserDetails u ? u.username() : (String) principal; }
    public String toString() {
        return "Authentication[name=" + getName() + ", authenticated=" + authenticated + ", authorities="
                + authorities.stream().map(GrantedAuthority::getAuthority).toList() + ", credentials=" + credentials + "]";
    }
}

interface AuthenticationProvider { boolean supports(Authentication a); Authentication authenticate(Authentication a); }

class DaoAuthenticationProvider implements AuthenticationProvider {
    private final UserDetailsService uds; private final PasswordEncoder encoder;
    DaoAuthenticationProvider(UserDetailsService uds, PasswordEncoder encoder) { this.uds = uds; this.encoder = encoder; }
    public boolean supports(Authentication a) { return a.principal instanceof String; }
    public Authentication authenticate(Authentication a) {
        UserDetails user;
        try { user = uds.loadUserByUsername(a.getName()); }
        catch (UsernameNotFoundException e) { throw new BadCredentialsException("Bad credentials"); }   // user hai ya nahi, mat batao
        if (!user.enabled()) throw new DisabledException("User is disabled");
        if (!encoder.matches((String) a.credentials, user.password())) throw new BadCredentialsException("Bad credentials");
        return Authentication.authenticated(user);
    }
}

class ProviderManager {                                         // AuthenticationManager
    private final List<AuthenticationProvider> providers;
    ProviderManager(AuthenticationProvider... p) { providers = List.of(p); }
    Authentication authenticate(Authentication a) {
        for (AuthenticationProvider p : providers)
            if (p.supports(a)) return p.authenticate(a);
        throw new IllegalStateException("No provider for " + a);
    }
}

class SecurityContextHolder {
    private static final ThreadLocal<Authentication> CONTEXT = new ThreadLocal<>();
    static void set(Authentication a) { CONTEXT.set(a); }
    static Authentication get() { return CONTEXT.get(); }
    static void clear() { CONTEXT.remove(); }
}

PasswordEncoder encoder = new DemoPasswordEncoder();
Map<String, UserDetails> db = new HashMap<>();
db.put("ravi@x.com", new UserDetails("ravi@x.com", encoder.encode("secret123"), List.of(new SimpleGrantedAuthority("ROLE_USER")), true));
db.put("asha@x.com", new UserDetails("asha@x.com", encoder.encode("admin@123"),
        List.of(new SimpleGrantedAuthority("ROLE_ADMIN"), new SimpleGrantedAuthority("ROLE_USER")), true));
db.put("old@x.com", new UserDetails("old@x.com", encoder.encode("pass1234"), List.of(new SimpleGrantedAuthority("ROLE_USER")), false));

UserDetailsService uds = username -> {
    UserDetails u = db.get(username);
    if (u == null) throw new UsernameNotFoundException(username);
    return u;
};
ProviderManager authManager = new ProviderManager(new DaoAuthenticationProvider(uds, encoder));

System.out.println("same password, do hash alag? " + !encoder.encode("x").equals(encoder.encode("x")));
String[][] attempts = { {"ravi@x.com", "secret123"}, {"ravi@x.com", "wrong"}, {"nobody@x.com", "secret123"}, {"old@x.com", "pass1234"}, {"asha@x.com", "admin@123"} };
for (String[] t : attempts) {
    try {
        Authentication result = authManager.authenticate(Authentication.unauthenticated(t[0], t[1]));
        SecurityContextHolder.set(result);
        System.out.println("200 " + t[0] + " -> " + SecurityContextHolder.get());
    } catch (BadCredentialsException | DisabledException e) {
        System.out.println("401 " + t[0] + " -> " + e.getClass().getSimpleName() + ": " + e.getMessage());
    } finally {
        SecurityContextHolder.clear();                          // request khatam: ThreadLocal saaf
    }
}`,
        rt: "Mini AuthenticationManager: ProviderManager → DaoAuthenticationProvider → UserDetailsService → PasswordEncoder",
        say: "\"Provider asli verification karta hai; DaoAuthenticationProvider UserDetailsService se user laake PasswordEncoder se match karta hai; naye login type (OTP) ke liye apna provider aur supports().\"" },
    ],
  },
];
