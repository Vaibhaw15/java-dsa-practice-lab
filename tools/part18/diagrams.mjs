// Part 18 diagrams (inline SVG).
import { svg, text, box, arrow, seq } from "../svg.mjs";

const img = (s, cap) => ({ t: "img", svg: s, cap });

// ------------------------------------------------------------ Tell me about yourself
export const tellMe = img(
  svg(920, 170,
    text(460, 22, "Tell me about yourself: 4 hisse, 90-120 second", "h"),
    box(20, 45, 200, 100, ["1. Present", "abhi kya kar rahe ho", "auth / security, microservices"], { cls: "acc" }),
    arrow([[220, 95], [250, 95]]),
    box(250, 45, 200, 100, ["2. Past", "4 saal Channel Play", "CRM APIs, payments, perf"], { cls: "teal" }),
    arrow([[450, 95], [480, 95]]),
    box(480, 45, 200, 100, ["3. Strength", "kis cheez mein achhe ho", "secure + scalable backend"], { cls: "teal" }),
    arrow([[680, 95], [710, 95]]),
    box(710, 45, 200, 100, ["4. Why this role", "yahan kyun", "match + aage kya seekhna"], { cls: "good" }),
  ),
  "Present → Past → Strength → Why: yahi order, har hissa 20-30 second"
);

// ------------------------------------------------------------ Multi-tenant auth architecture
export const multiTenant = img(
  svg(920, 360,
    box(20, 40, 170, 50, ["Tenant A user", "acme.app.com"], { cls: "acc" }),
    box(20, 110, 170, 50, ["Tenant B user", "globex.app.com"], { cls: "acc" }),
    arrow([[190, 65], [250, 90]]), arrow([[190, 135], [250, 110]]),
    box(250, 60, 170, 80, ["API Gateway", "JWT verify", "tenant resolve"], { cls: "teal" }),
    arrow([[335, 140], [335, 220]], { both: true }),
    box(250, 220, 170, 90, ["Auth Service", "login, RBAC", "JWT (tenant_id, roles)"], { cls: "acc" }),
    box(20, 230, 170, 70, ["AWS KMS", "JWT sign (RSA)", "PII encrypt"], { cls: "good" }),
    arrow([[250, 265], [190, 265]]),
    box(480, 230, 170, 70, ["Redis", "sessions, refresh,", "blacklist, lockout"], { cls: "teal" }),
    arrow([[420, 265], [480, 265]]),
    box(480, 40, 170, 50, ["Master Data Service"]),
    box(480, 110, 170, 50, ["CRM / Order Service"]),
    arrow([[420, 90], [480, 65]]), arrow([[420, 110], [480, 135]]),
    box(710, 50, 190, 120, ["PostgreSQL", "har table mein", "tenant_id column", ["WHERE tenant_id = ?", "m"]]),
    arrow([[650, 65], [710, 95]]), arrow([[650, 135], [710, 135]]),
    box(710, 230, 190, 70, ["Audit log", "login / logout / failed", "(async events)"]),
    arrow([[335, 310], [335, 340], [805, 340], [805, 300]], { dash: true, label: "audit events", lx: 570, ly: 333 }),
  ),
  "Multi-tenant auth: har request mein tenant pehchano, har query mein tenant_id lagao"
);

// ------------------------------------------------------------ Redis keys
const keys = [
  ["refresh:{tokenHash}", "userId, sessionId, family, tenantId", "7 din"],
  ["user:sessions:{userId}", "SET of sessionIds (multi-device)", "7 din"],
  ["session:{sessionId}", "HASH: device, ip, loginAt, lastSeen", "7 din"],
  ["blacklist:{jti}", "1  (logout ho chuka access token)", "bachi expiry"],
  ["login:fail:{tenant}:{email}", "INCR counter (galat attempts)", "15 min"],
  ["lock:{tenant}:{email}", "locked (lockout policy)", "15-30 min"],
];
export const redisKeys = img(
  svg(920, 340,
    text(35, 32, "Key pattern", "h", "start"), text(470, 32, "Value", "h", "start"), text(885, 32, "TTL", "h", "end"),
    keys.map(([k, v, t], i) => {
      const y = 46 + i * 47;
      return `<rect x="20" y="${y}" width="880" height="40" rx="8" class="bx ${i === 3 ? "bad" : i > 3 ? "acc" : "teal"}"/>` +
        text(35, y + 25, k, "m", "start") + text(470, y + 25, v, "s", "start") + text(885, y + 25, t, "t", "end");
    }),
  ),
  "Redis key design: har cheez ka apna prefix aur TTL (TTL = Redis khud saaf karta hai)"
);

