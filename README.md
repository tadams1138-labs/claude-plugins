# tadams-plugins

A Claude Code plugin marketplace.

## Plugins

| Plugin     | Description                                                                                           | Repository                                                                         |
| ---------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `todo`     | Numbered TODO.md backlog with one detail file per item; finished items move into the project spec.    | [claude-plugin-todo](https://github.com/tadams1138/claude-plugin-todo)             |
| `timelog`  | Per-repo development time log in TIMELOG.md recorded automatically by hooks.                          | [claude-plugin-timelog](https://github.com/tadams1138/claude-plugin-timelog)       |
| `fireteam` | Spec author, TDD implementer, SOLID reviewer and retro agents run as one pipeline.                    | [claude-plugin-fireteam](https://github.com/tadams1138/claude-plugin-fireteam)     |

## Install

Add the marketplace, then install the plugins you want:

```
/plugin marketplace add tadams1138/claude-plugins
/plugin install todo@tadams-plugins
/plugin install timelog@tadams-plugins
/plugin install fireteam@tadams-plugins
```

## Enable for a project

To make the plugins available to everyone working in a repository, including
Claude Code cloud sessions, commit this to the project's `.claude/settings.json`:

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
    "timelog@tadams-plugins": true,
    "fireteam@tadams-plugins": true
  }
}
```

Remove any entries from `enabledPlugins` that the project does not need.

## License

[MIT](LICENSE)
