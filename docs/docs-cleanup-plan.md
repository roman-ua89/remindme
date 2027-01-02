# Docs cleanup plan

Result of the documentation review of 2027-01-01. Goal: AI agents find the right facts faster and read less, and nothing useful is lost.

**How to use it:** one step is one session of about 10 minutes, your review included. Say "do step N of `docs/docs-cleanup-plan.md`". Steps inside a pass go in order; passes go 1 → 4. When a step is done, tick it in the table and write the real size in the "Actual" column. Delete this file in step 27.

**About the numbers:** "Before" sizes are measured (1 KB = 1000 bytes, about 250 tokens). "After" sizes are estimates. The big docs were sampled and checked against the code, not read line by line, so each step must read its source before deleting anything.

## Summary

| | Before | After (estimate) |
|---|---|---|
| All docs and agent instructions | 854 KB, ~210k tokens | ~310 KB, ~78k tokens |
| Docs read by the agents in one `/task` run (one builder) | 169 KB, ~42k tokens | ~30 KB, ~8k tokens |
| Places that describe auth | 3 (92 KB) | 1 (~22 KB), plus a short table of writes |
| Places that describe the database, besides `schema.prisma` | 2 (102 KB) | 1 (~35 KB) |

The 169 KB is `progress.md` 55 + `decisions.md` 65 + `known-issues.md` 25, read twice (orchestrator and builder).

## What went wrong, and the rule that prevents it

| # | Mistake | Example | Rule |
|---|---|---|---|
| M1 | The same fact in several files | Auth in three docs; `PRODUCT.md` and `WIREFRAMES.md` both edited in 18 of the last 24 commits | One fact has one home; other files link to it |
| M2 | Planned things written as if they exist | Zustand stores, `src/hooks/`, `openapi.yaml`, `ConfirmDialog` | Describe only what is in the code; ideas go to the backlog |
| M3 | Finished plans kept as docs | `REDESIGN-PLAN.md`, `readme-plan.md` | The last step of a plan moves its lasting rules out and deletes the file |
| M4 | History inside docs | Changelogs, `progress.md` | Git and PRs are the history |
| M5 | Logs that only grow | 147 decisions, 78 known issues, some already fixed | Fixing an issue deletes its entry; a new decision replaces the old one |
| M6 | Copies of what the code already says | Column tables, route trees, file lists | Write only what the code can't show: why, side effects, traps |
| M7 | Every agent reads everything | The builder reads all known issues for any task | Split by area and read only the area being changed |

## Your decisions

If you don't decide, the default applies.

| Question | Needed before | Default |
|---|---|---|
| Is `progress.md` portfolio or LinkedIn material? | Step 5 | Decided 2027-01-02: no, deleted (it stays in git history) |
| Do you look at the wireframes yourself? | Step 18 | No: delete the file. If yes: keep only the ASCII diagrams (~33 KB) |
| Do you still use Cursor? | Step 25 | No: move its rules to `.claude/rules/`. If yes: keep `.cursor/` too |

## Steps

"Saves" is the estimated drop in KB; "Total left" is the size of all docs after the step.

