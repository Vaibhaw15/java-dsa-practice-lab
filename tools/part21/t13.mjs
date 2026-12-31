// Part 21: Interview Q&A. Cards: Kafka, messaging & caching. Q(id): topic.question, as in questions.json.
import * as D from "./diagrams.mjs";
import * as K from "../part19/diagrams.mjs";
import { L, Q, F, j, cap } from "./lang.mjs";

export const cards = [
  Q("13.2", {
    r: ["Kafka architecture", "Brokers hold topics, split into partitions; a group shares the partitions"],
    a: L("Kafka = ek **diary** jisme sirf aage likha jaata hai. **Topic** = diary ka naam, **partition** = uske alag register, **broker** = server jo register rakhta hai, **consumer group** = team jo registers aapas mein baant ke padhti hai.",
      "Kafka = a **diary** where you only append. **Topic** = the name of the diary, **partition** = its separate volumes, **broker** = a server that stores volumes, **consumer group** = a team that shares the volumes for reading."),
    fig: [cap(K.cluster, "Producer → topic ke partitions → consumer group", "Producer → partitions of a topic → consumer group"), cap(K.consumerGroup, "Ek partition, group mein ek hi consumer", "One partition goes to only one consumer of a group")],
    table: [
      ["Term", "Meaning"],
      ["Topic", "Named stream: orders"],
      ["Partition", "Ordered append-only log; the unit of parallelism"],
      ["Offset", "Number of a message in its partition"],
      ["Broker", "One Kafka server; several = a cluster"],
      ["Replica / leader", "Copies on other brokers; the leader takes the writes"],
      ["Consumer group", "Each partition goes to one consumer of the group"],
      ["Controller (KRaft)", "Manages metadata and leader election"],
    ],
    after: F(["**Partitions 4, consumers 5?** Ek consumer khaali baithega.", "**4 partitions, 5 consumers?** One consumer is idle."],
      ["**Do alag groups?** Dono ko **saare** messages milte hain.", "**Two different groups?** Both get **all** messages."],
      ["**Kafka fast kyun?** Sequential disk writes, page cache, zero-copy, batching.", "**Why is Kafka fast?** Sequential disk writes, page cache, zero-copy, batching."]),
    say: L("'Producers topics mein likhte hain; topic partitions mein bata hota hai jo brokers pe replicate hote hain. Har partition ordered log hai. Consumer group ke andar ek partition ek hi consumer padhta hai, isliye partitions parallelism decide karte hain. Metadata KRaft controller sambhalta hai.'", "'Producers write to topics; a topic is split into partitions that are replicated over brokers. Each partition is an ordered log. Inside a consumer group one partition is read by one consumer, so partitions decide the parallelism. The KRaft controller manages the metadata.'") }),

  Q("13.3", {
    r: ["Offsets and rebalance", "Offset = bookmark; crash before commit = the message comes again"],
    a: L("**Offset** = bookmark: group ne kahan tak padha. Commit hone pe `__consumer_offsets` topic mein save hota hai. **Process karke commit** karo: crash hua to message dobara aayega, khoyega nahi.",
      "**Offset** = a bookmark: how far the group has read. A commit saves it in the topic `__consumer_offsets`. **Process first, then commit**: after a crash the message comes again, it is not lost."),
    fig: cap(K.rebalance, "Rebalance: partitions dobara bat-te hain", "Rebalance: the partitions are distributed again"),
    run: j`List<String> partition = List.of("A", "B", "C", "D");
int committed = 0;                                             // stored in Kafka
List<String> processed = new ArrayList<>();

for (int offset = committed; offset < partition.size(); offset++) {
    processed.add(partition.get(offset));                      // process first...
    if (offset == 2) { System.out.println("crash after " + partition.get(offset) + ", before its commit"); break; }
    committed = offset + 1;                                    // ...then commit (the NEXT offset to read)
}
System.out.println("committed offset: " + committed);
for (int offset = committed; offset < partition.size(); offset++) processed.add(partition.get(offset));   // new consumer
System.out.println("processed: " + processed + "  <- C twice, nothing lost");`,
    rt: "Crash between process and commit",
    code: j`spring.kafka.consumer.enable-auto-commit=false
spring.kafka.listener.ack-mode=record           # or batch (default), manual

max.poll.interval.ms=300000                     # processing slower than this: kicked out, rebalance
max.poll.records=100
group.instance.id=order-pod-1                   # static membership: a quick restart causes no rebalance
partition.assignment.strategy=org.apache.kafka.clients.consumer.CooperativeStickyAssignor`,
    ct: "Settings",
    after: F(["**Rebalance kab hota hai?** Consumer juda, mara, `max.poll.interval` paar kiya, ya partitions badhe.", "**When does a rebalance happen?** A consumer joins, dies, exceeds `max.poll.interval`, or partitions are added."],
      ["**Pehle commit phir process?** At-most-once: crash pe message **kho** jaata hai.", "**Commit first, then process?** At-most-once: after a crash the message is **lost**."],
      ["**`auto.offset.reset`?** Sirf jab group ka committed offset na ho: `earliest` ya `latest`.", "**`auto.offset.reset`?** Used only when the group has no committed offset: `earliest` or `latest`."]),
    say: L("'Offset partition mein consumer group ki position hai, __consumer_offsets mein commit hoti hai. Processing ke baad commit karte hain to at-least-once: commit se pehle crash hua to rebalance ke baad naya consumer last committed offset se padhta hai, isliye duplicates aa sakte hain aur consumer idempotent hona chahiye.'", "'An offset is the position of a consumer group in a partition, committed to __consumer_offsets. Committing after processing gives at-least-once: after a crash before the commit, the new consumer reads from the last committed offset, so duplicates are possible and the consumer must be idempotent.'") }),

  Q("13.4", {
    r: ["Ordering", "Only inside a partition: same key, same partition, one consumer thread"],
    a: L("Order sirf **ek partition ke andar** guaranteed hai. Ek order ke saare events ko **same key** (`orderId`) do: same key → same partition → sahi order.", "Order is guaranteed only **inside one partition**. Give all events of an order the **same key** (`orderId`): same key → same partition → right order."),
    run: j`List<String> events = List.of("7:CREATED", "8:CREATED", "7:PAID", "8:CANCELLED", "7:SHIPPED");
Map<Integer, List<String>> partitions = new TreeMap<>();
for (String e : events) {
    String key = e.split(":")[0];
    int p = Math.floorMod(key.hashCode(), 3);                 // Kafka uses murmur2, the idea is the same
    partitions.computeIfAbsent(p, k -> new ArrayList<>()).add(e);
}
partitions.forEach((p, list) -> System.out.println("partition " + p + ": " + list));`,
    rt: "Same key, same partition",
    code: j`kafkaTemplate.send("order-events", order.getId().toString(), event);     // the key
enable.idempotence=true                                                   // retries cannot change the order`,
    ct: "Producer",
    table: [
      ["Breaks the order", "Fix"],
      ["No key", "Send a key"],
      ["Adding partitions later (key moves)", "Plan enough partitions, or a new topic"],
      ["A thread pool inside the consumer", "One thread per key, or increase concurrency"],
      ["Retry topics", "The failed message is processed later: blocking retry if order matters"],
    ],
    after: F(["**Global order chahiye?** 1 partition, par phir parallelism khatam. Aksar per-key order hi kaafi hota hai.", "**Need a global order?** 1 partition, but then there is no parallelism. Usually order per key is enough."],
      ["**Ek key pe bahut traffic?** Hot partition: key ko tod do agar order allow kare.", "**One key with huge traffic?** A hot partition: split the key if the order allows it."]),
    say: L("'Kafka ordering sirf partition level pe deta hai. Main entity id ko message key banata hoon taaki uske saare events ek partition mein jaayein, aur group mein ek partition ek hi consumer padhta hai. Idempotent producer on rakhta hoon taaki retries order na bigaadein.'", "'Kafka orders messages only within a partition. I use the entity ID as the key so all its events go to one partition, which one consumer of the group reads. I keep the idempotent producer on so retries do not break the order.'") }),

  Q("13.5", {
    r: ["Poison messages", "Retry with backoff, then DLT; do not retry bad data; alert and replay"],
    a: L("Ek kharab message poori line rok sakta hai: baar-baar fail, offset aage hi nahi badhta. Fix: **thodi retry**, phir use **side mein rakho** (dead letter topic) aur aage badho.", "One bad message can block the whole line: it fails again and again and the offset never moves. The fix: **a few retries**, then **put it aside** (dead letter topic) and go on."),
    fig: cap(K.retryDlt, "main topic → retry topics → DLT", "main topic → retry topics → DLT"),
    code: j`@RetryableTopic(attempts = "4",                                  // 1 + 3 retries on separate topics: does not block
    backoff = @Backoff(delay = 1000, multiplier = 2),
    exclude = {JsonProcessingException.class, ValidationException.class})   // bad data: straight to the DLT
@KafkaListener(topics = "orders", groupId = "billing")
public void onOrder(OrderEvent e) { billing.charge(e); }

@DltHandler
public void dead(OrderEvent e, @Header(KafkaHeaders.EXCEPTION_MESSAGE) String error) {
    log.error("DLT order {}: {}", e.id(), error);               // alert, save for a manual replay
}

// JSON that cannot be parsed fails before your code: wrap the deserializer
spring.kafka.consumer.value-deserializer=org.springframework.kafka.support.serializer.ErrorHandlingDeserializer
spring.kafka.consumer.properties.spring.deserializer.value.delegate.class=org.springframework.kafka.support.serializer.JsonDeserializer`,
    ct: "Spring Kafka",
    table: [
      ["Error", "Do"],
      ["DB timeout, service down", "Retry with backoff"],
      ["Bad JSON, missing field", "DLT at once"],
      ["Order must be kept", "Blocking retry (DefaultErrorHandler), then DLT"],
    ],
    after: F(["**DLT ke baad?** Alert, bug fix, phir messages ko main topic mein replay (consumer idempotent ho).", "**After the DLT?** Alert, fix the bug, then replay the messages to the main topic (the consumer must be idempotent)."]),
    say: L("'Transient errors ko exponential backoff ke saath retry, aur non-retryable errors seedha dead letter topic. Spring mein @RetryableTopic aur @DltHandler. ErrorHandlingDeserializer se deserialization errors bhi pakadta hoon. DLT pe alert hota hai aur fix ke baad replay.'", "'Transient errors are retried with exponential backoff, non-retryable ones go straight to the dead letter topic. In Spring: @RetryableTopic and @DltHandler. ErrorHandlingDeserializer catches deserialization errors too. The DLT has an alert, and we replay after the fix.'") }),

  Q("13.6", {
    r: ["Reprocess old messages", "Reset offsets (group stopped), seek, or a new group; idempotent consumer"],
    a: L("Kafka padhne ke baad delete nahi karta, to **bookmark peeche karo** aur dobara padho. Pehle do check: consumer **idempotent** hai? Retention mein messages abhi **hain**?", "Kafka does not delete after reading, so **move the bookmark back** and read again. Check two things first: is the consumer **idempotent**? Are the messages still there (**retention**)?"),
    table: [
      ["Way", "When"],
      ["Reset the offsets of the group", "Redo everything since a time (after a bug)"],
      ["seek() in code", "One partition, or a few messages"],
      ["A new consumer group", "Rebuild a new table; the old group is not disturbed"],
    ],
    code: j`# stop the consumers of the group first; look before you execute
kafka-consumer-groups.sh --bootstrap-server b:9092 --group billing --topic orders \
  --reset-offsets --to-datetime 2026-03-01T10:00:00.000 --dry-run        # then --execute

@KafkaListener(topics = "orders", groupId = "billing-rebuild-1",         // new group, from the beginning
               properties = "auto.offset.reset=earliest")
public void rebuild(OrderEvent e) { repo.upsert(e); }`,
    ct: "Reset and new group",
    after: F(["**Email dobara chali jaayegi!** Side effects ko flag se band karo, ya processed event IDs check karo.", "**Emails would be sent again!** Turn off side effects with a flag, or check processed event IDs."]),
    say: L("'Consumer group band karke kafka-consumer-groups se offset timestamp pe reset karta hoon, pehle dry-run. Ya naya group id earliest se, jo live consumer ko disturb nahi karta. Safe tabhi jab processing idempotent ho aur emails jaise side effects band hon.'", "'I stop the consumer group and reset the offsets to a timestamp with kafka-consumer-groups, dry-run first. Or a new group ID from earliest, which does not disturb the live consumer. It is safe only if processing is idempotent and side effects such as emails are off.'") }),

  Q("13.7", {
    r: ["Growing lag", "Find slow processing vs too few consumers; batch, scale up to partitions"],
    a: L("**Lag** = kitne messages padhne baaki. Badh raha hai matlab **aane ki speed > processing ki speed**. Pehle poochho: producer tez hua ya consumer slow?", "**Lag** = how many messages are still unread. It grows when **messages come in faster than they are processed**. First ask: did the producer get faster or the consumer slower?"),
    how: [
      L("Lag per partition dekho: sab pe hai ya ek pe? Ek pe: **hot key** ya atka hua message.", "Look at the lag per partition: all of them or one? Only one: a **hot key** or a stuck message."),
      L("Consumer log: rebalance baar-baar? Exceptions retry ho rahe hain?", "Consumer log: repeated rebalances? Exceptions being retried?"),
      L("Ek message mein kitna time, aur kahan (DB, HTTP call)?", "How long does one message take, and where (DB, HTTP call)?"),
      L("Tez karo: **batch** DB insert, slow call hatao, index.", "Make it faster: **batch** DB inserts, remove slow calls, add an index."),
      L("Consumers badhao, **partitions ki ginti tak**. Zyada chahiye to partitions badhao (key ka order dhyan rakho).", "Add consumers, **up to the number of partitions**. Need more? Add partitions (mind the order of keys)."),
    ],
    run: j`int in = 1000;                                     // messages per second
double msEach = 20;
int partitions = 12;
for (int consumers : new int[] {6, 12, 24}) {
    int active = Math.min(consumers, partitions);
    double out = active * 1000 / msEach;
    System.out.println(consumers + " consumers: " + (int) out + "/s, lag grows by " + (int) (in - out) + "/s");
}
double batched = 12 * 1000 / 5.0;                  // batch insert: 5 ms per message
System.out.println("12 consumers + batching: " + (int) batched + "/s, 1,000,000 old messages gone in " + (int) (1_000_000 / (batched - in)) + " s");`,
    rt: "The arithmetic of lag",
    after: F(["**Kaise naapein?** `kafka-consumer-groups.sh --describe --group x`, ya Prometheus mein lag metric pe alert.", "**How do you measure it?** `kafka-consumer-groups.sh --describe --group x`, or an alert on the lag metric in Prometheus."],
      ["**Kubernetes mein auto-scale?** KEDA lag dekh ke pods badhata hai.", "**Auto-scaling in Kubernetes?** KEDA adds pods according to the lag."]),
    say: L("'Pehle lag per partition aur processing time dekhta hoon. Consumer slow ho to batch processing, slow DB ya HTTP call fix. Phir consumers partitions tak scale karta hoon, zaroorat ho to partitions badhata hoon. Rebalance loop ho to max.poll.records aur max.poll.interval tune karta hoon.'", "'First I look at the lag per partition and the processing time. If the consumer is slow: batch processing, fix the slow DB or HTTP call. Then I scale consumers up to the partitions, and add partitions if needed. With a rebalance loop I tune max.poll.records and max.poll.interval.'") }),

  Q("13.8", {
    r: ["Caching with Redis", "Fast in-memory key-value store; @Cacheable, TTL, JSON values"],
    a: L("Redis = memory mein rakha **shared HashMap**, TTL ke saath. DB 20 ms, Redis ~1 ms. Jo **zyada padha, kam badla** jaata hai use cache karo.", "Redis = a **shared HashMap** in memory, with a TTL. DB 20 ms, Redis about 1 ms. Cache what is **read often and changed rarely**."),
    code: j`spring.data.redis.host=redis
spring.cache.type=redis
spring.cache.redis.time-to-live=10m

@EnableCaching @Configuration class CacheConfig { }

@Service
class ProductService {
    @Cacheable(cacheNames = "product", key = "#id", sync = true)      // sync: one thread loads, others wait
    public ProductDto get(Long id) { return ProductDto.from(repo.findById(id).orElseThrow()); }

    @CacheEvict(cacheNames = "product", key = "#id")
    public void changePrice(Long id, BigDecimal price) { repo.updatePrice(id, price); }
}

redis.opsForValue().set("otp:" + phone, otp, Duration.ofMinutes(5));      // StringRedisTemplate`,
    ct: "Spring Cache + Redis",
    table: [
      ["Redis type", "Use"],
      ["String", "Cache, OTP, counter (INCR), lock (SET NX PX)"],
      ["Hash", "Session, cart"],
      ["List / Stream", "Simple queue"],
      ["Set", "Unique visitors, tags"],
      ["Sorted set", "Leaderboard, sliding window rate limit"],
    ],
    after: F(["**Redis down ho jaaye?** App DB se chale: `CacheErrorHandler` error log karke aage badhe, aur DB us load ko sambhale.", "**What if Redis is down?** The app continues with the DB: a `CacheErrorHandler` logs the error and goes on, and the DB must survive that load."],
      ["**Single-threaded phir bhi fast?** Sab memory mein, chhote operations, koi lock nahi.", "**Single-threaded but fast?** Everything is in memory, operations are small, no locks."],
      ["**Memory full?** `maxmemory-policy allkeys-lru`.", "**Memory is full?** `maxmemory-policy allkeys-lru`."]),
    say: L("'Redis in-memory key-value store hai jo saare instances share karte hain. Product details jaisa read-heavy data @Cacheable se TTL ke saath cache karta hoon, update pe @CacheEvict. Iske alawa OTP, sessions, rate limiting aur distributed lock ke liye use kiya hai.'", "'Redis is an in-memory key-value store shared by all instances. I cache read-heavy data such as product details with @Cacheable and a TTL, and @CacheEvict on updates. I have also used it for OTPs, sessions, rate limiting and distributed locks.'") }),

  Q("13.9", {
    r: ["Cache techniques and levels", "Browser, CDN, app, Redis, DB; aside, read / write-through, write-behind"],
    a: L("Do sawaal: **kahan** cache karein (level) aur **kaise** bharein (technique).", "Two questions: **where** to cache (the level) and **how** to fill it (the technique)."),
    fig: D.cacheLevels,
    table: [
      ["Technique", "How", "Good / bad"],
      ["Cache-aside", "App checks the cache, else the DB, then fills it", "Most common; the first read is slow"],
      ["Read-through", "The cache itself loads from the DB", "Less code"],
      ["Write-through", "Write to cache and DB together", "Always fresh, slower writes"],
      ["Write-behind", "Write to the cache, DB later", "Fast, can lose data"],
      ["Refresh-ahead", "Renew before it expires", "No slow reads for hot keys"],
    ],
    after: F(["**Eviction policies?** LRU (sabse purana use), LFU (sabse kam use), FIFO, TTL.", "**Eviction policies?** LRU (least recently used), LFU (least frequently used), FIFO, TTL."],
      ["**Hibernate ka cache?** 1st level: per session, hamesha on. 2nd level: poori app ka, optional.", "**Hibernate caches?** 1st level: per session, always on. 2nd level: for the whole app, optional."],
      ["**Kya cache na karein?** Account balance, jaldi badalne wala data, user-specific data ek common key mein.", "**What should you not cache?** Account balances, fast-changing data, user data under a common key."]),
    say: L("'Levels: browser, CDN, application memory, distributed cache jaise Redis, aur DB buffer. Technique mein mostly cache-aside with TTL use karta hoon; write-through jab consistency zaroori ho, write-behind jab write speed chahiye aur thoda loss chale.'", "'The levels: browser, CDN, application memory, a distributed cache such as Redis, and the DB buffer. I mostly use cache-aside with a TTL; write-through when consistency matters, write-behind when write speed matters and some loss is acceptable.'") }),

  Q("13.10", {
    r: ["Local vs distributed cache", "Caffeine: ns, per pod, can differ; Redis: ~1 ms, shared"],
    a: L("**Local** = apni jeb: sabse tez, par har pod ki alag. **Distributed** = office ki common almaari: thoda door, par sabko same dikhta hai.", "**Local** = your own pocket: fastest, but different in each pod. **Distributed** = the shared office cupboard: a little further away, but the same for all."),
    table: [
      ["Point", "Local (Caffeine)", "Distributed (Redis)"],
      ["Speed", "~100 ns", "~1 ms (network)"],
      ["Shared by pods", "No", "Yes"],
      ["Stale data", "Pods can differ", "One copy"],
      ["After a deploy", "Empty", "Stays"],
      ["Size", "Heap of the pod", "Many GB"],
      ["Use", "Country list, config, feature flags", "Products, sessions, tokens"],
    ],
    code: j`@Bean
CacheManager local() {
    CaffeineCacheManager m = new CaffeineCacheManager("countries");
    m.setCaffeine(Caffeine.newBuilder().maximumSize(1_000).expireAfterWrite(Duration.ofMinutes(5)).recordStats());
    return m;
}`,
    ct: "A local cache",
    after: F(["**Dono saath?** L1 Caffeine (30 s) + L2 Redis (10 min). Update pe Redis pub/sub se saare pods ka L1 saaf.", "**Both together?** L1 Caffeine (30 s) + L2 Redis (10 min). On an update clear the L1 of all pods through Redis pub/sub."],
      ["**HashMap ko cache banaya to?** Size limit nahi, TTL nahi: memory leak.", "**A HashMap as a cache?** No size limit and no TTL: a memory leak."]),
    say: L("'Local cache sabse fast hai par har instance ki apni copy, isliye stale ho sakti hai: chhota, kam badalne wala data. Distributed cache sab instances mein consistent hai aur restart mein bachta hai, network cost ke saath. High traffic pe two-level cache.'", "'A local cache is fastest, but each instance has its own copy, so it can be stale: for small data that rarely changes. A distributed cache is the same for all instances and survives restarts, at a network cost. For high traffic, a two-level cache.'") }),

  Q("13.11", {
    r: ["Cache invalidation", "Commit the DB, then delete the key; TTL as a safety net"],
    a: L("Mushkil sawaal: 'cache purana ho gaya, kaise pata chale?'. Rule: **pehle DB update + commit, phir cache key delete**. Aur TTL hamesha, taaki bhool ho to bhi khud theek ho jaaye.", "The hard question: 'the cache is old, how do we know?'. The rule: **update the DB + commit first, then delete the key**. And always a TTL, so a mistake heals itself."),
    fig: D.cacheAside,
    code: j`@Transactional
public void changePrice(Long id, BigDecimal price) {
    repo.updatePrice(id, price);
    events.publishEvent(new ProductChanged(id));
}

@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)      // not before the commit!
public void evict(ProductChanged e) { redis.delete("product:" + e.id()); }`,
    ct: "Delete only after the commit",
    table: [
      ["Problem", "Meaning", "Fix"],
      ["Stampede", "A hot key expires, 1000 requests hit the DB", "Lock / sync = true, early refresh"],
      ["Avalanche", "Many keys expire together", "TTL + random seconds"],
      ["Penetration", "Requests for ids that do not exist", "Cache 'not found' briefly, Bloom filter"],
    ],
    after: F(["**Delete kyun, update kyun nahi?** Do updates ka order ulta ho sakta hai aur purani value cache mein reh jaaye.", "**Why delete and not update?** Two updates can arrive in the wrong order and leave the old value in the cache."],
      ["**Delete fail ho gaya?** Retry / outbox event, aur TTL bachata hai.", "**The delete fails?** Retry / an outbox event, and the TTL saves you."]),
    say: L("'Cache-aside mein DB commit ke baad key delete karta hoon, update nahi, aur TTL safety net hai. Kai services ho to Kafka event ya CDC se invalidate. Stampede ke liye lock, avalanche ke liye random TTL.'", "'With cache-aside I delete the key after the DB commit instead of updating it, and the TTL is a safety net. With several services I invalidate through a Kafka event or CDC. For a stampede a lock, for an avalanche a random TTL.'") }),

  Q("13.12", {
    r: ["Kafka in your project", "Problem, topics, why Kafka, one failure you handled"],
    a: L("Kahani banao: **problem → Kafka se kya badla → topics → ek mushkil → number**. Jo use nahi kiya woh mat bolo, 'learning project mein kiya' bolna theek hai.", "Tell a story: **problem → what Kafka changed → topics → one difficulty → a number**. Do not claim what you have not done; 'I did it in a learning project' is fine."),
    how: [
      L("**Problem:** order API email, invoice, inventory sab ko sync call karti thi: slow, aur ek down to sab fail.", "**Problem:** the order API called email, invoice and inventory synchronously: slow, and one failure broke everything."),
      L("**Change:** API sirf order save karke `order-placed` publish karti hai; baaki consumers.", "**Change:** the API only saves the order and publishes `order-placed`; the rest are consumers."),
      L("**Details:** key = orderId, 6 partitions, 3 replicas, `acks=all`, JSON / Avro.", "**Details:** key = orderId, 6 partitions, 3 replicas, `acks=all`, JSON / Avro."),
      L("**Mushkil:** duplicates → processed-events table; kharab message → DLT.", "**Difficulty:** duplicates → a processed-events table; bad messages → a DLT."),
    ],
    after: F(["**RabbitMQ kyun nahi?** Replay aur kai consumer groups chahiye the. Sirf task queue hoti to RabbitMQ kaafi tha.", "**Why not RabbitMQ?** We needed replay and several consumer groups. For a simple task queue RabbitMQ would be enough."],
      ["**Kitne messages per second?** Apna number ready rakho; chhota ho to bhi sach bolo.", "**How many messages per second?** Have your number ready, and be honest even if it is small."]),
    say: L("'Order placed hone pe event Kafka pe publish karte hain, aur notification, inventory aur analytics alag consumer groups mein process karte hain. Kafka isliye ki services decouple hon, ek ke down hone pe message na khoye, aur replay ho sake. orderId key se ordering, idempotent consumers aur DLT.' Poora project **Part 19** mein hai.", "'When an order is placed we publish an event to Kafka, and notification, inventory and analytics process it in separate consumer groups. Kafka because the services are decoupled, no message is lost when one is down, and we can replay. orderId as the key for ordering, idempotent consumers and a DLT.' The whole project is in **Part 19**.") }),

  Q("13.13", {
    r: ["ZooKeeper and KRaft", "Was the metadata manager; removed in Kafka 4.0, KRaft = Raft inside Kafka"],
    a: L("ZooKeeper Kafka ka purana **manager** tha: kaunse brokers zinda hain, partition ka leader kaun, controller kaun. **Kafka 4.0 (2025) se ZooKeeper hat gaya**; ab yeh kaam Kafka khud karta hai: **KRaft**.", "ZooKeeper was the old **manager** of Kafka: which brokers are alive, who leads a partition, who is the controller. **It was removed in Kafka 4.0 (2025)**; now Kafka does this itself: **KRaft**."),
    table: [
      ["Point", "ZooKeeper mode", "KRaft mode"],
      ["Metadata in", "A separate ZooKeeper cluster", "An internal Kafka topic (Raft)"],
      ["Systems to run", "Two", "One"],
      ["Controller failover", "Slow with many partitions", "Almost immediate"],
      ["Partitions", "About 200,000 per cluster", "Millions"],
      ["Production ready", "Until 3.x (deprecated in 3.5)", "Since 3.3, the only mode in 4.0"],
    ],
    after: F(["**Consumer offsets ZooKeeper mein hote hain?** Bahut purani baat (0.9 se pehle). Ab `__consumer_offsets` topic mein.", "**Are consumer offsets in ZooKeeper?** Long ago (before 0.9). Now in the topic `__consumer_offsets`."]),
    say: L("'ZooKeeper cluster metadata, broker membership aur controller election sambhalta tha. KRaft ne isse replace kiya: controllers ka Raft quorum metadata ko Kafka ke andar hi rakhta hai. Kafka 4.0 mein sirf KRaft hai: simple operations aur fast failover.'", "'ZooKeeper managed the cluster metadata, broker membership and controller election. KRaft replaced it: a Raft quorum of controllers keeps the metadata inside Kafka. Kafka 4.0 has only KRaft: simpler operations and faster failover.'") }),

  Q("13.14", {
    r: ["RabbitMQ vs Kafka", "Task queue with smart routing vs replayable event log at high volume"],
    a: L("**RabbitMQ = post office**: chitthi pahunchi, kaam khatam, delete. **Kafka = diary**: likha rehta hai, jo chahe jab chahe padhe.", "**RabbitMQ = a post office**: the letter is delivered, done, deleted. **Kafka = a diary**: it stays written, anyone can read it any time."),
    fig: D.rabbitKafka,
    table: [
      ["Point", "RabbitMQ", "Kafka"],
      ["Model", "Broker pushes to consumers", "Consumers pull"],
      ["After reading", "Deleted (classic queues)", "Kept until retention"],
      ["Replay", "No (streams: yes)", "Yes"],
      ["Order", "Per queue, with one consumer", "Per partition"],
      ["Routing", "Rich: direct, topic, fanout, headers", "Only topic + key"],
      ["Throughput", "Tens of thousands per second", "Millions per second"],
      ["Extra", "Priority, delay, TTL per message", "Streams, Connect, exactly-once"],
      ["Choose for", "Jobs: send email, make a PDF", "Events: orders, clicks, CDC, analytics"],
    ],
    say: L("'RabbitMQ message broker hai, task queues, complex routing aur per-message ack ke liye. Kafka distributed log hai, high throughput, retention, replay aur kai independent consumers ke liye. Background jobs ho to RabbitMQ, event streaming ho to Kafka.'", "'RabbitMQ is a message broker for task queues, complex routing and per-message acks. Kafka is a distributed log for high throughput, retention, replay and many independent consumers. Background jobs: RabbitMQ; event streaming: Kafka.'") }),

  Q("13.15", {
    r: ["CDC with Debezium", "Reads the DB log and publishes each change to Kafka"],
    a: L("**Change Data Capture:** DB ki har INSERT / UPDATE / DELETE apne aap Kafka event ban jaati hai. Debezium **transaction log** (WAL / binlog) padhta hai, tables pe query nahi karta.", "**Change Data Capture:** every INSERT / UPDATE / DELETE in the DB becomes a Kafka event automatically. Debezium reads the **transaction log** (WAL / binlog), it does not query the tables."),
    fig: D.cdcPic,
    code: j`{ "name": "orders-cdc",
  "config": {
    "connector.class": "io.debezium.connector.postgresql.PostgresConnector",
    "plugin.name": "pgoutput",
    "database.hostname": "db", "database.port": "5432", "database.user": "cdc", "database.password": "...",
    "database.dbname": "shop",
    "topic.prefix": "shop",
    "table.include.list": "public.orders" } }

// Topic shop.public.orders
{ "op": "u", "before": {"id": 7, "status": "NEW"}, "after": {"id": 7, "status": "PAID"}, "ts_ms": 1767170000000 }
// op: c = create, u = update, d = delete, r = snapshot read
// "before" needs REPLICA IDENTITY FULL on the table in PostgreSQL`,
    ct: "Kafka Connect configuration and an event",
    table: [
      ["Use", "Why CDC"],
      ["Outbox publishing", "No polling job"],
      ["Elasticsearch / cache in sync", "No event is forgotten"],
      ["Monolith migration", "The old app does not change"],
      ["Data warehouse", "Near real time"],
    ],
    after: F(["**Har second poll (`updated_at > ?`) kyun nahi?** Deletes nahi dikhte, beech ke changes chhoot jaate hain, DB pe load.", "**Why not poll every second (`updated_at > ?`)?** Deletes are invisible, changes in between are missed, and it loads the DB."],
      ["**Risk?** Consumer tumhari table ke structure se bandh jaata hai: isliye outbox table ka CDC behtar.", "**A risk?** Consumers are tied to your table structure: so CDC on an outbox table is better."],
      ["**Debezium band pada raha?** PostgreSQL WAL delete nahi karta, disk bhar sakti hai: slot ka lag monitor karo.", "**Debezium is down for long?** PostgreSQL keeps the WAL and the disk can fill up: monitor the slot lag."]),
    say: L("'CDC database ke transaction log se changes capture karta hai. Debezium Kafka Connect connector hai jo har insert, update, delete ko before aur after ke saath Kafka topic mein bhejta hai. Outbox pattern, search index sync aur migration ke liye use hota hai, application code badle bina.'", "'CDC captures changes from the transaction log of the database. Debezium is a Kafka Connect connector that sends every insert, update and delete with before and after to a Kafka topic. It is used for the outbox pattern, syncing a search index and migrations, without changing the application code.'") }),

  Q("13.16", {
    r: ["@KafkaListener", "Topic + groupId; concurrency up to partitions; ack after processing"],
    a: L("Method pe `@KafkaListener` lagao, Spring khud poll loop, deserialization, commit aur threads sambhalta hai.", "Put `@KafkaListener` on a method, and Spring handles the poll loop, deserialization, commits and threads."),
    code: j`spring.kafka.bootstrap-servers=kafka:9092
spring.kafka.consumer.group-id=billing
spring.kafka.consumer.auto-offset-reset=earliest
spring.kafka.consumer.key-deserializer=org.apache.kafka.common.serialization.StringDeserializer
spring.kafka.consumer.value-deserializer=org.springframework.kafka.support.serializer.JsonDeserializer
spring.kafka.consumer.properties.spring.json.trusted.packages=com.shop.events
spring.kafka.listener.ack-mode=manual

@KafkaListener(topics = "orders", concurrency = "3")                      // 3 threads, at least 3 partitions
public void onOrder(OrderEvent e,
                    @Header(KafkaHeaders.RECEIVED_KEY) String key,
                    @Header(KafkaHeaders.RECEIVED_PARTITION) int partition,
                    Acknowledgment ack) {
    billing.charge(e);                                                    // must be idempotent
    ack.acknowledge();                                                    // commit after success
}

@KafkaListener(topics = "clicks", batch = "true")                         // many at once: fast DB insert
public void onClicks(List<ClickEvent> events) { repo.saveAll(events); }`,
    ct: "Properties and listeners",
    after: F(["**Exception aaye to?** `DefaultErrorHandler`: default 9 retries (total 10 attempts), phir log karke skip. DLT ke liye `DeadLetterPublishingRecoverer` do.", "**On an exception?** `DefaultErrorHandler`: 9 retries by default (10 attempts), then it logs and skips. For a DLT add a `DeadLetterPublishingRecoverer`."],
      ["**concurrency = 10, partitions = 3?** 7 threads khaali.", "**concurrency = 10, partitions = 3?** 7 idle threads."],
      ["**Test?** `@EmbeddedKafka` ya Testcontainers.", "**Testing?** `@EmbeddedKafka` or Testcontainers."]),
    say: L("'@KafkaListener topic aur groupId ke saath method ko consumer banata hai. concurrency partitions tak rakhta hoon, JsonDeserializer trusted packages ke saath, manual ya record ack mode taaki processing ke baad commit ho, aur DefaultErrorHandler ke saath DLT.'", "'@KafkaListener with a topic and groupId makes a method a consumer. I keep concurrency up to the number of partitions, use the JsonDeserializer with trusted packages, manual or record ack mode so the commit comes after processing, and a DefaultErrorHandler with a DLT.'") }),

  Q("13.17", {
    r: ["Idempotent producer", "Producer ID + sequence number: the broker drops retried duplicates"],
    a: L("Producer ne bheja, broker ne likh liya, par **ack raste mein kho gaya**. Producer retry karta hai → duplicate. `enable.idempotence=true`: har message pe **producer ID + sequence number**; broker dekhta hai 'number 5 to aa chuka' aur ignore.",
      "The producer sends, the broker writes it, but the **ack is lost**. The producer retries → a duplicate. With `enable.idempotence=true` each message has a **producer ID + sequence number**; the broker sees 'I already have number 5' and ignores it."),
    run: j`class Broker {
    final List<String> log = new ArrayList<>();
    final Map<Long, Integer> lastSeq = new HashMap<>();                // producer ID -> last sequence
    String append(long pid, int seq, String msg) {
        if (seq <= lastSeq.getOrDefault(pid, -1)) return "duplicate ignored, ack";
        log.add(msg);
        lastSeq.put(pid, seq);
        return "written, ack";
    }
}
Broker b = new Broker();
System.out.println("send:            " + b.append(42, 0, "order-7") + " (lost on the way)");
System.out.println("retry same seq:  " + b.append(42, 0, "order-7"));
System.out.println("next message:    " + b.append(42, 1, "order-8"));
System.out.println("app sends again: " + b.append(42, 2, "order-7") + "  <- not detected!");
System.out.println(b.log);`,
    rt: "What the broker checks",
    code: j`enable.idempotence=true                          # default since Kafka 3.0
acks=all
retries=2147483647
max.in.flight.requests.per.connection=5          # at most 5
transactional.id=order-service-1                 # for exactly-once over several topics`,
    ct: "Producer settings",
    after: F(["**Kis duplicate se nahi bachata?** Jab tumhara code hi do baar `send()` kare, ya producer restart ho (naya producer ID). Uske liye event ID + idempotent consumer / outbox.", "**Which duplicates remain?** When your code calls `send()` twice, or the producer restarts (new producer ID). For those: an event ID + idempotent consumer / outbox."],
      ["**Kafka to Kafka exactly-once?** Transactions + `isolation.level=read_committed`.", "**Exactly-once from Kafka to Kafka?** Transactions + `isolation.level=read_committed`."]),
    say: L("'enable.idempotence=true se broker producer ID aur sequence number se retry wale duplicates hata deta hai, aur ordering bhi bani rehti hai. Kafka 3 se default on hai. Yeh sirf producer retries cover karta hai; application level duplicate ke liye event ID aur idempotent consumer chahiye.'", "'With enable.idempotence=true the broker uses the producer ID and sequence number to drop duplicates from retries, and the order is kept. It is on by default since Kafka 3. It covers only producer retries; for application-level duplicates I need an event ID and an idempotent consumer.'") }),
];