// ------------------------------------------------------------ Lockout state machine
export const lockout = img(
  svg(920, 220,
    box(30, 60, 200, 90, ["ACTIVE", "login allowed", "fail counter Redis mein"], { cls: "good" }),
    box(360, 60, 200, 90, ["LOCKED", "login band (423 / 401)", "alert email user ko"], { cls: "bad" }),
    box(690, 60, 200, 90, ["RECOVERY", "OTP / reset link verify", "naya password"], { cls: "acc" }),
    arrow([[230, 90], [360, 90]], { cls: "bad", label: ["5 fail /", "15 min"], ly: 66, lcls: "bd" }),
    arrow([[360, 125], [230, 125]], { cls: "good", label: ["TTL khatam", "auto unlock"], ly: 142, lcls: "gd" }),
    arrow([[560, 105], [690, 105]], { label: ["forgot pwd", "OTP / email"], ly: 82 }),
    arrow([[790, 150], [790, 195], [130, 195], [130, 150]], { cls: "good", label: "reset success → counter clear, saare sessions revoke", lx: 460, ly: 188, lcls: "gd" }),
  ),
  "Account lockout policy: ACTIVE → LOCKED → (time ya recovery) → ACTIVE"
);

// ------------------------------------------------------------ Cashfree payout
export const cashfree = img(
  seq({
    title: "Payout flow: Cashfree integration (idempotent + webhook + reconciliation)",
    actors: [["CRM / Admin"], ["Payout Service", "(hamara)"], ["Cashfree", "Payouts API"], ["DB", "payouts table"]],
    msgs: [
      { from: 0, to: 1, label: "Disburse ₹5000 to retailer" },
      { from: 1, to: 3, label: "save: INITIATED, transferId (unique)" },
      { from: 1, to: 2, label: "POST transfer (transferId = idempotency key)" },
      { from: 2, to: 1, ret: 1, label: "PENDING / RECEIVED" },
      { from: 1, to: 3, label: "status = PENDING" },
      { from: 2, to: 1, label: "webhook: TRANSFER_SUCCESS" },
      { from: 1, to: 1, label: "signature verify (HMAC) + duplicate check" },
      { from: 1, to: 3, label: "status = SUCCESS (sirf aage, peeche nahi)" },
      { note: "Timeout / 5xx → SAME transferId se retry (no duplicate)", from: 1, to: 2, cls: "bad" },
      { note: "Reconciliation job (har 15 min): PENDING > 30 min → status API → DB update + report", from: 1, to: 3 },
    ],
  }),
  "Payment integration ke 4 pillar: idempotency, webhook signature, status state machine, reconciliation"
);

// ------------------------------------------------------------ Circuit breaker
export const circuit = img(
  svg(920, 220,
    box(30, 60, 220, 90, ["CLOSED", "calls jaati hain", "failures count hote hain"], { cls: "good" }),
    box(350, 60, 220, 90, ["OPEN", "call jaati hi nahi", "turant fallback"], { cls: "bad" }),
    box(670, 60, 220, 90, ["HALF_OPEN", "kuch test calls", "jaane do"], { cls: "acc" }),
    arrow([[250, 90], [350, 90]], { cls: "bad", label: ["failure rate", "> 50%"], ly: 62, lcls: "bd" }),
    arrow([[570, 90], [670, 90]], { label: ["wait", "30 sec"], ly: 62 }),
    arrow([[670, 125], [570, 125]], { cls: "bad", label: ["fail →", "wapas OPEN"], ly: 142, lcls: "bd" }),
    arrow([[780, 150], [780, 195], [140, 195], [140, 150]], { cls: "good", label: "test calls pass → CLOSED", lx: 460, ly: 188, lcls: "gd" }),
  ),
  "Circuit breaker (Resilience4j): bimaar service ko baar-baar call karke aur bimaar mat karo"
);

