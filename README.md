# todo

A Claude Code plugin that keeps a repo's backlog of not-yet-built features in a
numbered `TODO.md` at the repo root, with one detail file per item under `TODO/`.

The plugin provides the `todo-md` skill. Claude uses it when you:

- mention a feature or idea for later ("we should add…", "put that on the list"):
  it gets the next number and a detail file rich enough to plan from later;
- ask what's left to do, or pick up an item ("let's do #4");
- finish an item: its behavior is described in the project spec, and its line and
  detail file are removed from the backlog;
- ask to renumber the list after gaps appear.

When it creates `TODO.md` it also adds short pointers to it in `CLAUDE.md`,
`AGENTS.md` and `README.md`, so later sessions know where the backlog lives.

## Install

```
/plugin marketplace add tadams1138/claude-plugins
/plugin install todo@tadams-plugins
```

## Evals

`skills/todo-md/evals/` holds eval cases for the skill: adding the first idea,
adding to an existing list, completing an item, and renumbering.

## License

MIT
