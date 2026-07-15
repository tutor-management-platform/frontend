# DESIGN.md — UI Design System & Process

How to build UI in this repository. This file is **binding** for any change that touches the visual layer (pages, widgets, features, entities UI, shared/ui). Read it fully before writing UI code. `CLAUDE.md` covers architecture and tooling; this file covers how the product must **look, move, and feel**.

## 1. Design North Star

This product has **two references, both binding**:

1. **AirForm (airform.design)** defines *how screens look* — the visual language transcribed in §1.1–§1.6 below.
2. **Apple's design discipline** defines *how the product feels* — response, motion physics, materials, typography and craft, per the `apple-design` skill (§1.7). Premium is not a coat of paint; it's the absence of lag, jump cuts, and carelessness.

The overall feel: **calm, premium, quiet SaaS**. Every screen reads instantly. Nothing shouts. Whitespace does the layout work, one accent color does the pointing, and motion does the polish. If a screen looks busy, it's wrong. If an interaction feels dead, laggy, or scripted, it's equally wrong.

### 1.1 Canvas & surface system

- Page canvas is a **soft neutral** — very light warm gray / off-white (think `oklch(0.96–0.97 0.002–0.005 var(--hue))`), never pure flat white edge-to-edge and never a heavy dark hero by default.
- Content sits on **white cards floating on the gray canvas**. The card is the primary unit of composition.
- **Layered ("nested") cards** are the signature device: an outer card holds a *tinted inner panel* (canvas-gray) which in turn holds a *white value well*. Example: a KPI card where the label row sits on a gray strip and the big number sits in a white inset. This 3-level surface stack (canvas → card → inset) creates depth without shadows doing all the work.
- Borders: hairline, 1px, low-contrast (`--border` token). Shadows: soft, diffuse, wide-radius, low-opacity — used for *floating* elements (popovers, docks, device frames), not for every card.
- Radii are **generous**: cards 16–24px, inner panels 12–16px, controls 10–12px, chips/badges full pill. Nothing sharp-cornered.

### 1.2 Color

- **Neutral-first.** ~90% of any screen is neutrals: canvas gray, white, two grays of text. Color is information, not decoration.
- **One accent per screen.** A single saturated hue (our `--primary`) for the primary action and active states. Never two competing accents in one view.
- **Semantic tints as pills**: status/deltas appear as soft-tinted pill badges — green tint + green text for positive/"on track", red tint for negative/blockers, amber for warnings. Tint background ≈ 10–15% opacity of the semantic hue.
- Always use **semantic tokens** (`bg-background`, `bg-card`, `text-muted-foreground`, `bg-primary`, `text-destructive`) from `src/app/styles/global.css`. Raw hex/oklch in components is a defect.
- Gradients: allowed only as (a) soft fills under chart lines, (b) subtle tinted hero cards (e.g. a streak card blending peach→rose). Never as button backgrounds or text.

### 1.3 Typography

- One neutral sans family (project font: **Geist Variable**) for everything; a **monospace** face for data-dense labels.
- Hierarchy is made from **size + weight contrast, not color**:
  - Big numeric values: large (28–40px), bold, tight tracking (`tracking-tight`), dark foreground.
  - Their labels: small (12–13px), regular, `text-muted-foreground`, placed *above or beside* the value — the "small label / big number" pair is a core AirForm pattern.
  - Section titles: 14–16px medium, often with a small leading icon.
- Data/meta labels (chart axes, units, timestamps, "KCAL / KM / MIN"): small caps or uppercase, wide letter-spacing (`tracking-widest`), mono or sans — this is the one place typographic flavor is spent.
- Body text short. UI copy is plain, active-voice, sentence case ("Save changes", not "Submit"). Buttons say exactly what happens.

### 1.4 Composition & density

- **Low density, high clarity.** Fewer elements per screen; each element earns its place. If a dashboard needs 12 widgets, it's 6 widgets and better information design.
- Grid of cards with equal gutters (16–24px). KPI rows on top (3–4 stat cards: label + big value + delta pill), detail cards below.
- **Pill chips with a leading icon** for filters, tags, and metadata (assignee, time, category) — everywhere AirForm shows metadata, it's an icon+text pill.
- Icons: thin-line (project set: **lucide-react**), often wrapped in a small rounded-square container with a tinted background when used as a card/list-item marker.
- Avatars are always round, frequently stacked or paired with name + role chip.
- Navigation: light sidebar with grouped, labeled sections (MAIN / FAVORITES / SETTINGS pattern) on desktop; on mobile, a **floating pill dock** (rounded, elevated, slight blur/glass) rather than an edge-to-edge tab bar.
- Charts: smooth curved lines, soft gradient fill fading to transparent below the line, dashed reference lines, minimal axes, small uppercase tick labels. No 3D, no heavy grids.

### 1.5 Dark theme (same system, re-lit)

