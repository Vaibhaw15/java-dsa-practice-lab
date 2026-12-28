// Part 17 diagrams (inline SVG). Each export is an "img" block.
import { svg, text, box, arrow, num, seq } from "../svg.mjs";

const img = (s, cap) => ({ t: "img", svg: s, cap });

// ------------------------------------------------------------ AuthN vs AuthZ
export const authVsAuthz = img(
  svg(920, 360,
    `<rect x="15" y="45" width="435" height="300" rx="14" class="bx dash"/>`,
    `<rect x="470" y="45" width="435" height="300" rx="14" class="bx dash"/>`,
    text(232, 30, "1. AUTHENTICATION: Tum kaun ho?", "h"),
    text(687, 30, "2. AUTHORIZATION: Tum kya kar sakte ho?", "h"),
    box(35, 70, 170, 62, ["User / Client", "email + password", "ya JWT token"]),
    arrow([[205, 101], [260, 101]]),
    box(260, 70, 170, 62, ["Gate guard", "AuthenticationManager", "identity check"], { cls: "acc" }),
    arrow([[300, 132], [300, 156], [120, 156], [120, 180]], { cls: "bad", label: "galat", lx: 210, ly: 150, lcls: "bd" }),
    arrow([[350, 132], [350, 180]], { cls: "good", label: "sahi", lx: 372, ly: 162, lcls: "gd" }),
    box(35, 180, 170, 62, ["Galat ✗", "401 Unauthorized"], { cls: "bad" }),
    box(270, 180, 160, 62, ["Authentication ✓", "principal + roles"], { cls: "good" }),
    text(232, 276, "Analogy: office gate pe guard ID card check karta hai"),
    text(232, 298, "AuthenticationManager → AuthenticationProvider", "m"),
    text(232, 318, "→ UserDetailsService + PasswordEncoder", "m"),
    arrow([[430, 211], [490, 211]], { cls: "good" }),
    box(490, 170, 150, 82, ["Ravi (logged in)", "ROLE_USER", "order:read, order:write"]),
    box(700, 70, 190, 52, ["GET /api/products", "sabke liye (permitAll) ✓"], { cls: "good" }),
    box(700, 160, 190, 52, ["POST /api/orders", "USER role chahiye ✓"], { cls: "good" }),
    box(700, 250, 190, 52, ["DELETE /api/users/5", "sirf ADMIN ✗ → 403"], { cls: "bad" }),
    arrow([[640, 200], [700, 96]], { cls: "good" }),
    arrow([[640, 211], [700, 186]], { cls: "good" }),
    arrow([[640, 222], [700, 276]], { cls: "bad" }),
    text(687, 328, "Analogy: ID valid hai, par server room sirf ADMIN ke liye"),
  ),
  "Pehle **Authentication** (pehchaan, fail = 401), phir **Authorization** (permission, fail = 403)"
);

// ------------------------------------------------------------ Filter chain
const filters = [
  ["SecurityContextHolderFilter", "SecurityContext load / clear", ""],
  ["CorsFilter", "CORS preflight (OPTIONS)", ""],
  ["CsrfFilter", "CSRF token check (JWT API mein off)", ""],
  ["LogoutFilter", "/logout pe context clear", ""],
  ["JwtAuthFilter (aapka custom)", "Bearer token → Authentication", "acc"],
  ["UsernamePasswordAuthenticationFilter", "form login (POST /login)", ""],
  ["AnonymousAuthenticationFilter", "login nahi? → anonymous", ""],
  ["ExceptionTranslationFilter", "AuthN fail 401, AuthZ fail 403", "bad"],
  ["AuthorizationFilter", "URL rules: hasRole, authenticated", "good"],
];
export const filterChain = img(
  svg(920, 545,
    box(30, 20, 260, 46, ["Client", "Browser / Postman / Mobile app"], { cls: "acc" }),
    arrow([[160, 66], [160, 100]]),
    box(30, 100, 260, 46, ["Servlet container (Tomcat)", "servlet filters chalata hai"]),
    arrow([[160, 146], [160, 180]]),
    box(30, 180, 260, 56, ["DelegatingFilterProxy", "Tomcat ↔ Spring ka pul (bridge)"]),
    arrow([[160, 236], [160, 270]]),
    box(30, 270, 260, 56, ["FilterChainProxy", "bean: springSecurityFilterChain"], { cls: "acc" }),
    arrow([[290, 298], [360, 298]], { label: ["chain", "chuno"], ly: 318 }),
    box(30, 400, 260, 46, ["DispatcherServlet", "front controller"]),
    arrow([[160, 446], [160, 480]]),
    box(30, 480, 260, 50, ["@RestController", "@PreAuthorize (method security)"], { cls: "good" }),
    arrow([[380, 423], [290, 423]], { cls: "good", label: "sab pass ✓", lx: 335, ly: 412, lcls: "gd" }),
    `<rect x="360" y="20" width="540" height="510" rx="14" class="bx dash"/>`,
    text(630, 44, "SecurityFilterChain (isi order mein chalte hain)", "h"),
    filters.map(([n, d, c], i) => {
      const y = 58 + i * 50;
      return (
        `<rect x="380" y="${y}" width="500" height="40" rx="8" class="bx ${c}"/>` +
        text(395, y + 25, `${i + 1}. ${n}`, "t", "start") +
        text(868, y + 25, d, "s", "end")
      );
    }),
  ),
  "Request controller tak pahunchne se pehle Spring Security ki **filter chain** se guzarti hai (sirf important filters dikhaye hain)"
);

