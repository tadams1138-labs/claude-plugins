---
name: timelog
description: Per-repo billable development time log in TIMELOG.md. Use when the user wants to turn on time tracking for a repo, log time worked away from Claude (e.g. "log 1.5h of design on paper"), or see how much time a project has taken (weekly/monthly totals, time report).
allowed-tools: Bash(node:*)
---

# timelog

Tracks development time per repo in `TIMELOG.md`. Recording is automatic once
a repo is opted in: this plugin's hooks and a git pre-commit hook do it. This
skill covers the three manual actions.

All commands run from the repo root, using the CLI in this plugin:

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/cli.mjs" <subcommand>
```

`${CLAUDE_PLUGIN_ROOT}` is the plugin's install folder (two levels above this
SKILL.md). If it is not substituted, use that folder's absolute path instead.

## init: turn on tracking for this repo

Run `init`, then report its output. It adds the `<!-- timelog:on -->` marker to
`CLAUDE.md` (or `AGENTS.md`), creates `TIMELOG.md` and installs the git
pre-commit hook. Safe to run again.

If the repo has a project spec (e.g. SPEC.md), add a short "Time tracking"
note saying development time is logged in TIMELOG.md by the timelog skill.

## note: log time worked away from Claude

```
note <hours> "<notes>" [YYYY-MM-DD]
```

Parse hours, notes and an optional date (defaults to today) from the user's
request. If hours or notes are missing, ask for them instead of guessing.
Report the output.

## report: show totals

Run `report` and show its output (totals per ISO week, month and overall).
Then add one or two lines of insight: average hours per active week, and the
trend over recent weeks.
