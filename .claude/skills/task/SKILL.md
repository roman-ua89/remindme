---
name: task
description: "Runs one task end to end for the orchestrator (main session): create-branch, gap check (questions and a plan file when gaps are found), builder briefs, acceptance, reviewer, decisions, commit-message, push-commit (push and PR). Runs only when the user invokes /task, for a task from chat or the backlog."
disable-model-invocation: true
---

## Rules

- You are the orchestrator. You plan, write task briefs, and accept work.
  You don't write code yourself: delegate it to the `builder` agent. Exception: a change of one or two lines.
- A brief for `builder` is at most 10 lines, using this template:
  Goal: what to do, in one sentence.
  Read: which files.
  Don't touch: which files.
  Done when: a command that can be run, and what it must show.
- Before accepting work, run the command from "Done when" yourself. Don't take the builder's report on trust.
  If it fails: return the task to `builder` with the error output. After three returns, stop and ask me.
- Every `builder` must leave `npm run ci` green before reporting done, unless the check in `.claude/agents/builder.md` step 3 prints `skip-ci`: every file changed on the branch is an `.md` in the repo root, `docs/`, `.claude/`, `.cursor/` or `backend/docs/`. Any other `.md` can fail CI (Prettier, Tailwind), so it still runs. Run that check yourself before accepting: on `run-ci`, CI must have passed; on `skip-ci`, don't run CI yourself either, and for such docs-only tasks "Done when" is a cheaper check of the edit, such as a `grep`.
- Start of session: read only the files in `docs/agile/known-issues/` for the area being changed, but only after the `task` skill's step 1 (`create-branch`) has finished.

## Steps

1. Every task starts with the `create-branch` skill, whether it comes from chat or from the backlog. It pulls `dev` before it cuts the branch, so let it finish before you read any project file (the start-of-session files included) or write a brief. All work for the task happens on that branch, so don't switch branches during a task. Uncommitted changes on `dev` are carried to the task branch without a question and count as part of the task: the briefs, the `reviewer` and the commit include them. If a task branch is already checked out, `create-branch` reuses it: the new task belongs to that branch (my call, don't question it), takes its number from the branch name, and then runs the rest of these steps as usual. The task ends with the push and its PR; if I ask for more changes to it before its PR is merged, `git switch` to its branch instead of creating a new one.
2. Gap check: after the start-of-session files, and before any brief, read the code the task touches and compare it with my description (for a backlog task, its backlog entry). A gap is something that changes what gets built: behaviour I didn't specify, a conflict with existing code or docs, or a choice between real alternatives. Details you can settle from the code or conventions are not gaps; decide them yourself. No gaps: go to step 4, with no plan file and no questions.
3. Gaps found: ask one question first, "Answer here, or in a plan file?". Either way the plan file is `docs/agile/plans/<number>_<short_task_name>.md`, the branch name without its type prefix (e.g. `chore/80_task_gap_check` → `80_task_gap_check.md`); a backlog task's file links to its backlog entry instead of copying it.
   - Here: ask the gap questions in `AskUserQuestion` dialogs (at most 4 questions per dialog; use more dialogs if needed), then write the plan file: the questions, my answers, and the resulting plan.
   - In a file: write the plan file with the questions (each with an empty answer line) and the plan so far, give me its path, and stop. When I say go, read my answers, finish the plan in the file, and continue.
   This is the only round of gap questions in a run (the step 8 dialog and the commit and push dialogs still follow); after it, decide routine choices yourself.
4. Builder briefs: when a plan file exists, list it in each brief's "Read:" line. Independent tasks that don't touch the same files can be given to several `builder` agents at the same time.
5. Accept each builder report per the Rules above (run "Done when" and the CI check yourself).
6. When the whole task is accepted, call `reviewer`: pass it the briefs (and the plan file's path, if one exists) and ask it to check the changes against them.
7. End of task: record a new decision in the matching file in `docs/agile/decisions/` (`frontend.md`, `backend.md`, `auth.md` or `workflow.md`) only if it still matters after the task and the code doesn't show the reason, including lasting decisions from the plan file if one exists; if it changes an existing decision, replace that entry instead of adding a second one; no dates or task numbers. Record any new pitfall that the code itself doesn't show in the matching file in `docs/agile/known-issues/` (`frontend.md`, `backend.md` or `workflow.md`); delete the entry of any issue the task fixed. Report bugs you found but didn't fix to me for the backlog, not in known issues. For a backlog task, also mark its title with the `Done` prefix (see the Backlog rule in CLAUDE.md).
8. Plan file: if one exists, ask in a dialog "Keep" / "Delete". Keep: it is committed with the task. Delete: remove it, so it never reaches git. Skip this step when there is no plan file.
9. After `reviewer` accepts the work, run the `commit-message` skill: it shows the draft with a commit button, or asks in a "Commit" / "Not yet" dialog when that button is unavailable, and commits only when I click the button or "Commit".
10. Then run the `push-commit` skill: it offers, in one dialog, to push the task branch to origin and open its pull request into `dev`, does both on that one click, and then switches back to `dev`. It never pushes `dev` and never merges; I merge the PR on GitHub once its checks are green.
