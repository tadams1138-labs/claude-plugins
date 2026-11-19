# tadams-plugins

A Claude Code plugin marketplace. Every plugin lives in this repository under `plugins/<name>/`.

## Plugins

| Plugin | Description |
| --- | --- |
| `todo` | Numbered TODO.md backlog with one detail file per item; finished items move into the project spec. |
| `timelog` | Per-repo development time log in TIMELOG.md recorded automatically by hooks. |
| `fireteam` | Spec author, TDD implementer, SOLID reviewer and retro agents run as one pipeline. |
| `google-oauth` | Google sign-in with openid-client v6: iss callback trap, redirect URI rules, timeouts, per-environment setup. |
| `microsoft-oauth` | Microsoft Entra ID sign-in: tenant choice, built-in common-tenant handling, identifying claims. |
| `twitter-x-oauth` | Twitter/X OAuth 2.0 sign-in: Basic-auth encoding bug, client type, timeouts, diagnostic technique. |
| `facebook-oauth` | Facebook Login: hand-built configuration, no ID token, Graph version pinning, numeric App IDs. |
| `digitalocean-app-platform` | DigitalOcean App Platform with Terraform: spec ownership, bootstrap image, database TLS, digest deploys. |
| `cloudflare-terraform` | Cloudflare Terraform provider v5: zone-wide rulesets, Free-plan limits, v4-to-v5 renames. |
| `harvest-lessons` | Fold lessons recorded in project AGENTS.md files into the shared skills; re-verify stale ones. |

## Install on your machine

```
/plugin marketplace add tadams1138/claude-plugins
/plugin install todo@tadams-plugins
```

Install whichever plugins you want the same way. After pushing changes here, run
`/plugin marketplace update tadams-plugins` to pick them up locally.

## Enable for a project (including cloud sessions)

Commit this to the project's `.claude/settings.json`, listing only the plugins that project needs:

```json
{
  "extraKnownMarketplaces": {
    "tadams-plugins": {
      "source": {
        "source": "github",
        "repo": "tadams1138/claude-plugins"
      }
    }
  },
  "enabledPlugins": {
    "todo@tadams-plugins": true,
    "twitter-x-oauth@tadams-plugins": true
  }
}
```

Cloud sessions fetch the marketplace when they start, so a push here reaches them on their next
session.

## Keeping the knowledge skills current

Cloud sessions can push only to the project they work in, so lessons travel through the project:

1. When a session resolves a non-obvious problem that other projects would hit (provider, library
   or platform behaviour, not the project's own design), it adds a dated entry under
   `## Lessons for shared skills` in that project's `AGENTS.md`, naming the target skill and the
   evidence.
2. Locally, ask Claude to "harvest lessons" (the `harvest-lessons` plugin). It checks each entry
   against the bar (non-obvious, cross-project, current, not already covered), edits the skill,
   bumps its version, runs the tests, pushes this repo and clears the project entries.
3. Each knowledge skill carries a `Last verified:` date; harvesting re-checks skills older than six
   months.

## Development

`npm test` checks every manifest, skill and README entry, and runs the timelog plugin's tests.

## License

[MIT](LICENSE)
