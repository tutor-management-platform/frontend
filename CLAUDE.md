# CLAUDE.md

Guidance for AI agents (and humans) working in this repository. Read this before writing code.

Frontend SPA for the Tutor Management Platform. React 19 + TypeScript, TanStack (Router/Query/Form), Vite, Tailwind v4, Feature-Sliced Design. Talks to a separate backend over REST; typed against the backend's OpenAPI spec.

> **Building or changing UI?** `DESIGN.md` is binding: visual language (AirForm reference style), mandatory design/motion skills, shadcn-only components, responsive + dark/light + i18n requirements. Read it before touching anything visual.

## Commands

```bash
pnpm dev              # Vite dev server (HMR) on :5173
pnpm build            # tsr generate → tsc -b (typecheck) → vite build → dist/
pnpm preview          # serve the production build locally
pnpm lint             # ESLint (flat config)
pnpm test             # Vitest (run once)
pnpm test:watch       # Vitest watch
pnpm test:coverage    # Vitest + v8 coverage
pnpm generate:routes  # regenerate src/routeTree.gen.ts from src/routes/
pnpm generate:api     # regenerate src/shared/api/generated/ from backend OpenAPI
```

Package manager is **pnpm** (pinned via `packageManager`). Use `pnpm`, never `npm`/`yarn`.

**Definition of done:** `pnpm lint`, `pnpm test`, and `pnpm build` must all pass before a change is complete. Do not claim completion without running them. UI changes must additionally pass the UI definition of done in `DESIGN.md` §6.

## Tech Stack

| Concern | Choice | Notes |
|---|---|---|
| UI | React 19 | function components + hooks only |
| Language | TypeScript ~6, strict | bundler resolution, `verbatimModuleSyntax` |
| Build | Vite 8 | `@/*` → `src/*` alias |
| Routing | TanStack Router | file-based, code-split, type-safe |
| Server state | TanStack Query v5 | all remote data goes through Query |
| Forms | TanStack Form | typed, headless |
| HTTP | axios | single `apiClient` in `shared/api` |
| API types | @hey-api/openapi-ts | generated from backend OpenAPI |
| Styling | Tailwind CSS v4 | via `@tailwindcss/vite`, no config file |
| Components | shadcn/ui (`base-nova`) on Base UI | primitives = `@base-ui/react`, **not Radix** |
| Variants | CVA + `cn()` | `clsx` + `tailwind-merge` |
| Motion | Motion (framer-motion v12) | see `DESIGN.md` §4 for motion rules |
| Icons | lucide-react | |
| Toasts | sonner | `<Toaster>` mounted in root route |
| Fonts | Geist (fontsource variable) | |
| i18n | react-i18next | all user-facing copy through i18n, see `DESIGN.md` §5.3 |
| Testing | Vitest + Testing Library + MSW | jsdom env |

## Architecture — Feature-Sliced Design (FSD)

Code is organized into **layers**. Imports may only point **downward**. A layer never imports from a layer above it or reaches sideways into a sibling slice's internals.

```
app        → app init: providers, router wiring, global styles, entry point
pages      → one composition per route (thin; assembles widgets/features/entities)
widgets    → self-contained composite UI blocks (header, sidebar, ...)
features   → a single user interaction / use case (login form, filter panel, ...)
entities   → business domain models + their UI (user card, lesson row, ...)
shared     → framework-agnostic reusables: api, ui, lib, config, types, assets
```

Import rule: `app → pages → widgets → features → entities → shared`. `shared` imports nothing above it. If two slices on the same layer need to share code, push it **down** to `shared` (or a lower layer), don't import sideways.

### Routing layer (`src/routes/`)

`src/routes/` is TanStack Router's file-based routing tree — treat route files as **thin adapters**. A route wires a URL to a page and declares loaders/guards; it holds no business logic or markup.

```tsx
// src/routes/index.tsx — route is an adapter
export const Route = createFileRoute('/')({ component: HomePage })
// real content lives in src/pages/home
```

- Add a route by creating a file under `src/routes/`. The tree (`src/routeTree.gen.ts`) is **generated** — never edit it by hand. It regenerates in `pnpm dev` and as the first step of `pnpm build`.
- The router is registered globally (`declare module '@tanstack/react-router'`), so params, search, and loaders are fully typed. Use the typed `Link`, `useParams`, `useSearch` — never build URLs by hand.
- `defaultPreload: 'intent'` is on: links preload on hover/focus.

## Directory Map

```
src/
  app/
    providers/     QueryClientProvider (+ Query devtools in DEV)
    router/        createRouter + module augmentation
    styles/        global.css (Tailwind entry + theme tokens, light + .dark)
    index.tsx      <App/> = Providers > RouterProvider
  routes/          file-based route adapters (→ pages)
  pages/           route compositions (home/, ...)
  widgets/         composite UI blocks
  features/        user interactions
  entities/        domain models + UI
  shared/
    api/           axios apiClient; generated/ = OpenAPI types (git-ignored)
    ui/            design system (shadcn components: Button, ...)
    lib/           utils (cn), hooks
    config/        app-wide constants
    types/         shared TS types
    assets/        images/svg
  test/            Vitest setup + MSW handlers/server
  main.tsx         React root
```

