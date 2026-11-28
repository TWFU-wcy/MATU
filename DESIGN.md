---
name: 码途 MATU
description: 面向计算机学习者的「纸感工程手记 × IDE 工作台」双主题设计系统
colors:
  paper-canvas: "#e9eef6"
  surface-white: "#ffffff"
  surface-mist: "#f2f5fb"
  surface-sunken: "#e1e7f2"
  ink-primary: "#15191f"
  ink-muted: "#3c4452"
  ink-subtle: "#4e5869"
  line-hairline: "#c2cde0"
  line-strong: "#7d8ba3"
  cobalt-brand: "#1e4be0"
  cobalt-strong: "#1533ab"
  cobalt-soft: "#eef1fb"
  cobalt-line: "#c8d3f4"
  cobalt-ink: "#1a3fc4"
  hero-paper: "#e7eef9"
  hero-paper-end: "#dde7f7"
  hero-panel: "#ffffff"
  emerald-success: "#0d6f50"
  emerald-soft: "#e8f4ef"
  amber-warning: "#85500a"
  amber-soft: "#faf2e1"
  crimson-danger: "#b02a21"
  crimson-soft: "#faebe9"
  azure-info: "#14509e"
  azure-soft: "#e9f0fb"
  indigo-violet: "#6d3fd6"
  teal-accent: "#0b7285"
  rose-accent: "#c2335e"
  ide-code-bg: "#14181f"
  ide-code-ink: "#d8e2f1"
typography:
  display:
    fontFamily: "Plus Jakarta Sans, Inter, HarmonyOS Sans SC, PingFang SC, Microsoft YaHei UI, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 700
    lineHeight: 1.16
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Plus Jakarta Sans Variable, Plus Jakarta Sans, PingFang SC, HarmonyOS Sans SC, Microsoft YaHei UI, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Plus Jakarta Sans Variable, Plus Jakarta Sans, PingFang SC, HarmonyOS Sans SC, Microsoft YaHei UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Plus Jakarta Sans Variable, Plus Jakarta Sans, PingFang SC, HarmonyOS Sans SC, Microsoft YaHei UI, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "0em"
  label:
    fontFamily: "JetBrains Mono Variable, JetBrains Mono, Cascadia Mono, PingFang SC, Microsoft YaHei UI, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.35
    letterSpacing: "0.14em"
rounded:
  chip: "6px"
  control: "8px"
  card: "12px"
  panel: "16px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.cobalt-brand}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
    padding: "10px 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.cobalt-strong}"
  button-secondary:
    backgroundColor: "{colors.surface-white}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
    height: "40px"
  badge-brand:
    backgroundColor: "{colors.cobalt-soft}"
    textColor: "{colors.cobalt-ink}"
    rounded: "{rounded.pill}"
    padding: "2px 8px"
  card-glass:
    backgroundColor: "{colors.surface-white}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.card}"
    padding: "20px"
  input-field:
    backgroundColor: "{colors.surface-white}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.control}"
    padding: "10px 14px"
---

# Design System: 码途 MATU

> **Carbonized Specification:** Reflects the final Stage 1–5 implemented tokens and components across `src/app/globals.css` and `src/components/`.

## Overview

**Creative North Star: "The Engineering Fieldbook"**

码途 (MATU) blends the clarity of a printed engineering fieldbook with the precision of an IDE workbench. The default light theme (`纸感墨蓝`) sits on a cool mist-blue paper canvas (`#e9eef6`) rather than sterile pure white, letting translucent frosted-glass cards (`matu-glass` / `matu-glass-strong`) separate structural content from subtle ambient radial glows and hairline dot-grids without heavy drop shadows.

When learners enter active coding or toggle dark mode (`IDE 墨蓝`), the interface shifts cleanly into layered cool slate surfaces (`#111827` / `#1e293b` / `#0c121e`) with crisp tabular numerals (`.num`), monospace technical indices, and restrained cobalt-blue (`#1e4be0` / `#7c9cff`) focal accents so code, Socratic questions, and verification evidence remain effortless to scan.

**Key Characteristics:**
- Cool paper-blue light default (`#e9eef6`) paired with layered cool-slate dark mode (`#111827` canvas / `#1e293b` cards).
- Translucent glass layering (`backdrop-filter: blur(12px–20px)`) anchored by `1px` crisp borders instead of heavy shadows.
- Cobalt blue as the single primary action voice, supported by semantic verification colors and three subtle discipline accents (violet, teal, rose).
- Monospace technical markers (`JetBrains Mono`) and `tabular-nums` alignment for step indices, turn quotas, and mastery scores (`30 / 30 / 40`).