// ------------------------------------------------------------ Authentication architecture
export const authArch = img(
  svg(920, 430,
    box(20, 40, 270, 74, ["AuthController / Filter", "new UsernamePasswordAuthenticationToken", "(email, password): unauthenticated"]),
    arrow([[290, 77], [340, 77]]), num(315, 60, 1),
    box(340, 40, 240, 74, ["AuthenticationManager", "(ProviderManager)", "sahi provider chunta hai"], { cls: "acc" }),
    arrow([[580, 77], [630, 77]]), num(605, 60, 2),
    box(630, 40, 270, 74, ["DaoAuthenticationProvider", "username + password wala provider"]),
    arrow([[765, 114], [765, 180]]), num(785, 147, 3),
    box(630, 180, 270, 64, ["UserDetailsService", "loadUserByUsername(email)"], { cls: "teal" }),
    arrow([[765, 244], [765, 310]]), num(785, 277, 4),
    box(630, 310, 270, 64, ["UserRepository → DB", "email, BCrypt hash, role"]),
    arrow([[680, 114], [680, 150], [460, 150], [460, 180]]), num(570, 150, 5),
    box(340, 180, 240, 64, ["PasswordEncoder (BCrypt)", "matches(raw, hash)"], { cls: "teal" }),
    arrow([[460, 244], [460, 310]], { cls: "good", label: "match ✓", lx: 476, ly: 282, anchor: "start", lcls: "gd" }), num(440, 277, 6),
    box(340, 310, 240, 74, ["Authentication ✓", "principal = UserDetails", "authorities = [ROLE_USER]"], { cls: "good" }),
    arrow([[340, 347], [290, 347]], { cls: "good" }), num(315, 330, 7),
    box(20, 310, 270, 74, ["SecurityContextHolder", "context.setAuthentication(auth)", "(JWT app: yahan token banta hai)"], { cls: "acc" }),
    text(460, 412, "✗ password galat → BadCredentialsException → 401", "bd"),
  ),
  "Username/password authentication: kaunsi class kisko call karti hai (1 se 7)"
);

// ------------------------------------------------------------ SecurityContext nesting
export const contextNesting = img(
  svg(920, 360,
    `<rect x="20" y="20" width="880" height="290" rx="14" class="bx teal"/>`,
    text(40, 45, "SecurityContextHolder   (ThreadLocal: har request-thread ka apna dabba)", "t", "start"),
    `<rect x="50" y="60" width="820" height="232" rx="12" class="bx acc"/>`,
    text(70, 85, "SecurityContext", "t", "start"),
    `<rect x="80" y="100" width="760" height="172" rx="10" class="bx"/>`,
    text(100, 125, "Authentication (interface)  →  e.g. UsernamePasswordAuthenticationToken", "t", "start"),
    box(100, 145, 170, 100, ["principal", "kaun? UserDetails", "(id, email)"], { cls: "good" }),
    box(282, 145, 170, 100, ["credentials", "password", "login ke baad erase"]),
    box(464, 145, 170, 100, ["authorities", "ROLE_USER", "order:read"], { cls: "acc" }),
    box(646, 145, 170, 100, ["authenticated", "true / false", "+ details (IP)"]),
    text(460, 340, "SecurityContextHolder.getContext().getAuthentication().getName()   // \"ravi@x.com\"", "m"),
  ),
  "Dabbe ke andar dabba: Holder → Context → Authentication → principal / credentials / authorities"
);

