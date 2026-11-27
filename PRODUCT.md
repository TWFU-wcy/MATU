# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary users:** Computer science students and programming learners preparing for coursework, technical interviews, or hands-on coding proficiency who want structured mastery rather than copy-pasted answers.
- **Secondary evaluation context:** Competition reviewers and instructors (`2026 Qoder 高校创造力大赛` / Tianchi `532536` StudyHack track) who need to verify the full end-to-end learning workflow quickly without account registration.

## Product Purpose

**码途 (MATU)** helps learners move from surface familiarity ("I read the AI's answer and thought I understood") to verified mastery across programming and CS fundamentals. Instead of dumping solutions, it diagnoses a learner's starting level in three targeted questions, arranges a focused 5–6 node prerequisite roadmap, guides understanding through Socratic questioning paired with an in-browser code sandbox, and tracks misconceptions in a spaced-repetition review queue until resolved.

Success means a learner can enter without friction, pinpoint real knowledge gaps, prove understanding across concept, boundary, and application checks, and clear recurring misconceptions with verifiable reasoning.

## Positioning

- **No-spoiler two-step Socratic engine:** Every chat evaluation runs a strict 9-field JSON diagnostic assessment (with server-side evidence ID validation against prompt injection) before streaming a tiered Socratic hint (`Tier 0–3`), refusing to hand over complete answers prematurely.
- **Zero-cost local 14-domain calibration + custom AI diagnostics:** 14 core CS disciplines ship with 42 built-in 3-step diagnostic questions (concept, boundary, application) at zero LLM cost, while custom topics dynamically generate diagnostic quizzes and 5–6 node acyclic DAG roadmaps via `/api/onboarding`.
- **Three-dimensional mastery + tiered in-browser sandbox:** Mastery (`0–100`) requires independent evidence across **概念 (30)**, **边界 (30)**, and **应用 (40)**, paired with real browser execution (`sql.js` WebAssembly for SQL, sandboxed `iframe` for Web JS/HTML, lazy-loaded Pyodide for Python) or CodeMirror 6 + AI dry-run deduction for systems/backend languages.
- **Real AI misconception clearing:** Mistakes exposed during learning automatically populate `/review`, where learners re-answer against live AI evaluation to advance through a `1 → 3 → 7 → 14` day retention schedule.

## Operating Context

- **Current branch boundary (`competition-qoder`):** Static-exported Next.js frontend (`spa: true` on Qoder Sites) backed by a same-origin Deno Edge Function gateway (`/api/chat`, `/api/onboarding`).
- **Four-route no-login flow:** `/` (entry & 10-second Socratic trial) → `/setup` (14-domain or custom 3-question calibration & roadmap generation) → `/learn` (3-pane / adaptive knowledge tree, Socratic tutor, and code sandbox) → `/review` (due misconception queue & spaced-repetition checks).
- **Judge / demo conveniences:** Preset beginner/proficient sample answers in `/setup`, quick-reply scaffolds in `/learn`, and typical misconception injection + sample responses in `/review` allow rapid walkthroughs alongside real learner input.

## Capabilities and Constraints

- **Guest quota & BYOK fallback:** Unauthenticated visitors share **15 free AI turns** across `/learn` and `/review` (diagnostic calibration for the 14 built-in domains and local sandbox runs consume **0** turns). After exhaustion or rate-limiting, learners can supply an in-memory Bring-Your-Own API Key (Alibaba Cloud Bailian / DashScope or DeepSeek; never persisted to disk or browser storage).
- **Server-side abuse & secret isolation:** All platform model keys, signing secrets, IP sliding-window limits, and `DAILY_GLOBAL_BUDGET_CNY` atomic reserve/settle/release controls stay strictly in server/Edge Function memory and environment variables—never exposed via `NEXT_PUBLIC_` or static `out/` bundles.
- **Scope exclusions for this branch:** No login walls, Supabase user database, paid subscriptions/redeem flows, multi-tenant campus portals, local Ollama connectors, file uploads, or commercial-only routes (`/courses`, `/explore`, `/billing`, `/login`, `/account`).
- **Open / deferred product items:** Full Deno runtime typechecking locally (`deno check` relies on `build:function` + live Edge validation); post-competition cherry-pick of validated dual-step Socratic and sandbox capabilities back to `main` commercial MVP phases.

## Brand Commitments

- **Brand name:** `码途` paired with `MATU` monospace badge (`你的编程学习AI领航员`).
- **Voice & tone:** Direct, encouraging, intellectually honest engineering mentor in Simplified Chinese—plain student language over opaque internal jargon (`Tier 1/2`, raw mistake keys, or HTTP/403 codes should translate into actionable guidance).
- **Visual identity commitment:** Dual-theme `"Paper-Ink Navy"` (`纸感墨蓝`, default light) and `"IDE Ink Blue"` (`dark`) palette, layered frosted glass surfaces (`matu-glass*`) over a subtle technical backdrop, and CodeMirror-backed interactive sandboxes.

## Evidence on Hand

- **Curated curriculum & diagnostic bank:** `docs/specs/sql-curriculum-seed.json` (private server-side points & misconception keys separated from `public` curriculum output) and `src/lib/onboarding-domains.ts` (14 CS domains × 3 diagnostic questions = 42 calibrated items).
- **Live sandbox assets:** `public/sql-wasm.wasm` (`sql.js` SQLite runtime), sandboxed `iframe` runner, and lazy Pyodide loader (`src/components/learn/CodeSandboxPanel.tsx`).
- **Verification suite:** `tests/` unit suites covering domain logic, rate limiting, onboarding schemas/domains, curriculum sync, and store state transitions (`pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build:sites`, `pnpm build:function`).
- **Absences not to fabricate:** Do not invent user testimonials, institution logos, paid subscriber counts, or third-party benchmark claims.

## Product Principles

1. **Diagnose before teaching:** Never dump a generic syllabus or full solution before probing what the learner actually understands and where their boundary breaks.
2. **Evidence over self-reporting:** Node mastery requires demonstrated concept, boundary, and application evidence validated by the server—never client-side self-marking.
3. **Low friction, honest cost:** Keep local calibration and code execution free and instant; make the 15-turn AI budget, BYOK option, and sandbox capability boundaries (real execution vs. AI dry-run) transparent at every step.
4. **Preserve learner work:** Never silently overwrite learner-written rationales, code drafts, or review answers during option switching, simulation shortcuts, or route transitions.

## Accessibility & Inclusion

- **Baseline target:** WCAG 2.2 AA across both light (`纸感墨蓝`) and dark (`IDE 墨蓝`) themes, ensuring `≥ 4.5:1` text contrast on glass/tinted surfaces and `≥ 40–44px` touch targets on mobile (`390×844`).
- **Keyboard & assistive support:** Skip-to-content link (`#main`), `prefers-reduced-motion` fallbacks, keyboard-navigable tabs/radiogroups/dialogs, focus restoration on popover/dialog close, and shape + text dual coding alongside color for mastery status (`locked`, `learning`, `stuck`, `mastered`).