## Colors

A disciplined cobalt-on-mist-paper palette in light mode that inverts to luminous ice-blue on deep midnight slate in dark mode, paired with semantic feedback tones for mastery verification.

### Primary
- **Cobalt Brand** (`#1e4be0` light / `#7c9cff` dark): Primary CTAs (`定制学习路线`, `去学习工作台`), active navigation pills, focus rings, and progress fills.
- **Cobalt Strong** (`#1533ab` light / `#a2b9ff` dark): Hover and active press state for primary actions.
- **Cobalt Soft & Ink** (`#eef1fb` / `#1a3fc4` light; `#17203a` / `#a9beff` dark): Active tab/chip washes, brand badges, inline selection highlights, and `MATU` mark tag.

### Secondary
- **Teal Accent** (`#0b7285` light / `#57c7d8` dark): Secondary pedagogical callouts (e.g., three-dimensional verification & sandbox pillar) and soft ambient edge glow.
- **Indigo Violet** (`#6d3fd6` light / `#b698ff` dark): Misconception retention callouts and secondary atmospheric tint.
- **Rose Accent** (`#c2335e` light / `#f38aa9` dark): Contrasting "ordinary AI spoiler" anti-pattern callout on the landing comparison card.

### Tertiary (Semantic Verification)
- **Emerald Success** (`#0d6f50` / `#e8f4ef` light; `#5fc79c` / `#10261e` dark): Passed mastery segments (`概念 30` / `边界 30` / `应用 40`), verified review `PASS` badges, and active BYOK key status.
- **Amber Warning** (`#85500a` / `#faf2e1` light; `#e2b064` / `#2a2114` dark): `stuck` node state, insufficient review evidence alerts, and judge simulation strips.
- **Crimson Danger** (`#b02a21` / `#faebe9` light; `#f09189` / `#2a1614` dark): Due misconception badge counters, `FAIL` verdicts, and destructive confirmation actions.
- **Azure Info** (`#14509e` / `#e9f0fb` light; `#8fb4f0` / `#141f33` dark): Informational banners and non-blocking workspace hints.

### Neutral
- **Mist Paper Canvas** (`#e9eef6` light / `#111827` dark): Root page canvas (`--matu-canvas`) beneath glass surfaces and ambient glows.
- **Pure / Frosted Surface** (`#ffffff` light / `#1e293b` dark): Base surface color mixed at `78%–88%` opacity for `.matu-glass` and `.matu-glass-strong` cards, elevated above `#111827` dark canvas.
- **Muted & Sunken Surfaces** (`#f2f5fb` / `#e1e7f2` light; `#26344b` / `#151e2e` dark): Tab tracks, subtle chip fills, recessed dark inputs, and progress bar tracks.
- **Ink Scale** (`#15191f` primary, `#3c4452` muted, `#4e5869` subtle in light; `#eef2fa`, `#c2cbe0`, `#9ba7bf` in dark): Primary headings/body, secondary descriptions, and technical eyebrows/captions (achieving `≥ 5.6:1` WCAG AA contrast even over tinted glass).
- **Hairline & Strong Lines** (`#c2cde0` / `#7d8ba3` light; `#394b6b` / `#6f84ad` dark): `1px` structural dividers, card borders, and form input strokes.
- **IDE Code Surface** (`#14181f` bg / `#d8e2f1` ink / `#2b3240` line in light; `#0c121e` bg in dark): Always-dark fenced code blocks (`SqlCodeBlock`) and full-height CodeMirror dark canvas.
- **Dual-Mode Hero Surfaces** (`#142244` → `#1d3263` bg / `#1b2d59` panel / `#f5f8ff` ink in light; `#17274d` → `#21376b` bg / `#1f325e` panel / `#f7f9ff` ink in dark): Deep slate-cobalt Hero & top header band creates clear architectural separation from the light paper canvas (`#e9eef6`) and dark cool-slate canvas (`#111827`).

### Named Rules
**The Single-Source Token Rule.** All color values live exclusively in `:root` / `[data-theme="dark"]` inside `src/app/globals.css` and are mapped through `@theme inline`; feature components consume semantic classes (`bg-surface`, `text-ink-muted`, `border-brand-line`), never raw hex values.
**The Tabular Metric Rule.** Every quota counter, score, timer, or step number applies `.num` (`font-variant-numeric: tabular-nums`) in monospace so live updates never jitter surrounding layout.