// ------------------------------------------------------------ JWT structure
export const jwtStructure = img(
  svg(920, 300,
    `<text x="460" y="40" class="m" text-anchor="middle" style="font-size:15px"><tspan class="bd">eyJhbGciOiJIUzI1NiJ9</tspan>.<tspan class="tl">eyJzdWIiOiJyYXZpQHguY29tIn0</tspan>.<tspan class="gd">SflKxwRJSMeKKF2QT4fwpMeJf36</tspan></text>`,
    arrow([[160, 52], [160, 80]], { cls: "bad" }),
    arrow([[460, 52], [460, 80]]),
    arrow([[760, 52], [760, 80]], { cls: "good" }),
    box(20, 80, 280, 150, ["HEADER", "algorithm + type", ['{ "alg": "HS256",', "m"], ['  "typ": "JWT" }', "m"]], { cls: "bad" }),
    box(320, 80, 280, 150, ["PAYLOAD (claims)", "user ki info", ['"sub": "ravi@x.com"', "m"], ['"roles": ["ROLE_USER"]', "m"], ['"iat": 1700000000', "m"], ['"exp": 1700000900', "m"]], { cls: "teal" }),
    box(620, 80, 280, 150, ["SIGNATURE", "tamper-proof seal", ["HMACSHA256(", "m"], ['  header + "." + payload,', "m"], ["  secretKey )", "m"]], { cls: "good" }),
    text(460, 258, "Base64URL = sirf encoding, encryption NAHI → payload koi bhi padh sakta hai (password mat daalo)"),
    text(460, 280, "Payload badla → signature match nahi → 401.  Secret key sirf server ke paas."),
  ),
  "JWT = **header.payload.signature** (teen hisse, dot se jude)"
);

// ------------------------------------------------------------ Login sequence
export const loginSeq = img(
  seq({
    w: 980,
    title: "LOGIN: token kaise milta hai",
    actors: [["Client", "React / Postman"], ["AuthController"], ["AuthManager", "(ProviderManager)"], ["UserDetailsService"], ["PasswordEncoder"], ["JwtService"]],
    msgs: [
      { from: 0, to: 1, label: "POST /api/auth/login", sub: '{ "email", "password" }' },
      { from: 1, to: 2, label: "authenticate(token)", sub: "UsernamePasswordAuthenticationToken" },
      { from: 2, to: 3, label: "loadUserByUsername(email)" },
      { from: 3, to: 2, ret: 1, label: "UserDetails (hash, roles)" },
      { from: 2, to: 4, label: "matches(raw, hash)" },
      { from: 4, to: 2, ret: 1, label: "true ✓" },
      { from: 2, to: 1, ret: 1, label: "Authentication ✓" },
      { from: 1, to: 5, label: "generateToken(user)" },
      { from: 5, to: 1, ret: 1, label: "accessToken + refreshToken" },
      { from: 1, to: 0, ret: 1, label: "200 OK { accessToken, refreshToken }" },
      { note: "Password galat → BadCredentialsException → 401 \"Invalid email or password\"", from: 1, to: 4, cls: "bad" },
    ],
  }),
  "Login flow: AuthenticationManager verify karta hai, JwtService token banata hai"
);

