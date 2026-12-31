// Part 21: Interview Q&A. Cards: Front-end. Q(id): topic.question, as in questions.json.
import * as D from "./diagrams.mjs";
import { L, Q, F, j } from "./lang.mjs";

export const cards = [
  Q("17.1", {
    r: ["Hooks and lifecycle", "useEffect: [] = mount, [x] = when x changes, returned function = unmount"],
    a: L("Component ki zindagi: **paida (mount) → badla (update) → gaya (unmount)**. Class mein teen methods the, ab ek `useEffect` sab karta hai.", "The life of a component: **born (mount) → changes (update) → gone (unmount)**. A class had three methods; now one `useEffect` does it all."),
    table: [
      ["Class method", "Hook"],
      ["componentDidMount", "useEffect(fn, [])"],
      ["componentDidUpdate", "useEffect(fn, [id])"],
      ["componentWillUnmount", "The function returned from useEffect"],
      ["this.state", "useState"],
      ["shouldComponentUpdate", "React.memo"],
    ],
    code: j`function Clock({ city }) {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);     // after mount
    return () => clearInterval(id);                              // before unmount: no leak
  }, []);
  useEffect(() => { document.title = city; }, [city]);           // when city changes
  return <p>{city}: {time.toLocaleTimeString()}</p>;
}`,
    ct: "Mount, update, unmount",
    after: F(["**Rules of hooks?** Sirf top level pe (if / loop mein nahi), sirf component ya custom hook mein. React hooks ko **order** se pehchaanta hai.", "**Rules of hooks?** Only at the top level (not in an if / loop), only in components or custom hooks. React knows hooks by their **order**."],
      ["**Dev mein effect do baar?** StrictMode jaan-boojh ke karta hai, cleanup check karne ke liye.", "**The effect runs twice in development?** StrictMode does it on purpose to check your cleanup."]),
    say: L("'Hooks function components mein state aur side effects dete hain. useEffect empty array ke saath mount pe, dependencies ke saath update pe, aur return function cleanup ke liye unmount pe. Hooks hamesha top level pe call karta hoon.'", "'Hooks bring state and side effects to function components. useEffect with an empty array runs on mount, with dependencies on updates, and the returned function is the cleanup. I always call hooks at the top level.'") }),

  Q("17.2", {
    r: ["Angular: observer and RxJS", "Observable = stream over time, subscribe, pipe operators, unsubscribe"],
    a: L("**Observable** = newspaper: **subscribe** karo to aata rahega, band karna bhool gaye to bhi aata rahega (memory leak). Promise ek hi baar deta hai.", "An **Observable** = a newspaper: **subscribe** and it keeps coming; forget to stop and it still comes (memory leak). A Promise gives one value."),
    code: j`export class SearchComponent {
  search = new FormControl('');
  results$ = this.search.valueChanges.pipe(
    debounceTime(300),                                      // wait until typing stops
    distinctUntilChanged(),
    switchMap(q => this.http.get<Book[]>('/api/books', { params: { q: q ?? '' } }).pipe(   // cancels the old request
      catchError(() => of([]))))
  );
  constructor(private http: HttpClient) {}
}
<!-- the async pipe subscribes and unsubscribes for you -->
<li *ngFor="let b of results$ | async">{{ b.title }}</li>`,
    ct: "Live search",
    table: [
      ["Point", "Promise", "Observable"],
      ["Values", "One", "Zero to many"],
      ["Starts", "At once", "On subscribe (lazy)"],
      ["Cancel", "No", "unsubscribe()"],
      ["Operators", "then", "map, filter, switchMap, retry ..."],
    ],
    after: F(["**`switchMap` vs `mergeMap` vs `concatMap`?** Purana cancel / sab saath / ek ke baad ek.", "**`switchMap` vs `mergeMap` vs `concatMap`?** Cancel the old one / all together / one after the other."],
      ["**Subject vs BehaviorSubject?** BehaviorSubject naye subscriber ko **aakhri value** turant deta hai.", "**Subject vs BehaviorSubject?** A BehaviorSubject gives a new subscriber the **last value** at once."]),
    say: L("'Angular mein HttpClient, forms aur router Observables return karte hain: observer pattern. Component subscribe karta hai, operators se transform. Search ke liye debounceTime aur switchMap. Leak se bachne ko async pipe ya takeUntilDestroyed.'", "'In Angular HttpClient, forms and the router return Observables: the observer pattern. A component subscribes and transforms with operators. For search debounceTime and switchMap. To avoid leaks, the async pipe or takeUntilDestroyed.'") }),

  Q("17.3", {
    r: ["useEffect without an array", "Runs after every render; setState inside = endless loop"],
    a: L("Array nahi = **har render ke baad** chalega. Andar state badli to: render → effect → state → render... **infinite loop**.", "No array = it runs **after every render**. If it changes state: render → effect → state → render... an **endless loop**."),
    table: [
      ["Code", "Runs"],
      ["useEffect(fn)", "After every render"],
      ["useEffect(fn, [])", "Once after mount"],
      ["useEffect(fn, [a, b])", "After mount and when a or b changes"],
    ],
    code: j`useEffect(() => {
  fetch("/api/user").then(r => r.json()).then(setUser);     // BUG: setUser -> render -> fetch -> setUser ...
});
useEffect(() => { load({ page }); }, [{ page }]);           // BUG: a new object each render, so always "changed"
useEffect(() => { load({ page }); }, [page]);               // right`,
    ct: "Two classic bugs",
    after: F(["**Compare kaise hota hai?** `Object.is`: objects reference se. Isliye primitive ya `useMemo` wali value do.", "**How are they compared?** `Object.is`: objects by reference. So pass primitives or a value from `useMemo`."],
      ["**Dependency chhupa di to?** **Stale closure**: effect purani value dekhta hai. ESLint ka `exhaustive-deps` pakadta hai.", "**If you leave out a dependency?** A **stale closure**: the effect sees the old value. `exhaustive-deps` of ESLint finds it."]),
    say: L("'Bina dependency array effect har render ke baad chalta hai; andar setState ho to infinite loop. Empty array ek baar mount pe, values ke saath tab jab woh badlein, reference comparison se.'", "'Without a dependency array the effect runs after every render; with setState inside it is an infinite loop. An empty array means once on mount, values mean when they change, compared by reference.'") }),

  Q("17.4", {
    r: ["Prevent re-renders", "Keep state low, React.memo + useCallback / useMemo, stable keys, measure first"],
    a: L("Parent render hua to **saare bachche** bhi. Pehle **state neeche** le jao (jahan chahiye wahin), phir `React.memo`.", "When a parent renders, **all children** render too. First **move state down** (to where it is needed), then `React.memo`."),
    code: j`const Row = React.memo(function Row({ item, onDelete }) {          // renders only if its props change
  return <li>{item.name} <button onClick={() => onDelete(item.id)}>x</button></li>;
});

function List({ items, setItems, query }) {
  const visible = useMemo(() => items.filter(i => i.name.includes(query)), [items, query]);   // a value
  const onDelete = useCallback(id => setItems(xs => xs.filter(x => x.id !== id)), [setItems]); // a function
  return <ul>{visible.map(i => <Row key={i.id} item={i} onDelete={onDelete} />)}</ul>;
}`,
    ct: "memo, useMemo, useCallback together",
    how: [
      L("**Pehle naapo:** React DevTools Profiler.", "**Measure first:** React DevTools Profiler."),
      L("Context ko chhote contexts mein baanto: value badli to saare consumers render hote hain.", "Split a context into small ones: all consumers render when its value changes."),
      L("Lambi list: virtualization (`react-window`).", "Long lists: virtualization (`react-window`)."),
      L("`key` = id, index nahi.", "`key` = the ID, not the index."),
    ],
    after: F(["**`memo` kaam nahi kar raha?** Prop mein inline `{}` ya `() => ...`: har baar naya reference.", "**`memo` does not work?** An inline `{}` or `() => ...` as a prop: a new reference each time."],
      ["**React Compiler?** React 19 ke saath yeh memoization apne aap kar sakta hai.", "**The React Compiler?** With React 19 it can do this memoization for you."]),
    say: L("'Profiler se slow render dhundta hoon. State ko colocate karta hoon, child ko React.memo, functions ko useCallback aur mehnge calculations ko useMemo. Lists mein stable key aur virtualization. Har jagah memo nahi, kyunki uska bhi cost hai.'", "'I find slow renders with the Profiler. I colocate state, wrap children in React.memo, functions in useCallback and expensive calculations in useMemo. Stable keys and virtualization for lists. Not memo everywhere, because it has a cost too.'") }),

  Q("17.5", {
    r: ["Axios interceptors", "Code for every request / response: add the token, refresh on 401"],
    a: L("Interceptor = **society ka gate**: har aane-jaane wala yahin se. Token ek jagah lagao, 401 ek jagah sambhalo.", "An interceptor = the **gate of a housing society**: everybody passes it. Add the token in one place, handle a 401 in one place."),
    code: j`const api = axios.create({ baseURL: "/api", timeout: 5000 });
let refreshing = null;

api.interceptors.request.use(config => {
  const token = getAccessToken();                             // kept in memory
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});

api.interceptors.response.use(res => res, async err => {
  const req = err.config;
  if (err.response?.status === 401 && !req._retry) {
    req._retry = true;                                        // only once: no endless loop
    refreshing ??= axios.post("/auth/refresh").finally(() => { refreshing = null; });   // one refresh for all
    const { data } = await refreshing;                        // plain axios, so not intercepted
    setAccessToken(data.accessToken);
    return api(req);                                          // send the request again
  }
  return Promise.reject(err);
});`,
    ct: "Token and refresh",
    after: F(["**Axios vs fetch?** Axios: JSON apne aap, 4xx / 5xx pe error, interceptors, timeout. `fetch` 404 pe reject **nahi** karta: `res.ok` dekho.", "**Axios vs fetch?** Axios: automatic JSON, an error for 4xx / 5xx, interceptors, timeout. `fetch` does **not** reject on 404: check `res.ok`."],
      ["**5 requests ek saath 401?** Ek hi refresh: `refreshing` promise share.", "**Five requests get 401 together?** One refresh only: they share the `refreshing` promise."]),
    say: L("'Request interceptor mein access token header lagata hoon, response interceptor mein 401 pe refresh token se naya token lekar request ek baar retry. Concurrent 401 ke liye ek hi refresh promise share hota hai.'", "'The request interceptor adds the access token header; the response interceptor gets a new token on a 401 and retries the request once. For concurrent 401s one refresh promise is shared.'") }),

  Q("17.6", {
    r: ["Reduce bundle size", "Route-based lazy loading, tree shaking, lighter libraries, analyse, Brotli"],
    a: L("User ko pehle page ke liye **poora app mat bhejo**. Restaurant poora menu ek saath nahi parosta.", "Do not send the **whole app** for the first page. A restaurant does not serve the whole menu at once."),
    code: j`const Admin = lazy(() => import("./Admin"));                 // its own file, loaded when opened

<Suspense fallback={<Spinner />}>
  <Route path="/admin" element={<Admin />} />
</Suspense>

import debounce from "lodash/debounce";                       // not: import _ from "lodash"`,
    ct: "Code splitting",
    how: [
      L("**Analyse:** `rollup-plugin-visualizer` / `webpack-bundle-analyzer`: kaun mota hai?", "**Analyse:** `rollup-plugin-visualizer` / `webpack-bundle-analyzer`: what is large?"),
      L("Route-wise `lazy()`; chart / editor jaisi bhaari cheez zaroorat pe.", "`lazy()` per route; heavy parts such as charts and editors on demand."),
      L("moment → `dayjs`, icons ek-ek import.", "moment → `dayjs`, import icons one by one."),
      L("Production build + **Brotli / gzip**, CDN, file naam mein hash + lamba cache.", "A production build + **Brotli / gzip**, a CDN, hashed file names + long caching."),
      L("Images: WebP / AVIF, `loading=\"lazy\"`.", "Images: WebP / AVIF, `loading=\"lazy\"`."),
    ],
    say: L("'Bundle analyzer se bade packages dhundta hoon, route-based code splitting React.lazy se, tree shaking ke liye ES module imports, bhaari libraries replace, aur Brotli compression with CDN caching. CI mein size budget lagata hoon.'", "'I find large packages with a bundle analyzer, split code by route with React.lazy, use ES module imports for tree shaking, replace heavy libraries, and serve with Brotli and CDN caching. A size budget in CI keeps it small.'") }),

  Q("17.7", {
    r: ["Your front-end skills", "Say honestly: backend first, can build a screen, call APIs, read the code"],
    a: L("Backend role mein yeh sawaal **imaandaari** check karta hai. Level saaf bolo: kya **bana** sakte ho, kya sirf **padh** sakte ho.", "In a backend role this question checks **honesty**. Say your level clearly: what you can **build** and what you can only **read**."),
    table: [
      ["Level", "What to say"],
      ["Basics", "HTML, CSS, JavaScript: forms, fetch, DOM"],
      ["Can work with", "React: components, hooks, calling APIs"],
      ["Know about", "Angular / Redux / TypeScript: can read, small fixes"],
      ["My strength", "The API side: CORS, pagination, error format, JWT flow"],
    ],
    bad: [L("Resume mein 'React, Angular, Vue' likhna aur `useEffect` na bata paana.", "Writing 'React, Angular, Vue' in the resume and not being able to explain `useEffect`.")],
    say: L("'Main primarily backend developer hoon. Front end mein HTML, CSS, JavaScript aur React ke basics aate hain: component bana ke API integrate kar sakta hoon aur frontend team ke saath contract, CORS aur auth flow debug karta hoon. Zaroorat ho to jaldi seekh lunga.' (Apne sach ke hisaab se badlo.)", "'I am mainly a backend developer. On the front end I know HTML, CSS, JavaScript and the basics of React: I can build a component and connect an API, and I work with the front-end team on contracts, CORS and the auth flow. I can learn more quickly if needed.' (Change it to what is true for you.)") }),

  Q("17.8", {
    r: ["useState vs useEffect", "useState remembers a value; useEffect does work outside after render"],
    a: L("`useState` = **yaad rakhna** (badla to screen naya). `useEffect` = render ke baad **bahar ka kaam** (API, timer, title).", "`useState` = **remember** (a change draws the screen again). `useEffect` = **work outside** after rendering (API, timer, title)."),
    code: j`const [count, setCount] = useState(0);
useEffect(() => { document.title = "Clicks: " + count; }, [count]);

setCount(count + 1); setCount(count + 1);          // +1 only: both see the same old count
setCount(c => c + 1); setCount(c => c + 1);        // +2: uses the latest value

const total = price * qty;                         // calculate it: no useState + useEffect needed`,
    ct: "Both, and the usual mistakes",
    after: F(["**`setCount` ke turant baad `count`?** Purana hi. Naya **agle render** mein.", "**`count` right after `setCount`?** Still the old one. The new one comes in the **next render**."],
      ["**Object state?** Naya object do: `setUser({ ...user, name })`. Purane ko badla to render nahi hoga.", "**Object state?** Give a new object: `setUser({ ...user, name })`. Changing the old one does not render."]),
    say: L("'useState component ki state rakhta hai aur update pe re-render karta hai. useEffect render ke baad side effects chalata hai, dependencies ke hisaab se. State updates async batched hote hain, isliye previous value pe depend ho to functional update.'", "'useState holds the state of a component and re-renders on an update. useEffect runs side effects after the render, by its dependencies. State updates are batched, so I use a functional update when the new value depends on the previous one.'") }),

  Q("17.9", {
    r: ["Conditional rendering", "&&, ternary, early return; beware 0 && ..."],
    a: L("JSX mein `if` nahi likh sakte, par **expression** likh sakte ho: `&&`, `? :`, ya component ke shuru mein `return`.", "You cannot write `if` inside JSX, but you can use an **expression**: `&&`, `? :`, or an early `return`."),
    code: j`function Orders({ loading, error, items, isAdmin }) {
  if (loading) return <Spinner />;                       // early return: the cleanest
  if (error) return <p>Something went wrong</p>;
  return (
    <>
      {isAdmin && <button>Delete all</button>}
      {items.length > 0 ? <List items={items} /> : <p>No orders yet</p>}
    </>
  );
}
{items.length && <List items={items} />}                 // BUG: shows "0" for an empty list`,
    ct: "All the ways",
    after: F(["**CSS se chhupana vs render na karna?** `display: none` mein component zinda hai (state bachti hai); render na karo to unmount.", "**Hide with CSS vs not rendering?** With `display: none` the component lives (keeps its state); not rendering unmounts it."],
      ["**Admin button chhupana security hai?** Nahi, server pe check zaroori.", "**Is hiding the admin button security?** No, the server must check."]),
    say: L("'Loading aur error ke liye early return, do options ke liye ternary, ek ke liye &&. && ke left mein boolean rakhta hoon, warna 0 render ho jaata hai.'", "'Early return for loading and errors, a ternary for two options, && for one. I keep a boolean on the left of &&, otherwise 0 is rendered.'") }),

  Q("17.10", {
    r: ["Call an API from React", "useEffect + fetch, states loading / error / data, abort on unmount"],
    a: L("Teen state yaad rakho: **loading, error, data**. Aur chauthi cheez: component hat gaya to request **cancel**.", "Remember three states: **loading, error, data**. And a fourth thing: **cancel** the request when the component goes away."),
    code: j`function Books({ page }) {
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    const c = new AbortController();
    setState({ loading: true });
    fetch("/api/books?page=" + page, { signal: c.signal })
      .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })   // 404 is not an error for fetch
      .then(data => setState({ data }))
      .catch(e => { if (e.name !== "AbortError") setState({ error: e.message }); });
    return () => c.abort();                                    // page changed or component gone
  }, [page]);

  if (state.loading) return <p>Loading...</p>;
  if (state.error) return <p>{state.error}</p>;
  return <ul>{state.data.content.map(b => <li key={b.id}>{b.title}</li>)}</ul>;
}

// Real projects: TanStack Query does caching, retries and loading states
const { data, isPending, error } = useQuery({ queryKey: ["books", page], queryFn: () => getBooks(page) });`,
    ct: "fetch, then TanStack Query",
    after: F(["**CORS error?** Server pe origin allow karo, React mein theek nahi hota.", "**A CORS error?** Allow the origin on the server, it cannot be fixed in React."],
      ["**POST?** Event handler mein karo, `useEffect` mein nahi.", "**A POST?** Do it in the event handler, not in `useEffect`."]),
    say: L("'useEffect mein fetch ya axios, loading, error aur data states, response.ok check, aur cleanup mein AbortController. POST event handler se. Bade app mein TanStack Query, jo cache aur retry deta hai.'", "'fetch or axios in useEffect with loading, error and data states, a check of response.ok, and an AbortController in the cleanup. POST from the event handler. In larger apps TanStack Query, which gives caching and retries.'") }),

  Q("17.11", {
    r: ["Functional components", "A function that takes props and returns JSX; hooks give state"],
    a: L("Bas ek **JavaScript function**: props andar, JSX bahar. Class, `this`, `bind` ki zaroorat nahi.", "Just a **JavaScript function**: props in, JSX out. No class, no `this`, no `bind`."),
    code: j`function Price({ amount, currency = "INR" }) {           // props with a default
  return <b>{amount.toLocaleString("en-IN", { style: "currency", currency })}</b>;
}
<Price amount={499} />

class PriceOld extends React.Component {                   // the old way
  render() { return <b>{this.props.amount}</b>; }
}`,
    ct: "Function and class",
    table: [
      ["Point", "Function", "Class"],
      ["State", "useState", "this.state"],
      ["Lifecycle", "useEffect", "componentDidMount ..."],
      ["Reuse of logic", "Custom hooks", "HOC, render props"],
      ["Today", "The standard", "Old code; error boundaries still need it"],
    ],
    after: F(["**Pure hona chahiye?** Haan: same props → same JSX, render ke andar API call ya state change nahi.", "**Should it be pure?** Yes: same props → same JSX, no API calls or state changes while rendering."]),
    say: L("'Functional component ek JavaScript function hai jo props leta aur JSX return karta hai. Hooks ke baad state aur side effects bhi isi mein, isliye yahi standard hai. Class sirf legacy code aur error boundary ke liye.'", "'A functional component is a JavaScript function that takes props and returns JSX. With hooks it also has state and side effects, so it is the standard. Classes only for legacy code and error boundaries.'") }),

  Q("17.12", {
    r: ["Virtual DOM", "A JS copy; React diffs old and new, changes only the difference; keys matter"],
    a: L("Ghar rang karne se pehle **naksha** compare karo: sirf jo deewar badli wahi rang karo. Virtual DOM = naksha (JS objects), real DOM = ghar.", "Before painting a house compare the **plans** and paint only the wall that changed. The virtual DOM = the plan (JS objects), the real DOM = the house."),
    fig: D.vdom,
    pts: [
      L("State badli → naya virtual DOM → purane se **diff** → real DOM mein kam se kam badlav.", "State changes → a new virtual DOM → **diff** with the old one → the fewest changes in the real DOM."),
      L("**Alag type** (`div` → `span`): poora hissa naya banta hai. **Same type**: sirf badle attributes.", "**Different type** (`div` → `span`): that part is built again. **Same type**: only the changed attributes."),
      L("List mein **`key`** batata hai kaun kaun hai.", "In a list the **`key`** tells who is who."),
    ],
    after: F(["**Index ko key kyun nahi?** Shuru mein item joda to sab keys khisak jaati hain: galat input value, extra renders.", "**Why not the index as key?** If you add an item at the start all keys shift: wrong input values and extra renders."],
      ["**Virtual DOM hamesha fast?** Seedhe DOM se fast nahi, par **kaafi fast** aur code aasan. Svelte / Solid iske bina chalte hain.", "**Is the virtual DOM always faster?** Not faster than perfect direct DOM code, but **fast enough** with simpler code. Svelte / Solid work without it."],
      ["**Fiber?** React ka engine jo kaam ko tukdon mein todta hai, taaki typing na atke.", "**Fiber?** The React engine that splits work into pieces so typing stays smooth."]),
    say: L("'Virtual DOM UI ka JavaScript representation hai. State change pe React naya tree banata, purane se diff karta (reconciliation) aur sirf farak real DOM pe lagata hai. Alag element type pe subtree rebuild, lists mein stable keys zaroori.'", "'The virtual DOM is a JavaScript representation of the UI. On a state change React builds a new tree, diffs it with the old one (reconciliation) and applies only the difference to the real DOM. A different element type rebuilds the subtree, and lists need stable keys.'") }),

  Q("17.13", {
    r: ["Custom hook", "A function named use... that uses other hooks: reuse logic, not UI"],
    a: L("Jo logic 3 components mein copy ho raha hai, use aise function mein nikaalo jiska naam `use` se shuru ho.", "Logic that is copied in 3 components goes into a function whose name starts with `use`."),
    code: j`function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);                        // typed again: start over
  }, [value, delay]);
  return debounced;
}

function Search() {
  const [text, setText] = useState("");
  const query = useDebounce(text);                        // changes 300 ms after the last key
  useEffect(() => { if (query) search(query); }, [query]);
  return <input value={text} onChange={e => setText(e.target.value)} />;
}`,
    ct: "useDebounce",
    after: F(["**Do components ek hi hook use karein to state share?** Nahi, dono ki **apni** state. Share ke liye Context / store.", "**Two components use the same hook: is the state shared?** No, each has its **own**. To share use Context / a store."],
      ["**Naam `use` se kyun?** ESLint hook rules tabhi check karta hai.", "**Why the name `use`?** ESLint checks the rules of hooks only then."]),
    say: L("'Haan, useDebounce search box ke liye: value aur delay leta hai, setTimeout effect mein, cleanup mein clear. Isse har keystroke pe API call nahi hoti. Custom hook logic share karta hai, state nahi.'", "'Yes, useDebounce for a search box: it takes a value and a delay, sets a timeout in an effect and clears it in the cleanup, so there is no API call per key. A custom hook shares logic, not state.'") }),

  Q("17.14", {
    r: ["Promises vs callbacks", "Callbacks nest; promises chain with one catch; async / await reads like normal code"],
    a: L("**Callback** = 'ho jaaye to phone karna'. Andar andar 4 callbacks = **callback hell**. **Promise** = token jo baad mein result dega; chain karo, error ek jagah.", "A **callback** = 'call me when it is done'. Four inside each other = **callback hell**. A **promise** = a token that gives the result later; chain it, with errors in one place."),
    code: j`getUser(1, (e, user) => {                                       // callback hell
  if (e) return fail(e);
  getOrders(user.id, (e, orders) => { if (e) return fail(e); /* deeper ... */ });
});

getUser(1).then(u => getOrders(u.id)).then(show).catch(fail);   // promise: flat, one catch

async function load() {                                         // async / await: the same promises
  try { const u = await getUser(1); show(await getOrders(u.id)); }
  catch (e) { fail(e); }
}

const [a, b] = await Promise.all([getA(), getB()]);             // together; fails if one fails
const all = await Promise.allSettled([getA(), getB()]);         // waits for all, never fails`,
    ct: "Three generations",
    codes: [{ t: "Classic question: what is the order?", x: j`console.log(1);
setTimeout(() => console.log(2), 0);
Promise.resolve().then(() => console.log(3));
console.log(4);
// 1 4 3 2: normal code, then microtasks (promises), then timers` }],
    after: F(["**Java mein yeh kya hai?** `CompletableFuture`: `thenApply` = then, `exceptionally` = catch.", "**What is this in Java?** `CompletableFuture`: `thenApply` = then, `exceptionally` = catch."],
      ["**States?** pending → fulfilled ya rejected, ek hi baar.", "**The states?** pending → fulfilled or rejected, only once."]),
    say: L("'Callback mein nesting aur har level pe error handling. Promise future value ka object hai jo chain hota hai aur ek catch se error pakadta hai. async/await promises pe syntax hai. Parallel calls ke liye Promise.all.'", "'Callbacks mean nesting and error handling on every level. A promise is an object for a future value that can be chained, with one catch for errors. async/await is syntax over promises. For parallel calls Promise.all.'") }),

  Q("17.15", {
    r: ["Redux", "One global store; dispatch action, pure reducer returns new state"],
    a: L("Bahut saare components ko **same data** chahiye (user, cart) to props 6 level neeche bhejne ke bajay ek **central store**.", "When many components need the **same data** (user, cart), use one **central store** instead of passing props down 6 levels."),
    fig: D.reduxPic,
    code: j`const cart = createSlice({
  name: "cart",
  initialState: { items: [] },
  reducers: {
    add: (state, action) => { state.items.push(action.payload); },              // Immer makes a new state
    remove: (state, action) => { state.items = state.items.filter(i => i.id !== action.payload); },
  },
});
export const { add, remove } = cart.actions;
const store = configureStore({ reducer: { cart: cart.reducer } });

const count = useSelector(s => s.cart.items.length);
const dispatch = useDispatch();
<button onClick={() => dispatch(add(book))}>Cart ({count})</button>`,
    ct: "Redux Toolkit",
    table: [
      ["Need", "Use"],
      ["State of one component", "useState"],
      ["Theme, user: changes rarely", "Context"],
      ["Large, often changing shared state", "Redux Toolkit / Zustand"],
      ["Data from the server", "TanStack Query / RTK Query"],
    ],
    after: F(["**Reducer pure kyun?** Same state + action → same result: test aur time-travel debugging aasan. API call middleware (thunk) mein.", "**Why must a reducer be pure?** Same state + action → same result: easy tests and time-travel debugging. API calls go into middleware (thunk)."]),
    say: L("'Redux global state ek store mein rakhta hai. Component action dispatch karta hai, pure reducer naya state deta hai, aur useSelector wale components re-render hote hain. Predictable aur debug karna aasan. Chhote app mein Context kaafi hai; Redux Toolkit use karta hoon.'", "'Redux keeps global state in one store. A component dispatches an action, a pure reducer returns the new state, and components with useSelector re-render. It is predictable and easy to debug. For a small app Context is enough; I would use Redux Toolkit.'") }),

  Q("17.16", {
    r: ["Hooks, props, state", "Props come from the parent (read-only); state is my own; hooks = tools for functions"],
    a: L("**Props** = mummy-papa ne diya (badal nahi sakte). **State** = apni jeb ka paisa (khud badlo). **Hooks** = jeb lagane ka tareeka.", "**Props** = given by your parents (you cannot change them). **State** = the money in your own pocket. **Hooks** = the way to get a pocket."),
    table: [
      ["Point", "Props", "State"],
      ["From", "The parent", "The component itself"],
      ["Can I change it?", "No", "Yes, with the setter"],
      ["Change causes a render", "Yes (parent renders)", "Yes"],
      ["Java comparison", "Method parameters", "Private fields"],
    ],
    code: j`function Counter({ start, onChange }) {              // props
  const [n, setN] = useState(start);                 // hook -> state
  const inc = () => { setN(n + 1); onChange(n + 1); };   // child tells the parent through a function prop
  return <button onClick={inc}>{n}</button>;
}
<Counter start={5} onChange={v => console.log(v)} />`,
    ct: "All three",
    after: F(["**Child se parent ko data?** Function prop. **Do bhai components share?** State ko common parent mein uthao (lifting state up).", "**Data from child to parent?** A function prop. **Two siblings share it?** Lift the state up to the common parent."],
      ["**Common hooks?** useState, useEffect, useContext, useRef, useMemo, useCallback, useReducer.", "**Common hooks?** useState, useEffect, useContext, useRef, useMemo, useCallback, useReducer."]),
    say: L("'Props parent se aate hain aur read-only hain; state component ki apni mutable data hai jo setter se badalti hai. Hooks woh functions hain jo functional components ko state, effects aur context dete hain.'", "'Props come from the parent and are read-only; state is the component's own data, changed with a setter. Hooks are functions that give functional components state, effects and context.'") }),

  Q("17.17", {
    r: ["JavaScript vs TypeScript", "TS = JS + static types, checked at compile time, removed at runtime"],
    a: L("JS mein galti **chalne pe** dikhti hai, TS mein **likhte waqt**. Java walon ko TS apna lagta hai.", "In JS you see a mistake **when it runs**, in TS **while you type**. TS feels familiar to Java developers."),
    code: j`function total(items) { return items.reduce((s, i) => s + i.price, 0); }     // JS: total("abc") fails at runtime

interface Item { id: number; name: string; price: number; note?: string }    // ? = optional
function sum(items: Item[]): number { return items.reduce((s, i) => s + i.price, 0); }
sum("abc");                                                                  // compile error

type Status = "NEW" | "PAID" | "CANCELLED";                                  // union type
function show(x: string | number) { return typeof x === "string" ? x.trim() : x.toFixed(2); }   // narrowing`,
    ct: "The same code in JS and TS",
    table: [
      ["Point", "JavaScript", "TypeScript"],
      ["Types", "Dynamic", "Static, optional"],
      ["Errors found", "At runtime", "At compile time"],
      ["Browser runs it", "Yes", "No: compiled to JS first"],
      ["Typing", "-", "Structural: the same shape is enough (Java: by name)"],
    ],
    after: F(["**API ka data galat aaye to TS bachayega?** Nahi, types runtime pe hote hi nahi. `zod` se validate karo.", "**Does TS protect you from wrong API data?** No, types do not exist at runtime. Validate with `zod`."],
      ["**`any` vs `unknown`?** `any` check band kar deta hai; `unknown` use karne se pehle check maangta hai.", "**`any` vs `unknown`?** `any` switches checking off; `unknown` forces a check before use."]),
    say: L("'TypeScript JavaScript ka superset hai static types ke saath; compile hoke JS banta hai. Fayda: errors jaldi, better IDE support aur safe refactoring. Runtime pe types nahi hote, isliye external data validate karna padta hai.'", "'TypeScript is a superset of JavaScript with static types; it compiles to JS. The benefits: early errors, better IDE support and safe refactoring. Types do not exist at runtime, so external data must be validated.'") }),
];