## Typography

**Display Font:** `Plus Jakarta Sans Variable`, `Plus Jakarta Sans`, `PingFang SC`, `HarmonyOS Sans SC`, `Microsoft YaHei UI`, system sans fallback.
**Body Font:** `Plus Jakarta Sans Variable`, `Plus Jakarta Sans`, `PingFang SC`, `HarmonyOS Sans SC`, `Microsoft YaHei UI`, system sans fallback.
**Label / Mono Font:** `JetBrains Mono Variable`, `JetBrains Mono`, `Cascadia Mono`, `PingFang SC`, `Microsoft YaHei UI`, system monospace fallback.

**Character:** Crisp neo-grotesque proportions paired with CJK system-UI sans stacks (`text-wrap: balance` on headings, `optimizeLegibility` and `kern` enabled globally), anchored by a technical monospace accent voice for indices, code snippets, and numerical evidence.

### Hierarchy
- **Display** (`700`, `clamp(2.15rem, 6vw, 2.9rem)` mobile / `clamp(2.4rem, 3.2vw, 3.85rem)` desktop, `line-height: 1.16`, `letter-spacing: -0.035em`): Landing hero headline (`码途 / 你的编程学习AI领航员`).
- **Headline** (`600–700`, `1.5rem–1.75rem` / `clamp(1.75rem, 3.2vw, 2.6rem)` landing sections, `line-height: 1.25`, `letter-spacing: -0.03em`): Page headers (`PageHeader h1`: `24px` mobile / `28px` `sm+`) and major landing section headings.
- **Title** (`600–700`, `1rem–1.0625rem` / `16px–17px`, `line-height: 1.4`): Card titles, dialog headers, and diagnostic step headings.
- **Body** (`400`, `0.875rem–0.9375rem` / `14px–15px` UI & `16px–17px` hero lead, `line-height: 1.65–1.8`): Descriptions, Socratic chat messages, and question stems (`QuestionText`).
- **Label** (`500–600`, `0.75rem` / `12px`, `letter-spacing: 0.14em` uppercase for `SectionLabel` / `eyebrow`, or `12px–13px` medium for form labels & badges): Section eyebrows, status badges, step chips, and monospace counters.

### Named Rules
**The Quiet Monospace Rule.** Reserve `font-mono` with wide tracking (`0.14em`) strictly for short metadata (`STEP 01`, `0 rows`, `30 / 30 / 40`, `15/15`), code spans, and numerical counters—never for long Chinese paragraphs.

## Layout

Fluid centered containers scale by surface density: `compact` (`48rem` / `max-w-3xl`), `narrow` (`72rem` / `max-w-6xl`), `default` (`84rem`) for `/setup` and `/review` headers & bodies, `wide` (`96rem`) for landing, and `workbench` (`100rem`) for `/learn`, with consistent horizontal gutters (`16px` mobile, `24px` `sm`, `40px` `lg`, `48px` `xl`).

- **Sticky Adaptive Navigation:** Top bar height is `--nav-h: 69px` (`4.3125rem`) on desktop; on mobile (`< md`), a 4-item bottom nav row appends inside `<header>`, auto-hiding on scroll down (`> 8px` delta past `48px`) and reappearing on scroll up or focus.
- **Responsive Grids:** Landing Hero uses an asymmetric `0.96fr / 1.04fr` (`lg`) to `0.9fr / 1.1fr` (`xl`) split; `/learn` adapts between mobile viewport-locked single-pane switching (`chat` / `code` / `tree`), `lg` (`1024–1279px`) side-by-side chat + sandbox with a slide-over curriculum drawer, and `xl+` persistent 3-pane layout.
- **Scroll Safety:** `overflow-x: clip` on `html` and `body` prevents horizontal blowout without breaking `position: sticky`; anchor links apply `scroll-padding-top: calc(var(--nav-h) + 1rem)` at `md+`.

## Elevation & Depth

Surface hierarchy relies on **translucent tonal layering plus `1px` crisp borders** rather than deep drop shadows, preserving the engineering-paper aesthetic across light and dark modes.

- **Canvas Layer (`matu-ambient-backdrop`):** Mist-blue base with four corner radial ambient washes (`10%–13%` brand/teal/violet), a `28px` dot matrix (`radial-gradient`), and an interactive Canvas 2D floating CS-symbol layer (`AmbientTechBackground`).
- **Frosted Glass Layers:**
  - `matu-glass-soft` (`74%` muted surface, `blur(12px) saturate(135%)`): Secondary inset panels.
  - `matu-glass` (`78%` surface, `blur(16px) saturate(150%)`): Standard floating cards.
  - `matu-glass-strong` (`82%` surface, `blur(18px) saturate(160%)`): Primary cards, footer, and empty states.
  - `matu-navbar-glass` (`80%` surface/canvas, `blur(20px) saturate(170%)`): Sticky top bar (`z-50`) isolating scrolled content underneath.