// ------------------------------------------------------------ Request sequence
export const requestSeq = img(
  seq({
    w: 980,
    title: "HAR REQUEST: token kaise check hota hai",
    actors: [["Client"], ["JwtAuthFilter"], ["JwtService"], ["SecurityContext", "Holder"], ["Authorization", "Filter"], ["Controller"]],
    msgs: [
      { from: 0, to: 1, label: "GET /api/orders", sub: "Authorization: Bearer eyJhbGci..." },
      { from: 1, to: 2, label: "extractUsername(token)", sub: "signature + expiry verify" },
      { from: 2, to: 1, ret: 1, label: "ravi@x.com ✓" },
      { from: 1, to: 1, label: "loadUserByUsername() → UserDetails" },
      { from: 1, to: 3, label: "setAuthentication(authToken)" },
      { from: 1, to: 4, label: "chain.doFilter()" },
      { from: 4, to: 3, label: "getAuthentication() → roles?" },
      { from: 4, to: 5, label: "rule pass ✓ → DispatcherServlet" },
      { from: 5, to: 0, ret: 1, label: "200 OK  [ orders JSON ]" },
      { note: "Token nahi / galat / expired → context khaali → AuthorizationFilter → EntryPoint → 401", from: 1, to: 4, cls: "bad" },
    ],
  }),
  "Har protected request: JwtAuthFilter token verify karke SecurityContext bharta hai, AuthorizationFilter rules check karta hai"
);

// ------------------------------------------------------------ 401 vs 403
export const exceptionFlow = img(
  svg(920, 350,
    box(300, 20, 320, 56, ["AuthorizationFilter / @PreAuthorize", "access fail → AccessDeniedException"]),
    arrow([[460, 76], [460, 110]]),
    box(300, 110, 320, 56, ["ExceptionTranslationFilter", "exception pakad ke poochta hai:"], { cls: "acc" }),
    arrow([[460, 166], [460, 196]]),
    box(280, 196, 360, 46, ["User anonymous hai? (token nahi / invalid)"]),
    arrow([[280, 219], [150, 219], [150, 262]], { cls: "bad", label: "HAAN", lx: 215, ly: 211, lcls: "bd" }),
    arrow([[640, 219], [770, 219], [770, 262]], { cls: "bad", label: "NAHI (logged in hai)", lx: 705, ly: 211, lcls: "bd" }),
    box(20, 262, 260, 74, ["AuthenticationEntryPoint", "401 Unauthorized", "\"pehle login karo\""], { cls: "bad" }),
    box(640, 262, 260, 74, ["AccessDeniedHandler", "403 Forbidden", "\"permission nahi hai\""], { cls: "bad" }),
    text(460, 292, "401 = kaun ho, pata nahi"),
    text(460, 314, "403 = pata hai, par permission nahi"),
  ),
  "401 aur 403 kaun bhejta hai: **AuthenticationEntryPoint** vs **AccessDeniedHandler**"
);

// ------------------------------------------------------------ Authorization layers
export const authzLayers = img(
  svg(920, 240,
    text(460, 32, "Authorization ki 3 layers (defence in depth)", "h"),
    box(20, 60, 200, 110, ["Request", "Authentication ✓", "roles + authorities"], { cls: "acc" }),
    arrow([[220, 115], [250, 115]]),
    box(250, 60, 200, 110, ["Layer 1: URL rules", "SecurityFilterChain", ["/api/admin/** → ADMIN", "m"]], { cls: "teal" }),
    arrow([[450, 115], [480, 115]]),
    box(480, 60, 200, 110, ["Layer 2: Method", "@PreAuthorize", ["hasRole('ADMIN')", "m"]], { cls: "teal" }),
    arrow([[680, 115], [710, 115]]),
    box(710, 60, 200, 110, ["Layer 3: Data / owner", "service ya query mein", ["order.userId == me.id", "m"]], { cls: "good" }),
    text(460, 205, "Har layer fail → AccessDeniedException → 403.  URL rule moti chhalni (coarse), owner check sabse barik (fine-grained)."),
  ),
  "URL level → method level → data level: teeno milkar authorization"
);

// ------------------------------------------------------------ RBAC
const perms = ["order:read", "order:write", "user:read", "user:delete"];
export const rbac = img(
  svg(920, 300,
    text(120, 22, "User", "h"), text(430, 22, "Role (job title)", "h"), text(770, 22, "Permission / authority (kaam)", "h"),
    box(30, 60, 180, 56, ["Ravi", "role: USER"]),
    box(30, 200, 180, 56, ["Asha", "role: ADMIN"]),
    box(330, 60, 200, 56, ["ROLE_USER"], { cls: "acc" }),
    box(330, 200, 200, 56, ["ROLE_ADMIN"], { cls: "acc" }),
    arrow([[210, 88], [330, 88]]),
    arrow([[210, 228], [330, 228]]),
    perms.map((p, i) => box(650, 40 + i * 60, 240, 44, [[p, "m"]], { cls: "teal" })),
    arrow([[530, 82], [650, 62]]),
    arrow([[530, 94], [650, 122]]),
    perms.map((_, i) => arrow([[530, 228], [650, 62 + i * 60]], { cls: "acc" })),
    text(460, 290, "hasRole('ADMIN')  ==  hasAuthority('ROLE_ADMIN')      hasAuthority('user:delete')  = permission check", "m"),
  ),
  "RBAC: user ko role milta hai, role ke andar permissions (authorities)"
);