| Done | Step | What | Saves | Total left | Value | Actual |
|---|---|---|---|---|---|---|
| ✅ | 1 | Delete finished and template files | 28 | 826 | Medium | Saved 28, 826 left |
| ✅ | 2 | Remove changelogs and broken links | 16 | 810 | Medium | Saved 17, 809 left |
| ✅ | 3 | Remove false sections | 8 | 802 | **High** | Saved 6, 803 left |
| ✅ | 4 | Clean and split known issues | 11 | 791 | **High** | Saved 14, 789 left |
| ✅ | 5 | Drop the progress log | 55 | 736 | **High** | Saved 55, 734 left |
| ✅ | 6 | Decisions: redesign, CI and workflow | 14 | 722 | Medium | Done with step 8 |
| ✅ | 7 | Decisions: auth, account, score, Player | 9 | 713 | Medium | Done with step 8 |
| ✅ | 8 | Decisions: the rest, and split the reading | 14 | 699 | **High** | Steps 6–8: saved 36, 698 left |
| ✅ | 9 | Auth: start the single doc | 24 | 675 | Medium | Done with step 10 |
| ✅ | 10 | Auth: finish it | 19 | 656 | **High** | Steps 9-10: saved 41, 657 left |
| ✅ | 11 | Data flows: shorten the auth part | 22 | 634 | Medium | Done with step 14 |
| ✅ | 12 | Data flows: delete the column matrix | 13 | 621 | Medium | Done with step 14 |
| ✅ | 13 | Data flows: shorten the other operations | 16 | 605 | Medium | Done with step 14 |
| ✅ | 14 | Merge `DATABASE.md` into the data doc | 16 | 589 | **High** | Steps 11-14: saved 71, 586 left |
| ✅ | 15 | Trim `TECH_STACK.md` | 33 | 556 | **High** | Done with step 17 |
| ✅ | 16 | Trim the frontend `ARCHITECTURE.md` | 31 | 525 | **High** | Done with step 17 |
| ✅ | 17 | Merge the two | 8 | 517 | Medium | Steps 15-17, with LIST-SEARCH.md: saved 80, 506 left |
| ✅ | 18 | Wireframes: shared parts and auth | 25 | 492 | Medium | Done with step 20 |
| ✅ | 19 | Wireframes: Home and simple pages | 33 | 459 | Medium | Done with step 20 |
| ✅ | 20 | Wireframes: lists, Constructor, Player | 40 | 419 | **High** | Steps 18-20: saved 95, 411 left |
| ✅ | 21 | Search, metrics and admin docs | 19 | 400 | Low | Done with step 23 |
| ✅ | 22 | Close the first-impression research | 51 | 349 | **High** | Done with step 23 |
| ✅ | 23 | Close the onboarding ideas | 14 | 335 | Low | Steps 21-23: saved 82, 329 left |
| ✅ | 24 | Trim the backend `ARCHITECTURE.md` | 12 | 323 | Low | Saved 13, 316 left |
| ⬜ | 25 | Move Cursor rules to Claude rules | 9 | 314 | Medium | |
| ⬜ | 26 | Shorten `CLAUDE.md`, add the docs rules | 5 | 309 | **High** | |
| ⬜ | 27 | Final check, delete this plan | 0 | 309 | Medium | |

**Short on time?** Do 3, 4, 5 and 8 first (4, 5 and 8 give the cheaper `/task` run; do 6 and 7 before 8), then 26.

**In every step:** before deleting a file, run `git grep -n "<file name>"` and fix each link, `CLAUDE.md` and `README.md` included. If you find a rule that exists nowhere else, move it first. If a doc and the code disagree, the code is right. Before you shorten an entry, ask whether an agent needs it at all: in step 4, rewording everything saved 5 KB and lost facts, while moving bugs to the backlog and deleting what the code already says saved 14.

---

## Pass 1. Remove what has no value

### Step 1. Delete finished and template files
- **Do:** delete `frontend/README.md` (the untouched TanStack template), `docs/readme-plan.md`, `frontend/docs/REDESIGN-PLAN.md`, and the 8 diagrams in `frontend/docs/images/auth/` that no doc links to. Fix the link to the redesign plan in `first-impression-research.md`.
- **Before → after:** 28 KB in 3 docs → 0. The diagrams are about 36 KB more, not counted in the totals.
- **Value:** searches stop returning old design values, such as the Fraunces font the plan asks for and the app no longer uses.
- **Done when:** `git grep` finds no link to these files outside `docs/agile/` and this plan.
- **Avoid next time:** M3.

### Step 2. Remove changelogs and broken links
- **Do:** delete the changelogs at the end of `WIREFRAMES.md`, `frontend/docs/ARCHITECTURE.md`, `TECH_STACK.md` and `PRODUCT.md` (§8). Remove the links to `ABOUT.md`, which doesn't exist, from three docs, and the README link to `docs/agentic-cicd-plan.md`, which is gitignored and so broken on GitHub. Remove the pointer to `PRODUCT.md` §8 in `TECH_STACK.md`.
- **Before → after:** 16 KB of changelogs → 0; 2 broken link targets → 0.
- **Value:** agents no longer read old behaviour next to current behaviour. `PRODUCT.md` §8 still describes removed session and statistics pages.
- **Done when:** no `## Changelog` heading is left and every relative link opens.
- **Avoid next time:** M4.

### Step 3. Remove false sections
- **Do:**
  - `TECH_STACK.md`: delete §8 (Zustand), §12.4, §12.9, §13, §14 and §16. Correct Radix to Base UI, `pnpm` to `npm`, and §15.8 (there is no `openapi.yaml`; the spec is hand-written in `backend/src/openapi/spec.ts`).
  - Frontend `ARCHITECTURE.md`: delete §8 (stores) and §14, rewrite §9 (hooks) to match the code, and the components that don't exist (`ConfirmDialog`, `EmptyState`, `LoadingSpinner`, `ErrorFallback`).
  - Remove the other mentions of Zustand in these two docs and in `PLAYER.md`.
  - `CLAUDE.md`: delete the "planned files that don't exist yet" warning.
  - Optional code change: remove the unused `zustand` and `next-themes` dependencies, then run `npm run ci`.
