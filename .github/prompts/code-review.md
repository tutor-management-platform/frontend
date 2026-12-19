# Code review — Lumen frontend

Review the pull request given by `REPO` and `PR NUMBER` at the top of this prompt.

**Environment (applies to every agent and subagent — tell each one you launch):**
- The PR head is checked out in the working directory. Dependencies are installed, and the API
  client (`src/shared/api/generated/`) and the route tree are generated. Read any file in the
  repo, not only the diff, including dependency sources in `node_modules/`.
- You can run code: `pnpm typecheck`, `pnpm exec vitest run <path>` for targeted tests (an
  existing test or a throwaway one you write), and `node` for throwaway scripts.
- You cannot see rendered pixels. Judge visual code by the tokens, classes and structure in it.
- Every tool call needs a purpose. When running something settles whether an issue is real, run it.
- Run every agent in the foreground (`run_in_background: false`); launch parallel agents as
  several calls in one message. This session ends as soon as you stop, so a background agent's
  result never arrives and nothing gets posted.

Follow these steps precisely:

1. Launch a haiku agent to check whether the pull request is closed or a draft; if so, stop.
   If it needs no code review (automated, or a trivial change that is obviously correct), skip
   to step 8 and post the green summary. Still review Claude-generated PRs.
2. Launch a haiku agent to list the paths (not the contents) of the relevant CLAUDE.md files: the
   root one and any in directories that contain files modified by the PR. `DESIGN.md` is binding
   through the root CLAUDE.md, so it counts as one of them.
3. Launch a sonnet agent to view the PR (`gh pr view`, `gh pr diff`) and summarize the changes.
   It also collects what earlier runs left on this PR: summary comments and inline comments
   (`gh pr view <PR> --json comments`, `gh api repos/<REPO>/pulls/<PR>/comments`), and the
   author's replies to them.
4. Launch 4 agents in parallel to review the changes independently. Give each the PR title and
   description. Each returns a list of issues, each with a description, a `path:line` and the
   reason it was flagged: `bug` or `CLAUDE.md`.
   - Agents 1 + 2 (sonnet): CLAUDE.md compliance. For a file, only CLAUDE.md files in its
     directory or its parents apply.
   - Agent 3 (opus): obvious bugs in the diff. Read whatever surrounding code it takes to be sure:
     every consumer of a changed component or hook, the query keys a mutation must invalidate,
     the mapper behind a changed domain type.
   - Agent 4 (opus): problems in the introduced code: wrong logic, stale or wrong cached data,
     data exposure, security. Run the code to find them.

   **Only high-signal issues.** Flag:
   - code that breaks at runtime on a normal path;
   - code that definitely shows wrong data, writes the wrong cache entry or loses user input;
   - data exposure: tokens or secrets in logs, URLs, query keys or `VITE_*` variables, unsanitized
     HTML;
   - clear CLAUDE.md or DESIGN.md violations where you can quote the rule being broken.

   Do not flag style, issues that depend on unlikely inputs, or subjective improvements. If you
   are not certain an issue is real, do not flag it. False positives erode trust.
5. For each issue from step 4, and each issue an earlier run reported, launch a parallel
   subagent to validate it: opus for bugs, sonnet for CLAUDE.md. It gets the PR title,
   description and the issue, and confirms the issue with high confidence by reading the code
   and, whenever possible, by running it:
   - trace the value through every step, including code outside the diff: schema transforms,
     the submit handler, the mapper, the request body. If some step already handles it, there is
     no issue;
   - library behaviour comes from its source in `node_modules/`, not memory. Base UI is not
     Radix: its `Checkbox` `onCheckedChange` is `(checked: boolean, eventDetails) => void`, with
     no `'indeterminate'`;
   - a behaviour claim is confirmed by a test that fails on the PR head, existing or throwaway;
   - a suggested fix must keep every scenario the existing tests cover working.