// ------------------------------------------------------------ Refresh token
export const refreshSeq = img(
  seq({
    title: "REFRESH TOKEN: bina dobara login ke naya access token",
    actors: [["Client", "(app / browser)"], ["Orders API"], ["AuthController", "/api/auth/refresh"], ["DB", "refresh_tokens"]],
    msgs: [
      { from: 0, to: 1, label: "GET /api/orders (access token expired)" },
      { from: 1, to: 0, ret: 1, cls: "bad", label: "401 token expired" },
      { from: 0, to: 2, label: "POST /api/auth/refresh", sub: '{ "refreshToken": "9f1c..." }' },
      { from: 2, to: 3, label: "find: hai? revoked? expired?" },
      { from: 3, to: 2, ret: 1, label: "valid ✓" },
      { from: 2, to: 3, label: "rotation: purana revoke + naya save" },
      { from: 2, to: 0, ret: 1, label: "naya accessToken + naya refreshToken" },
      { from: 0, to: 1, label: "retry with naya access token" },
      { from: 1, to: 0, ret: 1, label: "200 OK" },
      { note: "Refresh token bhi expired / revoked → 401 → user dobara login kare", from: 0, to: 3, cls: "bad" },
    ],
  }),
  "Access token chhota (15 min), refresh token lamba (7 din, DB mein, revoke ho sakta hai)"
);

// ------------------------------------------------------------ Session vs JWT
export const sessionVsJwt = img(
  svg(920, 330,
    text(232, 28, "SESSION (stateful)", "h"), text(687, 28, "JWT (stateless)", "h"),
    `<rect x="15" y="40" width="435" height="280" rx="14" class="bx dash"/>`,
    `<rect x="470" y="40" width="435" height="280" rx="14" class="bx dash"/>`,
    box(35, 60, 150, 56, ["Browser", "Cookie: JSESSIONID"], { cls: "acc" }),
    arrow([[185, 84], [230, 84]]),
    box(230, 60, 95, 48, ["Server 1"]), box(335, 60, 95, 48, ["Server 2"]),
    arrow([[277, 108], [277, 180]]), arrow([[382, 108], [382, 180]]),
    box(230, 180, 200, 64, ["Session store", "Redis / memory", "id → user, roles"], { cls: "teal" }),
    text(232, 278, "Server yaad rakhta hai: har request pe lookup"),
    text(232, 300, "Logout aasan (session delete); scale = shared store"),
    box(490, 60, 150, 56, ["App", "Bearer <JWT>"], { cls: "acc" }),
    arrow([[640, 84], [690, 84]]),
    box(690, 60, 95, 48, ["Server 1"]), box(795, 60, 95, 48, ["Server 2"]),
    arrow([[737, 108], [737, 180]], { dash: true }), arrow([[842, 108], [842, 180]], { dash: true }),
    box(690, 180, 200, 64, ["Sirf secret key", "signature verify", "koi store nahi"], { cls: "good" }),
    text(687, 278, "Token khud user info leke chalta hai"),
    text(687, 300, "Scale aasan; logout/revoke mushkil (short expiry)"),
  ),
  "Session = server yaad rakhta hai. JWT = token khud saboot hai"
);

