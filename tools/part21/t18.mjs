// Part 21: Interview Q&A. Cards: Project, scenario & HR. Q(id): topic.question, as in questions.json.
import * as D from "./diagrams.mjs";
import { L, Q, F, j } from "./lang.mjs";

export const cards = [
  Q("18.1", {
    r: ["Explain your project", "Problem, architecture (7 boxes), my part, one hard decision, result: 2 minutes"],
    a: L("Yeh sabse zyada poocha jaane wala sawaal hai. **5 hisse, 2 minute:** (1) problem, (2) architecture, (3) **mera** kaam, (4) ek mushkil decision, (5) result. Neeche tumhare resume wale project pe bana hai.", "This is the most asked question. **5 parts, 2 minutes:** (1) the problem, (2) the architecture, (3) **my** work, (4) one hard decision, (5) the result. The script below is built on the project in your resume."),
    fig: D.myProject,
    table: [
      ["Part", "Time", "What to say"],
      ["Problem", "15 s", "SaaS platform, many companies (tenants) on one system, data must be separate"],
      ["Architecture", "30 s", "Gateway, Spring Boot microservices, PostgreSQL, Redis, AWS KMS"],
      ["My work", "40 s", "Auth service: login, JWT, RBAC, refresh tokens, sessions, lockout"],
      ["Hard decision", "25 s", "A JWT cannot be cancelled: short life + Redis blacklist"],
      ["Result", "10 s", "Instant logout, audit trail; add your real numbers"],
    ],
    after: [
      { t: "p", x: L("**Ek request ka safar** (poocha jaayega):", "**The journey of one request** (they will ask):") },
      { t: "ol", items: [
        L("User login karta hai → password check → access token (15 min) + refresh token (Redis mein).", "The user logs in → password check → an access token (15 min) + a refresh token (in Redis)."),
        L("Har request pe filter: signature, expiry, blacklist, `tenant_id`.", "On each request the filter checks: signature, expiry, blacklist, `tenant_id`."),
        L("`@PreAuthorize` role dekhta hai, query mein hamesha tenant ka filter.", "`@PreAuthorize` checks the role, and every query is filtered by tenant."),
        L("Logout: refresh token delete, access token ki ID blacklist mein baaki time tak.", "Logout: delete the refresh token, put the ID of the access token on the blacklist for its remaining time."),
      ] },
      ...F(["**JWT stateless hai to Redis kyun?** Sirf cancel karne ke liye. Trade-off: har request pe ek Redis lookup (~1 ms).", "**JWT is stateless, so why Redis?** Only to cancel tokens. The trade-off: one Redis lookup per request (~1 ms)."],
        ["**Redis gir gaya to?** Faisla pehle se: fail closed (401, safe) ya fail open (chalne do, token chhoti life ka hai). Security system mein fail closed.", "**What if Redis is down?** Decide in advance: fail closed (401, safe) or fail open (allow, the token is short-lived). In a security system fail closed."],
        ["**Ek tenant doosre ka data dekh le to?** `tenant_id` token se, request body se kabhi nahi; test bhi likho.", "**Can one tenant see the data of another?** `tenant_id` comes from the token, never from the request body; and write a test for it."],
        ["**Dobara banate to kya badalte?** Ek sachcha jawab taiyar rakho, jaise pehle din se tracing.", "**What would you do differently?** Have one honest answer ready, such as tracing from day one."]),
    ],
    note: L("Sirf woh bolo jo **tumne sach mein** kiya. Numbers (tenants, users, requests/sec) apne asli daalo. Har dabbe pe 'kyun yeh, woh kyun nahi' poocha jaayega. Poori detail **Part 18** mein.", "Say only what **you really did**. Put in your real numbers (tenants, users, requests per second). For each box they ask 'why this and not that'. All details are in **Part 18**."),
    bad: [
      L("10 minute features ginana aur 'hum ne' bolte rehna: **main ne** kya kiya?", "Listing features for 10 minutes and always saying 'we': what did **I** do?"),
      L("Architecture diagram na bana paana.", "Not being able to draw the architecture."),
    ],
    say: L("'Yeh ek multi-tenant SaaS platform tha jahan har company ka data alag rehna chahiye. Architecture mein API gateway, Spring Boot microservices, PostgreSQL, Redis aur AWS KMS. Mera kaam authentication aur authorization service tha: Spring Security ke saath JWT, tenant-wise RBAC, Redis mein refresh token rotation aur blacklist, multi-device sessions aur failed login pe lockout. Sabse mushkil sawaal tha JWT ko turant cancel kaise karein; humne 15 minute ka access token aur Redis blacklist chuna. Result: logout turant kaam karta hai aur har login ka audit hai.'", "'It was a multi-tenant SaaS platform where the data of each company must stay separate. The architecture has an API gateway, Spring Boot microservices, PostgreSQL, Redis and AWS KMS. My work was the authentication and authorization service: JWT with Spring Security, RBAC per tenant, refresh token rotation and a blacklist in Redis, multi-device sessions, and lockout after failed logins. The hardest question was how to cancel a JWT at once; we chose a 15-minute access token and a Redis blacklist. The result: logout works immediately and every login is audited.'") }),

  Q("18.4", {
    r: ["Conflicting deadlines", "Impact x urgency, talk early, cut scope, not quality; STAR"],
    a: L("Woh dekhna chahte hain: ghabraate ho ya **priority set karke jaldi batate** ho. 'Raat bhar jaag ke dono kar diya' achha jawab nahi hai.", "They want to see whether you panic or **set priorities and tell people early**. 'I worked all night and did both' is not a good answer."),
    how: [
      L("**Impact aur urgency** poochho: kiska der hona zyada mehnga?", "Ask about **impact and urgency**: which delay costs more?"),
      L("Kaam ko tod ke **sabse chhota kaam ka version** nikaalo.", "Split the work and find the **smallest useful version**."),
      L("Manager ko **options** ke saath batao, sirf problem nahi.", "Go to your manager with **options**, not only the problem."),
      L("Faisla likh ke confirm karo, roz update do.", "Confirm the decision in writing and give daily updates."),
    ],
    say: L("'**S:** Ek hi hafte mein payment failure fix aur ek naya report feature dono due the. **T:** Dono mere paas the. **A:** Maine dekha payment fix se seedha paisa ruk raha hai, to use pehle rakha. Product owner ko usi din bataya aur report ka basic version pehle, export baad mein, offer kiya. **R:** Fix do din mein live, report ka pehla version time pe, export agle sprint mein.' (Apni asli kahani daalo.)", "'**S:** In the same week a fix for payment failures and a new report were due. **T:** Both were mine. **A:** The payment problem was stopping real money, so I put it first. I told the product owner the same day and offered a basic report first and the export later. **R:** The fix was live in two days, the first version of the report on time, and the export in the next sprint.' (Use your own real story.)") }),

  Q("18.5", {
    r: ["A challenging issue", "One technical story: symptom, how you found it, fix, number, lesson"],
    a: L("Ek **technical** kahani jismein **tumne dhunda kaise** yeh dikhe. Tumhare liye achhi: Cashfree ke timeouts, ya slow PostgreSQL query.", "One **technical** story that shows **how you found** the problem. Good ones for you: the Cashfree timeouts, or the slow PostgreSQL query."),
    table: [
      ["Step", "Example: payout failures"],
      ["Symptom", "Some payouts failed or stayed without a status"],
      ["Investigation", "Logs by transaction ID: timeouts at the gateway, not wrong data"],
      ["Root cause", "No answer in time was treated as a failure"],
      ["Fix", "Retry with the same transfer ID, status check, webhook, fallback"],
      ["Result", "15% fewer transaction failures (from your resume)"],
      ["Lesson", "A timeout means unknown, not failed"],
    ],
    after: F(["**Double payment ka dar?** Same transfer ID = idempotent, gateway doosri baar nahi bhejta.", "**The risk of paying twice?** The same transfer ID = idempotent, the gateway does not send it again."],
      ["**15% kaise naapa?** Pehle aur baad ka failure rate, same period. Yeh jawab taiyar rakho.", "**How did you measure 15%?** The failure rate before and after, for the same period. Have this answer ready."]),
    say: L("'Cashfree payouts mein kuch transactions fail ho rahe the. Logs se pata chala gateway timeout ko hum failure maan rahe the. Maine idempotent retry same transfer ID ke saath, status check API aur webhook se reconciliation lagaya. Failures 15% kam hue. Seekha: timeout matlab unknown, failed nahi.' (Details apne project se match karo.)", "'Some of our Cashfree payouts were failing. The logs showed that we treated a gateway timeout as a failure. I added idempotent retries with the same transfer ID, a status check and reconciliation by webhook. Failures went down by 15%. I learned that a timeout means unknown, not failed.' (Match the details with your project.)") }),

  Q("18.6", {
    r: ["Roles and responsibilities", "Module I own + design, code, review, tests, support; with one example each"],
    a: L("JD jaisi list mat padho. **'Main X module own karta hoon'** se shuru karo, phir 4 kaam ek-ek example ke saath.", "Do not read a list like a job description. Start with **'I own module X'**, then 4 duties with one example each."),
    table: [
      ["Duty", "Example sentence"],
      ["Own a module", "Authentication and sessions: from design to production"],
      ["Build", "REST APIs, database schema, integrations"],
      ["Quality", "Unit tests, code reviews, pull requests"],
      ["Support", "Production issues, logs, RCA"],
      ["Team", "Work with the front end on the API contract, help new members"],
    ],
    say: L("'Main authentication aur session module own karta tha: requirement samajhna, API aur schema design, Spring Boot mein implementation, tests aur deployment ke baad monitoring. Saath mein code reviews, frontend ke saath contract aur production issues ki RCA. Isse pehle CRM APIs aur payment integration mere paas the.'", "'I owned the authentication and session module: understanding the requirement, API and schema design, implementation in Spring Boot, tests, and monitoring after the deployment. I also did code reviews, agreed contracts with the front end and did RCA for production issues. Before that I had the CRM APIs and the payment integration.'") }),

  Q("18.7", {
    r: ["Why a change?", "True, short, positive, about the future; no complaints"],
    a: L("Formula: **ek line shukriya + ek line kya chahiye + yeh role kyun**. Purani company ki burai kabhi nahi.", "The formula: **one line of thanks + one line about what you want + why this role**. Never complain about the old company."),
    table: [
      ["Real reason", "How to say it"],
      ["Low salary", "I want a role that matches my skills and growth"],
      ["Boring work", "I want harder backend and scale problems"],
      ["Project ended", "The project was delivered; I want a long-term product role"],
      ["Layoff", "My role was affected by restructuring (say it directly, it is normal)"],
    ],
    note: L("Tumhare resume mein aakhri role **chhota** hai (Jun-Oct 2026), to yeh pakka poocha jaayega. **Sach** bolo; joining aur relieving dates verify hoti hain. **Part 18** ke Section 1 mein iske frames hain.", "The last role in your resume is **short** (Jun-Oct 2026), so they will ask. Tell the **truth**; dates are verified. Section 1 of **Part 18** has ways to say it."),
    say: L("'Pichhle role mein maine auth platform pe kaam kiya aur bahut seekha. Ab main long-term product team chahta hoon jahan high-scale backend aur system design pe kaam ho, aur aapke role mein exactly wahi hai.'", "'In my last role I worked on an auth platform and learned a lot. Now I want a long-term product team where I can work on high-scale backends and system design, and your role is exactly that.'") }),

  Q("18.8", {
    r: ["Strengths and weaknesses", "2 strengths with proof; 1 real weakness + what you do about it"],
    a: L("Strength = **saboot ke saath**. Weakness = **asli par sudharne wali**, aur uske liye kya kar rahe ho. 'Main perfectionist hoon' sab bolte hain.", "A strength = **with proof**. A weakness = **real but fixable**, and what you do about it. Everybody says 'I am a perfectionist'."),
    table: [
      ["Good weakness", "What you do about it"],
      ["I used to say yes to everything", "Now I check my tasks first and give a realistic date"],
      ["I went too deep into one problem", "A time limit of 1 hour, then I ask"],
      ["Speaking in large meetings", "I take one demo each sprint"],
      ["Little front-end experience", "I built a small React project"],
    ],
    bad: [L("Aisi weakness jo job ka core hai: 'SQL kamzor hai' backend role mein.", "A weakness in the core of the job: 'my SQL is weak' for a backend role.")],
    say: L("'Strength: debugging aur reliability. Payment failures ki root cause dhund ke 15% kam kiye. Doosra, security-focused backend. Weakness: pehle main ek problem mein bahut der akela atka rehta tha; ab ek ghante ka limit rakhta hoon, phir findings ke saath team se poochta hoon.'", "'Strength: debugging and reliability. I found the root cause of payment failures and reduced them by 15%. Second, security-focused backends. Weakness: I used to stay stuck on a problem alone for too long; now I set a limit of one hour and then ask the team with my findings.'") }),

  Q("18.9", {
    r: ["Internships", "What, with which tech, one result, what you learned; no internship: a project"],
    a: L("4+ saal experience ke baad yeh **2 line** ka jawab hai. Internship nahi ki to seedha bolo aur project batao; jhooth background check mein pakda jaata hai.", "With 4+ years of experience this is a **2-line** answer. No internship? Say so and talk about a project; a lie is found in the background check."),
    pts: [
      L("**Ki hai:** company, tech, ek kaam jo **tumne** poora kiya, seekha kya.", "**Did one:** company, technology, one thing **you** finished, what you learned."),
      L("**Nahi ki:** 'Internship nahi, par final semester se hi job shuru ki.'", "**Did not:** 'No internship, but I started my job in my final semester.'"),
    ],
    say: L("'Maine alag se internship nahi ki; May 2022 mein final semester ke saath hi full-time backend role join kar liya tha. Wahan pehla kaam REST APIs aur Firebase notifications tha, usi se Spring Boot production mein seekha.' (Internship ki ho to uska sach batao.)", "'I did not do a separate internship; I joined a full-time backend role in May 2022, during my final semester. My first work there was REST APIs and Firebase notifications, and that is where I learned Spring Boot in production.' (If you did one, describe it truthfully.)") }),

  Q("18.10", {
    r: ["CTC and notice period", "True current CTC, expected as a researched range, exact notice date"],
    a: L("Teen niyam: current **sach** bolo (salary slip maangi jaayegi), expected **range** mein do research ke baad, notice ki **exact date**.", "Three rules: tell the **truth** about the current one (they ask for salary slips), give the expected one as a **range** after research, and the **exact date** for the notice."),
    how: [
      L("Pehle unka budget poochho: 'Is role ke liye range kya hai?'", "Ask for their budget first: 'What is the range for this role?'"),
      L("Range do jiska **neeche wala** number bhi tumhe manzoor ho.", "Give a range whose **lower** number is also fine for you."),
      L("**Fixed aur variable** alag batao; in-hand aur CTC alag hain.", "Separate **fixed and variable**; in-hand and CTC are different."),
      L("Doosra offer ho to politely batao, jhootha offer kabhi nahi.", "Mention another offer politely, never an invented one."),
    ],
    say: L("'Mera current fixed CTC X hai. Role, market aur mere 4+ saal ke experience ke hisaab se main Y se Z expect kar raha hoon, par poore package aur role ko dekh ke flexible hoon. Notice period N din hai / main turant join kar sakta hoon.'", "'My current fixed CTC is X. Based on the role, the market and my 4+ years of experience I expect Y to Z, but I am flexible after seeing the whole package. My notice period is N days / I can join immediately.'") }),

  Q("18.11", {
    r: ["Five years from now", "Technical growth inside this kind of role: senior, own a system, mentor"],
    a: L("Woh jaanna chahte hain: **tikoge ya nahi**, aur direction hai ya nahi. Exact title mat bolo, **skills** bolo.", "They want to know: **will you stay**, and do you have a direction? Talk about **skills**, not an exact title."),
    table: [
      ["When", "Say"],
      ["1 year", "Know your system deeply, own a module"],
      ["2-3 years", "Design services end to end, senior engineer"],
      ["5 years", "Lead the technical side of a product, mentor juniors"],
    ],
    bad: [L("'Apna startup', 'MBA', 'aapki kursi', ya 'pata nahi'.", "'My own startup', 'an MBA', 'your chair' or 'I do not know'.")],
    say: L("'Paanch saal mein main khud ko ek strong senior backend engineer dekhta hoon jo large-scale systems design karta hai aur juniors ko mentor karta hai. Pehle saal mein aapke domain ko gehraai se samajhna aur ek module own karna chahta hoon.'", "'In five years I see myself as a strong senior backend engineer who designs large systems and mentors juniors. In the first year I want to understand your domain deeply and own a module.'") }),

  Q("18.12", {
    r: ["Puzzles and number series", "Check differences, ratios, squares, two mixed series; think aloud"],
    a: L("Jawab se zyada **sochne ka tareeka** dekha jaata hai: zor se socho. Series mein pehle **farak**, phir **farak ka farak**, phir ratio, phir squares.", "They look at **how you think** more than at the answer: think aloud. For a series check the **differences**, then the **differences of the differences**, then ratios, then squares."),
    table: [
      ["Series", "Idea", "Next"],
      ["2, 6, 12, 20, 30", "Differences 4, 6, 8, 10 (n x (n+1))", "42"],
      ["1, 1, 2, 3, 5, 8", "Sum of the last two", "13"],
      ["3, 9, 27, 81", "x 3", "243"],
      ["1, 4, 9, 16, 25", "Squares", "36"],
      ["2, 3, 5, 7, 11", "Primes", "13"],
      ["1, 11, 21, 1211", "Read the last one aloud: one 1, one 2, two 1s", "111221"],
    ],
    run: j`static Integer next(int[] a) {                              // differences until all are equal
    List<int[]> rows = new ArrayList<>(List.of(a));
    while (Arrays.stream(rows.get(rows.size() - 1)).distinct().count() > 1) {
        int[] r = rows.get(rows.size() - 1);
        if (r.length < 3) return null;                         // no simple pattern
        rows.add(IntStream.range(1, r.length).map(i -> r[i] - r[i - 1]).toArray());
    }
    return rows.stream().mapToInt(r -> r[r.length - 1]).sum();
}
System.out.println(next(new int[] {2, 6, 12, 20, 30}));
System.out.println(next(new int[] {1, 4, 9, 16, 25}));
System.out.println(next(new int[] {1, 8, 27, 64, 125}));
System.out.println(next(new int[] {3, 9, 27, 81}));`,
    rt: "The differences method in code",
    after: F(["**8 balls, ek bhaari, 2 baar tolna?** 3 vs 3. Barabar: bache 2 tolo. Warna bhaari 3 mein se 1 vs 1.", "**8 balls, one is heavier, 2 weighings?** 3 vs 3. Equal: weigh the other 2. Otherwise from the heavier 3, 1 vs 1."],
      ["**3 aur 5 litre se 4 litre?** 5 bharo, 3 mein daalo (2 bache), 3 khaali, 2 daalo, 5 bharo, 3 bhar do: 5 mein 4.", "**4 litres with 3 and 5 litre jugs?** Fill 5, pour into 3 (2 left), empty 3, pour the 2 in, fill 5, top up the 3: 4 left in the 5."],
      ["**25 ghode, 5 track, top 3?** 7 races.", "**25 horses, 5 tracks, find the top 3?** 7 races."]),
    say: L("'Main pehle differences dekhta hoon: 4, 6, 8, 10, yaani har baar 2 badh raha hai, to agla difference 12 aur number 42.' Atak jao to bolo kya try kiya, chup mat raho.", "'I look at the differences first: 4, 6, 8, 10, so they grow by 2, the next difference is 12 and the number is 42.' If you are stuck, say what you tried; do not stay silent.") }),

  Q("18.13", {
    r: ["Why this company?", "Their product + their tech + my experience: 3 specific lines"],
    a: L("**Unka kuch specific + tumhara kuch specific.** Agar tumhara jawab doosri company pe bhi chipak jaaye to kamzor hai.", "**Something specific about them + something specific about you.** If your answer also fits another company, it is weak."),
    how: [
      L("30 minute: website, product khud use karo, engineering blog, Glassdoor, LinkedIn pe interviewer.", "30 minutes: the website, use the product yourself, the engineering blog, Glassdoor, the interviewer on LinkedIn."),
      L("JD se 2 cheezein nikaalo jo tumne **kar rakhi hain**.", "Take 2 things from the job description that you **have done**."),
      L("Ek sawaal unke liye taiyar rakho.", "Prepare one question for them."),
    ],
    say: L("'Aapka [product] [kis problem] ko solve karta hai aur main khud use kar chuka hoon. JD mein Spring Boot microservices aur payments hai: maine payment gateway integration aur secure auth pe kaam kiya hai, to jaldi contribute kar sakta hoon. Aur aapke engineering blog ka [topic] mujhe interesting laga.'", "'Your [product] solves [which problem] and I have used it myself. The job description mentions Spring Boot microservices and payments: I have worked on a payment gateway integration and secure auth, so I can contribute quickly. And I liked [topic] on your engineering blog.'") }),

  Q("18.14", {
    r: ["What do you know about us?", "What they do, for whom, one recent fact, how the role fits"],
    a: L("**4 facts, 30 second.** Interview se pehle yeh card bhar lo:", "**4 facts, 30 seconds.** Fill in this card before the interview:"),
    table: [
      ["Fact", "Where to find it"],
      ["What they sell and who pays", "Home page, pricing page"],
      ["Size, offices, how old", "LinkedIn, About page"],
      ["One recent thing (launch, funding)", "News, their LinkedIn posts"],
      ["Technology", "Job description, engineering blog"],
      ["Competitors", "Search: 'company vs'"],
    ],
    bad: [L("'Aap IT company ho' ya galat company ka product bol dena.", "'You are an IT company', or naming the product of another company.")],
    say: L("'Aap [customers] ke liye [product] banate ho, [size] ki team hai. Haal hi mein [launch / news] dekha. Backend Java aur Spring Boot pe hai, jo mera stack hai. Main jaanna chahunga ki yeh team kis product pe kaam karti hai?'", "'You build [product] for [customers] with a team of [size]. I recently saw [launch / news]. The backend is Java and Spring Boot, which is my stack. I would like to know which product this team works on.'") }),

  Q("18.15", {
    r: ["Why should we hire you?", "Your need + my proof, 3 points, 45 seconds"],
    a: L("Yeh tumhari **ad** hai: unki 3 zaroorat = tumhare 3 saboot. 'Main mehnati hoon' saboot nahi hai.", "This is your **advert**: their 3 needs = your 3 proofs. 'I am hardworking' is not proof."),
    table: [
      ["Their need (from the job description)", "Your proof"],
      ["Java, Spring Boot, microservices", "4+ years in production"],
      ["Security / payments", "Multi-tenant auth; Cashfree with 15% fewer failures"],
      ["Performance", "30% faster with PostgreSQL query tuning"],
    ],
    say: L("'Aapko Spring Boot backend developer chahiye jo reliable systems banaye. Maine 4+ saal yahi kiya hai: multi-tenant auth service, payment integration jisme failures 15% kam hue, aur query tuning se 30% performance. Main module ko design se production tak own karta hoon, isliye jaldi productive ho jaunga.'", "'You need a Spring Boot developer who builds reliable systems. I have done this for 4+ years: a multi-tenant auth service, a payment integration with 15% fewer failures, and 30% better performance by query tuning. I own a module from design to production, so I will be productive quickly.'") }),

  Q("18.16", {
    r: ["Why software development?", "How it started, what you enjoy, proof that you still learn"],
    a: L("Ek **asli chhoti kahani**. ECE background ho to yeh sawaal pakka: kaise shuru hua, kya achha laga, aaj bhi kya seekh rahe ho.", "One **true short story**. With an ECE background they will surely ask: how it began, what you like, what you still learn."),
    bad: [L("'Paisa achha hai' ya 'dost kar rahe the'.", "'The money is good' or 'my friends did it'.")],
    say: L("'Electronics mein microcontroller program karte hue laga ki asli maza code mein hai: likho aur turant result. Phir Java seekha aur backend mein aaya, kyunki mujhe yeh samajhna pasand hai ki systems andar se kaise chalte hain aur fail kaise hote hain. Aaj bhi [jo sach mein seekh rahe ho] pe kaam karta hoon.' (Apni kahani se badlo.)", "'When I programmed microcontrollers in electronics I noticed that I enjoy the code most: you write it and see the result. Then I learned Java and moved to backend, because I like to understand how systems work inside and how they fail. I still work on [what you are really learning].' (Change it to your own story.)") }),

  Q("18.17", {
    r: ["Client communication in an incident", "Fast, regular, honest: impact, what we do, next update time; no blame"],
    a: L("Client ko **chuppi** sabse zyada darati hai. Har update mein 3 baatein: **kya asar, kya kar rahe hain, agla update kab**.", "**Silence** worries a client most. Each update has 3 things: **the impact, what we are doing, when the next update comes**."),
    code: j`Subject: [Investigating] Payment failures since 14:10 IST

Impact:      About 20% of card payments fail. UPI is not affected.
Status:      We found errors at one gateway and are moving traffic to the second one.
Workaround:  Customers can pay by UPI.
Next update: 14:45 IST, or earlier if something changes.

Later: [Resolved] + RCA within 48 hours: cause, fix, how we prevent it`,
    ct: "A template for updates",
    pts: [
      L("**Andaaza ko andaaza bolo:** '3 baje theek ho jaayega' mat bolo jab pakka na ho.", "**Call a guess a guess:** do not say 'fixed at 3' unless you are sure."),
      L("Technical shabd kam, business asar zyada. Kisi ko **blame nahi**.", "Fewer technical words, more business impact. **Blame nobody**."),
      L("Gussa client: pehle suno, dohrao, phir plan.", "An angry client: listen first, repeat it, then the plan."),
      L("Ek hi banda client se baat kare, baaki fix karein.", "One person talks to the client, the others fix."),
    ],
    say: L("'Pehle 15 minute mein acknowledge, impact business language mein, workaround ho to woh, aur fixed time pe regular updates, chahe naya kuch na ho. ETA tabhi jab confident hoon. Resolve hone pe RCA with prevention steps. Blame nahi, facts.'", "'I acknowledge within the first 15 minutes, describe the impact in business language, give a workaround if there is one, and send regular updates at a fixed time even without news. An ETA only when I am confident. After it is resolved, an RCA with prevention steps. Facts, no blame.'") }),

  Q("18.18", {
    r: ["Feedback, disagreement, change", "Listen, use data, disagree in private, then commit to the decision"],
    a: L("Teeno ka ek hi mantra: **ego nahi, data**. 'Disagree and commit': bahas karo, par faisla ho gaya to poora saath do.", "One rule for all three: **data, not ego**. 'Disagree and commit': discuss it, but once it is decided support it fully."),
    table: [
      ["Situation", "What to do"],
      ["Feedback", "Listen, ask for an example, change it, ask again in 2 weeks"],
      ["Code review comment", "About the code, not about you: explain or fix"],
      ["Disagreement on design", "Pros and cons on paper, a small POC, the lead decides"],
      ["Priority changes", "Ask why, save the current work, tell what will be late"],
    ],
    say: L("'Ek design mein mera teammate har request pe DB check chahta tha, main Redis. Bahas ke bajay humne dono ka chhota load test kiya, numbers dekh ke Redis chuna aur uski baat, fallback, bhi add ki. Feedback pe main example maangta hoon aur action leta hoon. Priority badle to reason samajh ke impact batata hoon.' (Apna asli example use karo.)", "'In one design a teammate wanted a DB check on each request and I wanted Redis. Instead of arguing we ran a small load test of both, chose Redis from the numbers and also added the fallback my teammate suggested. For feedback I ask for an example and act on it. If priorities change I understand the reason and explain the impact.' (Use your own real example.)") }),

  Q("18.19", {
    r: ["Ownership of a difficult delivery", "STAR: what was at risk, what I did beyond my task, result"],
    a: L("Ownership = **'yeh mera kaam nahi tha' na bolna**. Kahani mein risk ho, tumhara kadam ho, aur natija ho.", "Ownership = **never saying 'that was not my job'**. The story needs a risk, your action and a result."),
    how: [
      L("**Situation:** delivery khatre mein kyun thi?", "**Situation:** why was the delivery at risk?"),
      L("**Task:** tumhari zimmedari kya thi?", "**Task:** what was your responsibility?"),
      L("**Action:** plan toda, blockers hataye, logon se baat ki. Yahan sabse zyada time do.", "**Action:** you split the plan, removed blockers, talked to people. Spend most time here."),
      L("**Result:** number ya date, aur kya seekha.", "**Result:** a number or a date, and what you learned."),
    ],
    say: L("'Payment integration ki release se pehle webhook reliable nahi tha aur koi owner nahi tha. Maine zimmedari li: failure cases ki list banayi, provider support se baat ki, idempotent handler aur retry likha, aur support team ke liye ek page ka runbook. Release time pe hui aur failures 15% kam hue. Seekha: risk pehle hafte mein likh lo.' (Sirf woh rakho jo sach hai.)", "'Before the release of the payment integration the webhook was not reliable and had no owner. I took it: I listed the failure cases, talked to the support of the provider, wrote an idempotent handler with retries and a one-page runbook for the support team. We released on time, with 15% fewer failures. I learned to write down risks in the first week.' (Keep only what is true.)") }),

  Q("18.20", {
    r: ["Speed vs quality", "Cut scope, not tests on critical paths; write down tech debt"],
    a: L("Jawab 'dono' nahi, **'kahan samjhauta, kahan nahi'** hai. Scope kam karo; security, paisa aur data pe kabhi samjhauta nahi.", "The answer is not 'both' but **'where I compromise and where I do not'**. Reduce the scope; never compromise on security, money and data."),
    table: [
      ["Can wait", "Never skip"],
      ["Rare features, nice UI", "Tests for money and login"],
      ["Perfect abstraction", "Input validation, authorization"],
      ["100% coverage", "Code review, a way to roll back"],
      ["Micro-optimisation", "Logs and alerts"],
    ],
    say: L("'Deadline tight ho to pehle scope kam karta hoon, quality nahi. Critical paths pe tests aur review hamesha, feature flag ke peeche chhote releases. Jo shortcut liya use ticket bana ke agle sprint mein plan karta hoon. CI automation se speed aur quality dono milte hain.'", "'With a tight deadline I reduce the scope, not the quality. Tests and review on critical paths always, small releases behind a feature flag. Each shortcut becomes a ticket for the next sprint. CI automation gives both speed and quality.'") }),

  Q("18.21", {
    r: ["Office / relocation", "Clear yes, or yes with a condition; say it before the offer"],
    a: L("Seedha jawab: **haan**, ya **haan par yeh shart**. Offer ke baad mana karna sabse kharab.", "A direct answer: **yes**, or **yes with this condition**. The worst is to refuse after the offer."),
    table: [
      ["Your situation", "Say"],
      ["Ready", "Yes, I can relocate in N weeks"],
      ["Prefer hybrid", "I am comfortable with 2-3 days in the office"],
      ["Cannot move", "I cannot relocate now; is remote possible for this role?"],
      ["Night shift", "Ask about the hours and how often"],
    ],
    after: F(["**Kya poochhein?** Kitne din office, relocation support, team kahan baithti hai.", "**What to ask?** How many office days, relocation support, where the team sits."]),
    say: L("'Haan, office aur relocation dono ke liye comfortable hoon; shift hone ke liye mujhe lagbhag N hafte chahiye. Kya relocation support milta hai, aur team hafte mein kitne din office aati hai?' (Sach ke hisaab se badlo.)", "'Yes, I am comfortable with the office and with relocating; I need about N weeks to move. Is there relocation support, and how many days a week is the team in the office?' (Change it to what is true for you.)") }),
];