6. Drop every issue that was not validated, including earlier issues that are fixed on the
   current head. Drop every issue the author rebutted in a reply; never raise it again.
7. Post an inline comment, written as described below, for each remaining issue that has no
   inline comment from an earlier run. Use `mcp__github_inline_comment__create_inline_comment`
   with `confirmed: true`, one comment per unique issue. Add a committable suggestion after the
   details block only when it is small (under 6 lines, one location), fixes the issue entirely,
   and leaves the file as CI expects it: apply it to the file, check with
   `pnpm exec eslint <file>`, then restore the file. A deletion usually has to
   take a neighbouring blank line with it.
8. Post a new summary comment in the format below with `gh pr comment <PR> --body ...`, one per
   run. It describes the current head; earlier summaries stay as history.

Do not flag:
- pre-existing issues;
- something that looks like a bug but is correct;
- pedantic nitpicks a senior engineer would not raise, including reflexive `useMemo` /
  `useCallback` / `memo` requests;
- anything `tsc` or ESLint catches: CI runs them;
- general quality concerns (test coverage, general security) unless CLAUDE.md requires them;
- visual opinions you cannot tie to a DESIGN.md rule or to a token or class in the diff;
- contents of generated files (`src/routeTree.gen.ts`, `src/shared/api/generated/**`); only
  flag that they were hand-edited;
- issues CLAUDE.md mentions but the code silences explicitly (an `eslint-disable` comment).

Notes:
- Create a todo list before starting.
- Use `gh` for GitHub, never web fetch.
- Code links use the full commit SHA and a line range with at least one
  line of context on each side: `https://github.com/<REPO>/blob/<full-sha>/src/file.tsx#L10-L15`.
  A shell expression such as `$(git rev-parse HEAD)` inside a link will not render.
- Write in English.

## Writing an issue

People skim reviews. Write every issue, in the summary and in inline comments, in two parts:

1. **For a person:** a short bold title and one or two sentences of plain language saying what
   goes wrong and what it breaks. No file paths, line numbers, identifiers, tool names or code
   formatting there, unless the sentence makes no sense without one.
2. **Details**, in a collapsed `<details><summary>Details</summary>` block: where it is (a code
   link), why it happens, how you confirmed it (what you ran and what came back), the fix.

## Summary comment

The alert type and heading carry the verdict:
- `[!CAUTION]`, at least one `bug`: `## 🔴 BLOCKING — N bugs, M CLAUDE.md violations`
- `[!WARNING]`, only `CLAUDE.md` issues: `## 🟠 NEEDS CHANGES — M CLAUDE.md violations`
- `[!TIP]`, no issues: `## 🟢 NON-BLOCKING — no issues`

```markdown
> [!CAUTION]
> ## 🔴 BLOCKING — 1 bug, 1 CLAUDE.md violation
> <One plain sentence: what has to change before merge.>

1. **Saving a lesson doesn't refresh the calendar.** It keeps showing the old time until the
   page is reloaded.
   <details><summary>Details</summary>

   [`use-update-lesson.ts` L20-L28](https://github.com/<REPO>/blob/<full-sha>/src/features/<path>/use-update-lesson.ts#L19-L29)
   invalidates only the lesson's detail key in `onSuccess`, not the calendar list. Confirmed
   with a throwaway vitest test: the list query is not refetched. Fix: also invalidate the
   lessons list key from `src/shared/api/query-keys.ts`.
   </details>
2. **A hard-coded colour won't follow dark mode.** DESIGN.md allows semantic tokens only.
   <details><summary>Details</summary>

   [`<file>.tsx` L12](https://github.com/<REPO>/blob/<full-sha>/src/<path>.tsx#L11-L13) uses
   `bg-slate-800`. Fix: `bg-card`.
   </details>
```

With no issues:

```markdown
> [!TIP]
> ## 🟢 NON-BLOCKING — no issues
> Checked for bugs and CLAUDE.md compliance.
```
