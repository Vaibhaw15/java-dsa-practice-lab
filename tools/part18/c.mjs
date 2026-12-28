// Part 18: sections 6-7 (AWS with Spring Boot; IAM, ECR, CI/CD).
import * as D from "./diagrams.mjs";

const j = (s, ...v) => String.raw(s, ...v).replaceAll("$~{", "${");   // $~{ = literal ${ in code
const A = (o) => ({ tag: "AWS", ...o });

export const sections = [
  // ------------------------------------------------------------ s6
  {
    title: "AWS + Spring Boot: SDK, credentials, Secrets Manager, RDS, KMS",
    blocks: [
      { t: "p", x: "Resume mein **AWS (KMS)** likha hai, to interviewer AWS ke baaki basics bhi poochega: **SDK kaise integrate kiya? Credentials kahan se aate hain? DB password kahan rakha? RDS se kaise connect? KMS ka encryption kaise kaam karta hai?** Pehle badi tasveer:" },
      D.awsArch,
      { t: "remember", x: "AWS interview ka mantra: **\"Code mein koi secret nahi, koi access key nahi. App ko IAM role milta hai, role ko sirf zaroori permissions (least privilege), password Secrets Manager mein, keys KMS mein, sab kuch private subnet mein, aur har call CloudTrail mein audit.\"**" },
    ],
    topics: [
      A({ q: "Spring Boot mein AWS SDK kaise integrate karte hain?", star: true,
        a: [
          "Do raaste: **(1) AWS SDK for Java v2** seedha (har service ka client: `KmsClient`, `SecretsManagerClient`, `S3Client`), ya **(2) Spring Cloud AWS 3.x** jo SDK v2 ke upar Spring-style auto-configuration deta hai (Secrets Manager / Parameter Store se properties, S3, SQS listeners).",
          "SDK v2 mein **BOM** se versions manage karo, sirf zaroori service modules lo, aur client ko **singleton `@Bean`** banao (thread-safe hai, har call pe naya client mat banao: connection pool barbaad).",
        ],
        code: j`<dependencyManagement>
  <dependencies>
    <dependency>
      <groupId>software.amazon.awssdk</groupId>
      <artifactId>bom</artifactId>
      <version>$~{aws.sdk.version}</version>          <!-- 2.x latest -->
      <type>pom</type><scope>import</scope>
    </dependency>
  </dependencies>
</dependencyManagement>

<dependencies>
  <dependency><groupId>software.amazon.awssdk</groupId><artifactId>kms</artifactId></dependency>
  <dependency><groupId>software.amazon.awssdk</groupId><artifactId>secretsmanager</artifactId></dependency>
  <dependency><groupId>software.amazon.awssdk</groupId><artifactId>s3</artifactId></dependency>
  <dependency><groupId>software.amazon.awssdk</groupId><artifactId>rds</artifactId></dependency>   <!-- IAM DB auth token -->
</dependencies>`,
        ct: "pom.xml (AWS SDK v2 BOM)",
        codes: [{ t: "AwsConfig: clients as beans", x: j`@Configuration
public class AwsConfig {
    @Value("$~{aws.region:ap-south-1}") private String region;

    @Bean
    public KmsClient kmsClient() {
        return KmsClient.builder()
                .region(Region.of(region))
                .credentialsProvider(DefaultCredentialsProvider.create())   // local: profile, prod: IAM role
                .overrideConfiguration(c -> c
                        .apiCallTimeout(Duration.ofSeconds(5))
                        .retryStrategy(RetryMode.STANDARD))                 // throttling pe retry
                .build();
    }

    @Bean
    public SecretsManagerClient secretsManagerClient() {
        return SecretsManagerClient.builder().region(Region.of(region)).build();   // default provider khud
    }
}` }],
        say: "\"AWS SDK v2 BOM ke saath sirf zaroori modules, clients singleton beans with region, DefaultCredentialsProvider, timeouts aur retry config; Secrets Manager properties ke liye Spring Cloud AWS.\"" }),
      A({ q: "SDK ko credentials kahan se milte hain? Access key kahan rakhi?", star: true,
        a: [
          "**Jawab: kahin nahi.** `DefaultCredentialsProvider` ek **chain** follow karta hai aur jo pehle mile woh use karta hai. Production mein app **IAM role** se temporary credentials leta hai (STS, khud rotate hote hain), isliye code / yml / env mein koi key nahi.",
        ],
        fig: D.credChain,
        pts: [
          "**Local dev:** `aws configure sso` / `aws configure` → `~/.aws/credentials` profile (`AWS_PROFILE=dev`). Ya LocalStack.",
          "**EC2:** instance profile (role attach). **ECS / Fargate:** task role. **EKS:** IRSA / EKS Pod Identity (service account ↔ role). **Lambda:** execution role.",
          "**GitHub Actions:** OIDC se role assume (section 7), long-lived keys nahi.",
          "Agar kabhi access key leak ho jaaye: turant deactivate / delete, CloudTrail se dekho kya use hua, rotate.",
        ],
        say: "\"DefaultCredentialsProvider chain: local pe profile / SSO, production pe IAM role (ECS task role / instance profile / IRSA) se temporary STS credentials; access keys code mein kabhi nahi.\"" }),
      A({ q: "AWS Secrets Manager: DB password Spring Boot mein kaise laaye?", star: true,
        a: [
          "**Secrets Manager** secrets (DB password, API keys like Cashfree client secret, JWT keys) ko **KMS se encrypt** karke rakhta hai, IAM se access control, versioning, aur **automatic rotation** (RDS ke liye built-in). Har access CloudTrail mein.",
          "Spring Boot mein sabse saaf tareeka: **Spring Cloud AWS** ka `spring.config.import`, startup pe secret ki JSON keys properties ban jaati hain.",
        ],
        fig: D.secretsFlow,
        code: j`<!-- pom.xml -->
<dependencyManagement><dependencies>
  <dependency><groupId>io.awspring.cloud</groupId><artifactId>spring-cloud-aws-dependencies</artifactId>
    <version>$~{spring-cloud-aws.version}</version><type>pom</type><scope>import</scope></dependency>
</dependencies></dependencyManagement>
<dependency><groupId>io.awspring.cloud</groupId><artifactId>spring-cloud-aws-starter-secrets-manager</artifactId></dependency>

# application.yml
spring:
  config:
    import: aws-secretsmanager:prod/shop/db?prefix=db.;prod/shop/cashfree?prefix=cashfree.
  datasource:
    url: jdbc:postgresql://$~{db.host}:$~{db.port}/$~{db.dbname}?sslmode=require
    username: $~{db.username}
    password: $~{db.password}

# Secret "prod/shop/db" (RDS ka managed secret aisa dikhta hai):
# { "username": "shop_app", "password": "...", "host": "shop.xxxx.ap-south-1.rds.amazonaws.com",
#   "port": "5432", "dbname": "shop", "engine": "postgres" }`,
        ct: "Spring Cloud AWS: secrets → properties",
        codes: [{ t: "Bina Spring Cloud AWS: SDK se khud padhna (cache ke saath)", x: j`@Service
@RequiredArgsConstructor
public class SecretReader {
    private final SecretsManagerClient client;
    private final ObjectMapper mapper;
    private final Map<String, CachedSecret> cache = new ConcurrentHashMap<>();

    public Map<String, String> get(String secretId) {
        CachedSecret c = cache.get(secretId);
        if (c != null && c.fetchedAt().isAfter(Instant.now().minus(Duration.ofMinutes(10)))) return c.values();
        String json = client.getSecretValue(r -> r.secretId(secretId)).secretString();   // har call pe AWS mat jao
        Map<String, String> values = mapper.readValue(json, new TypeReference<>() {});
        cache.put(secretId, new CachedSecret(values, Instant.now()));
        return values;
    }
}` }],
        pts: [
          "**Rotation ke baad app kaise chalega?** Purane connections chalte rehte hain; naye connection pe purana password fail → secret dobara padho. **AWS Secrets Manager JDBC driver** (`aws-secretsmanager-jdbc`) yeh khud karta hai (auth fail pe secret refresh + retry). Ya RDS managed rotation ka **alternating users** strategy.",
          "**Secrets Manager vs Parameter Store:** Parameter Store (SecureString) sasta / free tier, simple config; Secrets Manager mein rotation, cross-account, bade secrets. DB / API credentials → Secrets Manager.",
          "Har call ka paisa lagta hai → **cache** karo (AWS ka `aws-secretsmanager-caching-java` bhi hai).",
        ],
        say: "\"Credentials Secrets Manager mein KMS-encrypted; Spring Cloud AWS spring.config.import se startup pe properties, IAM role se access, rotation ke liye Secrets Manager JDBC driver / refresh, aur client-side caching.\"" }),
      A({ q: "RDS (PostgreSQL) se Spring Boot kaise connect kiya? Security kaise?", star: true,
        a: "Connection normal JDBC hi hai (`jdbc:postgresql://<rds-endpoint>:5432/db`). Asli sawaal **security aur reliability** ka hai:",
        pts: [
          "**Network:** RDS **private subnet** mein, *publicly accessible = No*. **Security group** inbound 5432 sirf app ke security group se (IP se nahi). Developer access: bastion / SSM Session Manager port-forward.",
          "**Credentials:** Secrets Manager (upar), ya **IAM database authentication**: password ki jagah 15 minute ka token (role ko `rds-db:connect` permission).",
          "**Encryption:** at rest KMS (create ke time on), in transit **SSL** (`sslmode=require` / `verify-full` with RDS CA bundle).",
          "**Availability:** **Multi-AZ** (standby doosre AZ mein, automatic failover, same endpoint), automated backups + point-in-time recovery, snapshots.",
          "**Scale:** **read replicas** (reports / read-heavy APIs ke liye alag datasource), **RDS Proxy** (connection pooling, Lambda / bahut pods ke liye, failover fast).",
          "**HikariCP tune:** `maximum-pool-size` (pods × pool ≤ RDS max_connections), `connection-timeout`, `max-lifetime` < RDS / proxy idle timeout.",
          "**Migrations:** Flyway / Liquibase, `ddl-auto=validate` (production mein `update` kabhi nahi).",
        ],
        code: j`spring:
  datasource:
    url: jdbc:postgresql://$~{db.host}:5432/shop?sslmode=require
    hikari:
      maximum-pool-size: 10          # 10 pods x 10 = 100 < max_connections
      minimum-idle: 2
      connection-timeout: 3000
      max-lifetime: 1500000          # 25 min
  jpa:
    hibernate.ddl-auto: validate
    open-in-view: false
  flyway:
    enabled: true`,
        ct: "application.yml (RDS + Hikari)",
        codes: [{ t: "IAM DB authentication (password ki jagah token)", x: j`// role ko permission: "rds-db:connect" on arn:aws:rds-db:ap-south-1:123456789012:dbuser:db-ABCDEFG/shop_app
String token = RdsUtilities.builder().region(Region.AP_SOUTH_1).build()
        .generateAuthenticationToken(b -> b
                .hostname(host).port(5432).username("shop_app")
                .credentialsProvider(DefaultCredentialsProvider.create()));
// token ko password ki tarah use karo (15 min valid, SSL zaroori); Hikari ke liye custom DataSource
// jo har naye connection pe naya token de` }],
        say: "\"RDS private subnet mein, SG sirf app SG se, SSL, KMS encryption, credentials Secrets Manager / IAM auth; Multi-AZ failover, read replicas, RDS Proxy; Hikari pool size max_connections ke hisaab se; Flyway migrations.\"" }),
      A({ q: "AWS KMS: keys kaise kaam karti hain? Envelope encryption kya hai?", star: true,
        a: [
          "**KMS key (pehle CMK kehte the):** KMS ke andar rehne wali master key. Types: **symmetric** (AES-256: Encrypt / Decrypt / GenerateDataKey), **asymmetric** (RSA / ECC: Sign / Verify, ya encrypt), HMAC keys. **AWS managed** (`aws/rds`, automatic) vs **customer managed** (aap banate ho: key policy, rotation, aliases).",
          "KMS `Encrypt` direct sirf **4 KB** tak deta hai aur har call network + paisa. Isliye **envelope encryption**: KMS se ek **data key** maango (`GenerateDataKey`) → plaintext data key se data **locally** AES-GCM encrypt → plaintext key memory se hatao → DB mein **ciphertext + encrypted data key** rakho. Decrypt pe sirf chhoti encrypted key KMS ko bhejo.",
        ],
        fig: D.envelope,
        code: j`@Service
@RequiredArgsConstructor
public class FieldEncryptor {
    private final KmsClient kms;
    private static final String KEY_ID = "alias/shop-pii";
    private final SecureRandom random = new SecureRandom();

    public EncryptedValue encrypt(String plain, String tenantId) throws GeneralSecurityException {
        GenerateDataKeyResponse dk = kms.generateDataKey(r -> r.keyId(KEY_ID).keySpec(DataKeySpec.AES_256)
                .encryptionContext(Map.of("tenantId", tenantId)));            // context bhi decrypt pe chahiye
        byte[] key = dk.plaintext().asByteArray();
        try {
            byte[] iv = new byte[12];
            random.nextBytes(iv);
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(key, "AES"), new GCMParameterSpec(128, iv));
            byte[] ct = c.doFinal(plain.getBytes(StandardCharsets.UTF_8));
            return new EncryptedValue(ct, iv, dk.ciphertextBlob().asByteArray());
        } finally {
            Arrays.fill(key, (byte) 0);                                         // plaintext key hatao
        }
    }

    public String decrypt(EncryptedValue v, String tenantId) throws GeneralSecurityException {
        byte[] key = kms.decrypt(r -> r.ciphertextBlob(SdkBytes.fromByteArray(v.encryptedKey()))
                .encryptionContext(Map.of("tenantId", tenantId))).plaintext().asByteArray();
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.DECRYPT_MODE, new SecretKeySpec(key, "AES"), new GCMParameterSpec(128, v.iv()));
        return new String(c.doFinal(v.ciphertext()), StandardCharsets.UTF_8);
    }
}`,
        ct: "Envelope encryption with KMS (SDK v2)",
        run: j`import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.security.SecureRandom;
import java.nio.charset.StandardCharsets;

class Aes {                                               // AES-256-GCM, iv blob ke aage
    static final SecureRandom RND = new SecureRandom();
    static byte[] encrypt(byte[] key, byte[] plain, byte[] aad) throws Exception {
        byte[] iv = new byte[12];
        RND.nextBytes(iv);
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(key, "AES"), new GCMParameterSpec(128, iv));
        if (aad != null) c.updateAAD(aad);
        byte[] ct = c.doFinal(plain);
        byte[] out = new byte[12 + ct.length];
        System.arraycopy(iv, 0, out, 0, 12);
        System.arraycopy(ct, 0, out, 12, ct.length);
        return out;
    }
    static byte[] decrypt(byte[] key, byte[] blob, byte[] aad) throws Exception {
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.DECRYPT_MODE, new SecretKeySpec(key, "AES"), new GCMParameterSpec(128, blob, 0, 12));
        if (aad != null) c.updateAAD(aad);
        return c.doFinal(blob, 12, blob.length - 12);
    }
}

record DataKey(byte[] plaintext, byte[] ciphertextBlob) {}

class FakeKms {                                           // master key KMS se kabhi bahar nahi aati
    private final byte[] masterKey = new byte[32];
    int calls = 0;
    FakeKms() { Aes.RND.nextBytes(masterKey); }
    DataKey generateDataKey(String encryptionContext) throws Exception {
        calls++;
        byte[] dk = new byte[32];
        Aes.RND.nextBytes(dk);
        return new DataKey(dk, Aes.encrypt(masterKey, dk, encryptionContext.getBytes(StandardCharsets.UTF_8)));
    }
    byte[] decrypt(byte[] blob, String encryptionContext) throws Exception {
        calls++;
        return Aes.decrypt(masterKey, blob, encryptionContext.getBytes(StandardCharsets.UTF_8));
    }
}

record EncryptedRecord(byte[] ciphertext, byte[] encryptedDataKey) {}

FakeKms kms = new FakeKms();
String secret = "PAN=ABCDE1234F, account=001122334455";

DataKey dk = kms.generateDataKey("tenantId=acme");                            // 1. KMS se data key
byte[] ct = Aes.encrypt(dk.plaintext(), secret.getBytes(StandardCharsets.UTF_8), null);   // 2. local encrypt
EncryptedRecord row = new EncryptedRecord(ct, dk.ciphertextBlob());           // 3. DB mein dono
Arrays.fill(dk.plaintext(), (byte) 0);                                       // 4. plaintext key hatao
System.out.println("DB row: ciphertext " + row.ciphertext().length + " bytes + encrypted data key " + row.encryptedDataKey().length + " bytes");
System.out.println("ciphertext mein PAN dikhta hai? " + new String(row.ciphertext(), StandardCharsets.ISO_8859_1).contains("ABCDE"));

byte[] key = kms.decrypt(row.encryptedDataKey(), "tenantId=acme");           // decrypt: pehle key
System.out.println("decrypt (acme)   -> " + new String(Aes.decrypt(key, row.ciphertext(), null), StandardCharsets.UTF_8));
try {
    kms.decrypt(row.encryptedDataKey(), "tenantId=globex");                  // galat encryption context
} catch (Exception e) {
    System.out.println("decrypt (globex) -> FAIL: " + e.getClass().getSimpleName() + " (encryption context match nahi)");
}
System.out.println("KMS calls = " + kms.calls + " (data chahe 1 KB ho ya 1 GB)");`,
        rt: "Envelope encryption (AES-GCM) + encryption context: KMS ka chhota model",
        pts: [
          "**Key policy:** har KMS key ki apni resource policy; IAM policy ke saath dono allow karein tabhi access. Admin (key manage) aur user (encrypt / decrypt) alag.",
          "**Key rotation:** customer managed symmetric keys pe automatic rotation (yearly / configurable); purana data phir bhi decrypt hota hai (purane key versions KMS rakhta hai).",
          "**Encryption context:** extra authenticated data (`tenantId`); galat context = decrypt fail, aur CloudTrail mein dikhta hai kis tenant ke liye decrypt hua.",
          "**Delete key = data hamesha ke liye gaya**, isliye KMS 7-30 din ka waiting period deta hai; pehle *disable* karo.",
          "**Data key caching** (AWS Encryption SDK) se KMS calls aur throttling kam.",
        ],
        say: "\"KMS key kabhi bahar nahi aati; bade data ke liye envelope encryption: GenerateDataKey, local AES-GCM, ciphertext + encrypted data key store, tenant encryption context; key policy + IAM, rotation, CloudTrail audit; JWT ke liye asymmetric key se Sign.\"" }),
      A({ q: "Cross-questions: AWS services rapid-fire",
        table: [
          ["Sawaal", "Jawab"],
          ["S3 pe file upload securely?", "Pre-signed URL (client seedha S3 pe, time-limited); bucket private, SSE-KMS encryption"],
          ["SQS vs SNS vs Kafka?", "SQS queue (ek consumer group, pull); SNS pub/sub fan-out (push); Kafka / MSK log, replay, high throughput"],
          ["Logs / monitoring?", "CloudWatch Logs + metrics + alarms; X-Ray / OpenTelemetry tracing; CloudTrail API audit"],
          ["Config kahan?", "Non-secret: Parameter Store / env; secret: Secrets Manager"],
          ["ElastiCache Redis HA?", "Replication group, Multi-AZ automatic failover, cluster mode for sharding, in-transit + at-rest encryption, AUTH"],
          ["Region / AZ?", "Region = geographic area (ap-south-1 Mumbai); AZ = alag data center; Multi-AZ = HA"],
          ["VPC basics?", "Public subnet (ALB, NAT), private subnet (app, DB); security groups (stateful, instance level), NACL (stateless, subnet level)"],
          ["Cost kaise kam?", "Right-sizing, Fargate Spot / Savings Plans, S3 lifecycle, logs retention, NAT traffic kam (VPC endpoints)"],
        ] }),
    ],
  },

  // ------------------------------------------------------------ s7
  {
    title: "IAM policies, ECR, Docker aur CI/CD (GitHub Actions → ECR → ECS)",
    blocks: [
      { t: "p", x: "Yeh hissa interview mein \"deployment kaise hota tha?\" aur \"permissions kaise di?\" ke jawab ke liye hai. Resume mein **CI/CD (GitHub Actions)** likha hai, to poora pipeline bolna aana chahiye." },
      D.iamRole,
    ],
    topics: [
      A({ q: "IAM basics: user, group, role, policy. Role kyun, user kyun nahi?", star: true,
        table: [
          ["Cheez", "Kya hai", "Kab"],
          ["IAM User", "Insaan / app ki permanent identity (password, access keys)", "Sirf insaano ke liye (aur woh bhi SSO / Identity Center behtar)"],
          ["Group", "Users ka group, policy group pe lagao", "Developers, Admins"],
          ["Role", "Koi bhi (service, app, doosra account, GitHub) temporarily 'pehen' sakta hai; temporary credentials", "Apps (EC2 / ECS / Lambda), CI/CD, cross-account"],
          ["Policy", "JSON document: Effect, Action, Resource, Condition", "User / group / role pe attach (identity policy) ya resource pe (bucket / key policy)"],
        ],
        pts: [
          "**Evaluation:** default **implicit deny** → koi Allow mile to allow → par kahin bhi **explicit Deny** ho to deny (Deny hamesha jeet-ta hai). Org SCPs aur permission boundaries upar se limit lagate hain.",
          "**Role ke do hisse:** **trust policy** (kaun assume kar sakta hai: `ecs-tasks.amazonaws.com`, GitHub OIDC, doosra account) + **permission policy** (kya kar sakta hai).",
          "**Least privilege:** `\"Action\": \"*\"` / `\"Resource\": \"*\"` nahi; specific actions + specific ARNs + conditions. IAM Access Analyzer se unused permissions hatao.",
        ],
        say: "\"Apps ke liye roles kyunki temporary auto-rotating credentials; role = trust policy (kaun) + permission policy (kya); default deny, explicit deny jeet-ta hai; least privilege specific actions aur ARNs ke saath.\"" }),
      A({ q: "Spring Boot app (ECS task role) ki IAM policy likho: KMS + Secrets Manager + S3", star: true,
        a: "Interview mein whiteboard pe policy likhwa sakte hain. Structure yaad rakho: **Version, Statement[ Sid, Effect, Action, Resource, Condition ]**.",
        code: j`{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ReadAppSecrets",
      "Effect": "Allow",
      "Action": "secretsmanager:GetSecretValue",
      "Resource": "arn:aws:secretsmanager:ap-south-1:123456789012:secret:prod/shop/*"
    },
    {
      "Sid": "UsePiiKey",
      "Effect": "Allow",
      "Action": ["kms:GenerateDataKey", "kms:Decrypt"],
      "Resource": "arn:aws:kms:ap-south-1:123456789012:key/1111aaaa-22bb-33cc-44dd-555555eeeeee"
    },
    {
      "Sid": "SignJwt",
      "Effect": "Allow",
      "Action": ["kms:Sign", "kms:GetPublicKey"],
      "Resource": "arn:aws:kms:ap-south-1:123456789012:key/9999ffff-8888-7777-6666-555544443333"
    },
    {
      "Sid": "AppBucketObjects",
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject"],
      "Resource": "arn:aws:s3:::shop-prod-documents/*"
    }
  ]
}`,
        ct: "Permission policy: shop-api-task-role",
        codes: [
          { t: "Trust policy: sirf ECS tasks yeh role le sakte hain", x: j`{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Service": "ecs-tasks.amazonaws.com" },
    "Action": "sts:AssumeRole",
    "Condition": { "StringEquals": { "aws:SourceAccount": "123456789012" } }
  }]
}` },
          { t: "KMS key policy (key ke upar): role ko use karne do, admin alag", x: j`{
  "Version": "2012-10-17",
  "Statement": [
    { "Sid": "AccountRoot", "Effect": "Allow",
      "Principal": { "AWS": "arn:aws:iam::123456789012:root" }, "Action": "kms:*", "Resource": "*" },
    { "Sid": "AppUsesKey", "Effect": "Allow",
      "Principal": { "AWS": "arn:aws:iam::123456789012:role/shop-api-task-role" },
      "Action": ["kms:GenerateDataKey", "kms:Decrypt"], "Resource": "*",
      "Condition": { "StringLike": { "kms:EncryptionContext:tenantId": "*" } } }
  ]
}` },
        ],
        pts: [
          "**ECS mein do roles hote hain** (yeh pakka poochte hain): **Task execution role** = ECS agent ke liye (ECR se image pull, CloudWatch logs, task definition ke `secrets` inject karna) → `AmazonECSTaskExecutionRolePolicy` + secret read. **Task role** = aapke **app code** ke liye (KMS, S3, Secrets Manager SDK calls).",
          "Key policy mein `Resource: \"*\"` ka matlab \"yahi key\" hota hai (policy key pe lagi hai).",
        ],
        say: "\"Task role pe least-privilege policy: specific secret ARN pe GetSecretValue, specific KMS key pe GenerateDataKey/Decrypt aur Sign, specific bucket path pe Get/Put; trust policy sirf ecs-tasks; execution role alag jo image pull aur logs ke liye.\"" }),
      A({ q: "Amazon ECR kya hai? Image kaise push ki? Permissions?", star: true,
        a: [
          "**ECR (Elastic Container Registry):** AWS ka private Docker registry. ECS / EKS wahan se image pull karte hain. Features: IAM se access, **image scanning** (vulnerabilities), **lifecycle policy** (purani images auto delete), **immutable tags**, KMS encryption, cross-region replication.",
        ],
        code: j`# Dockerfile (multi-stage: chhoti, secure image)
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app
COPY . .
RUN ./mvnw -q -DskipTests package

FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd -r -u 1001 appuser
COPY --from=build /app/target/*.jar app.jar
# root user se mat chalao
USER appuser
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]

# Manual push (CI yahi karta hai)
aws ecr create-repository --repository-name shop-api --image-scanning-configuration scanOnPush=true \
    --image-tag-mutability IMMUTABLE
aws ecr get-login-password --region ap-south-1 | \
    docker login --username AWS --password-stdin 123456789012.dkr.ecr.ap-south-1.amazonaws.com
docker build -t shop-api .
docker tag shop-api 123456789012.dkr.ecr.ap-south-1.amazonaws.com/shop-api:1a2b3c4      # git sha tag
docker push 123456789012.dkr.ecr.ap-south-1.amazonaws.com/shop-api:1a2b3c4`,
        ct: "Dockerfile + ECR push",
        codes: [
          { t: "IAM policy: CI ko ECR pe push karne do (sirf ek repo)", x: j`{
  "Version": "2012-10-17",
  "Statement": [
    { "Sid": "EcrLogin", "Effect": "Allow", "Action": "ecr:GetAuthorizationToken", "Resource": "*" },
    { "Sid": "PushShopApi", "Effect": "Allow",
      "Action": [
        "ecr:BatchCheckLayerAvailability", "ecr:InitiateLayerUpload", "ecr:UploadLayerPart",
        "ecr:CompleteLayerUpload", "ecr:PutImage", "ecr:BatchGetImage", "ecr:GetDownloadUrlForLayer"
      ],
      "Resource": "arn:aws:ecr:ap-south-1:123456789012:repository/shop-api" }
  ]
}` },
          { t: "ECR lifecycle policy: sirf last 20 images rakho", x: j`{
  "rules": [{
    "rulePriority": 1,
    "description": "keep last 20 images",
    "selection": { "tagStatus": "any", "countType": "imageCountMoreThan", "countNumber": 20 },
    "action": { "type": "expire" }
  }]
}` },
        ],
        pts: [
          "`GetAuthorizationToken` ka Resource hamesha `*` (yeh account-level hai), baaki actions specific repo pe.",
          "Pull ke liye (ECS execution role): `BatchGetImage`, `GetDownloadUrlForLayer`, `BatchCheckLayerAvailability` + `GetAuthorizationToken`.",
          "Tag `latest` pe deploy mat karo: **git SHA / version tag** + immutable, taaki rollback exact ho.",
        ],
        say: "\"ECR private registry; multi-stage Dockerfile non-root user ke saath, git SHA tag, immutable tags, scan on push, lifecycle policy; CI ke role ko sirf us repo pe push permissions aur GetAuthorizationToken.\"" }),
      A({ q: "CI/CD pipeline: GitHub Actions se ECS tak poora flow (bina access keys)", star: true,
        a: [
          "Flow: **push to main → test → build jar → docker build → ECR push → nayi task definition → ECS service update (rolling / blue-green) → health check**. AWS login **OIDC** se: GitHub ek short-lived token deta hai, AWS us repo + branch ke liye role assume karne deta hai. GitHub secrets mein koi AWS key nahi.",
        ],
        code: j`# .github/workflows/deploy.yml
name: build-and-deploy
on:
  push:
    branches: [main]

permissions:
  id-token: write          # OIDC token ke liye zaroori
  contents: read

env:
  AWS_REGION: ap-south-1
  ECR_REPOSITORY: shop-api
  ECS_CLUSTER: shop-prod
  ECS_SERVICE: shop-api

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-java@v4
        with: { distribution: temurin, java-version: '21', cache: maven }

      - name: Test
        run: ./mvnw -B verify                    # unit + integration tests; fail = deploy nahi

      - name: AWS login (OIDC, no keys)
        uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: arn:aws:iam::123456789012:role/github-deploy-shop-api
          aws-region: $~{{ env.AWS_REGION }}

      - name: ECR login
        id: ecr
        uses: aws-actions/amazon-ecr-login@v2

      - name: Build and push image
        id: image
        env:
          REGISTRY: $~{{ steps.ecr.outputs.registry }}
          TAG: $~{{ github.sha }}
        run: |
          docker build -t $REGISTRY/$ECR_REPOSITORY:$TAG .
          docker push $REGISTRY/$ECR_REPOSITORY:$TAG
          echo "uri=$REGISTRY/$ECR_REPOSITORY:$TAG" >> $GITHUB_OUTPUT

      - name: Render task definition with new image
        id: taskdef
        uses: aws-actions/amazon-ecs-render-task-definition@v1
        with:
          task-definition: deploy/task-definition.json
          container-name: shop-api
          image: $~{{ steps.image.outputs.uri }}

      - name: Deploy to ECS
        uses: aws-actions/amazon-ecs-deploy-task-definition@v2
        with:
          task-definition: $~{{ steps.taskdef.outputs.task-definition }}
          service: $~{{ env.ECS_SERVICE }}
          cluster: $~{{ env.ECS_CLUSTER }}
          wait-for-service-stability: true      # health check pass hone tak ruko`,
        ct: "GitHub Actions: test → ECR → ECS",
        codes: [
          { t: "GitHub OIDC role ki trust policy (sirf is repo ki main branch)", x: j`{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Federated": "arn:aws:iam::123456789012:oidc-provider/token.actions.githubusercontent.com" },
    "Action": "sts:AssumeRoleWithWebIdentity",
    "Condition": {
      "StringEquals": { "token.actions.githubusercontent.com:aud": "sts.amazonaws.com" },
      "StringLike":   { "token.actions.githubusercontent.com:sub": "repo:my-org/shop-api:ref:refs/heads/main" }
    }
  }]
}
// Is role ki permission policy: ECR push (upar wali) + ecs:RegisterTaskDefinition, ecs:UpdateService,
// ecs:DescribeServices + iam:PassRole (sirf task role aur execution role ke ARN pe)` },
          { t: "task-definition.json (secrets ECS khud inject karta hai)", x: j`{
  "family": "shop-api",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "512", "memory": "1024",
  "executionRoleArn": "arn:aws:iam::123456789012:role/shop-api-execution-role",
  "taskRoleArn": "arn:aws:iam::123456789012:role/shop-api-task-role",
  "containerDefinitions": [{
    "name": "shop-api",
    "image": "PLACEHOLDER",
    "portMappings": [{ "containerPort": 8080 }],
    "environment": [{ "name": "SPRING_PROFILES_ACTIVE", "value": "prod" }],
    "secrets": [{ "name": "CASHFREE_CLIENT_SECRET",
                  "valueFrom": "arn:aws:secretsmanager:ap-south-1:123456789012:secret:prod/shop/cashfree" }],
    "healthCheck": { "command": ["CMD-SHELL", "curl -f http://localhost:8080/actuator/health || exit 1"] },
    "logConfiguration": { "logDriver": "awslogs",
      "options": { "awslogs-group": "/ecs/shop-api", "awslogs-region": "ap-south-1", "awslogs-stream-prefix": "app" } }
  }]
}` },
        ],
        pts: [
          "**Zero downtime:** ECS rolling update (`minimumHealthyPercent 100`, `maximumPercent 200`) + ALB health check (`/actuator/health/readiness`) + graceful shutdown (`server.shutdown=graceful`). Ya CodeDeploy blue/green.",
          "**Rollback:** deployment circuit breaker (ECS auto rollback agar naye tasks healthy na hon), ya purani task definition revision pe wapas.",
          "**Environments:** dev → staging → prod; prod pe GitHub **environment protection** (manual approval).",
          "Pipeline mein aur: SonarQube / code coverage, dependency scan (OWASP / Dependabot), ECR image scan, Flyway migration step.",
        ],
        say: "\"Main pe push → GitHub Actions tests → OIDC se AWS role (koi access key nahi) → docker build, git SHA tag ke saath ECR push → task definition render → ECS rolling deploy, health checks aur circuit-breaker rollback ke saath; secrets task definition se Secrets Manager inject.\"" }),
    ],
  },
];