// ------------------------------------------------------------ OAuth2
export const oauthSeq = img(
  seq({
    title: "OAuth2 Authorization Code flow (\"Login with Google\")",
    actors: [["User", "Browser"], ["Your App", "OAuth2 Client"], ["Google", "Auth Server"], ["Google API", "/userinfo"]],
    msgs: [
      { from: 0, to: 1, label: "\"Login with Google\" click" },
      { from: 1, to: 0, ret: 1, label: "302 → google /authorize", sub: "client_id, scope, state" },
      { from: 0, to: 2, label: "Google pe login + consent (Allow)" },
      { from: 2, to: 0, ret: 1, label: "302 → /login/oauth2/code/google?code=abc&state=..." },
      { from: 0, to: 1, label: "code app tak pahuncha" },
      { from: 1, to: 2, label: "POST /token (code + client_secret)", sub: "back-channel: browser ko dikhta nahi" },
      { from: 2, to: 1, ret: 1, label: "access_token + id_token (OIDC JWT)" },
      { from: 1, to: 3, label: "GET /userinfo (access_token)" },
      { from: 3, to: 1, ret: 1, label: "email, name, picture" },
      { from: 1, to: 0, ret: 1, label: "user save/find → session ya apna JWT ✓" },
    ],
  }),
  "Password Google ke paas hi rehta hai; app ko sirf **code** milta hai, jise woh server-side token se badalta hai"
);

// ------------------------------------------------------------ BCrypt
export const bcrypt = img(
  svg(920, 262,
    box(20, 40, 180, 56, ["\"secret123\"", "raw password"], { cls: "acc" }),
    box(20, 150, 180, 56, ["random salt", "16 bytes, har baar alag"]),
    arrow([[200, 68], [290, 110]]), arrow([[200, 178], [290, 140]]),
    box(290, 85, 200, 80, ["BCrypt", "cost 10 → 2^10 rounds", "jaan-boojh ke slow"], { cls: "teal" }),
    arrow([[490, 125], [530, 125]]),
    `<rect x="530" y="60" width="370" height="130" rx="10" class="bx good"/>`,
    `<text x="715" y="96" class="m" text-anchor="middle" style="font-size:14px"><tspan class="bd">$2a</tspan><tspan class="ac" style="font-weight:700">$10</tspan><tspan class="tl">$N9qo8uLOickgx2ZMRZoMye</tspan></text>`,
    `<text x="715" y="118" class="m" text-anchor="middle" style="font-size:14px"><tspan class="gd">IjZAgcfl7p92ldGxad68LJZdL17lhWy</tspan></text>`,
    `<text x="715" y="148" class="s" text-anchor="middle"><tspan class="bd">version</tspan> · <tspan class="ac">cost</tspan> · <tspan class="tl">salt (22)</tspan> · <tspan class="gd">hash (31)</tspan></text>`,
    text(715, 170, "salt hash ke andar hi save hota hai (alag column nahi)"),
    text(460, 230, "Login pe matches(raw, storedHash): stored hash se salt + cost nikaal ke raw ko dobara hash karke compare. Decrypt kabhi nahi."),
    text(460, 252, "Same password do baar encode karo → do alag hash (salt alag), phir bhi dono matches() mein true."),
  ),
  "BCrypt hash ke 4 hisse: version, cost, salt, hash"
);

// ------------------------------------------------------------ Whole picture (revision)
const rows = [
  ["1. REGISTER", [["POST /register", "name, email, pwd"], ["@Valid DTO", "email exists? 409"], ["BCrypt encode", "password → hash"], ["users table", "role = USER"]]],
  ["2. LOGIN", [["POST /login", "email + password"], ["AuthManager", "→ DaoAuthProvider"], ["UserDetailsService", "+ PasswordEncoder"], ["JwtService", "access + refresh"]]],
  ["3. HAR REQUEST", [["Bearer token", "header mein"], ["JwtAuthFilter", "verify → context"], ["AuthorizationFilter", "URL rules"], ["@PreAuthorize", "→ Controller ✓"]]],
];
export const wholePicture = img(
  svg(920, 320,
    rows.map(([label, steps], r) => {
      const y = 20 + r * 100;
      return [
        box(20, y, 140, 64, [label], { cls: "acc" }),
        arrow([[160, y + 32], [180, y + 32]]),
        steps.map((s, i) => box(180 + i * 185, y, 165, 64, s, { cls: i === 3 ? "good" : "" })),
        [0, 1, 2].map((i) => arrow([[345 + i * 185, y + 32], [365 + i * 185, y + 32]])),
      ];
    }),
  ),
  "Poora system ek tasveer mein: interview se pehle bas yeh yaad karo"
);
