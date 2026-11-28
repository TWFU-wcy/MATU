import type { DomainEn } from "./onboarding-domains-en-types";

export const ONBOARDING_DOMAINS_EN_A: Record<string, DomainEn> = {
  sql: {
    title: "SQL & relational databases",
    tagline: "Table design, primary keys, NULL three-valued logic, JOINs and aggregation.",
    scenario: "Database course labs / business reporting / SQL interviews",
    sandboxLabel: "Real SQLite in your browser",
    questions: {
      "sql-diag-concept": {
        conceptTag: "Primary keys and NULL semantics",
        prompt:
          "In `users(id, email)`, some users have `email` set to `NULL`. What does `SELECT * FROM users WHERE email = NULL;` return?",
        options: [
          "A. Every row whose email is empty",
          "B. Zero rows, because any value compared to NULL with = yields UNKNOWN",
          "C. Rows whose email is the empty string ''",
          "D. The database raises a syntax error",
        ],
        correctOptionIndex: 1,
        sampleBeginnerAnswer:
          "A. I think it returns every row where email is NULL, because both sides are NULL and should be equal.",
        sampleProficientAnswer:
          "B. Zero rows. NULL means unknown, so = NULL evaluates to UNKNOWN and WHERE keeps only TRUE. You must write email IS NULL.",
      },
      "sql-diag-boundary": {
        conceptTag: "LEFT JOIN and the WHERE filter trap",
        prompt:
          "You want to keep every customer, including those without orders: `SELECT c.id, o.amount FROM customers c LEFT JOIN orders o ON c.id = o.cid WHERE o.status = 'paid';`. What happens?",
        options: [
          "A. Customers without orders are kept, with amount shown as NULL",
          "B. Customers without orders are filtered out by WHERE, so LEFT JOIN degrades to INNER JOIN",
          "C. Every order is multiplied by the customer count, producing a Cartesian product",
          "D. Only the sort order changes; the row count is unaffected",
        ],
        correctOptionIndex: 1,
        sampleBeginnerAnswer:
          "A. Since I wrote LEFT JOIN, all customers without orders should be kept.",
        sampleProficientAnswer:
          "B. The right-side status is NULL for those customers and WHERE drops them, which degrades the join to INNER JOIN. Move o.status = 'paid' into the ON clause.",
      },
      "sql-diag-app": {
        conceptTag: "Grouped aggregation and HAVING",
        prompt:
          "You want total paid order amount per region, keeping only regions where the total is at least 1000. Where should `SUM(amount) >= 1000` go?",
        options: [
          "A. In WHERE, combined with status = 'paid' using AND",
          "B. After GROUP BY, in a HAVING clause",
          "C. In ORDER BY as a filter",
          "D. In SELECT using an alias that filters automatically",
        ],
        correctOptionIndex: 1,
        sampleBeginnerAnswer:
          "A. I usually put every filter in WHERE, so AND SUM(amount) >= 1000 should work.",
        sampleProficientAnswer:
          "B. WHERE runs before GROUP BY and cannot use aggregates. Filter status='paid' in WHERE, GROUP BY region, then HAVING SUM(amount) >= 1000.",
      },
    },
  },
  python: {
    title: "Python programming & engineering",
    tagline: "Object references, mutable default arguments, data structures and exceptions.",
    scenario: "Scripting / data processing / FastAPI & Django backends",
    sandboxLabel: "Real Pyodide in your browser",
    questions: {
      "python-diag-concept": {
        conceptTag: "Mutable vs immutable references",
        prompt:
          "After `a = [1, 2]; b = a; b.append(3)`, what is `a`? And with `x = 10; y = x; y += 1`, does `x` change?",
        options: [
          "A. a becomes [1, 2, 3] and x becomes 11",
          "B. a stays [1, 2] and x stays 10",
          "C. a becomes [1, 2, 3] while x stays 10",
          "D. a stays [1, 2] while x becomes 11",
        ],
        correctOptionIndex: 2,
        sampleBeginnerAnswer:
          "B. b = a probably copies the list, so changing b should not affect a.",
        sampleProficientAnswer:
          "C. A list is mutable, so a and b point to the same object and append changes a to [1, 2, 3]. An int is immutable, so y += 1 rebinds y and x stays 10.",
      },
      "python-diag-boundary": {
        conceptTag: "Mutable default argument trap",
        prompt:
          "Given `def add_item(v, buf=[]): buf.append(v); return buf`, what does the second call `add_item(2)` return after `add_item(1)`?",
        options: [
          "A. [2], because each call creates a fresh empty list",
          "B. [1, 2], because the default list is created once at definition time and shared across calls",
          "C. It raises TypeError",
          "D. None",
        ],
        correctOptionIndex: 1,
        sampleBeginnerAnswer:
          "A. Every call without buf should reinitialize it to an empty list, so the second call returns [2].",
        sampleProficientAnswer:
          "B. It returns [1, 2]. Default values are evaluated once at definition time and the same list instance is reused. Use buf=None and create the list inside the function.",
      },
      "python-diag-app": {
        conceptTag: "Counting with dicts and precise exception handling",
        prompt:
          "When counting word frequencies you want to avoid KeyError and only catch specific errors while parsing numbers from a file. Which approach is safest?",
        options: [
          "A. Use a bare `except:` to swallow everything and `counts[w] += 1`",
          "B. Use `counts[w] = counts.get(w, 0) + 1` (or Counter) and catch specific `ValueError / FileNotFoundError`",
          "C. Iterate over all dict keys() on every lookup",
          "D. Disable Python's exception machinery",
        ],
        correctOptionIndex: 1,
        sampleBeginnerAnswer:
          "A. A try ... except: pass that catches everything is the easiest way to stop the errors.",
        sampleProficientAnswer:
          "B. dict.get(w, 0) + 1 or collections.Counter avoids KeyError, and exception handlers should catch ValueError/OSError precisely instead of a bare except that hides real bugs.",
      },
    },
  },
  go: {
    title: "Go & concurrent backends",
    tagline: "Slice backing arrays, nil interfaces and goroutine concurrency.",
    scenario: "Microservice backends / cloud-native infrastructure / high-concurrency APIs",
    sandboxLabel: "Code bench + AI reasoning",
    questions: {
      "go-diag-concept": {
        conceptTag: "Slices sharing a backing array",
        prompt:
          "Given `s := make([]int, 2, 4)`, then `s2 := append(s, 9)` and `s2[0] = 99`. What is `s[0]`?",
        options: [
          "A. Still 0, because append always copies into a new backing array",
          "B. 99, because capacity was sufficient so no reallocation occurred and s and s2 share the array",
          "C. It fails to compile; a slice cannot be referenced twice",
          "D. A runtime panic for out-of-bounds",
        ],
        correctOptionIndex: 1,
        sampleBeginnerAnswer:
          "A. append returns a new slice s2, so changing s2[0] should not affect s.",
        sampleProficientAnswer:
          "B. cap=4 means no reallocation, so s and s2 share the same backing array and writing s2[0] also changes s[0]. Use a full slice expression or copy to isolate them.",
      },
      "go-diag-boundary": {
        conceptTag: "The nil interface trap",
        prompt:
          "A function returns `error` but does `var p *MyErr = nil; return p`. What does the caller see for `if err != nil`?",
        options: [
          "A. false, because the pointer value itself is nil",
          "B. true, because the interface carries the concrete type `*MyErr` even though its data pointer is nil",
          "C. Compilation rejects returning a nil pointer",
          "D. It depends on whether CGO is enabled",
        ],
        correctOptionIndex: 1,
        sampleBeginnerAnswer:
          "A. p itself is nil, so after returning it err == nil should hold.",
        sampleProficientAnswer:
          "B. err != nil is true. A Go interface is a (type, data) pair; an interface holding type *MyErr is not nil. Return nil explicitly instead.",
      },
      "go-diag-app": {
        conceptTag: "Goroutines and channel coordination",
        prompt:
          "You start 10 goroutines fetching an API. The main goroutine reads only the first result from an unbuffered channel and returns. What happens to the other nine sends?",
        options: [
          "A. They are garbage-collected immediately with no side effects",
          "B. The other nine goroutines block forever on send, leaking goroutines",
          "C. The channel grows an unlimited buffer automatically",
          "D. The main goroutine panics",
        ],
        correctOptionIndex: 1,
        sampleBeginnerAnswer:
          "A. After the function returns, those child goroutines should be destroyed automatically.",
        sampleProficientAnswer:
          "B. They block forever on the unbuffered channel and leak. Use a buffered channel or cancel through context.Done.",
      },
    },
  },
  java: {
    title: "Java & Spring backends",
    tagline: "Object equality, concurrent modification, thread pools and transaction boundaries.",
    scenario: "Enterprise backends / Java interviews / Spring Boot",
    sandboxLabel: "Code bench + AI reasoning",
    questions: {
      "java-diag-concept": {
        conceptTag: "equals vs == and Integer caching",
        prompt:
          "Given `Integer a = 100, b = 100; Integer c = 200, d = 200;`, what do `a == b` and `c == d` yield?",
        options: ["A. true, true", "B. false, false", "C. true, false (IntegerCache covers only -128..127 by default)", "D. false, true"],
        correctOptionIndex: 2,
        sampleBeginnerAnswer: "A. The numbers are equal, so == should be true for both.",
        sampleProficientAnswer:
          "C. == compares references. Integer caches -128..127, so 100 reuses one object (true) while 200 creates new objects (false). Compare values with Objects.equals.",
      },
      "java-diag-boundary": {
        conceptTag: "Removing elements inside foreach",
        prompt: "What usually happens if you call `list.remove(s)` inside `for (String s : list)`?",
        options: [
          "A. It safely removes every matching element",
          "B. It throws ConcurrentModificationException because modCount differs from expectedModCount",
          "C. It fails at compile time",
          "D. It converts the List into a Set",
        ],
        correctOptionIndex: 1,
        sampleBeginnerAnswer: "A. I often call list.remove inside for loops and it seems to work.",
        sampleProficientAnswer:
          "B. The enhanced for uses an iterator with fail-fast checks; list.remove changes modCount and throws ConcurrentModificationException. Use removeIf or Iterator.remove.",
      },
      "java-diag-app": {
        conceptTag: "Spring transaction boundaries and thread pools",
        prompt:
          "In a Spring `@Service`, a non-transactional method `a()` calls `this.b()` where `b()` is `@Transactional`. Does the transaction take effect?",
        options: [
          "A. Yes, @Transactional always starts a transaction",
          "B. No by default, because the self-call bypasses the proxy used by AOP",
          "C. Only on MySQL",
          "D. It is automatically upgraded to a distributed transaction",
        ],
        correctOptionIndex: 1,
        sampleBeginnerAnswer:
          "A. If b() has @Transactional, calling it should start a transaction automatically.",
        sampleProficientAnswer:
          "B. With proxy-based AOP, this.b() bypasses the proxy and the transaction does not apply. Split the method into another bean or use TransactionTemplate.",
      },
    },
  },
  nodejs: {
    title: "Node.js backends & APIs",
    tagline: "Event loop micro/macrotasks, async error handling and request idempotency.",
    scenario: "BFFs / full-stack Next.js APIs / high-concurrency I/O services",
    sandboxLabel: "Real JS sandbox",
    questions: {
      "nodejs-diag-concept": {
        conceptTag: "Event loop: microtasks vs macrotasks",
        prompt:
          "What is the output order of `setTimeout(() => console.log('T'), 0); Promise.resolve().then(() => console.log('P')); console.log('S');`?",
        options: ["A. S -> T -> P", "B. S -> P -> T", "C. T -> P -> S", "D. P -> S -> T"],
        correctOptionIndex: 1,
        sampleBeginnerAnswer: "A. setTimeout has 0 delay and comes first, so S -> T -> P.",
        sampleProficientAnswer:
          "B. Synchronous S runs first, microtasks (Promise.then) drain before the next macrotask, so P comes before the timer T.",
      },
      "nodejs-diag-boundary": {
        conceptTag: "async/await error handling trap",
        prompt:
          "In `try { return doAsync(); } catch (e) { handle(e); }` (note: no `await`), if `doAsync()` rejects, does the catch run?",
        options: [
          "A. Yes, anything inside try of an async function is caught",
          "B. No. Without await the rejected Promise is returned to the caller, bypassing the catch",
          "C. The error silently becomes undefined",
          "D. Node.js adds await automatically",
        ],
        correctOptionIndex: 1,
        sampleBeginnerAnswer:
          "A. It is already inside try/catch, so an error from doAsync should be caught.",
        sampleProficientAnswer:
          "B. Without await the try block returns the Promise itself, so this catch never sees the rejection. Write return await doAsync().",
      },
      "nodejs-diag-app": {
        conceptTag: "Request throttling and idempotency",
        prompt:
          "A charge/deduct endpoint times out on a weak network and the client retries. How do you prevent double charging?",
        options: [
          "A. Disabling the button on the client is enough",
          "B. The client sends a unique `clientRequestId`; the server uses a unique constraint to insert an idempotency record before atomically deducting",
          "C. Change the HTTP method from POST to GET",
          "D. Shorten the server timeout to 1 second",
        ],
        correctOptionIndex: 1,
        sampleBeginnerAnswer:
          "A. Disabling the submit button after the first click prevents a second click.",
        sampleProficientAnswer:
          "B. Retries, multiple tabs and replays bypass client buttons. Enforce idempotency on the server with a unique clientRequestId and an atomic deduction.",
      },
    },
  },
  "frontend-web": {
    title: "HTML / CSS / JS fundamentals",
    tagline: "DOM event delegation, closures and this, debounce/throttle and async races.",
    scenario: "Frontend fundamentals / interaction work / interview exercises",
    sandboxLabel: "Real JS sandbox",
    questions: {
      "fe-diag-concept": {
        conceptTag: "Event bubbling and delegation",
        prompt:
          "A list of 500 buttons needs click handling. Binding one listener on the `<ul>` and resolving the button with `event.target.closest('button')` mainly gives you what?",
        options: [
          "A. Fewer listeners in memory, and dynamically added items need no rebinding",
          "B. It bypasses the browser same-origin policy",
          "C. Clicks stop bubbling",
          "D. It only works with jQuery",
        ],
        correctOptionIndex: 0,
        sampleBeginnerAnswer:
          "C. Binding on the parent is mainly to stop bubbling, I am not sure about dynamic items.",
        sampleProficientAnswer:
          "A. Delegation uses bubbling to replace 500 listeners with one, saving memory, and dynamically inserted children work automatically.",
      },
      "fe-diag-boundary": {
        conceptTag: "Closures, loop variables and this",
        prompt: "What does `for (var i = 0; i < 3; i++) { setTimeout(() => console.log(i), 0); }` print?",
        options: [
          "A. 0, 1, 2",
          "B. 3, 3, 3 (var has no block scope, so all callbacks share the final i = 3)",
          "C. undefined, undefined, undefined",
          "D. ReferenceError",
        ],
        correctOptionIndex: 1,
        sampleBeginnerAnswer: "A. The loop goes 0, 1, 2, so setTimeout should print 0, 1, 2.",
        sampleProficientAnswer:
          "B. It prints 3 three times. var is function-scoped and the loop has finished when the callbacks run. Use let for a per-iteration binding.",
      },
      "fe-diag-app": {
        conceptTag: "Search debounce and async races",
        prompt:
          "A search box debounces 300ms. The user searches 'a' (slow, returns after 1s) then 'ab' (fast, 200ms). The stale response arrives last and overwrites the new results. How do you fix it properly?",
        options: [
          "A. Increase the debounce to 500ms and the race disappears",
          "B. Cancel the previous request with `AbortController`, or ignore stale responses via an incrementing request id",
          "C. Use synchronous XMLHttpRequest to block the page",
          "D. Disable the browser cache",
        ],
        correctOptionIndex: 1,
        sampleBeginnerAnswer:
          "A. A longer debounce, say 500ms, should prevent old results from overwriting new ones.",
        sampleProficientAnswer:
          "B. Debounce reduces frequency but cannot order in-flight responses. Abort the previous request with AbortController or discard responses that are not the latest requestId.",
      },
    },
  },
  "react-ts": {
    title: "React & TypeScript",
    tagline: "List keys, useEffect closure traps, type narrowing and render performance.",
    scenario: "Modern frontend engineering / Next.js full stack / component architecture",
    sandboxLabel: "JS sandbox / reasoning",
    questions: {
      "react-diag-concept": {
        conceptTag: "List keys and state reuse",
        prompt:
          "In a list that supports insertion/removal in the middle and whose items hold `<input>` state, why should you avoid the array index as the React `key`?",
        options: [
          "A. React forbids numeric keys",
          "B. Inserting or removing shifts indices, so React reuses the wrong component instances and stale input state leaks into neighbors",
          "C. Using index makes the page go blank",
          "D. It only affects CSS colors, not state",
        ],
        correctOptionIndex: 1,
        sampleBeginnerAnswer:
          "D. I use index as the key to silence the warning and it seems fine as long as there is no error.",
        sampleProficientAnswer:
          "B. Inserting at the head shifts every later index, so React reuses old DOM and state under the same key and input values move to the wrong rows. Use stable business IDs.",
      },
      "react-diag-boundary": {
        conceptTag: "useEffect stale closures and dependencies",
        prompt:
          "In `useEffect(() => { const id = setInterval(() => setCount(count + 1), 1000); return () => clearInterval(id); }, [])` with count starting at 0, what does the page show after 3 seconds?",
        options: [
          "A. 3",
          "B. It stays at 1, because the empty-dependency closure captured count = 0",
          "C. 6",
          "D. 0",
        ],
        correctOptionIndex: 1,
        sampleBeginnerAnswer: "A. The timer adds one per second, so after 3 seconds it shows 3.",
        sampleProficientAnswer:
          "B. It stays at 1. The empty dependency array keeps the initial count = 0 in the closure, so every tick calls setCount(0 + 1). Use the functional update setCount(c => c + 1).",
      },
      "react-diag-app": {
        conceptTag: "TypeScript discriminated unions",
        prompt:
          "Given `type Result = { ok: true; data: string } | { ok: false; error: string }`, what is the safest way to read `result.data` in a component?",
        options: [
          "A. Cast with `(result as any).data`",
          "B. Narrow with `if (result.ok)` before reading `result.data`, no assertion needed",
          "C. Use `result.data!` to skip the check",
          "D. Turn off strict mode in tsconfig",
        ],
        correctOptionIndex: 1,
        sampleBeginnerAnswer:
          "A. Casting to any is fastest when TypeScript complains; I know data exists at runtime.",
        sampleProficientAnswer:
          "B. The ok literal discriminates the union, so `if (result.ok)` gives full compile-time narrowing and avoids touching the error branch.",
      },
    },
  },
};
