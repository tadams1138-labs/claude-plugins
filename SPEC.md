# timelog — Specification

## Purpose

Keep a rough, billable estimate of development time per repository, so the
owner can see how long a project took and project future effort. Output is a
single human-readable markdown file, `TIMELOG.md`, committed with the repo.

## Packaging

timelog is a Claude Code **plugin** named `timelog`. It bundles one skill and
four hooks, so installing the plugin is the whole setup: no user-level
`settings.json` edits and no copy under `~/.claude/skills`.

It is distributed through the marketplace `tadams-plugins`
(`tadams1138/claude-plugins`, a separate repo) and installed with:

```
/plugin marketplace add tadams1138/claude-plugins
/plugin install timelog@tadams-plugins
```

## Runtime

- Node.js (>= 21 for the `node --test` glob; scripts themselves need >= 18),
  ES modules (`.mjs`), no third-party dependencies.
- Tests: `node --test` (built-in `node:test` + `node:assert`).
- Works on Windows (Git Bash runs git hooks; Claude Code hooks run under the
  shell Claude Code uses) and Linux, including Claude Code cloud sessions.
- Scripts may be run through a linked folder. Node resolves links for
  `import.meta.url` but not for `process.argv[1]`, so any "am I the main
  module" check must compare against `realpathSync(process.argv[1])`.

## Layout

```
.claude-plugin/plugin.json     # name "timelog", version, description, author {name}
hooks/hooks.json               # Claude Code hooks (see Hooks)
skills/timelog/SKILL.md        # skill entry point (see Skill)
scripts/timelog.mjs            # pure core logic (no I/O)
scripts/repo.mjs               # file/git I/O helpers, git hook install
scripts/cli.mjs                # entry point for the skill and the git hook
scripts/hook.mjs               # entry point for Claude Code hooks
tests/*.test.mjs
package.json                   # {"private":true,"type":"module",
                               #  "scripts":{"test":"node --test \"tests/*.test.mjs\""}}
SPEC.md, README.md, LICENSE (MIT)
```

`${CLAUDE_PLUGIN_ROOT}` below is the plugin's install folder, supplied by
Claude Code.

## Opt-in

A repo is opted in when its root `CLAUDE.md` or `AGENTS.md` contains the
marker `<!-- timelog:on -->`. Every hook and git hook first checks the marker
and exits silently (exit 0, no output, no files written) when it is absent.
Removing the marker turns tracking off; history in `TIMELOG.md` stays. The
plugin's hooks apply to every repo, so this marker is the only per-repo switch.

## Session state

One JSON file in the git dir (never committed, not in the working tree):
`<git-dir>/timelog-session` = `{"start": "<ISO>", "last": "<ISO>"}`.

**Activity rule** (`touch(state, now, gapMinutes = 30)`):
- No state, or `now - last > gapMinutes`: new session `{start: now, last: now}`.
- Otherwise: `{start, last: now}`.

## TIMELOG.md format

```markdown
# Time Log

| Date | Start | End | Hours | Notes |
|------|-------|-----|-------|-------|
| 2026-10-29 | 00:05 | 01:10 | 1.25 | Add spec; Add skeleton |

**Total: 1.25h**
```

- Times are local, 24h `HH:MM`. Date is the session start date.
- Hours = session minutes rounded **up** to the next 0.25h, minimum 0.25,
  printed with two decimals.
- Notes are commit subjects joined by `; `, no duplicates. `|` in a note is
  replaced by `/`. Notes may be empty.
- Manual rows (from `note`) use `-` for Start and End.
- Rows are kept in insertion order. Total = sum of Hours.
- Parsing ignores any text that is not a table data row, so the file is
  regenerated from rows each write.

## Commit flow (`recordCommit(rows, state, now, note)`)

1. Apply the activity rule to get the session.
2. Find the row whose Date + Start equal the session start. If found, set
   End = now and recompute Hours; else append a new row.
3. Append `note` to that row's Notes if non-empty and not already present.
4. Write `TIMELOG.md`, save session state, `git add TIMELOG.md`.

