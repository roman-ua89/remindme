---
name: push-commit
description: Offers, in a dialog, to push the committed task branch to origin and open its PR into dev (one approval), then switches back to dev. Runs only when the user picks it, as a plain push of the task branch plus that one PR, nothing else. "Not yet", a rejected push or any other stop leaves the task branch checked out. Never pushes dev, never merges, never force-pushes. Only as a step of a /task run, or when the user names this skill.
---

## When

After `commit-message` has committed the task on its branch. The branch stays checked out after the commit, so the user can test the feature on it before deciding. One approval pushes the branch and opens its pull request into `dev`, then the skill switches back to `dev` (step 6). When origin has an older commit of the branch (follow-up work on a reused branch), the same approval makes a plain fast-forward push, which updates the open PR. When the commit is already on origin, the skill skips the push and runs the step 5 lookup first: if a PR into `dev` already exists, it reports that PR and opens nothing; if none exists, one approval (`"Open PR"`) opens it (step 5). Either way the skill then switches back to `dev`. "Not yet", a rejected push or any other stop leaves the task branch checked out. Only for branches `create-branch` made. A `claude/` branch from a cloud agent already goes through a pull request and does not use this skill.

## Steps

1. Check the state. The current branch must match `^(feature|fix|chore)/[0-9]+_[a-z0-9]+(_[a-z0-9]+){0,3}$`, `git status --porcelain` must be empty, and `git rev-list --count dev..HEAD` must be at least 1. Record the branch's commit with `git rev-parse HEAD` as `<hash>`. If `git ls-remote --heads origin <branch>` shows the branch at the same commit, it is already pushed: run the step 5 lookup (its first bullet). If it lists a PR, go to step 6 and report that PR in step 7. If it lists none, ask the step 2 dialog with question "Open a PR for `<branch>` into dev?" and options "Open PR" and "Not yet": "Open PR" skips the push and goes to step 5, and "Not yet" stops as in step 3. If the lookup fails, follow step 5's failure rule. If it shows a different commit that `git merge-base --is-ancestor <origin commit> HEAD` confirms is an ancestor of HEAD, these are follow-up commits on a reused branch: go to step 2 as usual; the push in step 4 is a fast-forward, and step 5 reuses the branch's open PR, which the push updates. If it shows any other commit (origin has diverged, or the commit is not here), stop and report. If any other check fails, stop and report.
2. Ask in a dialog (AskUserQuestion), header "Push", question "Push `<branch>` and open a PR into dev?". Options:
   - "Push and open PR": push the task branch (step 4), then open its PR (step 5).
   - "Not yet": keep the branch checked out and local, so the feature can be tested first. Ask me again when ready.
3. "Not yet": stop. Say the branch is still checked out and nothing was pushed.
4. "Push and open PR":
   - `git push -u origin <branch>`. A plain push of the task branch only. If it is rejected, stop and report. Never force.
5. Open the PR into `dev`. Runs after a successful push, and after "Open PR" in step 1. Use the recorded `<hash>`.
   - Run `gh pr list --head <branch> --base dev --state all --json url,state`. If any listed PR is OPEN, reuse its `url` and create nothing.
   - Otherwise, if any listed PR is MERGED or CLOSED, create nothing: keep its `url` and state for step 7, and go to step 6. The branch already has its PR; a second one is never opened.
   - Otherwise (an empty array), run `git log -1 --format=%b <hash> > .git/pr-body.txt`, then `gh pr create --base dev --head <branch> --title "$(git log -1 --format=%s <hash>)" --body-file .git/pr-body.txt`. The title is the commit subject and the body is the commit body; add no attribution or "Generated with" line. Its output is the PR URL.
   - If `gh` fails (the lookup or the create): do not retry. Note the error and go to step 6; step 7 reports it.
6. Switch to dev. Only if `git status --porcelain` is empty, run `git switch dev`, then verify `git branch --show-current` prints `dev`. If the status is not empty or either check fails, don't force or stash: say which branch is checked out and why, then continue to step 7. No pull here; `create-branch` pulls dev.
7. Report the pushed commit, the branch and the PR. Always take the commit from the recorded hash, not from HEAD, which may now be dev: `git log -1 --format='%h %s' <hash>`. The PR is the URL from step 5, or the one the step 1 lookup listed; for a merged or closed PR, give its state and say that no PR was opened. Report the branch that is actually checked out (`git branch --show-current`). Give `git switch <task branch>` for testing the task only when that checked-out branch is `dev`. If `gh` failed in step 5 or in the step 1 lookup, give its error and the link for the pull request into `dev`, `https://github.com/<owner>/<repo>/pull/new/<branch>`, with `<owner>/<repo>` taken from `git remote get-url origin`, in place of the PR URL.

## Never

- Push `dev`, or push anything other than the task branch.
- Merge or approve the PR, or enable auto-merge.
- Open more than one PR per branch, or a PR into anything but `dev`.
- Force-push, rebase or squash the task branch.
- Delete a branch, locally or on origin.
- Run on `dev` itself. Run it only from the task branch.