- **Note on `-webkit-backdrop-filter`:** `-webkit-backdrop-filter` must always precede `backdrop-filter` in `globals.css` so LightningCSS preserves the standard property during Tailwind v4 production builds.

### Shadow Vocabulary
- **Card Ring (`--matu-shadow-card`):** `0 0 0 1px rgba(30, 64, 155, 0.08), 0 2px 6px -2px rgba(21, 25, 31, 0.06)` (light) — subtle resting definition on cards, tabs, and primary buttons.
- **Elevated / Hover (`--matu-shadow-elevated` / `--shadow-pop`):** `0 14px 32px -14px rgba(21, 25, 31, 0.24)` — interactive card lift, quota popover, and hover elevation.
- **Brand CTA Glow (`--shadow-brand`):** `0 12px 28px -10px rgba(30, 75, 224, 0.42)` — reserved for high-emphasis CTA buttons.
- **Modal Depth (`--shadow-modal`):** `0 32px 72px -24px rgba(10, 16, 32, 0.48)` — `<dialog>` overlays with `rgba(63, 24, 31, 0.55)` (`rgb(var(--matu-scrim) / 0.55)`) + `blur(2px)` backdrop.

### Named Rules
**The Hairline-First Rule.** Depth comes primarily from `1px` borders (`border-line/90`) and translucent backdrop blur; keep shadows tight and reserve large diffuse shadows strictly for popovers, modals, and primary CTAs.

## Shapes

Controlled, precision-stepped corners scale strictly by container nesting depth so nested controls never share the same oversized radius as outer panels:
- **Chips & Code Tags (`--radius-chip: 6px`):** Compact inline chips, active tab pills inside `Tabs`, and `MATU` wordmark badge.
- **Controls & Inputs (`--radius-control: 8px`):** Buttons, inputs, textareas, selects, `Alert` banners, code blocks, and `EvidenceTriad` card segments.
- **Cards (`--radius-card: 12px`):** Standard `Card` containers, `EmptyState`, and popover menus.
- **Panels & Modals (`--radius-panel: 16px`):** Major section shells, onboarding/setup panels, and `Dialog` frames.
- **Pills (`--radius-pill: 999px`):** `Badge` tags, `ProgressBar` tracks, `ThemeToggle`, primary navbar switcher, and `Navbar` quota trigger.

## Components

### Buttons (`src/components/ui/Button.tsx`)
Crisp, medium-weight interactive controls (`8px` radius) with subtle tactile press feedback (`active:scale-[0.98]` under `motion-safe`).
- **Shape:** `--radius-control` (`8px`).
- **Primary:** Solid `bg-brand` (`#1e4be0`), `text-on-brand` (`#ffffff`), `shadow-card`, `150ms` transition to `bg-brand-strong` (`#1533ab`); disabled state drops shadow to `bg-surface-sunken`.
- **Sizes:** `sm` (`h-8` / `32px`, `px-3`, `13px`), `md` (`h-10` / `40px`, `px-4`, `14px`), `lg` (`h-11` / `44px`, `px-5`, `14px`).
- **Secondary / Ghost / Danger / Success / Inverse:** Secondary uses `1px border-line bg-surface` shifting to `bg-surface-muted` on hover; Ghost is transparent until hover; Danger uses soft crimson wash (`bg-danger-soft border-danger-line text-danger`).

### Chips & Badges (`src/components/ui/Badge.tsx`, `StatusBadge.tsx`)
Compact pill (`999px`) and chip (`6px`) indicators conveying status via paired color + icon shape.
- **Badge Tones:** `neutral`, `brand`, `success`, `warning`, `danger`, `info`, and `outline`, rendered at `12px` medium (`px-2 py-0.5`).
- **Node Status Dual Coding (`StatusBadge`):** Pairs `CheckCircle2` (`mastered`), `CircleDot` (`learning`), `AlertTriangle` (`stuck`), and `Lock` (`locked`) with semantic soft fills.

