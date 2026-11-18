# timelog — Claude Code plugin

Keeps a rough, billable log of development time per repository in
`TIMELOG.md`, committed with the repo. Time is recorded automatically from
your Claude Code activity and your git commits — but only in repos you opt in.

- A session starts on activity and ends after 30 idle minutes.
- Each commit extends the current session's row; its subject becomes a note.
- Hours round up to the next quarter hour.
- Manual commits are caught by a git pre-commit hook.
- You can add time worked away from Claude, and ask for weekly/monthly totals.

```markdown
| Date | Start | End | Hours | Notes |
|------|-------|-----|-------|-------|
| 2026-10-29 | 09:00 | 10:10 | 1.25 | Add parser; Fix edge case |
| 2026-10-30 | - | - | 1.50 | Design on paper |

**Total: 2.75h**
```

Requires Node.js 18+ and git on `PATH`. Works on Windows and Linux, including
Claude Code cloud sessions.

## Install

```
/plugin marketplace add tadams1138/claude-plugins
/plugin install timelog@tadams-plugins
```

### Cloud sessions

Cloud sessions start from a fresh clone with no `~/.claude` from your machine.
To have the plugin there, enable it in the repo's checked-in
`.claude/settings.json`:

```json
{
  "extraKnownMarketplaces": {
    "tadams-plugins": { "source": { "source": "github", "repo": "tadams1138/claude-plugins" } }
  },
  "enabledPlugins": { "timelog@tadams-plugins": true }
}
```

When a session starts in an opted-in repo, the plugin installs the git
pre-commit hook itself, so a fresh clone needs no further setup.

## Turn tracking on for a repo

Ask Claude to "turn on time tracking" (the skill runs `init`), or run it
yourself from the repo root:

```
node "<plugin folder>/scripts/cli.mjs" init
```

`init` adds this opt-in section to `CLAUDE.md` (or `AGENTS.md` if only that
exists), creates `TIMELOG.md` and installs the git pre-commit hook:

```markdown
## Time tracking
<!-- timelog:on -->
This repo logs development time in TIMELOG.md (timelog skill). Do not edit rows by hand except to fix notes.
```

Commit that section so the opt-in travels with the repo. Without the
`<!-- timelog:on -->` marker every hook does nothing. Remove the marker to turn
tracking off; the history stays.

## Everyday use

- "Log 1.5h of design on paper yesterday" → adds a manual row.
- "How much time has this project taken?" → totals per ISO week, month and
  overall.

## How recording works

| Claude Code event         | What happens                                                    |
|---------------------------|-----------------------------------------------------------------|
| `SessionStart`            | Installs/refreshes the git pre-commit hook; marks activity      |
| `UserPromptSubmit`, `Stop`| Marks activity                                                  |
| `PreToolUse` (Bash)       | On `git commit`, updates and stages `TIMELOG.md` with the subject |

The git pre-commit hook runs copies of the scripts in `.git/hooks/timelog/`,
so it works for commits made outside Claude. Those copies are refreshed at the
start of every Claude Code session in an opted-in repo, so they never stay
stale after a plugin update. Session state lives in `.git/timelog-session` and
is never committed.

See [SPEC.md](SPEC.md) for the full specification.

## Migrating from the user-level setup

If you used timelog as a user skill with hooks in `~/.claude/settings.json`,
remove the old setup after installing the plugin, or every event is logged
twice:

1. In `~/.claude/settings.json`, delete the four hook entries that run
   `.../skills/timelog/scripts/hook.mjs` (under `SessionStart`,
   `UserPromptSubmit`, `Stop` and `PreToolUse` with matcher `Bash`). Keep any
   other hooks.
2. Delete the folder `~/.claude/skills/timelog`.
3. Nothing to change in your repos: the marker, `TIMELOG.md` and the git
   pre-commit line stay the same. The next Claude Code session in each
   opted-in repo refreshes `.git/hooks/timelog/` from the plugin.

## Development

```
npm test
claude plugin validate .
```

## License

MIT — see [LICENSE](LICENSE).
