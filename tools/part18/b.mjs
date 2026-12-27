// Part 18: sections 4-5 (master data + microservices consistency, Channel Play work).
import * as D from "./diagrams.mjs";

const j = (s, ...v) => String.raw(s, ...v).replaceAll("$~{", "${");   // $~{ = literal ${ in code
const R = (o) => ({ tag: "RESUME", ...o });

export const sections = [
  // ------------------------------------------------------------ s4
  {
    title: "Master data services + microservices mein data consistency",
    blocks: [
      { t: "p", x: "Resume line: **\"Designed master data services and APIs within a microservices architecture, ensuring data consistency across services.\"** Sawaal: master data kya hai? Doosri services use kaise use karti hain? Consistency kaise rakhi (sync vs async, events, outbox)?" },
    ],
    topics: [
      R({ q: "Master data kya hota hai? Alag service kyun?", star: true,
        a: [
          "**Master data** = woh reference data jo kam badalta hai par **sab jagah use** hota hai: countries / states / cities, product categories, branches, designations, tax codes, tenant settings, dropdown values. Iske ulat **transactional data** (orders, payments) har second badalta hai.",
          "Alag service kyun: ek **single source of truth** (har service apni copy na banaye aur data mismatch na ho), ek jagah validation aur versioning, aur admin UI ek hi jagah se manage.",
        ],
        pts: [
          "APIs: `GET /api/master/{type}?active=true`, `GET /api/master/states?countryCode=IN`, admin ke liye CRUD with soft delete (`active=false`, delete nahi, kyunki purane records refer karte hain).",
          "**Caching** sabse important: data kam badalta hai, read bahut zyada. Service mein Redis / Caffeine cache, consumer services mein bhi local cache with TTL; HTTP `ETag` / `Cache-Control`.",
          "**Codes, ids nahi:** doosri services `stateCode = \"WB\"` jaise stable codes save karein, auto-increment id nahi (env ke beech alag hote hain).",
        ],
        say: "\"Master data = shared reference data; ek service single source of truth, stable codes, soft delete, heavy caching, aur change pe events.\"" }),
      R({ q: "Data consistency across services kaise ensure ki?", star: true,
        a: [
          "Microservices mein har service ki **apni DB** hoti hai, isliye ek DB transaction se do services update nahi kar sakte. Consistency ke tareeke:",
        ],
        table: [
          ["Tareeka", "Kaise", "Kab"],
          ["Sync validation (REST)", "Order service save se pehle master-data API se code validate kare", "Strong check chahiye, latency OK"],
          ["Events (eventual consistency)", "Master data badla → event publish (Kafka / SNS-SQS) → consumers apni local copy / cache update", "Read-heavy, thoda delay OK"],
          ["Transactional outbox", "DB change aur event ek hi local transaction mein outbox table mein; publisher baad mein bhejta hai", "Event kabhi miss nahi hona chahiye"],
          ["Saga", "Multi-step business flow: har step local transaction + failure pe compensating action", "Order → payment → inventory jaisa flow"],
          ["Idempotent consumers", "Event id store karke duplicate ignore", "At-least-once delivery ke saath hamesha"],
        ],
        code: j`// Outbox: data aur event SAATH mein commit, ya dono nahi
@Transactional
public MasterItem update(String type, String code, UpdateRequest req) {
    MasterItem item = repo.findByTypeAndCode(type, code).orElseThrow();
    item.apply(req);
    item.setVersion(item.getVersion() + 1);
    outboxRepo.save(new OutboxEvent("MasterDataChanged", type + ":" + code, toJson(item)));
    cache.evict(type);
    return item;
}

// Publisher (scheduler / Debezium CDC): outbox se uthao, Kafka bhejo, sent mark karo
@Scheduled(fixedDelay = 1000)
public void publish() {
    outboxRepo.findTop100BySentFalseOrderByIdAsc().forEach(e -> {
        kafka.send("master-data-events", e.getAggregateKey(), e.getPayload());
        e.setSent(true);
    });
}

// Consumer: idempotent
@KafkaListener(topics = "master-data-events")
public void on(MasterDataChanged evt) {
    if (processedRepo.existsById(evt.eventId())) return;            // duplicate
    localCache.put(evt.key(), evt);
    processedRepo.save(new Processed(evt.eventId()));
}`,
        ct: "Outbox + idempotent consumer",
        pts: [
          "**Versioning:** har record pe `version`; consumer purana version aaye to ignore (out-of-order events).",
          "**Dual write problem:** pehle DB save, phir Kafka send: beech mein crash = event gaya hi nahi. Outbox isi ko solve karta hai.",
          "Agar aapke project mein sirf REST + cache tha, wahi bolo aur outbox ko \"aage improve karte\" ki tarah batao.",
        ],
        say: "\"Har service ki apni DB, isliye eventual consistency: master data change pe outbox ke through event, consumers idempotent aur version check; critical validation sync REST se.\"" }),
      R({ q: "Services aapas mein kaise baat karti thi? Ek service down ho to?",
        pts: [
          "**Sync:** REST via WebClient / RestTemplate / OpenFeign, service discovery (Eureka / Kubernetes DNS), API gateway.",
          "**Async:** Kafka / RabbitMQ / SQS: decoupled, retry built-in.",
          "**Down ho to:** timeout (har call pe), retry with backoff (sirf idempotent calls), circuit breaker, fallback (cache se last known data), aur bulkhead (alag thread pool). Master data ke case mein **local cache fallback** sabse kaam ka.",
        ],
        say: "\"Sync REST with timeouts, retry, circuit breaker aur cache fallback; jahan delay chal jaaye wahan events.\"" }),
    ],
  },

  // ------------------------------------------------------------ s5
  {
    title: "Channel Play: CRM APIs, Cashfree, retries, exception handling, notifications, performance",
    blocks: [
      { t: "p", x: "Channel Play ki 9 bullets mein se har ek pe sawaal aa sakta hai. Sabse zyada **Cashfree integration (15%)**, **retry / fallback**, **pagination**, **30% performance** aur **RestTemplate vs WebClient** poochhe jaate hain." },
    ],
    topics: [
      R({ q: "Large data ke liye pagination, filtering, sorting APIs kaise banayi?", star: true,
        a: [
          "Lakhs records ek baar mein bhejna = memory aur network barbaad. **Pagination** se page-by-page.",
          "Spring Data: `Pageable` (`?page=0&size=20&sort=createdAt,desc`) + `Page<T>`. Filters ke liye **JPA Specification** (dynamic WHERE), ya Querydsl / native query.",
        ],
        table: [
          ["", "Offset pagination", "Keyset (cursor) pagination"],
          ["Query", "LIMIT 20 OFFSET 100000", "WHERE id < :lastId ORDER BY id DESC LIMIT 20"],
          ["Deep pages", "Slow (DB 1 lakh rows skip karta hai)", "Hamesha fast (index seek)"],
          ["Page number jump", "Haan", "Nahi (sirf next / prev)"],
          ["Naya data aaye to", "Rows repeat / miss ho sakti hain", "Stable"],
          ["Kab", "Admin tables, chhota data", "Infinite scroll, exports, bada data"],
        ],
        code: j`@GetMapping("/api/leads")
public PageResponse<LeadDto> search(LeadFilter filter,
        @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
    if (pageable.getPageSize() > 100) pageable = PageRequest.of(pageable.getPageNumber(), 100, pageable.getSort());  // max cap
    return PageResponse.from(leadService.search(filter, pageable));
}

public Page<LeadDto> search(LeadFilter f, Pageable p) {
    Specification<Lead> spec = Specification.where(LeadSpecs.tenant(TenantContext.get()))
            .and(f.status() == null ? null : LeadSpecs.status(f.status()))
            .and(f.city() == null ? null : LeadSpecs.city(f.city()))
            .and(f.from() == null ? null : LeadSpecs.createdAfter(f.from()))
            .and(f.q() == null ? null : LeadSpecs.nameLike(f.q()));
    return leadRepo.findAll(spec, p).map(LeadDto::from);
}

public final class LeadSpecs {
    public static Specification<Lead> status(LeadStatus s) { return (root, q, cb) -> cb.equal(root.get("status"), s); }
    public static Specification<Lead> nameLike(String text) {
        return (root, q, cb) -> cb.like(cb.lower(root.get("name")), "%" + text.toLowerCase() + "%");
    }
    // ...
}`,
        ct: "Pageable + Specification",
        pts: [
          "**Sort field whitelist** karo (client `sort=password` ya non-indexed column na bheje).",
          "`Page` ek extra `COUNT(*)` query chalata hai: bade tables pe `Slice` (count nahi) ya approximate count.",
          "Filter + sort columns pe **composite index** (`(tenant_id, status, created_at)`).",
          "Response mein entity nahi, DTO; sirf zaroori columns (projection).",
        ],
        say: "\"Pageable + Specification se dynamic filters, page size cap, sort whitelist, composite indexes; deep pages / exports ke liye keyset pagination aur count avoid karne ke liye Slice.\"" }),
      R({ q: "Cashfree Payment Gateway integration: poora flow batao", star: true,
        a: [
          "Use case: CRM se retailers / channel partners ko **payout (disbursal)**: incentives, rewards seedha bank / UPI mein. (Aapne payouts kiya ya payment collection, jo sach ho woh bolo; principles same hain.)",
        ],
        fig: D.cashfree,
        how: [
          "**Beneficiary** add / validate (bank account + IFSC ya UPI): bank account verification API se pehle hi galat details pakdo (failures ka bada source).",
          "Hamari DB mein payout record **pehle** save: `INITIATED` + ek unique `transferId` (UUID / business id). Yahi **idempotency key** hai.",
          "Cashfree API call (auth token / client id + secret, sab Secrets Manager se). Response `PENDING` / `RECEIVED`.",
          "Final status **webhook** se aata hai: pehle **signature verify** (HMAC-SHA256, client secret se; exact headers / format Cashfree docs ke version ke hisaab se), phir duplicate check, phir status update.",
          "**State machine:** INITIATED → PENDING → SUCCESS / FAILED / REVERSED. Status sirf aage badhe (late webhook SUCCESS ko PENDING na bana de).",
          "**Reconciliation job:** jo PENDING 30 min se zyada hain unka status API se poochho; din ke end mein Cashfree report se match karke mismatch alert.",
        ],
        code: j`@Transactional
public Payout disburse(DisburseRequest req) {
    Payout p = payoutRepo.save(Payout.initiated(req, "TR_" + UUID.randomUUID()));     // pehle DB
    try {
        CashfreeTransferResponse res = cashfreeClient.requestTransfer(p.getTransferId(), req.beneId(), req.amount());
        p.markPending(res.referenceId());
    } catch (TransientApiException e) {                  // timeout / 5xx: status pata nahi
        p.markPending(null);                             // reconciliation pata karega, dobara NAYA transfer nahi
    } catch (ClientApiException e) {                     // 4xx: galat bene / insufficient balance
        p.markFailed(e.getMessage());
    }
    return p;
}

@PostMapping("/webhooks/cashfree/payout")
public ResponseEntity<Void> webhook(@RequestBody String rawBody,
                                    @RequestHeader("x-webhook-signature") String signature,
                                    @RequestHeader("x-webhook-timestamp") String timestamp) {
    if (!signatureVerifier.isValid(timestamp + rawBody, signature)) return ResponseEntity.status(401).build();
    CashfreeEvent evt = mapper.readValue(rawBody, CashfreeEvent.class);
    payoutService.applyStatus(evt.transferId(), evt.status(), evt.eventId());   // idempotent + forward-only
    return ResponseEntity.ok().build();                                          // jaldi 200, heavy kaam async
}

boolean isValid(String data, String signature) throws Exception {
    Mac mac = Mac.getInstance("HmacSHA256");
    mac.init(new SecretKeySpec(clientSecret.getBytes(UTF_8), "HmacSHA256"));
    String expected = Base64.getEncoder().encodeToString(mac.doFinal(data.getBytes(UTF_8)));
    return MessageDigest.isEqual(expected.getBytes(UTF_8), signature.getBytes(UTF_8));   // constant-time
}`,
        ct: "Payout service + webhook (signature verify)",
        bad: [
          "Timeout aaya to **naye** transferId se dobara bhej diya: paisa do baar chala gaya. Hamesha same transferId / pehle status check.",
          "Webhook ko bina signature verify kiye maan liya: koi bhi fake SUCCESS bhej dega.",
          "Amount `double` mein: hamesha `BigDecimal` (ya paise mein `long`).",
        ],
        say: "\"Pehle DB mein INITIATED with unique transferId (idempotency key), phir Cashfree call; final status signed webhook se, forward-only state machine, aur PENDING ke liye reconciliation job; timeout pe kabhi naya transfer nahi.\"" }),
      R({ q: "\"15% transaction failures kam kiye\": kaise? (yeh pakka poochenge)", star: true,
        a: [
          "Number bolne se pehle **baseline aur measurement** taiyaar rakho: \"pehle 100 mein se X fail hote the, monitoring / reconciliation report se, baad mein Y\". Phir **kya badla** (jo aapne kiya ho, unme se chuno):",
        ],
        pts: [
          "**Pre-validation:** bene bank account / IFSC / UPI verification API se pehle hi galat details reject (sabse bade failures yahi hote hain).",
          "**Transient failures pe retry** with backoff (timeout, 5xx, bank downtime) same transferId ke saath; pehle yeh seedha FAILED ho jaate the.",
          "**Duplicate / stuck transfers** khatam: idempotency + status polling, jo pehle manual fail mark hote the.",
          "**Balance check** pehle (insufficient balance failures), batch ko chhote chunks mein bheja (rate limit errors).",
          "**Automated reconciliation:** mismatch pe auto-retry / alert, manual effort kam.",
        ],
        say: "\"Failures ka analysis kiya: zyaadatar galat bank details aur transient errors the; pre-validation, idempotent retries with backoff aur status reconciliation lagaya, jisse failure rate lagbhag 15% kam hua, reconciliation report se measure kiya.\"" }),
      R({ q: "External API failures ke liye retry aur fallback kaise implement kiye?", star: true,
        a: [
          "Teen cheezein saath: **timeout** (ruko mat), **retry** (thodi der baad dobara, sirf transient errors pe), **circuit breaker** (baar-baar fail ho raha hai to call hi band, turant fallback). Spring mein **Resilience4j** (Spring Retry bhi option).",
        ],
        fig: D.circuit,
        code: j`# application.yml
resilience4j:
  retry:
    instances:
      cashfree:
        max-attempts: 3
        wait-duration: 500ms
        enable-exponential-backoff: true          # 500ms, 1s, 2s
        exponential-backoff-multiplier: 2
        retry-exceptions: [java.io.IOException, java.util.concurrent.TimeoutException,
                           org.springframework.web.reactive.function.client.WebClientResponseException$ServiceUnavailable]
        ignore-exceptions: [com.shop.payout.ClientApiException]     # 4xx pe retry nahi
  circuitbreaker:
    instances:
      cashfree:
        sliding-window-size: 20
        failure-rate-threshold: 50
        wait-duration-in-open-state: 30s
        permitted-number-of-calls-in-half-open-state: 3

// code
@Retry(name = "cashfree")
@CircuitBreaker(name = "cashfree", fallbackMethod = "statusFallback")
public TransferStatus getStatus(String transferId) { return cashfreeClient.status(transferId); }

private TransferStatus statusFallback(String transferId, Throwable t) {
    log.warn("Cashfree down, status unknown for {}: {}", transferId, t.toString());
    return TransferStatus.PENDING;                 // reconciliation baad mein pata karega
}`,
        ct: "Resilience4j retry + circuit breaker",
        run: j`class FlakyApi {                                     // pehli 2 call fail, phir theek; phir lamba outage
    int calls = 0;
    String call(String id) {
        calls++;
        if (calls <= 2 || (calls >= 6 && calls <= 30)) throw new RuntimeException("503 Service Unavailable");
        return "SUCCESS(" + id + ")";
    }
}

class CircuitBreaker {
    String state = "CLOSED"; int failures = 0; long openedAt = 0;
    static final int THRESHOLD = 3; static final long WAIT = 30;
    boolean allow(long now) {
        if (state.equals("OPEN") && now - openedAt >= WAIT) state = "HALF_OPEN";
        return !state.equals("OPEN");
    }
    void success() { state = "CLOSED"; failures = 0; }
    void failure(long now) { if (state.equals("HALF_OPEN") || ++failures >= THRESHOLD) { state = "OPEN"; openedAt = now; failures = 0; } }
}

static String withRetry(FlakyApi api, CircuitBreaker cb, String id, long now) {
    long delay = 500;
    for (int attempt = 1; attempt <= 3; attempt++) {
        if (!cb.allow(now)) return "fallback: PENDING (circuit OPEN, call hi nahi gayi)";
        try {
            String r = api.call(id);
            cb.success();
            return r + " on attempt " + attempt;
        } catch (RuntimeException e) {
            cb.failure(now);
            System.out.println("   attempt " + attempt + " failed: " + e.getMessage() + (attempt < 3 ? ", wait " + delay + "ms" : "") + "  [cb=" + cb.state + "]");
            delay *= 2;                                        // exponential backoff
        }
    }
    return "fallback: PENDING (retries khatam)";
}

FlakyApi api = new FlakyApi();
CircuitBreaker cb = new CircuitBreaker();
long[] times = {0, 1, 2, 3, 4, 5, 40};
for (int i = 0; i < times.length; i++)
    System.out.println("t=" + times[i] + "s TR" + i + " -> " + withRetry(api, cb, "TR" + i, times[i]));
System.out.println("API ko total calls gayi: " + api.calls);`,
        rt: "Retry with exponential backoff + circuit breaker + fallback",
        pts: [
          "**Retry sirf idempotent calls pe** (GET, ya idempotency key wala POST). Payment create pe andha retry = double payment.",
          "**Jitter** (random delay) taaki sab clients ek saath retry na karein (thundering herd).",
          "Order: Retry ke andar CircuitBreaker ya bahar? Resilience4j default: `Retry(CircuitBreaker(call))`. Interview mein bolo ki open circuit pe retry bekaar hai.",
        ],
        say: "\"Har external call pe timeout, transient errors pe exponential backoff + jitter wala retry (sirf idempotent), Resilience4j circuit breaker aur fallback (cache / PENDING + reconciliation).\"" }),
      R({ q: "RestTemplate vs WebClient: kab kya? Aapne dono kyun use kiye?", star: true,
        table: [
          ["", "RestTemplate", "WebClient", "RestClient (Spring 6.1+)"],
          ["Style", "Blocking, synchronous", "Non-blocking, reactive (Mono/Flux)", "Blocking, fluent API"],
          ["Thread", "Ek request = ek thread wait", "Kam threads mein bahut calls", "Ek thread wait"],
          ["Status", "Maintenance mode (naye features nahi)", "Active", "Naya recommended sync client"],
          ["Kab", "Purana code, simple sync calls", "Parallel calls, streaming, high concurrency", "Naye sync code mein"],
        ],
        code: j`@Bean
WebClient cashfreeWebClient(WebClient.Builder builder) {
    HttpClient http = HttpClient.create()
            .option(ChannelOption.CONNECT_TIMEOUT_MILLIS, 3000)
            .responseTimeout(Duration.ofSeconds(5));                  // timeout ZAROORI
    return builder.baseUrl("https://payout-api.cashfree.com")
            .clientConnector(new ReactorClientHttpConnector(http))
            .defaultHeader("Content-Type", "application/json")
            .build();
}

public TransferStatus status(String transferId) {
    return webClient.get().uri("/payout/transfers/{id}", transferId)
            .headers(h -> h.setBearerAuth(tokenProvider.token()))
            .retrieve()
            .onStatus(HttpStatusCode::is4xxClientError, r -> r.bodyToMono(String.class).map(ClientApiException::new))
            .onStatus(HttpStatusCode::is5xxServerError, r -> Mono.error(new TransientApiException()))
            .bodyToMono(TransferStatus.class)
            .block();                                                 // MVC app mein sync chahiye to
}

// Parallel calls: WebClient ka asli fayda
Mono<Profile> p = client.get().uri("/profile/{id}", id).retrieve().bodyToMono(Profile.class);
Mono<List<Order>> o = client.get().uri("/orders?user={id}", id).retrieve().bodyToFlux(Order.class).collectList();
Dashboard d = Mono.zip(p, o, Dashboard::new).block();              // dono ek saath`,
        ct: "WebClient with timeouts + error mapping",
        bad: ["RestTemplate `new RestTemplate()` bina timeout ke: default infinite timeout, ek slow API saare threads atka degi.", "Reactive (WebFlux) app mein `.block()`: event loop block."],
        say: "\"RestTemplate blocking aur maintenance mode mein; WebClient non-blocking, parallel calls aur timeouts ke liye; naye sync code mein RestClient; har client pe connect + read timeout.\"" }),
      R({ q: "Global exception handling: @ControllerAdvice kaise design kiya?", star: true,
        a: "Har controller mein try-catch ki jagah ek jagah se **consistent error response**. Custom exceptions (business meaning) → HTTP status mapping. Spring 6 mein standard format **ProblemDetail (RFC 7807)**.",
        code: j`@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    public ProblemDetail notFound(ResourceNotFoundException ex) {
        return problem(HttpStatus.NOT_FOUND, "NOT_FOUND", ex.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)                  // @Valid fail
    public ProblemDetail validation(MethodArgumentNotValidException ex) {
        ProblemDetail pd = problem(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Invalid request");
        pd.setProperty("errors", ex.getBindingResult().getFieldErrors().stream()
                .collect(Collectors.toMap(FieldError::getField, f -> String.valueOf(f.getDefaultMessage()), (a, b) -> a)));
        return pd;
    }

    @ExceptionHandler(BusinessException.class)                                // e.g. insufficient balance
    public ProblemDetail business(BusinessException ex) { return problem(HttpStatus.UNPROCESSABLE_ENTITY, ex.getCode(), ex.getMessage()); }

    @ExceptionHandler(AccessDeniedException.class)                            // 500 na bane!
    public ProblemDetail denied(AccessDeniedException ex) { return problem(HttpStatus.FORBIDDEN, "FORBIDDEN", "Access denied"); }

    @ExceptionHandler(Exception.class)
    public ProblemDetail unknown(Exception ex) {
        String traceId = MDC.get("traceId");
        log.error("Unhandled error traceId={}", traceId, ex);                  // stack trace sirf log mein
        return problem(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", "Something went wrong. traceId=" + traceId);
    }

    private ProblemDetail problem(HttpStatus s, String code, String msg) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(s, msg);
        pd.setProperty("code", code);
        pd.setProperty("timestamp", Instant.now());
        return pd;
    }
}`,
        ct: "GlobalExceptionHandler (ProblemDetail)",
        pts: [
          "`@ControllerAdvice` (views) vs `@RestControllerAdvice` (= ControllerAdvice + ResponseBody, JSON).",
          "Filter mein aayi exceptions (security, JWT) advice tak nahi pahunchti: unke liye EntryPoint / AccessDeniedHandler (Part 17).",
          "Client ko stack trace / SQL error kabhi nahi; `traceId` do taaki logs mein dhoondh sako.",
        ],
        say: "\"RestControllerAdvice mein custom exceptions ko status + error code pe map kiya, ProblemDetail format, validation errors field-wise, unknown pe traceId ke saath generic 500, stack trace sirf logs mein.\"" }),
      R({ q: "Firebase push / in-app notifications kaise banaye?",
        how: [
          "Mobile app login pe apna **FCM device token** backend ko bhejta hai → `device_tokens(user_id, token, platform, updated_at)` table.",
          "Event aaya (lead assigned, payout success) → notification service **async** (queue / `@Async`) FCM ko bhejti hai: Firebase Admin SDK, service account JSON (Secrets Manager mein).",
          "Ek saath bahut users: `sendEachForMulticast` (500 tokens tak per call) / **topics** (`tenant_acme`).",
          "Response mein invalid / unregistered token aaye to DB se hata do.",
          "**In-app:** notifications table (title, body, read flag) + `GET /notifications` + unread count; push sirf alert, data DB mein.",
        ],
        code: j`Message msg = Message.builder()
        .setToken(deviceToken)
        .setNotification(Notification.builder().setTitle("Payout successful").setBody("₹5,000 credited").build())
        .putData("type", "PAYOUT").putData("payoutId", payoutId)            // app click pe screen khole
        .build();
try {
    FirebaseMessaging.getInstance().send(msg);
} catch (FirebaseMessagingException e) {
    if (e.getMessagingErrorCode() == MessagingErrorCode.UNREGISTERED) deviceTokenRepo.deleteByToken(deviceToken);
}`,
        ct: "FCM send",
        say: "\"Device tokens DB mein, events pe async FCM Admin SDK se push, bulk ke liye multicast / topics, invalid tokens cleanup, aur in-app ke liye notifications table.\"" }),
      R({ q: "\"PostgreSQL query tuning se 30% performance improve\": kya kiya?", star: true,
        a: "Pehle **measure**, phir fix, phir dobara measure. Steps (jo aapne kiye wahi bolo, example ke saath):",
        how: [
          "**Slow queries dhoondhi:** `pg_stat_statements` (sabse zyada total time), slow query log (`log_min_duration_statement`), APM / Actuator metrics se slow endpoints.",
          "**`EXPLAIN (ANALYZE, BUFFERS)`:** Seq Scan bade table pe? Galat join? Rows estimate galat?",
          "**Indexes:** filter / join / sort columns pe, composite index sahi order mein (`(tenant_id, status, created_at)`), partial index (`WHERE active`), `LIKE 'abc%'` ke liye btree, `%abc%` ke liye `pg_trgm` GIN.",
          "**N+1 fix:** `JOIN FETCH` / `@EntityGraph` / batch size; 1 + N queries → 1-2.",
          "**Sirf zaroori columns** (DTO projection), `SELECT *` nahi; bade OFFSET ki jagah keyset.",
          "**API side:** pagination, response caching (Redis) for master data, bulk insert (`saveAll` + `hibernate.jdbc.batch_size`), HikariCP pool size tune.",
          "**Result measure:** p95 latency pehle vs baad (e.g. 800ms → 550ms ≈ 30%).",
        ],
        code: j`EXPLAIN (ANALYZE, BUFFERS)
SELECT id, name, status FROM leads
WHERE tenant_id = 42 AND status = 'OPEN'
ORDER BY created_at DESC LIMIT 20;
-- Pehle: Seq Scan on leads (rows=2,000,000) ... Execution Time: 850 ms

CREATE INDEX CONCURRENTLY idx_leads_tenant_status_created
    ON leads (tenant_id, status, created_at DESC);                    -- production pe lock ke bina
-- Baad: Index Scan using idx_leads_tenant_status_created ... Execution Time: 3 ms`,
        ct: "EXPLAIN ANALYZE + composite index",
        bad: ["Har column pe index: writes slow aur disk zyada. Sirf query pattern ke hisaab se.", "Production pe `CREATE INDEX` bina `CONCURRENTLY`: table lock."],
        say: "\"pg_stat_statements aur EXPLAIN ANALYZE se slow queries pakdi, composite / partial indexes, N+1 fix, projections aur keyset pagination; p95 latency lagbhag 30% kam, metrics se measure.\"" }),
      R({ q: "Projects (Somany Rishtey, Signify Star Program, PGHL) ke baare mein kya bolein?",
        a: [
          "Yeh naam interviewer ko kuch nahi batate, to har project ka **ek line ka business context** taiyaar rakho: \"[Brand] ka channel loyalty / CRM program jisme retailers / electricians / dealers points kamaate the aur rewards / payouts milte the\" (apne asli details).",
          "Phir **aapka hissa**: kaunse modules (registration, KYC, points ledger, redemption, payouts, notifications, reports), kaunsi APIs, kya challenge (bulk upload, month-end load, duplicate claims), aur result (\"10% ahead of schedule\": kaise? reusable modules, clear API contracts, early testing).",
          "**Common sawaal:** \"Points ledger kaise design kiya?\" → append-only ledger table (credit / debit entries), balance = sum ya maintained balance with optimistic locking; double redemption se bachne ke liye unique constraint / idempotency key.",
        ],
        say: "\"[Project] ek channel loyalty program tha; maine X, Y modules ki APIs banayi, challenge Z tha jise maine aise solve kiya, aur reusable modules se delivery time se pehle hui.\"" }),
    ],
  },
];