// ------------------------------------------------------------ AWS architecture
export const awsArch = img(
  svg(920, 470,
    box(20, 30, 150, 56, ["GitHub", "push to main"], { cls: "acc" }),
    arrow([[170, 58], [210, 58]]),
    box(210, 30, 180, 56, ["GitHub Actions", "test → build → docker"]),
    arrow([[390, 58], [430, 58]], { label: "push" }),
    box(430, 30, 160, 56, ["Amazon ECR", "docker image"], { cls: "teal" }),
    box(20, 110, 170, 50, ["IAM role (OIDC)", "access keys nahi"], { cls: "good" }),
    arrow([[260, 86], [150, 110]], { dash: true }),
    box(740, 30, 160, 56, ["Users / Mobile"], { cls: "acc" }),
    `<rect x="20" y="190" width="880" height="262" rx="14" class="bx dash"/>`,
    text(40, 212, "VPC (private network)", "t", "start"),
    arrow([[360, 86], [360, 175], [470, 175], [470, 230]], { dash: true, label: "deploy (new task definition)", lx: 380, ly: 168, anchor: "start" }),
    arrow([[540, 86], [540, 230]], { label: "image pull", lx: 550, ly: 140, anchor: "start" }),
    box(720, 240, 160, 56, ["ALB", "HTTPS :443"]),
    arrow([[800, 86], [800, 240]]),
    box(450, 230, 220, 80, ["ECS Fargate / EKS", "Spring Boot containers", "task role (IAM)"], { cls: "good" }),
    arrow([[720, 268], [670, 268]]),
    box(40, 360, 190, 70, ["RDS PostgreSQL", "private subnet", "Multi-AZ"], { cls: "teal" }),
    box(260, 360, 170, 70, ["ElastiCache Redis", "tokens, cache"], { cls: "teal" }),
    box(460, 360, 190, 70, ["Secrets Manager", "DB password", "rotation"], { cls: "acc" }),
    box(680, 360, 190, 70, ["AWS KMS", "encrypt / sign keys"], { cls: "acc" }),
    arrow([[470, 310], [135, 360]]), arrow([[500, 310], [345, 360]]),
    arrow([[555, 310], [555, 360]]), arrow([[640, 310], [775, 360]]),
    arrow([[650, 395], [680, 395]], { dash: true }),
  ),
  "Typical setup: GitHub Actions → ECR → ECS; app RDS, Redis, Secrets Manager aur KMS ko IAM role se use karta hai"
);

// ------------------------------------------------------------ Envelope encryption
export const envelope = img(
  svg(920, 320,
    box(20, 40, 150, 60, ["App", "data encrypt karna hai"], { cls: "acc" }),
    arrow([[170, 70], [240, 70]]),
    box(240, 40, 190, 60, ["KMS", "GenerateDataKey (AES-256)"], { cls: "teal" }),
    arrow([[430, 60], [500, 42]]), arrow([[430, 80], [500, 102]]),
    box(500, 20, 190, 44, ["plaintext data key"], { cls: "good" }),
    box(500, 80, 190, 44, ["encrypted data key"], { cls: "acc" }),
    arrow([[690, 42], [740, 50]]),
    box(740, 20, 160, 60, ["AES-GCM encrypt", "data (local, fast)"]),
    box(560, 170, 340, 64, ["DB mein save", "ciphertext + encrypted data key + iv"], { cls: "good" }),
    arrow([[820, 80], [820, 170]]), arrow([[595, 124], [595, 170]]),
    box(20, 165, 420, 74, ["Decrypt ka raasta", "1. encrypted data key → KMS Decrypt → plaintext key", "2. us key se local AES-GCM decrypt"]),
    text(460, 278, "KMS direct Encrypt sirf 4 KB tak; bade data ke liye envelope. Master key (KMS key) KMS se kabhi bahar nahi aati."),
    text(460, 300, "Fayda: har record ki alag data key, KMS calls kam, har Decrypt CloudTrail mein audit."),
  ),
  "Envelope encryption: KMS sirf chhoti data key ko lock karta hai, data app khud encrypt karta hai"
);