Running the flow twice for one commit (Claude hook, then git hook) produces
one row and one note — the second run carries no note.

## Hooks

### Claude Code hooks (`hooks/hooks.json`, run `scripts/hook.mjs`)

Every entry runs `node "${CLAUDE_PLUGIN_ROOT}/scripts/hook.mjs"` with
`timeout: 10`:

| Event              | Matcher | Effect                                                   |
|--------------------|---------|----------------------------------------------------------|
| `SessionStart`     | —       | install/refresh git pre-commit hook, then activity rule  |
| `UserPromptSubmit` | —       | activity rule, save state                                |
| `Stop`             | —       | activity rule, save state                                |
| `PreToolUse`       | `Bash`  | commit flow when the command runs `git commit`           |

Input: hook JSON on stdin (`hook_event_name`, `cwd`, `tool_input.command`).
Always exits 0 and prints nothing; any error is swallowed.

- `PreToolUse` subject extraction:
  - heredoc form `-m "$(cat <<'EOF'\n<subject>\n...` → first line after the marker;
  - else first `-m "<msg>"` / `-m '<msg>'` → its first line;
  - else no note. Commands that do not run `git commit` do nothing.
- `SessionStart` in an opted-in repo installs the git pre-commit hook exactly
  as `init` does (below). This refreshes script copies left stale by a plugin
  update and installs the hook in a fresh clone (e.g. a cloud session), where
  `.git/hooks` starts empty. Other events never install it.

### Git pre-commit hook

Installed by `init` and by `SessionStart` into `<git-dir>/hooks/`:
- Copies `timelog.mjs`, `repo.mjs`, `cli.mjs` from the plugin's `scripts/` to
  `<git-dir>/hooks/timelog/`, overwriting older copies (stable per-repo path,
  independent of where the plugin is installed).
- Adds the line
  `node "$(git rev-parse --git-dir)/hooks/timelog/cli.mjs" precommit || true`
  to `pre-commit`, creating the file with a `#!/bin/sh` shebang if missing.
  The line is added once (idempotent); existing hook content is kept. The file
  is made executable.
- `precommit` runs the commit flow with no note. It catches manual commits.
  Must never fail the commit: exits 0 on any error.

## CLI (`scripts/cli.mjs`)

- `init` — in the current repo: add the marker section to `CLAUDE.md` (or
  `AGENTS.md` when only that exists; create `CLAUDE.md` when neither exists),
  create `TIMELOG.md` if missing, install the git hook. Idempotent. Marker
  section:
  ```markdown
  ## Time tracking
  <!-- timelog:on -->
  This repo logs development time in TIMELOG.md (timelog skill). Do not edit rows by hand except to fix notes.
  ```
- `precommit` — commit flow without a note (used by the git hook).
- `note <hours> <text> [YYYY-MM-DD]` — append a manual row (date defaults to today).
- `report` — print totals per ISO week, per month, and overall.

## Skill (`skills/timelog/SKILL.md`)

Frontmatter: `name: timelog`; `allowed-tools: Bash(node:*)`; description
triggers on turning on time tracking for a repo, logging time worked away
from Claude, and asking for time totals or a report.

Body tells Claude to run `node "${CLAUDE_PLUGIN_ROOT}/scripts/cli.mjs"
<subcommand>` from the repo root (falling back to the plugin folder's absolute
path, two levels above SKILL.md, if the variable is not substituted) for three
actions:

- **init** — run `init`, report output. If the repo has a project spec, add a
  short "Time tracking" note saying time is logged in TIMELOG.md by the
  timelog skill.
- **note** — parse hours, notes and optional date from the request; ask
  instead of guessing when hours or notes are missing; run
  `note <hours> "<notes>" [YYYY-MM-DD]`; report output.
- **report** — run `report`, show output, then add one or two lines of
  insight: average hours per active week and the recent-week trend.

## Development

`npm test` from the repo root. Validate the plugin with
`claude plugin validate .`.