- **Before → after:** 8 KB of wrong text → 0; the warning to distrust the docs is no longer needed.
- **Value:** the highest per minute. A wrong doc costs more than a missing one, because an agent can build on it.
- **Done when:** `git grep -niE "zustand|useUiStore|pnpm|radix|openapi.yaml" -- frontend/docs` finds nothing.
- **Avoid next time:** M2.

### Step 4. Clean and split known issues
- **Do:** delete what is fixed. Confirmed: the API key in `.mcp.json`, "backend tests run twice", "frontend tests have no DOM" and the onboarding item that refers to it. Check the redesign leftovers and other old entries against the code. Split the rest into `docs/agile/known-issues/frontend.md`, `backend.md` and `workflow.md`. Update `builder.md`, the `task` and `reflect` skills: read only the files for the area being changed.
- **Before → after:** 25 KB in one file, 78 entries → ~14 KB in three. A builder reads ~6 KB instead of 25.
- **Value:** saved on every `/task` run, once per builder.
- **Done when:** no agent or skill names the old file, and every entry left is still true.
- **Avoid next time:** M5, M7.

---

## Pass 2. Make `/task` cheaper

### Step 5. Drop the progress log
- **Do:** remove `progress.md` from `.claude/skills/task/SKILL.md` (description, start-of-session rule, step 7), `docs/orchestrator.md` and its diagram, and the README. Delete the file, or keep it as an archive if you decided so.
- **Before → after:** 55 KB, 201 entries, read at every task start → 0 read.
- **Value:** about 14k tokens saved per `/task` run, and one writing step less. The biggest saving of all steps.
- **Done when:** `git grep -n "progress.md" -- .claude docs/orchestrator.md README.md` finds nothing.
- **Avoid next time:** M4. Before creating a log, ask who will read it and for what.

### Step 6. Decisions: redesign, CI and workflow
- **Do:** take these entries (about 54 of 147) from `decisions.md`. Keep what still holds, as one or two sentences with the reason. Drop superseded entries, finished plan steps and colour details that are in the code. Write them to `docs/agile/decisions/workflow.md` and `frontend.md`.
- **Before → after:** ~21 KB → ~7 KB.
- **Value:** the reviewer no longer compares a change with rules that were replaced.
- **Done when:** the moved entries are gone from `decisions.md`, and no kept entry contradicts another.
- **Avoid next time:** M5.

### Step 7. Decisions: auth, account, score, Player
- **Do:** the same for about 42 entries, into `decisions/auth.md` and `frontend.md`. The minute-based drop rules of 2026-11-25 were replaced on 2026-12-30: keep only the current rules.
- **Before → after:** ~17 KB → ~8 KB.
- **Value:** one current answer per question, such as how drops are earned.
- **Done when:** the same check as in step 6.
- **Avoid next time:** M5.

### Step 8. Decisions: the rest, and split the reading
- **Do:** the same for the last 51 or so entries, adding `decisions/backend.md`. Delete `decisions.md`. Update `reviewer.md`, the `task` skill, `docs/orchestrator.md` and the README: read only the area being changed, and replace an old decision instead of adding a "supersedes" entry.
- **Before → after:** ~27 KB → ~13 KB. Over steps 6–8: 65 KB → ~28 KB, of which the reviewer reads ~10 KB.
- **Value:** with steps 4 and 5, docs read per `/task` run go from ~42k to ~8k tokens.
- **Done when:** nothing links to the old `decisions.md`.
- **Avoid next time:** M5, M7.

---

## Pass 3. One home per topic

### Step 9. Auth: start the single doc
- **Do:** rename `docs/auth-guide.md` to `docs/auth.md`. Move into it what only `frontend/docs/AUTH.md` §1–5 has (route guards, session check, redirects), then delete those sections.
- **Before → after:** 65 KB in two docs → ~41 KB.
- **Value:** half of the merge; the gain comes with step 10.
- **Done when:** `AUTH.md` starts at §6 and has a link to `docs/auth.md`.
- **Avoid next time:** M1.

