# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Tutors (primary).** Independent tutors who run their own practice: they keep a roster of students, group them into workspaces (one student or a small group per subject), schedule lessons, set and review homework, share materials and track who has paid. One account is one tutor; there is no school or agency layer.
- **Students (active secondary users).** Students sign in to their own side of the app to see their schedule, open workspace materials and submit homework. The student-facing app is being built out (LMN-236).

## Product Purpose

Lumen replaces the mix of calendar, chat, shared drives and spreadsheets a private tutor uses to run lessons. It ties the pieces together so that work recorded in one place carries through to the others: a lesson held in a workspace charges its members, homework belongs to a workspace and its students, and balances follow from lessons and recorded payments.

Success means a tutor runs their whole week in Lumen without keeping a parallel spreadsheet, and a student always knows what is next and what is due.

## Positioning

- **One connected place.** Lessons, homework, materials and money are linked by the same students and workspaces, instead of living in separate tools the tutor has to reconcile by hand.
- **Built for one tutor, not a school.** No admin layer, roles matrix or setup project; it works the day the tutor signs up.
- **A calm, premium experience** rather than a dense admin console.

## Operating Context

- Diploma project first, then a product for real tutors. The work has to demonstrate well and stay maintainable enough to ship afterwards.
- Lessons happen online or in person; online lessons get a Google Meet link generated through the tutor's connected Google account.
- Tutors are paid directly by students (cash, card, bank transfer, BLIK) and record those payments by hand; there is no online payment processing.
- Home market is Poland, with Ukrainian and international students: the default timezone is Europe/Warsaw and the default currency PLN, but prices and payments can be in any currency.

## Capabilities and Constraints

- Areas built today: overview, workspaces (members, materials, homework), student roster with per-student notes and price, homework with attachments and student submissions, materials library with categories, schedule with lesson outcomes and attendance, finances (manual payments, balances), settings and integrations.
- Roles: `TUTOR` and `STUDENT`; every tutor-side view shows only that tutor's data.
- Money is never converted between currencies; figures are shown per currency.
- Languages: English, Polish and Ukrainian, all three kept complete.
- Frontend: React SPA (Vite, TanStack Router/Query/Form, shadcn on Base UI, Tailwind v4) against a separate FastAPI backend; the API client is generated from the backend OpenAPI spec.
- Undecided: where the mandatory default lesson price lives (per tutor or system-wide); whether students will see their own balances.

## Brand Commitments

- Name: **Lumen**. Tagline in the app: "Tutor management platform".
- Brand marks live in `src/shared/assets/brand-marks.tsx` and `public/favicon.svg`.
- The visual and motion system in `DESIGN.md` is binding.

## Evidence on Hand

- No real customers, testimonials, usage metrics or press yet. Do not invent any.
- Local seed data (students, lessons, payments) exists for demos only and is not evidence of real usage.

## Product Principles

1. **Record once, reuse everywhere.** Anything a tutor enters (a lesson, an absence, a payment) should feed every view that depends on it; never ask for the same fact twice.
2. **The tutor's week comes first.** Optimise for the repeated daily jobs (what is next, who owes, what to review) over rare setup tasks.
3. **No setup tax.** Sensible defaults (timezone, currency, prices inherited from the workspace) beat configuration screens.
4. **Students see only what helps them act**: what is next, what is due, what was handed back.
5. **Truthful numbers.** Balances and earnings are derived from real records, never estimated or mixed across currencies.
