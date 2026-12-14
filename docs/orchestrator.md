# Orchestrator workflow

How a task moves through the orchestrator (main Claude session), the `builder` and `reviewer` agents, and the skills `task`, `create-branch`, `commit-message`, `push-commit` and `reflect`.
The flow runs only when the user invokes `/task`; outside it, the main session edits directly on the current branch. Rules live in [CLAUDE.md](../CLAUDE.md); the task lifecycle in the `task` skill; agents in `.claude/agents/`; skills in `.claude/skills/`.

## Process

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 20, 'rankSpacing': 30, 'padding': 6}}}%%
flowchart TD
    BL[/"Backlog task, only when named"/] -.-> BR
    T(["User invokes /task"]) --> BR
    BR["create-branch skill"] --> P["Read progress, known-issues"]
    P --> G["Gap check: description vs code"]
    G -->|"no gaps"| BF["Plan briefs"]
    G -->|"gaps"| Q["Answer here or in plan file?"]
    Q -->|"here: question dialogs"| PF["Write plan file"]
    Q -->|"in file: user fills answers, says go"| PF
    PF --> BF
    BF --> B["builder: code + npm run ci, parallel if no overlap"]
    B --> V["Done when passes?"]
    V -->|"fail, return with errors"| B
    V -->|"after 3 returns"| X(["Stop and ask human"])
    V -->|"ok, log progress.md"| J["All briefs accepted?"]
    J -->|"no, next brief"| BF
    J -->|"yes"| RV["Reviewer accepts?"]
    RV -->|"no, fix"| BF
    RV -->|"yes"| REC["Record decisions, known-issues; backlog Done"]
    REC -->|"no plan file"| CM["commit-message skill: show draft"]
    REC -->|"plan file"| KD["Keep or delete plan file?"]
    KD --> CM
    CM --> CB["Commit approved?"]
    CB -->|"draft edited"| CM
    CB -->|"Not yet or dismissed"| U(["Stop, work stays uncommitted"])
    CB -->|"Commit, on task branch"| PC["push-commit: push and open PR?"]
    PC -->|"Not yet"| LP(["Stop, stays on task branch"])
    PC -->|"Push and open PR, switch to dev"| PR["Human merges PR when checks green"]
    PR -.-> RF[/"reflect skill, on request"/]
```

## Roles

| Who | Does | Never does |
|-----|------|------------|
| Orchestrator | Runs each task through the `task` skill: plans, runs `create-branch` at task start (it pulls `dev` first), checks the description against the code and asks one round of gap questions (in a dialog or a plan file under `docs/agile/plans/`, written only when gaps are found), writes briefs, runs "Done when", accepts work, runs `commit-message` and `push-commit` (commits, pushes and opens the PR only after a click; push-commit then switches back to `dev`), updates `docs/` | Writes code (except 1-2 line fixes), merges, pushes `dev` |
| `builder` | Implements one brief, runs "Done when" and `npm run ci` unless only safe `.md` files changed (the check in `builder.md` step 3), reports | Touches "Don't touch" files |
| `reviewer` | Compares `git diff` with briefs, the plan file (if any) and `docs/agile/decisions.md` | Changes anything |
| `reflect` | Lists what went wrong, proposes minimal edits | Changes anything before approval |
| Human | Invokes `/task`, answers gap questions, keeps or deletes the plan file, clicks Commit or Push and open PR, merges PRs once checks are green, names backlog tasks, approves `reflect` edits, answers after 3 failed returns | |