### Step 10. Auth: finish it
- **Do:** move what is unique in `AUTH.md` §6–9 (errors, API details), delete the file, and shorten `docs/auth.md`. Keep the security reasons and rate limits in one place: `docs/agile/decisions/auth.md` already has most of them, so link to it or move them, don't copy.
- **Before → after:** ~41 KB → ~22 KB in one doc.
- **Value:** an auth task reads one doc instead of two that overlap, and an auth change updates one.
- **Done when:** `CLAUDE.md` and `README.md` link only to `docs/auth.md`.
- **Avoid next time:** M1. Extend the existing doc instead of writing a new guide next to it.

### Step 11. Data flows: shorten the auth part
- **Do:** in `DATA-FLOWS.md` §3.1, replace the long texts with one table: operation, tables written, transaction, trap. Link to `docs/auth.md` for behaviour.
- **Before → after:** 27 KB → ~5 KB.
- **Value:** removes the third copy of the auth rules.
- **Done when:** every auth write operation has one row.
- **Avoid next time:** M1, M6.

### Step 12. Data flows: delete the column matrix
- **Do:** delete §5 (column usage), §6 and §7. First move unusual facts, such as columns set only once, to the operation that writes them.
- **Before → after:** 13 KB → 0.
- **Value:** a new column no longer needs updates in two docs and the schema.
- **Done when:** the doc ends with §4.
- **Avoid next time:** M6.

### Step 13. Data flows: shorten the other operations
- **Do:** give §3.2–3.7 the table form of step 11. Drop the sample SQL that only repeats an insert or update. Keep the locks, the claims and the card answer rules.
- **Before → after:** ~32 KB → ~15 KB.
- **Value:** finding what an action writes takes one table row.
- **Done when:** every write operation in §2 has a row.
- **Avoid next time:** M6.

### Step 14. Merge `DATABASE.md` into the data doc
- **Do:** rename `DATA-FLOWS.md` to `backend/docs/DATA.md`. Move in the design decisions, business rules and block JSON shapes from `frontend/docs/DATABASE.md`. Drop the field tables (the schema has them) and delete the file.
- **Before → after:** 24 KB → ~8 KB moved. Over steps 11–14: 102 KB → ~35 KB.
- **Value:** the database doc sits with the backend, and there is one of it.
- **Done when:** no link to `DATABASE.md` or `DATA-FLOWS.md` is left.
- **Avoid next time:** M1, M6.

### Step 15. Trim `TECH_STACK.md`
- **Do:** delete what other docs or the code already say: §2, §4 (route tree), §5–7, §12 and §15. Keep the reasons for library choices, the interface language rules (§3), forms, editors, styling and dates.
- **Before → after:** ~53 KB → ~20 KB.
- **Value:** the conventions stop hiding between generic library descriptions.
- **Done when:** each section left answers "what is special in this project?".
- **Avoid next time:** M1, M6.

### Step 16. Trim the frontend `ARCHITECTURE.md`
- **Do:** cut §5 (32 KB, one part per feature) to the non-obvious facts of each feature. Delete the repo tree, the route tree and the code samples. Keep the import boundaries and the new-feature checklist.
- **Before → after:** ~49 KB → ~18 KB.
- **Value:** moving or renaming a component no longer makes the doc wrong.
- **Done when:** no list of files is left, except files with a special role.
- **Avoid next time:** M6.

### Step 17. Merge the two
- **Do:** merge what is left of `TECH_STACK.md` into `ARCHITECTURE.md` and delete `TECH_STACK.md`.
- **Before → after:** ~38 KB → ~30 KB. Over steps 15–17, with the cuts of steps 2 and 3: 117 KB → ~30 KB.
- **Value:** "how do we do this in the frontend?" has one answer.
- **Done when:** `CLAUDE.md` names one frontend architecture doc, and its "See §3" pointer for translations is fixed.
- **Avoid next time:** M1.

### Step 18. Wireframes: shared parts and auth
- **Do:** compare `WIREFRAMES.md` §1–3 and §9–12 with `PRODUCT.md`. Move behaviour that only the wireframes have, then delete those sections.
- **Before → after:** ~27 KB → ~2 KB in `PRODUCT.md`.
- **Value:** the first part of removing the largest doc.
- **Done when:** those sections are gone.
- **Avoid next time:** M1.

### Step 19. Wireframes: Home and simple pages
- **Do:** the same for §4 to §4g.
- **Before → after:** ~36 KB → ~3 KB.
- **Value:** a text change on Home is described once.
- **Done when:** those sections are gone.
- **Avoid next time:** M1.

