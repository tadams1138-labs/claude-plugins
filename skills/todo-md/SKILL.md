---
name: todo-md
description: Manage a repo's backlog of not-yet-built features as a numbered TODO.md at the repo root, with one detail/spec markdown per item under a TODO/ folder; when an item is fully implemented, move its behavior into the project spec and delete it from the backlog. Use this skill whenever the user mentions a feature, idea, enhancement or follow-up that isn't built yet ("we should add…", "later I want…", "put that on the list", "add a todo", "note this for later"), asks what's left to do, picks up or plans a TODO item ("let's do #4", "implement TODO 7"), finishes work that matches a TODO item, or asks to renumber the list — even if they don't say "TODO.md". Use it instead of writing PROGRESS.md, progress logs or ad-hoc backlog notes.
---

# TODO.md backlog

A repo keeps its unbuilt work in two places, and its built work in a third:

| File | Holds | Lifetime |
|---|---|---|
| `TODO.md` (repo root) | One line per unbuilt item: number + descriptive title + link | Line removed when the item is fully implemented |
| `TODO/<n>-<file-safe-title>.md` | Everything known about that item — the detail a future implementation plan needs | Deleted when the item is fully implemented |
| The project spec (if the repo has one) | Only features that are implemented | Grows as items complete |

The point of the split: the spec stays a truthful description of what exists, the backlog stays a short scannable list, and the detail files are rich enough that someone (often a later Claude session with no memory of today's conversation) can write a solid implementation plan from the file alone.

## TODO.md format

```markdown
# TODO

Work not yet done. Details for each item are in `TODO/<number>-<title>.md`.
When an item is fully implemented it is removed from this list, its detail file is
deleted, and the implemented behavior is described in the spec.

- **1** — [Export a war as a zip](TODO/1-export-a-war-as-a-zip.md)
- **4** — [Video matchups](TODO/4-video-matchups.md)
```

- Keep items in ascending number order.
- When the list is empty, keep the file with `_Nothing to do._` under the intro so the pointers in CLAUDE.md/AGENTS.md/README stay valid.
- If the repo already has a TODO.md in another format, adapt it to this one only after telling the user, preserving every item.

## Adding an item

1. Read `TODO.md` (create it if missing — see *Pointers* below).
2. **Number** = the highest number currently on the list + 1, or 1 if the list is empty. Gaps are fine; don't fill them. If a file in `TODO/` already uses that number (a leftover), mention it to the user rather than overwriting it.
3. **Title**: short and descriptive of the feature, in plain words ("Rate-limit sign-in attempts", not "Auth stuff").
4. **File-safe title**: lowercase the title, replace every run of characters other than `a-z` and `0-9` with a single hyphen, trim leading/trailing hyphens, and cut to about 60 characters at a hyphen. `Rate-limit sign-in attempts (per IP)` → `rate-limit-sign-in-attempts-per-ip`. File: `TODO/12-rate-limit-sign-in-attempts-per-ip.md`.
5. Write the detail file (below), then add the line to `TODO.md`.
6. Adding an item is recording, not building: don't start implementing unless the user asks.

The user may describe several ideas at once — give each its own number and file.

### The detail file

This file is the item's spec-in-waiting, and unlike the project spec it can and should include technical detail. Write down everything that comes to mind while the idea is fresh: what the user said, why they want it, how it might work, which parts of the codebase it touches, what's undecided. A later planner who has only this file should have the full picture. Take a quick look at the codebase so you can name the real files, modules, endpoints or tables involved — that is far more useful than generic advice.

Use these sections, leaving out any that would be empty:

```markdown
# 12 — Rate-limit sign-in attempts (per IP)

## Summary
One or two sentences: what the feature is.

## Motivation
Why the user wants it; the problem it solves.

## Behavior
What a user or caller experiences, step by step. Include edge cases and error cases.

## Acceptance criteria
- Checkable statements (or Gherkin scenarios) that tell you when the item is done.

## Technical notes
Where it plugs in (files, modules, endpoints, schema), candidate approaches and their
trade-offs, libraries, data changes, migration concerns, risks.

## Dependencies
Other TODO items (`#7`) or external prerequisites.

## Open questions
Anything undecided. Record assumptions here rather than presenting guesses as decisions.

## Out of scope
What this item deliberately does not cover.
```

Keep the detail file current: when later conversation refines the idea or decisions get made, update it. If an item is partly built, add a `## Progress` section saying what's done and what remains — the item stays on the list until it is *fully* implemented.

## Completing an item

An item is complete when everything in its detail file (acceptance criteria included) is implemented and its tests pass. If some of it was dropped or deferred, either confirm with the user that the item is done anyway, or split the remainder into a new TODO item before removing the old one. When in doubt, ask.

Then, in this order:

1. **Update the spec**, if the repo has one. Find it through CLAUDE.md, AGENTS.md or README pointers, or files such as `SPEC.md`, `*-spec.md`, `docs/spec*`. Describe the behavior that now exists, written in the spec's own voice, structure and level of detail — if the spec avoids implementation detail, leave the detail file's technical notes out. Remove anything in the spec that called this feature planned or future. If the repo has no spec, skip this step (don't create one unasked) and say so.
2. **Remove the line** from `TODO.md`.
3. **Delete the detail file** `TODO/<n>-….md`. If `TODO/` is now empty, delete the folder.
4. **Fix references**: search other `TODO/*.md` files (and the rest of the repo) for the removed number, e.g. `#12` or `TODO 12`, and update them — a dependency on a finished item is just satisfied.
5. **Offer to renumber** if the removal left a gap (i.e. it wasn't the highest number). Ask; don't renumber unasked.

## Renumbering

Only when the user agrees. Number the remaining items 1, 2, 3… keeping their current order. Then, for every item whose number changed:

- rename its detail file to the new number (keep the file-safe title); use `git mv` if the file is tracked, so history follows it;
- update its line and link in `TODO.md` and the `# <n> — Title` heading inside the file;
- update every reference to the old number in `TODO/*.md` and elsewhere in the repo.

Renumbering only ever lowers numbers, so renaming in ascending order never collides with a file that hasn't moved yet. Finish by telling the user the old → new mapping.

## Pointers in CLAUDE.md, AGENTS.md and README

The backlog only works if future sessions know about it. When you create `TODO.md`, add a short section to each of `CLAUDE.md`, `AGENTS.md` and `README.md` that exists at the repo root. If `CLAUDE.md` only imports `AGENTS.md` (`@AGENTS.md`), put it in `AGENTS.md` alone. If none of the three exists, create `CLAUDE.md` with the pointer. Don't duplicate a pointer that's already there.

Only add pointers at creation time. When `TODO.md` already exists, the repo owner has already decided where it's referenced; if a pointer looks missing, mention it in your reply rather than editing those files during an unrelated add, complete or renumber.

For CLAUDE.md / AGENTS.md (agents need the rules, not just the location):

```markdown
## TODO

Work still to be done is listed in `TODO.md`, with each item's details in
`TODO/<number>-<title>.md`. New feature ideas get the next number (highest + 1) and a
detail file. When an item is fully implemented, describe the behavior in the spec,
remove it from `TODO.md`, delete its detail file, and ask whether to renumber.
```

For README.md, a sentence is enough: `Planned work is tracked in [TODO.md](TODO.md).`

## Reporting back

After any change, tell the user briefly what changed: item number and title added/removed, files created/deleted, spec sections touched, pointers added. Don't commit unless asked.
