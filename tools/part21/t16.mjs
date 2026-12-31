// Part 21: Interview Q&A. Cards: Testing, DevOps & tools. Q(id): topic.question, as in questions.json.
import * as D from "./diagrams.mjs";
import { L, Q, F, j } from "./lang.mjs";

export const cards = [
  Q("16.1", {
    r: ["Blue-green, canary, rolling", "Switch all at once / a few users first / pod by pod"],
    a: L("**Rolling:** ek-ek karke bulb badlo. **Blue-green:** poora naya set taiyar, ek switch. **Canary:** pehle 5% users pe try, theek raha to sab.", "**Rolling:** change the bulbs one by one. **Blue-green:** a complete new set is ready, one switch. **Canary:** try it with 5% of the users first, then everybody."),
    fig: D.deployPic,
    table: [
      ["Point", "Rolling", "Blue-green", "Canary"],
      ["Extra servers", "Few", "Double", "Few"],
      ["Rollback", "Roll back pod by pod: minutes", "Switch back: seconds", "Send 0% to v2: seconds"],
      ["Users hit by a bug", "More and more", "Everybody", "Only a few"],
      ["Needs", "Kubernetes default", "Two environments", "Traffic split + good metrics"],
    ],
    code: j`strategy:
  type: RollingUpdate
  rollingUpdate: { maxUnavailable: 0, maxSurge: 1 }     # never fewer pods than before
# readinessProbe: /actuator/health/readiness   -> no traffic before the app is ready
# kubectl rollout undo deployment/orders       -> go back`,
    ct: "Rolling update in Kubernetes",
    after: F(["**DB change ho to?** Purana aur naya version **saath** chalte hain: expand → migrate → contract. Column pehle add, bahut baad mein drop.", "**With a DB change?** The old and new version run **together**: expand → migrate → contract. Add the column first, drop the old one much later."],
      ["**Feature flag?** Deploy aur release alag: code live, feature band.", "**Feature flags?** Deploy and release are separate: the code is live, the feature is off."]),
    say: L("'Rolling mein instances dheere-dheere replace hote hain, Kubernetes ka default. Blue-green mein do environments aur instant switch / rollback, cost double. Canary mein chhota traffic naye version pe, metrics dekh ke badhate hain. Risky change ke liye canary. DB changes backward compatible rakhta hoon.'", "'Rolling replaces instances gradually, the Kubernetes default. Blue-green has two environments and an instant switch and rollback, at double cost. Canary sends a little traffic to the new version and increases it by metrics. For risky changes canary. I keep DB changes backward compatible.'") }),

  Q("16.2", {
    r: ["@Mock vs @InjectMocks", "@Mock = the fake; @InjectMocks = the real class that gets the fakes"],
    a: L("`@Mock` = **nakli** dependency. `@InjectMocks` = **asli** class jiska test hai, usmein nakli wale daal diye jaate hain.", "`@Mock` = a **fake** dependency. `@InjectMocks` = the **real** class under test; the fakes are put into it."),
    code: j`@ExtendWith(MockitoExtension.class)                 // no Spring: runs in milliseconds
class OrderServiceTest {
    @Mock OrderRepository repo;                      // fake
    @Mock PaymentClient payment;                     // fake
    @InjectMocks OrderService service;               // real, built with the two fakes

    @Test void paysAndSaves() {
        when(payment.charge(500)).thenReturn("tx-1");
        when(repo.save(any())).thenAnswer(i -> i.getArgument(0));

        Order o = service.place(500);

        assertThat(o.getTxId()).isEqualTo("tx-1");
        verify(repo).save(any(Order.class));
    }
}

@WebMvcTest(OrderController.class)                   // with Spring: a small context
class OrderControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean OrderService service;               // Spring Boot 3.4+; before that @MockBean
}`,
    ct: "All three",
    table: [
      ["Annotation", "From", "What it does"],
      ["@Mock", "Mockito", "Creates a fake object"],
      ["@InjectMocks", "Mockito", "Creates the real object and injects the mocks"],
      ["@Spy", "Mockito", "A real object, some methods can be faked"],
      ["@MockBean / @MockitoBean", "Spring", "Replaces a bean in the application context"],
    ],
    after: F(["**`@MockBean` slow kyun?** Har alag combination pe naya Spring context banta hai.", "**Why is `@MockBean` slow?** Each different combination needs a new Spring context."],
      ["**Mock `null` hai?** `@ExtendWith(MockitoExtension.class)` bhool gaye.", "**The mock is `null`?** `@ExtendWith(MockitoExtension.class)` is missing."]),
    say: L("'@Mock fake dependency banata hai, @InjectMocks class under test ka real object banake usmein mocks inject karta hai, constructor se pehle. @MockBean Spring context ke andar bean ko replace karta hai; Boot 3.4 se @MockitoBean. Service ke unit tests mein sirf Mockito, context ke bina.'", "'@Mock creates a fake dependency; @InjectMocks creates the real object under test and injects the mocks, by constructor first. @MockBean replaces a bean in the Spring context; since Boot 3.4 it is @MockitoBean. For service unit tests I use only Mockito, without a context.'") }),

  Q("16.3", {
    r: ["Deploy on AWS", "EC2 = own server, ECS Fargate = just containers, EKS = Kubernetes; image in ECR"],
    a: L("**EC2** = kiraye ka khaali ghar (sab khud). **ECS Fargate** = hotel (bas container do). **EKS** = Kubernetes: sabse taqatwar, sabse zyada kaam.", "**EC2** = an empty rented house (you do everything). **ECS Fargate** = a hotel (just bring the container). **EKS** = Kubernetes: the most powerful and the most work."),
    table: [
      ["Service", "You manage", "Choose it when"],
      ["EC2", "OS, Java, scaling", "One small app, full control"],
      ["Elastic Beanstalk", "Only the jar", "A quick start"],
      ["ECS + Fargate", "Task definition", "Containers without servers: a good default"],
      ["EKS", "Kubernetes manifests", "Many services, a team that knows Kubernetes"],
      ["Lambda", "A function", "Rare, short jobs (cold start: SnapStart)"],
    ],
    how: [
      L("`mvn verify` → Docker image → push to **ECR**.", "`mvn verify` → Docker image → push to **ECR**."),
      L("ECS task definition: image, CPU / memory, env, **secrets Secrets Manager se**.", "ECS task definition: image, CPU / memory, env, **secrets from Secrets Manager**."),
      L("Service 2+ tasks, alag AZ, **private subnet**; aage **ALB** + HTTPS (ACM).", "A service with 2+ tasks in different AZs in a **private subnet**, behind an **ALB** with HTTPS (ACM)."),
      L("RDS private subnet mein, **IAM task role** (access key code mein nahi).", "RDS in a private subnet, an **IAM task role** (no access keys in the code)."),
      L("Health check `/actuator/health`, logs CloudWatch, auto-scaling CPU pe.", "Health check `/actuator/health`, logs in CloudWatch, auto-scaling on CPU."),
    ],
    after: F(["**Detail?** **Part 18** mein IAM, ECR, ECS aur GitHub Actions poore hain.", "**Details?** **Part 18** covers IAM, ECR, ECS and GitHub Actions."]),
    say: L("'Image ECR mein push, ECS Fargate service pe multiple AZ mein, ALB ke peeche, private subnets, RDS database, secrets Secrets Manager se aur access IAM role se. Deployment GitHub Actions se. EC2 tab jab server control chahiye, EKS jab Kubernetes standard ho.' Jo sach mein use kiya wahi pehle bolo.", "'The image goes to ECR and runs as an ECS Fargate service in several AZs behind an ALB, in private subnets, with RDS, secrets from Secrets Manager and access by IAM roles. Deployment with GitHub Actions. EC2 when I need control of the server, EKS when Kubernetes is the standard.' Start with what you really used.") }),

  Q("16.4", {
    r: ["Mocking vs stubbing", "Stub = give a fixed answer; mock = also verify the call happened"],
    a: L("**Stub:** 'jab poochhe to yeh jawab do' (`when`). **Mock:** 'kya tumhe bulaya gaya tha?' (`verify`). Mockito dono karta hai.", "**Stub:** 'when asked, give this answer' (`when`). **Mock:** 'were you called?' (`verify`). Mockito does both."),
    code: j`when(users.findById(1L)).thenReturn(Optional.of(asha));        // stubbing: the state we need
service.deactivate(1L);
verify(mail).send("asha@x.com", "Account closed");               // mocking: check the behaviour
verify(mail, never()).send(eq("ravi@x.com"), any());

when(api.call()).thenThrow(new TimeoutException()).thenReturn("ok");   // first fails, then works: tests a retry
doThrow(new RuntimeException()).when(mail).send(any(), any());         // void methods

ArgumentCaptor<Order> c = ArgumentCaptor.forClass(Order.class);
verify(repo).save(c.capture());
assertEquals(Status.PAID, c.getValue().getStatus());`,
    ct: "Mockito",
    run: j`interface Mailer { void send(String to); }
class Service { final Mailer m; Service(Mailer m) { this.m = m; } void close(String user) { m.send(user + "@x.com"); } }

class MailerMock implements Mailer {                    // what Mockito builds for you
    final List<String> calls = new ArrayList<>();
    public void send(String to) { calls.add(to); }
}
MailerMock mock = new MailerMock();
new Service(mock).close("asha");
System.out.println(mock.calls.equals(List.of("asha@x.com")) ? "verified: 1 call" : "FAILED " + mock.calls);`,
    rt: "A mock written by hand",
    after: F(["**Kya mock nahi karna?** Value objects, DTO, `List`, jis class ka test hai wahi. Zyada mock = test sirf implementation check karta hai.", "**What should not be mocked?** Value objects, DTOs, a `List`, the class under test. Too many mocks only test the implementation."],
      ["**`any()` aur value saath?** Ek matcher to sab matcher: `eq(\"x\")`.", "**`any()` together with a value?** One matcher means all matchers: `eq(\"x\")`."]),
    say: L("'Stub test ke liye fixed response deta hai, state verify hoti hai. Mock pe interaction verify hota hai, kitni baar aur kis argument se. Mockito mein when-thenReturn stubbing hai aur verify mocking.'", "'A stub gives a fixed response for the test, and I verify state. On a mock I verify the interaction, how often and with which argument. In Mockito when-thenReturn is stubbing and verify is mocking.'") }),

  Q("16.5", {
    r: ["Docker basics", "Image = read-only template, container = running instance; multi-stage Dockerfile"],
    a: L("**Image** = recipe se bana frozen khana, **container** = garam karke parosa hua. Ek image se kai containers. Fayda: 'mere laptop pe chalta hai' khatam.", "An **image** = a frozen meal, a **container** = the served meal. One image, many containers. The benefit: no more 'it works on my laptop'."),
    fig: D.dockerPic,
    code: j`FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q dependency:go-offline                 # cached until pom.xml changes
COPY src ./src
RUN mvn -q package -DskipTests

FROM eclipse-temurin:21-jre                      # small: no Maven, no JDK
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
USER 1000                                        # not root
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]

docker build -t orders:1.0 .
docker run -d -p 8080:8080 -e SPRING_PROFILES_ACTIVE=prod --name orders orders:1.0
docker logs -f orders      docker exec -it orders sh      docker ps`,
    ct: "Multi-stage Dockerfile and commands",
    table: [
      ["Point", "Container", "Virtual machine"],
      ["Contains", "App + libraries", "A full OS"],
      ["Kernel", "Shared with the host", "Its own"],
      ["Start", "Seconds or less", "Minutes"],
      ["Size", "MBs", "GBs"],
    ],
    after: F(["**Container delete hua to data?** Gaya. DB ke liye **volume**.", "**Data after the container is deleted?** Gone. Use a **volume** for a DB."],
      ["**`CMD` vs `ENTRYPOINT`?** ENTRYPOINT = fixed command, CMD = default arguments jo run pe badal sakte hain.", "**`CMD` vs `ENTRYPOINT`?** ENTRYPOINT = the fixed command, CMD = default arguments that can be replaced at run."],
      ["**Do containers ek doosre ko?** Same network mein **naam** se: `jdbc:postgresql://db:5432`, `localhost` se nahi.", "**One container to another?** By **name** in the same network: `jdbc:postgresql://db:5432`, not `localhost`."]),
    say: L("'Image immutable layered template hai, container uska running instance. Multi-stage Dockerfile se JRE wali chhoti image banata hoon, non-root user, config environment variables se. pom.xml pehle copy karta hoon taaki dependency layer cache ho.'", "'An image is an immutable layered template, a container its running instance. I build a small JRE image with a multi-stage Dockerfile, a non-root user and config by environment variables. pom.xml is copied first so the dependency layer is cached.'") }),

  Q("16.6", {
    r: ["CI/CD pipeline", "Build, test, scan, image, staging, approval, production, monitor"],
    a: L("**CI** = har commit pe build + test apne aap. **CD** = wahi image staging, phir production. Ek **conveyor belt**: kharab maal beech mein hi ruk jaata hai.", "**CI** = build + test on every commit. **CD** = the same image goes to staging and then production. A **conveyor belt** where bad parts are stopped early."),
    fig: D.pipelinePic,
    code: j`name: ci
on: { push: { branches: [main] }, pull_request: {} }
permissions: { id-token: write, contents: read }
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with: { distribution: temurin, java-version: 21, cache: maven }
      - run: mvn -B verify                                  # compile, unit + integration tests
      - if: github.ref == 'refs/heads/main'
        uses: aws-actions/configure-aws-credentials@v4      # OIDC: no stored access key
        with: { role-to-assume: "$~{{ vars.AWS_ROLE }}", aws-region: ap-south-1 }
      - if: github.ref == 'refs/heads/main'
        run: ./deploy.sh "$GITHUB_SHA"                      # build image, push to ECR, update ECS`,
    ct: "GitHub Actions",
    after: F(["**Continuous delivery vs deployment?** Delivery = production ke liye ek button; deployment = poora automatic.", "**Continuous delivery vs deployment?** Delivery = one button for production; deployment = fully automatic."],
      ["**Har environment ke liye alag build?** Nahi: **ek hi image**, config alag. Warna test kuch aur hua, live kuch aur.", "**A build for each environment?** No: **the same image**, different config. Otherwise you tested something else than what is live."],
      ["**Pipeline slow hai?** Cache, tests parallel, unit pehle integration baad mein.", "**A slow pipeline?** Caching, parallel tests, unit tests first and integration tests later."]),
    say: L("'PR pe build, unit aur integration tests, Sonar quality gate. Main merge hone pe image git SHA tag ke saath ECR mein, staging deploy aur smoke test, approval ke baad production rolling ya canary. Metrics kharab ho to rollback. Same image har environment mein.'", "'On a PR: build, unit and integration tests, a Sonar quality gate. After the merge to main the image goes to ECR with the git SHA as tag, then a staging deploy and smoke tests, and after approval production, rolling or canary. Bad metrics mean a rollback. The same image in every environment.'") }),

  Q("16.7", {
    r: ["Unit vs integration test", "One class with fakes, ms; several real parts (DB, HTTP), seconds"],
    a: L("**Unit** = ek screw check karo. **Integration** = pura engine chala ke dekho. Zyada unit, kam integration, bahut kam end-to-end: **pyramid**.", "**Unit** = check one screw. **Integration** = run the engine. Many unit tests, fewer integration tests, very few end-to-end: the **pyramid**."),
    table: [
      ["Point", "Unit", "Integration"],
      ["Tests", "One class", "Several real parts together"],
      ["Dependencies", "Mocks", "Real DB (Testcontainers), WireMock for others"],
      ["Speed", "Milliseconds", "Seconds"],
      ["Finds", "Logic errors", "Wrong SQL, JSON, config, transactions"],
      ["Tools", "JUnit 5, Mockito, AssertJ", "@SpringBootTest, @DataJpaTest, @WebMvcTest"],
      ["Maven", "Surefire: *Test", "Failsafe: *IT"],
    ],
    code: j`@SpringBootTest(webEnvironment = RANDOM_PORT)
@Testcontainers
class OrderApiIT {
    @Container @ServiceConnection
    static PostgreSQLContainer<?> db = new PostgreSQLContainer<>("postgres:16");     // a real database

    @Autowired TestRestTemplate http;

    @Test void createsOrder() {
        var res = http.postForEntity("/orders", new OrderRequest("pen", 2), OrderResponse.class);
        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(http.getForObject("/orders/" + res.getBody().id(), OrderResponse.class).item()).isEqualTo("pen");
    }
}`,
    ct: "An integration test",
    after: F(["**H2 kyun nahi?** Postgres ka SQL, locking, JSON type alag hai; test pass, production fail.", "**Why not H2?** The SQL, locking and JSON types of Postgres are different: the test passes and production fails."],
      ["**100% coverage?** Goal nahi. Business logic aur edge cases zaroori, getters nahi.", "**100% coverage?** Not a goal. Business logic and edge cases matter, getters do not."]),
    say: L("'Unit test ek class ko mocks ke saath isolation mein check karta hai, ms mein. Integration test real components, jaise Testcontainers Postgres ke saath API se DB tak. Dono chahiye: unit zyada, integration critical flows ke liye.'", "'A unit test checks one class in isolation with mocks, in milliseconds. An integration test uses real components, such as Postgres in Testcontainers, from API to DB. Both are needed: many unit tests, integration tests for critical flows.'") }),

  Q("16.8", {
    r: ["assertThrows", "assertThrows(Type.class, () -> call()) returns the exception: check its message"],
    a: L("Code ko **lambda** mein do; JUnit dekhega ki sahi exception aayi. Woh exception **return** bhi karta hai, to message check karo.", "Pass the code as a **lambda**; JUnit checks that the right exception comes. It also **returns** the exception, so check the message."),
    code: j`@Test
void rejectsLowBalance() {
    Account a = new Account(100);

    var e = assertThrows(InsufficientFundsException.class, () -> a.withdraw(500));

    assertEquals("need 400 more", e.getMessage());
    assertEquals(100, a.balance());                         // nothing was changed
}

assertThatThrownBy(() -> a.withdraw(500))                   // AssertJ
    .isInstanceOf(InsufficientFundsException.class).hasMessageContaining("400");

assertDoesNotThrow(() -> a.withdraw(50));
mvc.perform(get("/orders/99")).andExpect(status().isNotFound());     // controller: check the status`,
    ct: "JUnit 5",
    run: j`interface Code { void run() throws Exception; }
static <T extends Throwable> T assertThrows(Class<T> type, Code code) {         // how it works inside
    try { code.run(); }
    catch (Throwable t) {
        if (type.isInstance(t)) return type.cast(t);
        throw new AssertionError("expected " + type.getSimpleName() + " but was " + t.getClass().getSimpleName());
    }
    throw new AssertionError("nothing was thrown");
}
System.out.println(assertThrows(RuntimeException.class, () -> Integer.parseInt("x")).getMessage());     // a subclass is fine
try { assertThrows(IllegalStateException.class, () -> Integer.parseInt("7")); }
catch (AssertionError e) { System.out.println("test fails: " + e.getMessage()); }`,
    rt: "Write assertThrows yourself",
    bad: [L("Lambda mein setup bhi daal dena: exception kahin aur se aaye to bhi test pass. Sirf ek call rakho.", "Putting the setup into the lambda too: the test passes even if the exception comes from there. Keep one call.")],
    after: F(["**Exact type chahiye?** `assertThrowsExactly`. JUnit 4 mein `@Test(expected = ...)`.", "**The exact type?** `assertThrowsExactly`. In JUnit 4 `@Test(expected = ...)`."]),
    say: L("'JUnit 5 mein assertThrows expected type aur lambda leta hai, exception return karta hai jis pe message assert karta hoon. Subclass bhi pass hoti hai; exact ke liye assertThrowsExactly. State unchanged hai yeh bhi check karta hoon.'", "'In JUnit 5 assertThrows takes the expected type and a lambda, and returns the exception so I can assert the message. A subclass passes too; for the exact type assertThrowsExactly. I also check that the state did not change.'") }),

  Q("16.9", {
    r: ["Maven lifecycle", "validate, compile, test, package, verify, install, deploy; a phase runs all before it"],
    a: L("Seedhi jaisa: `package` bolo to **neeche ki saari** (compile, test) pehle chalti hain.", "Like stairs: if you say `package`, **all phases below** (compile, test) run first."),
    table: [
      ["Phase", "What happens"],
      ["validate", "Is the project correct?"],
      ["compile", "src/main/java to target/classes"],
      ["test", "Unit tests (Surefire)"],
      ["package", "Makes the jar / war"],
      ["verify", "Integration tests and checks (Failsafe)"],
      ["install", "Copies the jar to ~/.m2 on your machine"],
      ["deploy", "Uploads to the company repository (Nexus)"],
    ],
    code: j`mvn clean verify                 # clean is a separate lifecycle: deletes target/
mvn package -DskipTests          # compiles the tests, does not run them
mvn dependency:tree              # who brings this library?
mvn -pl orders -am package       # one module and what it needs

<dependency>                     <!-- scope: compile (default), provided, runtime, test -->
  <groupId>org.postgresql</groupId><artifactId>postgresql</artifactId><scope>runtime</scope>
</dependency>`,
    ct: "Daily commands",
    after: F(["**Do versions ki takkar?** Maven **nearest wins** (pom ke sabse paas wala). `dependency:tree`, phir `exclusion` ya `dependencyManagement`.", "**Two versions of a library?** Maven: **nearest wins** (closest to your pom). Use `dependency:tree`, then an `exclusion` or `dependencyManagement`."],
      ["**install vs deploy?** install = apna laptop, deploy = sabke liye remote repo.", "**install vs deploy?** install = your laptop, deploy = the remote repository for everybody."],
      ["**Phase vs goal?** Phase = seedhi ka kadam, goal = plugin ka kaam (`compiler:compile`) jo us pe chipka hai.", "**Phase vs goal?** A phase = a step, a goal = the work of a plugin (`compiler:compile`) attached to it."]),
    say: L("'Default lifecycle: validate, compile, test, package, verify, install, deploy. Kisi phase ko chalane pe usse pehle ke sab chalte hain. clean alag lifecycle hai. Plugins ke goals phases se bind hote hain. CI mein mvn clean verify chalata hoon.'", "'The default lifecycle: validate, compile, test, package, verify, install, deploy. Running a phase runs all phases before it. clean is a separate lifecycle. Plugin goals are bound to phases. In CI I run mvn clean verify.'") }),
];
