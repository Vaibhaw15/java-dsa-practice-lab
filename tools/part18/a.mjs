// Part 18: Resume interview prep. Sections 0-3 (walkthrough, multi-tenant auth + KMS, Redis tokens, sessions/audit/lockout).
import * as D from "./diagrams.mjs";

const j = (s, ...v) => String.raw(s, ...v).replaceAll("$~{", "${");   // $~{ = literal ${ in code
const R = (o) => ({ tag: "RESUME", ...o });

export const intro = {
  num: 18,
  title: "RESUME INTERVIEW PREP + AWS",
  subtitle: "Aapke resume ki har line pe interviewer kya poochega aur aap kya bologe: multi-tenant auth, Redis tokens, sessions, lockout, microservices, Cashfree, retries, performance, aur AWS (SDK, RDS, KMS, Secrets Manager, IAM, ECR, CI/CD)",
  intro: [
    "Tell me about yourself, project walkthrough, aur tricky HR sawaal (job change, dates)",
    "Resume ki har bullet: kya kiya, kaise kiya (design + code), cross-questions, bolne ki line",
    "AWS + Spring Boot: SDK v2, credentials, Secrets Manager, RDS, KMS (envelope encryption, JWT signing), IAM policies, ECR, GitHub Actions → ECS",
    "Runnable demos: tenant isolation, lockout policy, retry + circuit breaker, envelope encryption",
  ],
};