## Conventions & Rules

### TypeScript
- No `any`. Prefer precise types; use `unknown` + narrowing at boundaries.
- `verbatimModuleSyntax` is on → use `import type { X }` for type-only imports.
- `noUnusedLocals`/`noUnusedParameters` are on → dead code fails the build.
- Derive types from source of truth (Query data, generated API types, `VariantProps`), don't restate them.

### Imports
- Always use the `@/` alias for cross-slice imports (`@/shared/ui`), relative paths only within the same slice.
- Import a slice through its barrel (`@/shared/ui`), not deep paths (`@/shared/ui/button`).
- Every slice exposes a public API via `index.ts`; keep internals unexported.

### Server state — TanStack Query (not useEffect fetching)
- All remote reads/writes go through `useQuery`/`useMutation`. Never `useEffect` + `setState` for data fetching.
- Co-locate query options; use stable, structured query keys (e.g. `['lessons', { studentId }]`).
- Invalidate on mutation success (`queryClient.invalidateQueries`) rather than manual refetch.
- Defaults live in `app/providers` (`staleTime` 5 min, `retry` 1). Don't spin up a second `QueryClient`.

### HTTP / API
- Use the shared `apiClient` (axios) from `@/shared/api`. Don't call `fetch`/`axios` directly elsewhere.
- Base URL comes from `VITE_API_URL` (build-time). Types for request/response come from `pnpm generate:api` → `src/shared/api/generated/` (**generated, git-ignored — never edit**). Regenerate when the backend contract changes.

### Forms — TanStack Form
- Use TanStack Form for anything beyond a trivial controlled input. Validate with a schema; surface errors from field state. Keep form logic inside a `feature`.

### UI & Design — see DESIGN.md (binding)

The full spec lives in `DESIGN.md`. The non-negotiables:

- **shadcn components for everything.** Every primitive comes from shadcn/ui via `@/shared/ui`; missing ones are added with `pnpm dlx shadcn@latest add <name>`, never hand-rolled. Primitives are **Base UI** (`@base-ui/react`), not Radix — check Base UI docs for props. Keep the `data-slot` pattern.
- **Use the design skills.** UI tasks go through the installed skills (`frontend-design`, `ui-ux-pro-max`, `shadcn` + shadcn MCP, `motion-framer`, `gsap-scrolltrigger`) — see `DESIGN.md` §2 for when each applies. Plan the design before writing code.
- **Visual language**: AirForm-style calm premium UI — soft neutral canvas, layered white cards, one accent per screen, pill badges, generous radii and whitespace (`DESIGN.md` §1). Run the anti-slop checklist (§1.6).
- **Motion**: smooth, quick, subtle — springs/ease-out, transform+opacity only, one orchestrated entrance per page, `useReducedMotion` respected (`DESIGN.md` §4).
- **Every screen ships responsive (mobile-first), themed (light *and* dark), and localized (no hard-coded strings)** — `DESIGN.md` §5. These are not follow-ups.
- Tailwind v4 utilities first; no CSS-in-JS. Semantic tokens (`bg-primary`, `text-muted-foreground`) from `app/styles/global.css`, never raw colors. Merge classes with `cn()`; express variants with CVA.
- Icons: `lucide-react`. Toasts: `toast()` from `sonner` (the `<Toaster>` is already mounted).
- Accessibility is enforced by `eslint-plugin-jsx-a11y` — fix a11y lint errors, don't disable them.

### Testing
- Vitest + Testing Library, jsdom env, globals on (no need to import `describe`/`it`).
- Mock the network with **MSW**: add handlers in `src/test/mocks/handlers.ts`. Never hit a real API in tests. Unhandled requests warn.
- Test behavior via accessible queries (`getByRole`, `getByText`), not implementation details. Colocate `*.test.tsx` next to the code.

### Reviewing PRs
- Any PR review (the review workflow, an `@claude` re-review, a local review) follows `.github/prompts/code-review.md`, including its verification steps and its list of what not to report.

### Environment variables
- Only `VITE_`-prefixed vars are exposed to the client (`import.meta.env.VITE_*`), and they are **inlined at build time** — rebuild to change them. Don't put secrets in them (they ship to the browser). Document new vars in `.env.example`.

## Gotchas

- `src/routeTree.gen.ts` and `src/shared/api/generated/` are generated & git-ignored. A clean build regenerates the route tree via `tsr generate` (first step of `pnpm build`); the API types must be generated with `pnpm generate:api` when needed.
- pnpm blocks dependency build scripts by default. Approved ones (e.g. `msw`) live in `pnpm-workspace.yaml` under `allowBuilds`. If install fails with `ERR_PNPM_IGNORED_BUILDS`, add the package there instead of disabling the check globally.
- There are 4 `tsconfig`s by design: `app` (browser src), `node` (Vite config), `test` (Vitest), and the root that references them. Put settings in the right one.
- Docker: multi-stage build serves `dist/` via nginx with SPA fallback. `VITE_API_URL` is a **build arg** (baked in), not a runtime env — see `Dockerfile` / `docker-compose.yml`.