### Step 20. Wireframes: lists, Constructor, Player
- **Do:** the same for §5–8; Player behaviour goes to `PLAYER.md`. Delete the file.
- **Before → after:** ~42 KB → ~2 KB. Over steps 18–20: 105 KB → ~7 KB.
- **Value:** a screen change updates one doc instead of two.
- **Done when:** no link to `WIREFRAMES.md` is left.
- **Avoid next time:** M1. Once a screen is built, the app and the design canvas show its layout.

### Step 21. Search, metrics and admin docs
- **Do:** move the working parts of `LIST-SEARCH.md` into the frontend architecture doc, and drop the rollout plan for Categories and Topics: only the Cards page uses it. Cut `METRICS.md` to what is tracked today; real ideas go to the backlog. Merge `ADMINISTRATION_SETTINGS.md` into it or into `PRODUCT.md`.
- **Before → after:** 29 KB in 3 docs → ~10 KB.
- **Value:** agents don't take ideas for existing features.
- **Done when:** no "Later" or "for the future" section is left.
- **Avoid next time:** M2.

### Step 22. Close the first-impression research
- **Do:** make sure `PLAYER.md` has the full rules for card states and pack order (§5.1, §9.2, §9.3), and move the reasons for the drop rules (§5.4) to `score-progression.md`. Add the open step 9 (repeat the user test, §7) to the backlog. Fix the links in every doc that points to it, and delete the file and `docs/images/memory-status-model.svg`.
- **Before → after:** 54 KB → ~3 KB, plus a 45 KB image.
- **Value:** current rules live in the docs that are named after them, not in a finished plan.
- **Done when:** no link to the research is left, and the backlog has the user test.
- **Avoid next time:** M3.

### Step 23. Close the onboarding ideas
- **Do:** both parts are built. Move what `PRODUCT.md` §3.6 lacks, then delete `docs/onboarding-ideas.md`.
- **Before → after:** 16 KB → ~2 KB.
- **Value:** a file called "ideas" no longer describes shipped behaviour.
- **Done when:** no link to it is left.
- **Avoid next time:** M3.

### Step 24. Trim the backend `ARCHITECTURE.md`
- **Do:** delete the file map, the glossary and what repeats `CLAUDE.md` or `docs/auth.md`. Keep the request flow, error handling, transactions and media storage.
- **Before → after:** 27 KB → ~15 KB.
- **Value:** quicker to read before a backend task.
- **Done when:** no section repeats another doc.
- **Avoid next time:** M1, M6.

---

## Pass 4. Load the right rules, and stop the regrowth

### Step 25. Move Cursor rules to Claude rules
- **Do:** Claude Code doesn't load `.cursor/rules` by itself. Move the button, delete-confirmation and component rules to `.claude/rules/`, with a `paths:` filter such as `frontend/src/**/*.tsx`. Do the same for a short version of the forms skill. Drop the Prettier rule: a hook already does it.
- **Before → after:** 14 KB not loaded automatically → ~5 KB loaded only when a matching file is opened.
- **Value:** full rules with examples arrive when needed, and cost nothing in backend tasks.
- **Done when:** a new session that opens a `.tsx` file has the rules in its context.
- **Avoid next time:** M7.

### Step 26. Shorten `CLAUDE.md`, add the docs rules
- **Do:** keep the commands, the workflow and the key rules. Replace the architecture texts with a map: "changing X? read Y". Remove what step 25 moved. Delete the finished Task 1 from the backlog. Add this section:

  ```markdown
  ## Docs
  - One fact has one home. Link to it, don't copy it.
  - Describe only what is in the code now. Ideas go to the backlog.
  - No changelogs, file lists, route trees or column tables.
  - Write what the code can't show: why, side effects, traps.
  - Fixing a known issue deletes its entry; a new decision replaces the old one.
  - A finished plan moves its lasting rules to the right doc, then is deleted.
  ```
- **Before → after:** 10 KB → ~6 KB, loaded in every session.
- **Value:** about 1k tokens less per session, and the rules that keep the docs small.
- **Done when:** every doc in the map exists, and every doc is in the map.
- **Avoid next time:** all of them.

### Step 27. Final check, delete this plan
- **Do:** check that all relative links open, measure the total size and compare it with the estimate. Try two or three real questions in a new session ("how are drops earned?", "what does deleting a card remove?") and see whether the agent opens the right doc first. Then delete this file.
- **Before → after:** 854 KB → ~310 KB in total.
- **Value:** shows that quality was kept, not only that size went down.
- **Done when:** all links work and the answers are right.
- **Avoid next time:** repeat this check every few months, or when a doc passes about 30 KB.