export const sections = [
  // ------------------------------------------------------------ s0
  {
    title: "Resume walkthrough: introduction aur project kaise sunayein",
    blocks: [
      { t: "p", x: "Interviewer aapka resume padh ke hi sawaal banata hai. **Har bullet ek sawaal hai.** Agar aapne likha \"Redis-based token blacklisting\", to poocha jaayega \"kaise? key kya thi? TTL kitna? Redis down ho gaya to?\" Is part mein aapke resume ki har line ke liye yahi taiyaari hai." },
      { t: "remember", x: "**Sabse zaroori rule:** jo aapne **asli mein kiya** wahi bolo. Neeche diye designs \"reference\" hain: inhe apne project ke actual details (table names, numbers, kya aapne banaya vs team ne) se milao. Interviewer 2-3 cross-questions mein pakad leta hai ki kisne khud kiya hai aur kisne ratta maara hai." },
      D.tellMe,
    ],
    topics: [
      R({ q: "Tell me about yourself (aapke resume ke hisaab se script)", star: true,
        a: [
          "\"Main Vaibhaw hoon, **Java backend developer** with **4+ years** experience in **Java, Spring Boot aur microservices**.",
          "Abhi recent role mein, Indus Net Technologies mein, maine ek **secure multi-tenant authentication aur authorization system** pe kaam kiya: **JWT, RBAC aur AWS KMS** ke saath. Isme **Redis-based token management** (access / refresh tokens, blacklisting, refresh token rotation), **multi-device session management aur audit tracking**, aur **account security** jaise password lockout, failed-login tracking aur account recovery shaamil the. Saath mein microservices architecture mein **master data services** design ki.",
          "Usse pehle **4 saal Channel Play** mein, CRM systems ke liye **scalable REST APIs** banayi jo large data handle karti thi: pagination, filtering, sorting. Maine **Cashfree payment gateway** integrate kiya real-time disbursal ke liye, jisse transaction failures **15% kam** hue, aur external APIs ke liye **retry aur fallback** lagaye. Associate role mein **Firebase notifications** banaye aur PostgreSQL query tuning se performance **30% improve** ki.",
          "Meri strength hai **secure aur reliable backend** banana: auth, payments, failures ko handle karna. Ab main aisa role dhundh raha hoon jahan **scale aur system design** pe aur gehra kaam kar sakoon.\"",
        ],
        pts: [
          "90-120 second. Ratta nahi, **flow** yaad karo: Present → Past → Strength → Why.",
          "Numbers (15%, 30%) zaroor bolo, par unka \"kaise\" bhi taiyaar rakho (neeche sections mein).",
          "Personal details (family, hobbies) tab tak nahi jab tak na poochein.",
        ],
        say: "\"4+ years Java/Spring Boot; recent: multi-tenant auth with JWT, RBAC, KMS, Redis tokens, sessions aur lockout; pehle: CRM APIs, Cashfree payouts (15% kam failures), retries, 30% perf; strength: secure reliable backend.\"" }),
      R({ q: "\"Apne latest project ke baare mein batao\" (STAR format)", star: true,
        a: "Project hamesha **STAR** mein: **S**ituation (kya tha), **T**ask (aapki zimmedari), **A**ction (aapne kya kiya, technically), **R**esult (kya fayda, numbers).",
        pts: [
          "**Situation:** \"Ek SaaS platform tha jise kai companies (tenants) use karti thi. Har tenant ka data aur users alag hone chahiye the, aur security audit pass karna tha.\"",
          "**Task:** \"Mujhe authentication aur authorization service banani thi: login, roles, tokens, sessions aur account security.\"",
          "**Action:** \"Spring Security + JWT se stateless auth, har token mein `tenant_id` aur roles. RBAC tenant-wise. Tokens ka lifecycle Redis mein: refresh rotation, blacklist on logout. JWT signing / sensitive data encryption ke liye AWS KMS. Multi-device sessions aur login/logout audit. 5 galat attempts pe lockout, OTP se recovery.\"",
          "**Result:** \"Tenant data cross-leak ka koi case nahi, logout / password change pe tokens turant invalid, brute-force attempts block, aur har login/logout ka audit trail.\" (Apne asli numbers daalo: kitne tenants, users, requests/sec.)",
        ],
        say: "\"Situation-Task-Action-Result: SaaS multi-tenant platform, maine auth service banayi, JWT + RBAC + Redis + KMS, result: isolated tenants, instant revoke, brute-force protection, audit trail.\"" }),
      R({ q: "Tricky HR sawaal: \"Indus Net sirf 5 mahine (Jun-Oct 2026)? Kyun chhoda?\"", star: true,
        a: [
          "Yeh sawaal **pakka** aayega. Jawab **sach, chhota aur positive** ho. Purani company ki burai kabhi nahi. Apni asli wajah ke hisaab se ek frame chuno:",
        ],
        pts: [
          "**Project / contract khatam hua:** \"Mujhe ek specific project (auth platform) ke liye liya gaya tha; woh deliver ho gaya, aur main ab long-term product role chahta hoon.\"",
          "**Layoff / restructuring:** \"Company mein restructuring hui aur kai roles affect hue. Is chhote time mein bhi maine auth system ka core deliver kiya: tokens, sessions, lockout.\" (Layoff sharm ki baat nahi, seedha bolo.)",
          "**Role match nahi hua:** \"Jo role offer hua tha woh actual kaam se alag tha; main backend / system design pe focus karna chahta hoon, isliye jaldi decide kiya.\"",
          "Hamesha **khatam karo future pe**: \"...isliye mujhe aapka role achha laga kyunki...\"",
        ],
        bad: ["Jhooth bolna (background verification mein dates aur reason check hote hain).", "\"Manager achha nahi tha\" / \"salary kam thi\" se shuru karna."],
        say: "\"[Asli wajah ek line mein], par is time mein maine multi-tenant auth ka core deliver kiya, aur ab main long-term backend role chahta hoon jaisa aapka hai.\"" }),
      R({ q: "Aur HR sawaal: notice period, career gap, B.Tech aur job dates overlap",
        pts: [
          "**Diploma → B.Tech (2019-2022, 3 saal):** \"Diploma ke baad **lateral entry** se B.Tech ke second year mein admission liya.\"",
          "**Job May 2022, degree Jul 2022:** \"Final semester mein hi campus / off-campus se join kiya tha; degree baad mein complete hui.\" (Jo sach hai wahi.)",
          "**ECE se software:** \"Electronics mein programming (C, microcontrollers) se interest aaya, phir Java aur backend mein khud seekha aur pehli job se hi backend mein hoon.\"",
          "**Notice period / joining:** seedha number bolo (\"immediate\" / \"15 din\"). Agar abhi job nahi hai to \"immediate joiner\" ek plus hai.",
          "**Salary expectation:** pehle unka range poocho; apna number research karke bolo (\"market aur role ke hisaab se X-Y\"), justify karo skills se.",
          "**Why should we hire you:** \"Auth / security aur payments jaise critical areas ka production experience, failures handle karne ki aadat (retry, fallback, audit), aur 4 saal ka end-to-end delivery.\"",
        ] }),
    ],
  },

  // ------------------------------------------------------------ s1
  {
    title: "Multi-tenant authentication + authorization (JWT, RBAC, AWS KMS)",
    blocks: [
      { t: "p", x: "Resume line: **\"Developed a secure multi-tenant authentication and authorization system using Java, Spring Boot, JWT, RBAC, and AWS KMS.\"** Isme chaar sawaal chhupe hain: multi-tenant kya aur kaise? JWT ka flow? RBAC kaise design kiya? KMS kis cheez ke liye?" },
      D.multiTenant,
      { t: "p", x: "JWT ka poora flow (filter, SecurityConfig, refresh token) **Part 17** mein detail mein hai. Yahan woh cheezein hain jo **multi-tenant** aur **KMS** ki wajah se alag hain." },
    ],
    topics: [
      R({ q: "Multi-tenancy kya hai? Kaunse strategies hain? Aapne kaunsi use ki?", star: true,
        a: "**Multi-tenant:** ek hi application (ek code, ek deployment) kai customers (tenants / companies) ko serve kare, aur har tenant ka data doosre se **poori tarah alag** rahe. Teen tareeke:",
        table: [
          ["Strategy", "Kaise", "Fayda", "Nuksaan"],
          ["Shared DB, shared schema", "Har table mein tenant_id column", "Sasta, ek migration, aasan scale", "Ek WHERE bhoole to data leak; noisy neighbour"],
          ["Shared DB, alag schema", "Har tenant ka apna schema", "Achha isolation, backup per tenant", "Migrations N baar, connections zyada"],
          ["Alag database", "Har tenant ki apni DB", "Sabse strong isolation, compliance", "Mehenga, ops bhaari"],
        ],
        note: "Zyaadatar SaaS **shared schema + tenant_id** se shuru karte hain, aur bade / regulated tenants ko alag DB dete hain (hybrid). Interview mein bolo jo aapke project mein tha, aur trade-off batao.",
        say: "\"Shared schema with tenant_id use kiya kyunki cost aur ops simple; isolation code level pe enforce kiya: tenant JWT se, har query mein tenant filter.\"" }),
      R({ q: "Request se tenant kaise pehchanate the? Har query mein tenant_id kaise lagta tha?", star: true,
        a: [
          "**Tenant resolve karne ke tareeke:** subdomain (`acme.app.com`), header (`X-Tenant-ID`), ya **JWT claim** (`tenant_id`). Login ke time tenant subdomain / header se aata hai; login ke baad **JWT ke claim pe hi bharosa** karo, header pe nahi (header koi bhi badal sakta hai).",
          "Filter mein tenant nikaal ke ek **TenantContext (ThreadLocal)** mein rakho, request ke end pe clear. Phir data layer har query mein tenant lagaye: Hibernate `@Filter` / `@TenantId` (Hibernate 6), ya repository methods mein `tenantId` param, ya PostgreSQL **Row Level Security**.",
        ],
        code: j`public final class TenantContext {
    private static final ThreadLocal<String> CURRENT = new ThreadLocal<>();
    public static void set(String tenantId) { CURRENT.set(tenantId); }
    public static String get() { return CURRENT.get(); }
    public static void clear() { CURRENT.remove(); }
}

// JwtAuthFilter ke andar, token verify hone ke baad
String tenantId = claims.get("tenant_id", String.class);
String requested = request.getHeader("X-Tenant-ID");
if (requested != null && !requested.equals(tenantId)) {          // token tenant A ka, request tenant B ki
    response.sendError(HttpServletResponse.SC_FORBIDDEN);
    return;
}
TenantContext.set(tenantId);
try { chain.doFilter(request, response); }
finally { TenantContext.clear(); }                                // thread pool mein leak na ho

// Hibernate 6: entity mein tenant column, Hibernate khud har query mein lagata hai
@Entity
public class Customer {
    @Id @GeneratedValue private Long id;
    @TenantId private String tenantId;                            // WHERE tenant_id = ? auto
    private String name;
}

@Component
public class TenantResolver implements CurrentTenantIdentifierResolver<String> {
    public String resolveCurrentTenantIdentifier() { return Optional.ofNullable(TenantContext.get()).orElse("system"); }
    public boolean validateExistingCurrentSessions() { return true; }
}`,
        ct: "TenantContext + filter + Hibernate @TenantId",
        run: j`class TenantContext {
    private static final ThreadLocal<String> CURRENT = new ThreadLocal<>();
    static void set(String t) { CURRENT.set(t); }
    static String get() { return CURRENT.get(); }
    static void clear() { CURRENT.remove(); }
}

record Customer(long id, String tenantId, String name) {}

class CustomerRepository {                    // har query mein tenant filter (Hibernate @TenantId jaisa)
    private final List<Customer> table = List.of(
            new Customer(1, "acme", "Ravi Traders"), new Customer(2, "acme", "Shree Store"),
            new Customer(3, "globex", "Globex Retail"));
    List<Customer> findAll() {
        String tenant = TenantContext.get();
        if (tenant == null) throw new IllegalStateException("No tenant in context!");
        return table.stream().filter(c -> c.tenantId().equals(tenant)).toList();
    }
    Optional<Customer> findById(long id) {
        return findAll().stream().filter(c -> c.id() == id).findFirst();      // doosre tenant ka id mile hi nahi
    }
}

static void handle(String tokenTenant, String headerTenant, String action, CustomerRepository repo) {
    if (headerTenant != null && !headerTenant.equals(tokenTenant)) {
        System.out.println("token=" + tokenTenant + " header=" + headerTenant + " -> 403 tenant mismatch");
        return;
    }
    TenantContext.set(tokenTenant);
    try {
        Object result = action.equals("list") ? repo.findAll() : repo.findById(3).map(Object::toString).orElse("404 Not Found");
        System.out.println("tenant=" + tokenTenant + " " + action + " -> " + result);
    } finally {
        TenantContext.clear();
    }
}

CustomerRepository repo = new CustomerRepository();
handle("acme", null, "list", repo);
handle("globex", null, "list", repo);
handle("acme", null, "get id=3", repo);         // id 3 globex ka hai
handle("acme", "globex", "list", repo);         // header se doosre tenant mein ghusne ki koshish
System.out.println("context after request = " + TenantContext.get());`,
        rt: "Tenant isolation: ThreadLocal TenantContext + har query mein tenant filter",
        bad: ["`@Async` / naye thread mein TenantContext nahi jaata (ThreadLocal): `TaskDecorator` se copy karo.", "Scheduled jobs / Kafka consumers mein tenant context set karna bhool jaana.", "Cache key mein tenant na daalna: tenant A ka cached data tenant B ko mil gaya."],
        say: "\"Tenant JWT claim se, filter mein TenantContext ThreadLocal mein, Hibernate @TenantId / filter se har query mein tenant_id; header mismatch pe 403; async aur cache keys mein bhi tenant.\"" }),
      R({ q: "RBAC kaise design kiya? Multi-tenant mein role kiska hota hai?", star: true,
        a: [
          "**RBAC (Role Based Access Control):** user → roles → permissions. Code mein permission check (`hasAuthority('customer:write')`), role sirf permissions ka group. Isse naya role banana bina code change ke ho jaata hai.",
          "Multi-tenant mein **role tenant ke andar** hota hai: Ravi acme mein ADMIN ho sakta hai aur globex mein sirf VIEWER. Isliye mapping table mein `tenant_id` bhi.",
        ],
        code: j`-- tables
users(id, email, password_hash, status)
tenants(id, name, status)
roles(id, tenant_id, name)                         -- tenant apne custom roles bana sake
permissions(id, code)                              -- 'customer:read', 'user:invite' (global list)
role_permissions(role_id, permission_id)
user_tenant_roles(user_id, tenant_id, role_id)     -- ek user, kai tenants, alag roles

-- login pe: is tenant mein user ki permissions
SELECT DISTINCT p.code
FROM user_tenant_roles utr
JOIN role_permissions rp ON rp.role_id = utr.role_id
JOIN permissions p ON p.id = rp.permission_id
WHERE utr.user_id = :userId AND utr.tenant_id = :tenantId;`,
        ct: "RBAC schema (multi-tenant)",
        codes: [{ t: "Use", x: j`@PreAuthorize("hasAuthority('customer:write')")
public CustomerDto create(CreateCustomerRequest req) { ... }      // tenant TenantContext se, request se nahi` }],
        pts: [
          "**Token mein kya rakhein?** Chhote permission sets: token mein roles/permissions (DB call bachti hai). Bade sets: token mein sirf role ids, permissions Redis cache se.",
          "Role / permission change hone pe cache evict + `tokenVersion++` taaki purana token na chale.",
        ],
        say: "\"User-tenant-role mapping, role ke andar permissions; code permission check karta hai; tenant JWT se; permissions cache mein aur change pe evict.\"" }),
      R({ q: "AWS KMS ka use auth system mein kis cheez ke liye kiya?", star: true,
        a: [
          "**KMS (Key Management Service):** AWS ka managed service jo **encryption keys** banata, rakhta aur use karta hai. Key **kabhi KMS se bahar nahi aati** (HSM mein rehti hai); aap API call karte ho \"yeh encrypt karo / sign karo\", aur har call **CloudTrail** mein log hoti hai.",
          "Auth system mein typical use (jo aapne kiya wahi bolo):",
        ],
        pts: [
          "**JWT signing (RS256 / ES256) with KMS asymmetric key:** private key KMS mein, auth service `kms:Sign` call karta hai; baaki services public key (`GetPublicKey`, ek baar cache) se locally verify karti hain. Secret leak ka risk hi khatam.",
          "**Sensitive data encryption (PII, refresh tokens, OTP secrets, bank details):** **envelope encryption**: KMS se data key, data locally AES-GCM se encrypt (section 6 mein detail).",
          "**Secrets Manager / RDS / S3 / EBS encryption at rest** bhi andar KMS keys se hi hota hai.",
          "**Multi-tenant:** har tenant ki alag data key (ya alag KMS key bade tenants ke liye), aur `encryptionContext = {tenantId}` taaki ek tenant ka ciphertext doosre ke context mein decrypt hi na ho.",
        ],
        code: j`// JWT ko KMS se sign karna (RS256): header.payload ka signature KMS banata hai
public String signJwt(String headerAndPayload) {
    SignResponse res = kmsClient.sign(SignRequest.builder()
            .keyId("alias/auth-jwt-signing")
            .message(SdkBytes.fromUtf8String(headerAndPayload))
            .messageType(MessageType.RAW)
            .signingAlgorithm(SigningAlgorithmSpec.RSASSA_PKCS1_V1_5_SHA_256)   // = RS256
            .build());
    String sig = Base64.getUrlEncoder().withoutPadding().encodeToString(res.signature().asByteArray());
    return headerAndPayload + "." + sig;
}

// Verify: public key ek baar lao, cache karo, phir local verify (har request pe KMS call nahi)
byte[] der = kmsClient.getPublicKey(r -> r.keyId("alias/auth-jwt-signing")).publicKey().asByteArray();
PublicKey publicKey = KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(der));`,
        ct: "KMS se JWT sign + public key verify",
        bad: ["Har request pe KMS `Verify` call: slow aur mehenga (KMS ki request limits / throttling). Public key cache karke local verify karo.", "Har record encrypt karne ke liye seedha KMS `Encrypt`: 4 KB limit aur latency. Envelope encryption use karo."],
        say: "\"KMS mein asymmetric key se JWT sign kiya taaki private key kabhi bahar na aaye, services public key se locally verify karti hain; PII ke liye envelope encryption with tenant encryption context.\"" }),
      R({ q: "Cross-questions: multi-tenant auth pe aur kya poochenge?",
        table: [
          ["Sawaal", "Jawab"],
          ["Ek user do tenants mein ho to?", "Login ke baad tenant chuno; token us tenant ka banta hai. Switch = naya token"],
          ["Tenant disable ho gaya to?", "Login band + us tenant ke sab refresh tokens revoke; filter tenant status (cache) check kare"],
          ["Super admin sab tenants dekh sake?", "Alag platform role, alag endpoints, har action audit; tenant filter bypass sirf explicit"],
          ["Data leak kaise test kiya?", "Integration tests: tenant A ke token se tenant B ke ids → 404/403; har repository test mein"],
          ["Noisy neighbour?", "Per-tenant rate limit (Redis), heavy tenants ko alag DB / pool"],
          ["Tenant-wise config (password policy)?", "tenant_settings table, cache; lockout limit tenant se aata hai"],
        ] }),
    ],
  },

  // ------------------------------------------------------------ s2
  {
    title: "Redis token management: access, refresh, blacklist, rotation",
    blocks: [
      { t: "p", x: "Resume line: **\"Implemented Redis-based token management for authentication workflows, including access and refresh token storage, token blacklisting, refresh token rotation, and secure token lifecycle management.\"** Interviewer poochega: **Redis kyun? Keys kya thi? TTL? Rotation kaise? Redis down ho to?**" },
      D.redisKeys,
    ],
    topics: [
      R({ q: "Tokens ke liye Redis hi kyun? DB kyun nahi?", star: true,
        pts: [
          "**Speed:** har request pe blacklist check hota hai. Redis in-memory hai: sub-millisecond. DB pe har request ki query bhaari.",
          "**TTL built-in:** `SET key value EX 900`: expiry ke baad Redis **khud delete** kar deta hai. Expired tokens saaf karne ka cron nahi chahiye.",
          "**Atomic operations:** `INCR` (failed attempts), `SETNX`, `GETDEL`, Lua scripts: race conditions ke bina.",
          "**Shared across instances:** 10 pods hon to bhi sab ek hi Redis dekhte hain (in-memory map nahi chalega).",
          "**Data structures:** SET (user ki sessions), HASH (session details), sorted set (rate limiting).",
        ],
        say: "\"Har request pe check hota hai isliye in-memory speed, TTL se auto-cleanup, atomic INCR/GETDEL, aur saare instances ka shared state.\"" }),
      R({ q: "Access token, refresh token, blacklist: Redis mein kaise store kiya?", star: true,
        a: [
          "**Access token (JWT):** khud store nahi karte (stateless). Sirf logout hone pe uska `jti` **blacklist** mein, TTL = token ki bachi hui life. TTL ke baad token waise bhi expired, to entry bhi khud gayab.",
          "**Refresh token:** random 256-bit string; Redis mein **SHA-256 hash** as key (raw nahi: Redis dump leak ho to tokens bekaar), value = userId, sessionId, tenantId, family. TTL = 7 din.",
          "**User ki sessions:** `user:sessions:{userId}` SET: \"sab devices se logout\" ke liye saari sessions ek jagah.",
        ],
        code: j`@Service
@RequiredArgsConstructor
public class TokenStore {
    private final StringRedisTemplate redis;
    private static final Duration REFRESH_TTL = Duration.ofDays(7);

    public void saveRefresh(String rawToken, RefreshData d) {
        String key = "refresh:" + sha256(rawToken);
        redis.opsForHash().putAll(key, Map.of("userId", d.userId(), "sessionId", d.sessionId(),
                "tenantId", d.tenantId(), "family", d.family()));
        redis.expire(key, REFRESH_TTL);
        redis.opsForSet().add("user:sessions:" + d.userId(), d.sessionId());
    }

    public void blacklist(String jti, Instant tokenExpiry) {
        Duration left = Duration.between(Instant.now(), tokenExpiry);
        if (!left.isNegative() && !left.isZero())
            redis.opsForValue().set("blacklist:" + jti, "1", left);        // TTL = bachi life
    }

    public boolean isBlacklisted(String jti) {                             // JwtAuthFilter har request pe
        return Boolean.TRUE.equals(redis.hasKey("blacklist:" + jti));
    }
}`,
        ct: "TokenStore (StringRedisTemplate)",
        say: "\"Access token stateless, logout pe jti blacklist with TTL = bachi expiry; refresh token ka hash key with 7 din TTL; user ki sessions ek SET mein.\"" }),
      R({ q: "Refresh token rotation Redis mein kaise kiya? Race condition?", star: true,
        a: [
          "Rotation = har refresh pe purana token **ek hi baar** use ho sake. Do requests same refresh token ke saath ek saath aayein (mobile app double call), to dono ko naya token nahi milna chahiye.",
          "**Atomic** tareeka: `GETDEL` (Redis 6.2+) ya Lua script: \"padho aur delete karo\" ek hi step mein. Jo pehle pahuncha use mila, doosre ko `null` → 401. Rotate hua token ek `used:{hash}` marker mein thodi der rakho: woh dobara aaye to **reuse detection** → poori family revoke.",
        ],
        code: j`public TokenPair rotate(String rawRefresh) {
    String hash = sha256(rawRefresh);
    // Lua: atomically read hash + delete + mark used
    Map<Object, Object> data = redis.execute(ROTATE_SCRIPT, List.of("refresh:" + hash, "used:" + hash));
    if (data == null || data.isEmpty()) {
        if (Boolean.TRUE.equals(redis.hasKey("used:" + hash))) {          // purana token dobara = chori
            revokeFamily(familyOf(hash));
            throw new TokenReuseException();                              // → 401, user dobara login
        }
        throw new InvalidTokenException();                                // expired / unknown → 401
    }
    String newRefresh = randomToken();
    saveRefresh(newRefresh, RefreshData.from(data));                       // same family, same session
    String access = jwtService.generate(data);
    return new TokenPair(access, newRefresh);
}`,
        ct: "Rotation (atomic) + reuse detection",
        say: "\"GETDEL / Lua se atomic rotate taaki concurrent refresh pe ek hi jeete; used marker se reuse detect karke family revoke.\"" }),
      R({ q: "Redis down ho gaya to? Memory bhar gayi to?", star: true,
        pts: [
          "**HA setup:** ElastiCache / Redis **replication + automatic failover** (primary + replica, Multi-AZ) ya Redis Sentinel / Cluster. Persistence (AOF) taaki restart pe refresh tokens na udein.",
          "**Fail-open vs fail-closed decide karo:** blacklist check Redis down hone pe? Security-critical (banking) → **fail-closed** (503 / 401). Normal app → access token short hai to **fail-open** with alert. Interview mein bolo ki yeh conscious decision tha.",
          "Refresh / login Redis ke bina nahi chal sakte → graceful error + alert; timeouts chhote rakho (Lettuce `commandTimeout`), circuit breaker.",
          "**Memory:** har key pe TTL (bina TTL ki key = memory leak), `maxmemory-policy`: token store ke liye `volatile-lru` / `noeviction` (refresh tokens chupke se evict na hon), monitoring (used_memory, evicted_keys).",
        ],
        say: "\"Replication + failover, AOF persistence, har key pe TTL, blacklist check ke liye fail-open ya fail-closed ka conscious decision, aur Redis timeouts + alerts.\"" }),
      R({ q: "Token lifecycle ko \"secure\" kaise banaya? (checklist)",
        pts: [
          "Access token 15 min, refresh 7 din (ya sliding with absolute max 30 din).",
          "Refresh token random 256-bit, Redis mein hash, rotation + reuse detection.",
          "Logout → blacklist jti + refresh delete. Logout all → user ki saari sessions + `tokenVersion++`.",
          "Password change / reset / role change / tenant disable → saare tokens revoke.",
          "Refresh token mobile pe secure storage, web pe httpOnly Secure SameSite cookie.",
          "JWT signing KMS key se; payload mein PII nahi.",
          "Har token event audit (issue, refresh, revoke, reuse detected).",
        ] }),
    ],
  },

  // ------------------------------------------------------------ s3
  {
    title: "Session management, audit tracking aur account security (lockout, recovery)",
    blocks: [
      { t: "p", x: "Do resume lines: **\"Built a user session management and audit tracking system enabling multi-device session monitoring, login/logout auditing, session invalidation...\"** aur **\"Developed account security features including password lockout policies, failed login attempt tracking, and account recovery mechanisms...\"**" },
    ],
    topics: [
      R({ q: "JWT stateless hai, phir \"session management\" kaise? Multi-device kaise track kiya?", star: true,
        a: [
          "JWT stateless hai, par **refresh token = session**. Har login (har device) pe ek `sessionId` banta hai jo refresh token aur access token (`sid` claim) dono mein hota hai. Session ki details Redis HASH mein (device, OS, IP, location, loginAt, lastSeen) aur `user:sessions:{userId}` SET mein uski id.",
          "Ab user ko \"Active devices\" list dikha sakte ho, aur kisi ek device ko **remote logout** kar sakte ho: us session ka refresh delete + sid ko revoked list mein. Filter token ke `sid` ko check karta hai.",
        ],
        code: j`// login pe
String sessionId = UUID.randomUUID().toString();
redis.opsForHash().putAll("session:" + sessionId, Map.of(
        "userId", userId, "device", ua.device(), "ip", clientIp, "loginAt", now, "lastSeen", now));
redis.expire("session:" + sessionId, Duration.ofDays(7));
redis.opsForSet().add("user:sessions:" + userId, sessionId);
// access + refresh token dono mein claim "sid" = sessionId

// GET /api/sessions  → user ki saari active sessions
// DELETE /api/sessions/{sid}  → ek device logout
public void revokeSession(String userId, String sid) {
    redis.delete("session:" + sid);
    redis.opsForSet().remove("user:sessions:" + userId, sid);
    redis.opsForValue().set("revoked:sid:" + sid, "1", Duration.ofMinutes(15));   // access token ki max life
    refreshStore.deleteBySession(sid);
    audit.log(userId, "SESSION_REVOKED", sid);
}

// logout from all devices
public void revokeAll(String userId) {
    redis.opsForSet().members("user:sessions:" + userId).forEach(sid -> revokeSession(userId, sid));
}`,
        ct: "Multi-device sessions (Redis)",
        pts: [
          "**Max devices limit:** naye login pe agar sessions > N, sabse purani revoke.",
          "**lastSeen** har request pe update mat karo (Redis pe load); refresh ke time ya har 5 min mein ek baar.",
          "**New device login alert:** naya device / location → email \"kya yeh aap the?\"",
        ],
        say: "\"Refresh token ko session banaya: har device ka sessionId token ke sid claim mein, details Redis HASH mein, user ki sessions SET mein; isse active devices list, single-device aur all-device logout.\"" }),
      R({ q: "Audit tracking kaise banaya? Kya-kya store kiya? Main flow slow to nahi hua?", star: true,
        a: [
          "**Audit = kaun, kya, kab, kahan se, result.** Security events: LOGIN_SUCCESS, LOGIN_FAILED, LOGOUT, TOKEN_REFRESH, TOKEN_REUSE_DETECTED, PASSWORD_CHANGED, ACCOUNT_LOCKED, ROLE_CHANGED, SESSION_REVOKED.",
          "Main request ko slow na karne ke liye **async**: service ek event publish karti hai, `@Async @EventListener` (ya Kafka / SQS) use DB mein likhta hai. Audit table **append-only** (update / delete nahi), aur purana data archive (S3).",
        ],
        code: j`public record AuditEvent(String tenantId, String userId, String action, String result,
                         String ip, String userAgent, String details, Instant at) {}

@Service
@RequiredArgsConstructor
public class AuditService {
    private final ApplicationEventPublisher publisher;
    public void log(String userId, String action, String details) {
        HttpServletRequest req = currentRequest();
        publisher.publishEvent(new AuditEvent(TenantContext.get(), userId, action, "SUCCESS",
                clientIp(req), req.getHeader("User-Agent"), details, Instant.now()));
    }
}

@Component
@RequiredArgsConstructor
public class AuditListener {
    private final AuditRepository repo;

    @Async("auditExecutor")                                       // alag thread pool
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void on(AuditEvent e) { repo.save(AuditLog.from(e)); }  // append-only table
}

// Spring Security ke apne events bhi sun sakte ho
@EventListener
public void onFailure(AuthenticationFailureBadCredentialsEvent e) { /* LOGIN_FAILED audit + counter */ }`,
        ct: "Async audit with events",
        bad: ["Audit mein password / token / OTP log karna.", "`@Async` mein TenantContext / request nahi milta: event banate waqt hi saari values (ip, tenant) bhar do.", "Audit insert fail hone se login fail ho jaana: audit alag transaction / async."],
        say: "\"Security events async publish karke append-only audit table mein: who, what, when, IP, device, result; sensitive data kabhi nahi; AFTER_COMMIT listener.\"" }),
      R({ q: "Password lockout policy aur failed login tracking kaise implement ki?", star: true,
        a: [
          "**Policy (example):** 15 minute ke window mein **5 galat** attempts → account **15 minute lock**. Lock ke time sahi password bhi reject. Success pe counter reset. Values tenant settings se.",
          "Counter **Redis INCR** se (atomic, TTL ke saath window), key mein **tenant + email** (aur alag se **IP** ka counter, taaki ek IP se hazaar emails try karne wala bhi ruke: credential stuffing).",
        ],
        fig: D.lockout,
        code: j`@Service
@RequiredArgsConstructor
public class LoginAttemptService {
    private final StringRedisTemplate redis;
    private static final int MAX_ATTEMPTS = 5;
    private static final Duration WINDOW = Duration.ofMinutes(15), LOCK = Duration.ofMinutes(15);

    public void checkNotLocked(String tenant, String email) {
        if (Boolean.TRUE.equals(redis.hasKey("lock:" + tenant + ":" + email)))
            throw new LockedException("Account locked. Try again later or reset password.");
    }

    public void onFailure(String tenant, String email) {
        String key = "login:fail:" + tenant + ":" + email;
        Long count = redis.opsForValue().increment(key);                  // atomic
        if (count != null && count == 1) redis.expire(key, WINDOW);        // pehli galti pe window shuru
        if (count != null && count >= MAX_ATTEMPTS) {
            redis.opsForValue().set("lock:" + tenant + ":" + email, "1", LOCK);
            redis.delete(key);
            audit.log(email, "ACCOUNT_LOCKED", "attempts=" + count);
            notifier.sendLockAlert(email);
        }
    }

    public void onSuccess(String tenant, String email) { redis.delete("login:fail:" + tenant + ":" + email); }
}

// AuthService.login()
loginAttempts.checkNotLocked(tenant, email);
try {
    Authentication a = authenticationManager.authenticate(...);
    loginAttempts.onSuccess(tenant, email);
    ...
} catch (BadCredentialsException e) {
    loginAttempts.onFailure(tenant, email);
    throw e;                                                            // generic 401 message
}`,
        ct: "LoginAttemptService (Redis)",
        run: j`class FakeRedis {                               // INCR + TTL wala chhota Redis
    final Map<String, long[]> data = new HashMap<>();   // key -> [value, expiresAt]
    long now = 0;
    long incr(String k) { long[] v = get(k); if (v == null) { v = new long[]{0, Long.MAX_VALUE}; data.put(k, v); } return ++v[0]; }
    void expire(String k, long sec) { long[] v = get(k); if (v != null) v[1] = now + sec; }
    void set(String k, long sec) { data.put(k, new long[]{1, now + sec}); }
    boolean has(String k) { return get(k) != null; }
    void del(String k) { data.remove(k); }
    long[] get(String k) { long[] v = data.get(k); if (v != null && now >= v[1]) { data.remove(k); return null; } return v; }
}

class LoginAttemptService {
    static final int MAX = 5; static final long WINDOW = 15 * 60, LOCK = 15 * 60;
    final FakeRedis redis;
    LoginAttemptService(FakeRedis r) { redis = r; }
    String login(String email, String pwd, String realPwd) {
        if (redis.has("lock:" + email)) return "423 LOCKED (sahi password bhi nahi chalega)";
        if (pwd.equals(realPwd)) { redis.del("fail:" + email); return "200 OK, counter reset"; }
        long n = redis.incr("fail:" + email);
        if (n == 1) redis.expire("fail:" + email, WINDOW);
        if (n >= MAX) { redis.set("lock:" + email, LOCK); redis.del("fail:" + email); return "401 -> attempt " + n + ": ACCOUNT LOCKED 15 min"; }
        return "401 Invalid email or password (attempt " + n + "/" + MAX + ")";
    }
}

FakeRedis redis = new FakeRedis();
LoginAttemptService svc = new LoginAttemptService(redis);
for (int i = 0; i < 5; i++) System.out.println("t=" + redis.now / 60 + "m  wrong -> " + svc.login("ravi", "x" + i, "secret"));
System.out.println("t=" + redis.now / 60 + "m  right -> " + svc.login("ravi", "secret", "secret"));
redis.now += 16 * 60;
System.out.println("t=" + redis.now / 60 + "m right -> " + svc.login("ravi", "secret", "secret"));
svc.login("ravi", "bad", "secret");
redis.now += 20 * 60;                                      // window (15 min) nikal gaya
System.out.println("t=" + redis.now / 60 + "m wrong -> " + svc.login("ravi", "bad", "secret") + "   <- purana fail expire ho gaya");`,
        rt: "Lockout policy: Redis INCR + TTL window + lock key",
        pts: [
          "**User enumeration se bachav:** locked ho ya password galat, message generic. (Locked ka alag message dena ho to sirf sahi password ke baad, ya email pe batao.)",
          "**DoS risk:** attacker jaan-boojh ke kisi ka account lock kara sakta hai. Isliye lock **temporary** (permanent nahi), IP-based rate limit + CAPTCHA 3 attempts ke baad.",
          "Status: lock pe `423 Locked` ya generic 401; team ka convention bolo.",
        ],
        say: "\"Redis INCR counter tenant+email pe 15 min window ke saath, 5 pe lock key 15 min TTL, success pe reset; saath mein IP rate limit aur CAPTCHA; temporary lock taaki DoS na ho; har lock audit + email alert.\"" }),
      R({ q: "Account recovery (forgot password) kaise banaya? Secure kaise?", star: true,
        how: [
          "`POST /forgot-password {email}` → response **hamesha same**: \"Agar email registered hai to link bhej diya\" (enumeration nahi).",
          "Random token (32 bytes `SecureRandom`) banao; DB / Redis mein **hash** save, TTL **15-30 min**, **single use**. Ya 6-digit OTP (5 attempts limit, 10 min).",
          "Email mein link: `https://app/reset?token=...` (HTTPS).",
          "`POST /reset-password {token, newPassword}` → hash match, expiry check, password policy check (length, purane password se alag), BCrypt save.",
          "Token delete, lock / fail counter clear, **saari sessions + refresh tokens revoke**, `tokenVersion++`, confirmation email (\"aapka password badla gaya\"), audit `PASSWORD_RESET`.",
          "Forgot-password endpoint pe bhi rate limit (email-bombing rokne ke liye).",
        ],
        say: "\"Generic response, hashed single-use 15-min token ya OTP, reset pe naya BCrypt hash, saari sessions revoke, confirmation email aur audit; endpoint pe rate limit.\"" }),
    ],
  },
];
