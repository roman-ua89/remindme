---
name: create-branch
description: Switches to dev and runs `git pull --ff-only` before cutting the feature branch for a task the orchestrator is about to start, named <type>/<number>_<short_task_name> and cut from the latest dev. When a task branch is already checked out, reuses it instead (unless its PR is merged or closed). Use at the start of a task, before the first builder brief. Creates the branch only; never commits, pushes or deletes. Only as a step of a /task run, or when the user names this skill.
---

## Name

`<type>/<number>_<short_task_name>`, for example `feature/9_entity_search`.

- **type:** `feature` for new behaviour, `fix` for a bug, `chore` for tooling, CI, config or docs. Pick the closest one. `claude/` is for cloud agents; this skill never makes one.
- **number:** the task number, which is also the number the commit will get.
  - Backlog task (one the user named): the number in its title. `## Task 1. Title` → `1`.
  - Any other task, or a backlog task with no number in its title: the previous commit's number + 1. Add that number to the backlog title: `## Task. Title` → `## Task 115. Title`, once the branch exists. `git log -1 --format=%s` gives a subject starting with `[N]`.
  - If the previous commit has no `[N]`, stop and ask the user for the number.
- **short_task_name:** 1–4 lowercase words joined with `_`, using only `a-z`, `0-9` and `_`, saying what the task is about.

## Steps

1. Check the current branch with `git branch --show-current`, then run `git status --porcelain`.
   - `dev`: if the status lists files, don't ask and don't stop: note them and continue. The `git switch -c` in step 5 carries them to the new branch, with no commit and no stash.
   - A task branch (the name matches the step 6 pattern): the user is continuing that branch's work, and the new task belongs to it (the user's call, never questioned). Run `gh pr list --head <branch> --base dev --state all --json url,state`. If it lists no OPEN PR but a MERGED or CLOSED one, stop: say the branch's PR is already merged or closed, so new commits there would never reach `dev`, and suggest `git switch dev` before running `/task` again. Otherwise reuse the branch: skip steps 2–6 (no pull, no new branch), and any files the status lists are part of the task. If the lookup fails, reuse the branch and give its error in the reply.
   - Any other name (`prod`, `claude/…`, a hand-made name, or empty output for a detached HEAD): stop and say the task needs `dev` or a task branch, because `commit-message` and `push-commit` accept only task branches.
2. `git switch dev && git pull --ff-only`. If the pull fails, stop and report the error. If it refuses because it would overwrite local changes, stop and report the files that `git status --porcelain` lists. Never stash, reset or force. Run this before reading project files, and not in parallel with those reads: until it finishes they may be stale.
3. Build the name from the rules above. Read the previous commit from this `dev` (`git log -1 --format=%s`), not from whatever branch was checked out before.
4. Check the number is free: `git branch -a --list '*/<number>_*'`. If it prints anything, stop and ask the user, because another branch already uses that number.
5. `git switch -c <name>`.
6. Verify: `git branch --show-current` prints the name, and the name matches `^(feature|fix|chore)/[0-9]+_[a-z0-9]+(_[a-z0-9]+){0,3}$` (1–4 words).
7. Reply with the branch name, the base commit (`git log -1 --format='%h %s'`), and the files carried from `dev`, if any. For a reused branch, say it is reused and give its task number (from its name) and its uncommitted files, if any.

## Never

- Commit, push, merge or delete a branch. `commit-message` makes commits; pushing waits for the user.
- Cut the branch from anything except the latest `dev`. A reused task branch is not pulled, merged with `dev` or rebased.
- Use `--force`, `reset --hard`, or stash to deal with uncommitted changes. They are carried by the switch, never stashed or reset.
- Create a second branch for the same task.