Dark mode is not an inversion; it's the same layered system re-lit:
- Canvas near-black, cards one step lighter, insets one step lighter again — the 3-level surface stack survives.
- Borders become slightly lighter than the surface (hairline glow), shadows mostly disappear.
- The accent gets **more** saturated/vivid on dark (AirForm's dark dashboards use punchy red/blue/violet accents and glowing chart gradients).
- Both themes must be first-class. Every new component is checked in `.dark` before it's done.

### 1.6 What "AI slop" looks like — banned

- Purple-to-blue gradient heroes, gradient text, glassmorphism on everything.
- Emoji as icons. Icon + heading + three-bullet cards repeated 6 times.
- Three competing accent colors, rainbow charts, colored section backgrounds alternating down the page.
- Uniform `shadow-md` on every element, `rounded-lg` everywhere without a radius hierarchy.
- Centered-everything layouts, "Lorem-like" filler copy, exclamation marks in UI text.
- Motion on everything at once (see §4 — orchestrate, don't scatter).

When in doubt, apply Chanel's rule: look at the screen and **remove one thing**.

### 1.7 Apple-grade feel (binding — see the `apple-design` skill for the full spec)

The AirForm sections above say what a screen looks like; this section says how it must *behave*. Non-negotiables for every interactive surface:

- **Response**: feedback on pointer-*down*, never on release. Pressed states are instant (press scale ~0.97–0.98); nothing on the input path waits for an animation.
- **Springs by default, critically damped**: UI motion uses springs with no overshoot (`bounce: 0`, response ~0.3–0.4s). Reserve bounce (~0.8 damping) for gestures that carried real momentum (flick, drag release). Never lock input during a transition — springs stay interruptible and re-targetable.
- **Direct manipulation**: draggable things track the pointer 1:1 (pointer capture, grab-offset respected), hand release velocity to the spring, project momentum to pick the target, rubber-band at boundaries.
- **Materials**: floating chrome (headers, docks, overlays) is a translucent layer (`backdrop-filter` blur + semi-transparent bg) with content scrolling underneath — soft scroll-edge separation instead of hard 1px dividers. Honor `prefers-reduced-transparency` (solid fallback) and `prefers-contrast`.
- **Typography discipline**: tracking is size-specific — tight on large headings (`tracking-tight`), neutral on body, wide only on small uppercase labels. Hierarchy from weight + size + leading as a set.
- **Craft & restraint**: every spacing/timing value is a deliberate choice; motion on non-interactive elements is suspect; simplicity ≠ minimalism — the common path is obvious, advanced options sit one level deeper.
- **Reduced motion**: gentler equivalence, not removal — cross-fades instead of slides/springs, no overshoot, comprehension-aiding opacity changes stay.

## 2. Mandatory workflow — skills

UI work in this repo **must** go through the installed skills. They are not optional garnish; they are the process. Invoke via the Skill tool **before** writing code.

| When | Skill | Why |
|---|---|---|
| Any new screen/page/visual direction | `frontend-design:frontend-design` | Sets the design-plan-first process: tokens → layout concept → signature element → self-critique before code. |
| Any UI build/review/fix task | `ui-ux-pro-max:ui-ux-pro-max` | Style/palette/font/UX-guideline database + audit checklists; use its shadcn/Tailwind stack guidance. |
| Anything involving components | `shadcn` | Component discovery, correct `pnpm dlx shadcn@latest add` usage, composition patterns, debugging. Pair with the shadcn MCP tools (`search_items_in_registries`, `get_item_examples_from_registries`, `get_audit_checklist`). |
| Any animation/transition | `motion-framer` | Motion (framer-motion) API reference — variants, springs, layout animations, `AnimatePresence`, `useReducedMotion`. |
| Gesture-driven / fluid interactions (drag, swipe, sheets, resizable panels, interruptible motion) | `apple-design` | Apple's fluid-interface principles for the web: respond on pointer-down, 1:1 tracking, velocity inheritance, momentum projection, springs as the default, redirectable mid-flight motion. |
| Scroll-driven effects (landing/marketing surfaces) | `gsap-scrolltrigger` | Scroll-triggered reveals done right; prefer Motion for in-app UI, GSAP only for scroll choreography. |

Minimum bar for a new page: `frontend-design` + `shadcn` + `motion-framer`. Skipping skills and freestyling the UI is a review-blocking defect.

## 3. Components — shadcn everywhere

- **Every UI primitive comes from shadcn/ui** (`base-nova` style on Base UI — *not* Radix; check Base UI docs for props). Buttons, inputs, dialogs, dropdowns, tabs, tooltips, toasts, tables, skeletons — all shadcn.
- Missing a component? **Add it, don't write it**: `pnpm dlx shadcn@latest add <name>` → lands in `src/shared/ui` → export through the barrel (`@/shared/ui`). Hand-rolling a primitive that exists in the registry is a defect.
- Use the shadcn MCP tools to search the registry and pull real usage examples before composing; run `get_audit_checklist` after generating UI.
- Customize via **CVA variants and semantic tokens** inside `src/shared/ui`, keeping the `data-slot` attribute pattern — never by sprinkling one-off overrides at call sites.
- Compose shadcn primitives into blocks at the right FSD layer (feature/widget); pages only assemble.
- Empty, loading (skeleton, not spinner-only), and error states are part of every component's definition of done. Empty states invite action; errors say what went wrong and how to fix it.

## 4. Motion

Motion is polish, not spectacle. Library: **Motion / framer-motion v12** (already a dependency; import from `framer-motion`). CSS transitions for trivial hover/focus; Motion for everything orchestrated.

**Feel — every animation must be:**
- **Smooth**: springs for movement (`type: "spring"`, gentle presets — stiffness ~200–300, damping ~25–35) or ease-out curves (`[0.22, 1, 0.36, 1]`) for fades/slides. Never linear, never `ease-in` for entrances.
- **Quick**: micro-interactions 150–250ms; entrances 300–500ms; nothing over 700ms. Exits ~30% faster than entrances.
- **Subtle**: translate 4–12px, scale 0.97–1.0, opacity 0→1. No full-screen flying, no spins, no bounces beyond a soft spring overshoot.

**Where motion belongs (orchestrated moments, not scattered effects):**
1. **Page/route entrance** — one staggered reveal: container `staggerChildren: 0.05–0.08`, children fade + rise 8px. One moment, then the page is still.
2. **State changes** — `AnimatePresence` for mount/unmount (dialogs, dropdowns, list items, toasts); `layout` animations for reorder/resize; numbers animate on change (count-up on KPI values).
3. **Micro-feedback** — hover lift (`y: -2`, shadow deepens), press (`scale: 0.98`), focus rings. Interactive = responsive to touch.
4. **Charts** — lines draw in, gradient fills fade in, once, on first view.

**Gesture-driven motion (drags, swipes, sheets, resize handles) follows the `apple-design` skill:**
- Respond on pointer-down, never on release; feedback is continuous *during* the gesture (1:1 tracking, respect the grab offset).
- Springs are the default for anything interactive: they inherit the gesture's velocity and stay interruptible — the user can grab and redirect motion mid-flight.
- Project momentum on release (decide the settle target from velocity, not just position); resist at boundaries with rubber-banding instead of hard stops.

**Rules:**
- Animate only `transform` and `opacity` (compositor-friendly). Never `width/height/top/left`; use `layout` prop instead.
- **`prefers-reduced-motion` is mandatory**: use `useReducedMotion()` and collapse movement to opacity-only. Non-negotiable a11y requirement.
- Motion respects hierarchy: parent orchestrates (variants + stagger), children inherit. Don't hand-time siblings.
- If removing an animation loses no meaning *and* no perceived quality, remove it. One orchestrated entrance beats ten scattered wiggles.

## 5. Hard platform requirements

Every screen ships with **all three** of these. They are not follow-ups.

### 5.1 Responsive / mobile
- **Mobile-first**: style the narrow layout, enhance with `sm: md: lg:` — check every screen at 375px, 768px, 1280px.
- Sidebars collapse to a floating dock or drawer (`Sheet`) on mobile; tables become card lists; multi-column grids stack.
- Touch targets ≥ 44px; no hover-only affordances (everything hover reveals must also be reachable by tap/focus).

### 5.2 Dark & light themes
- Both themes are first-class (§1.5). Implement exclusively with semantic tokens — a component with a raw color literal cannot pass review because it can't theme.
- Theme switching via the `.dark` class (`@custom-variant dark` is already configured in `global.css`); respect `prefers-color-scheme` by default, persist the user's explicit choice.
- Test every new component in both themes before calling it done. Charts, shadows, and tinted pills need per-theme attention — they break silently.

### 5.3 Localization
- **No hard-coded user-facing strings in components.** All copy goes through the i18n layer (`react-i18next` / `i18next`; when first needed, wire it in `app/providers` with detection + persistence, namespaces per FSD slice).
- Keys are structural (`auth.login.submit`), not English-sentence keys. Dates, numbers, and currency go through `Intl` APIs, never string-built.
- Layouts must survive text expansion (German/Ukrainian run ~30% longer than English): no fixed-width buttons around text, truncation with tooltips where space is genuinely constrained.
- Adding a screen = adding its keys to **every** supported locale file (fallback locale must always be complete).

## 6. UI definition of done

Beyond `pnpm lint && pnpm test && pnpm build` (see CLAUDE.md):

- [ ] Built from shadcn/ui components via `@/shared/ui`; no hand-rolled primitives
- [ ] Required skills invoked (§2) and design planned before code
- [ ] Semantic tokens only; verified in **light and dark**
- [ ] Verified at 375px / 768px / 1280px
- [ ] All strings localized; no literals in JSX
- [ ] Motion: one orchestrated entrance, micro-feedback on interactives, `useReducedMotion` respected
- [ ] Loading (skeleton), empty, and error states designed
- [ ] Keyboard focus visible; a11y lint clean (never disabled)
- [ ] The slop check (§1.6): screenshot it, look at it, remove one thing