// ------------------------------------------------------------ Credentials chain
const chain = [
  ["1. System props", "aws.accessKeyId", ""],
  ["2. Env vars", "AWS_ACCESS_KEY_ID", ""],
  ["3. Web identity", "EKS IRSA / OIDC", "good"],
  ["4. Profile", "~/.aws/credentials", "acc"],
  ["5. Container", "ECS task role", "good"],
  ["6. Instance", "EC2 instance role", "good"],
];
export const credChain = img(
  svg(920, 200,
    text(460, 30, "DefaultCredentialsProvider: is order mein dhundta hai, jo pehle mile wahi", "h"),
    chain.map(([a, b, c], i) => box(20 + i * 149, 60, 135, 80, [a, b], { cls: c })),
    [0, 1, 2, 3, 4].map((i) => arrow([[155 + i * 149, 100], [169 + i * 149, 100]])),
    text(460, 175, "Local dev: aws configure / SSO (4).  Production: IAM role (3 / 5 / 6).  Access key code ya git mein KABHI nahi."),
  ),
  "SDK credentials kahan se laata hai: code mein key likhne ki zaroorat hi nahi"
);

// ------------------------------------------------------------ IAM role
export const iamRole = img(
  svg(920, 300,
    box(20, 50, 270, 200, ["Trust policy", "KAUN yeh role le sakta hai", ['"Principal": {', "m"], ['  "Service": "ecs-tasks', "m"], ['    .amazonaws.com" },', "m"], ['"Action": "sts:AssumeRole"', "m"]], { cls: "acc" }),
    arrow([[290, 150], [345, 150]]),
    box(345, 100, 230, 100, ["IAM Role", "shop-api-task-role", "temporary credentials (STS)"], { cls: "teal" }),
    arrow([[575, 150], [630, 150]]),
    box(630, 50, 270, 200, ["Permission policy", "KYA kar sakta hai", ['"Action": [', "m"], ['  "kms:Decrypt",', "m"], ['  "secretsmanager:', "m"], ['    GetSecretValue" ],', "m"], ['"Resource": "arn:aws:..."', "m"]], { cls: "good" }),
    text(460, 282, "Policy = Effect + Action + Resource (+ Condition).  Default sab DENY; explicit Deny hamesha jeet-ta hai.  Least privilege."),
  ),
  "IAM role ke do hisse: trust policy (kaun) + permission policy (kya)"
);

// ------------------------------------------------------------ Secrets Manager → RDS
export const secretsFlow = img(
  seq({
    title: "Startup: Secrets Manager se DB password, phir RDS connect",
    actors: [["Spring Boot app", "startup"], ["Secrets Manager"], ["AWS KMS"], ["RDS PostgreSQL"]],
    msgs: [
      { from: 0, to: 1, label: "GetSecretValue(prod/shop/db)", sub: "IAM task role ke credentials se" },
      { from: 1, to: 2, label: "Decrypt (secret KMS key se encrypted)" },
      { from: 2, to: 1, ret: 1, label: "plaintext" },
      { from: 1, to: 0, ret: 1, label: "{ username, password, host, port }" },
      { from: 0, to: 0, label: "spring.datasource.* set → HikariCP pool" },
      { from: 0, to: 3, label: "JDBC connect (SSL)" },
      { from: 3, to: 0, ret: 1, label: "connected ✓" },
      { note: "Rotation: Secrets Manager password badalta hai (RDS managed rotation) → naye connections naye secret se", from: 1, to: 3 },
    ],
  }),
  "Password code / yml / git mein nahi: startup pe Secrets Manager se aata hai"
);