### Cards / Containers (`src/components/ui/Card.tsx`, `EmptyState.tsx`)
- **Corner Style:** `card` (`12px`) default or `panel` (`16px`) for larger containers.
- **Surface Variants:** `surface` (`matu-glass-strong` + `shadow-card`), `muted` (`matu-glass-soft`), `plain` (transparent with `1px border-line`).
- **Internal Padding:** `sm` (`16px`), `md` (`20px`), `lg` (`24px sm:32px`). Interactive cards transition border to `border-brand-line`, lift `-2px`, and adopt `shadow-pop`.
- **EmptyState:** Dashed `border-line-strong/50` glass card with a monospace `0 rows` header strip (note: scheduled for contextual refinement on `/review`).

### Inputs / Fields (`src/components/ui/Field.tsx`)
- **Style:** `8px` radius, `1px border-line-strong/70`, solid `bg-surface`, `10px 14px` padding (`px-3.5 py-2.5`), `14px` text (`text-sm`).
- **Focus:** `focus:border-brand` with `2px solid` brand focus outline (`outline-offset: 1px`).
- **Textarea / Autogrow:** Resizable vertically by default; chat composer enhances with `.matu-autogrow` (`field-sizing: content`, `min-block-size: 3.25rem`, `max-block-size: 13rem`).

### Navigation & Dialogs (`Navbar.tsx`, `Tabs.tsx`, `Dialog.tsx`)
- **Navbar:** Frosted sticky header (`matu-navbar-glass`), left `LogoMark` (`36×36px` cobalt rounded-square chart mark) + `码途 MATU`, pill-grouped main links (`/` `/setup` `/learn` `/review` with due-review counter badge), right `ThemeToggle` + quota popover + contextual primary CTA, plus 4-column mobile nav bar below `md`.
- **Tabs:** Sliding surface indicator (`250ms ease-enter`) inside a `surface-muted` track with full `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard support.
- **Dialog:** Native top-layer `<dialog>` (`closedby="any"` + pointer-outside fallback) with `220ms` discrete entry/exit transitions and `blur(2px)` scrim.

### Signature Components
- **EvidenceTriad (`src/components/ui/EvidenceTriad.tsx`):** Visualizes the `30 / 30 / 40` mastery triad (`概念`, `边界`, `应用`) either as compact horizontal fill bars (`bar`) or 3-column animated milestone cards (`card`).
- **QuestionText (`src/components/ui/QuestionText.tsx`):** Parses question stems and AI guidance into prose, bold highlights, inline code tags, and copyable always-dark fenced `SqlCodeBlock` cards.

## Do's and Don'ts

### Do:
- **Do** keep every color, radius, and easing curve bound to semantic tokens in `src/app/globals.css` (`bg-surface`, `text-ink`, `rounded-card`, `--ease-enter`).
- **Do** preserve `-webkit-backdrop-filter` before `backdrop-filter` on all glass surface rules so Tailwind v4 / LightningCSS retains blur in production builds.
- **Do** meet WCAG 2.2 AA (`≥ 4.5:1` text contrast via `--matu-ink-subtle: #4e5869` / `--matu-ink-muted: #3c4452`) and enforce `≥ 40–44px` interactive touch targets (`min-h-10` / `min-h-11`) on mobile (`390×844`).
- **Do** keep the light-mode landing Hero unified onto the `纸感墨蓝` palette while preserving the deep slate IDE Hero exclusively for `[data-theme="dark"]`.
- **Do** retain frosted glass layering on `/learn` while keeping mouse-repelling particle animation disabled in the active workbench, preserving a calm static backdrop texture.
- **Do** protect learner-written inputs (rationales in `/setup`, code drafts in `/learn`, review drafts in `/review`) against silent overwrite from simulation/demo buttons and provide undo or confirmation guards.

### Don't:
- **Don't** stack bordered cards inside bordered cards (`nested-cards`) or use thick colored left borders (`border-l-4`, `side-tab`) for callout emphasis; use hairline dividers or soft tonal washes instead.
- **Don't** stack square icon tiles above headings (`icon-tile-stack`) in empty states or narrow columns; keep icons inline with titles when space is constrained.
- **Don't** expose internal diagnostic jargon (`Tier 1/2/3`, raw `mistake_key` slugs, raw `403 mastered` codes) directly in student-facing copy; translate into clear, encouraging Chinese guidance.
- **Don't** show unrequested commercial-scope UI (login gates, subscriptions, multi-tenant branding) or hardcode secrets in client-bundled files.
- **Don't** allow floating scroll buttons or corner badges to cover mobile footer links, primary action buttons, or card copy (`pb-16` / `pr-36` safe clearances).
