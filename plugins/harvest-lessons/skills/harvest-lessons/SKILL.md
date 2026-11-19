---
name: harvest-lessons
description: Use when the user asks to harvest lessons, update the shared skills from project experience, or re-verify the tadams-plugins knowledge skills. Collects entries from each project's "Lessons for shared skills" section, folds the ones that pass the bar into the matching plugin skill in the claude-plugins repo, and clears harvested entries.
---

# Harvest lessons into the shared skills

Projects record cross-project lessons in their own `AGENTS.md`, under a heading
`## Lessons for shared skills`, because cloud sessions can push only to the project repo. This
skill runs locally, where both the projects and the `claude-plugins` repo are reachable.

## Steps

1. **Locate the marketplace repo.** Default `~/repos/claude-plugins`; ask if it is not there.
   `git pull --ff-only` it, and pull each project before reading it.
2. **Collect entries.** For each project the user names (default: every git repo next to
   `claude-plugins`), read the `## Lessons for shared skills` section of `AGENTS.md`. Each entry
   names a target skill, the lesson and its evidence (commit, file, error text, link).
3. **Apply the bar to each entry.** Keep it only if all hold:
   - A strong model without the skill would get it wrong or lose real time (silent failure,
     misleading error, behaviour contradicting docs or common advice, apply-time-only limit).
   - It applies beyond the one project. Project design rules stay in that project's `AGENTS.md`.
   - It is current: verify against the installed library source, provider docs or a live response.
     State versions.
   - It is not already in the skill, the official plugins, or the provider's error message.
4. **Edit the skill** in `plugins/<skill>/skills/<skill>/SKILL.md`:
   - Merge into the right section and tighten; delete anything the new lesson makes wrong.
   - Keep it under 120 lines, imperative, no incident narratives, no project names.
   - Update `Last verified:` and bump `plugins/<skill>/.claude-plugin/plugin.json` version
     (patch for wording, minor for a new or changed lesson).
   - A lesson for a domain with no skill: create `plugins/<name>/` with the same shape, add it to
     `.claude-plugin/marketplace.json`, the README table and the plugin list in
     `tests/marketplace.test.mjs`.
5. **Re-verify stale skills.** For any skill whose `Last verified` is older than six months,
   re-check its version-sensitive facts (endpoints, library internals, plan limits, API versions)
   and fix or cut them.
6. **Test and publish.** Run `npm test` in `claude-plugins`, commit with a message naming the
   lessons, and push. Cloud sessions pick up the new version on their next start; locally run
   `/plugin marketplace update tadams-plugins`.
7. **Clear the project entries.** Remove harvested and rejected entries from each project's
   section (leave the heading), commit and push the project. Report what was harvested, rejected
   (with the reason) and re-verified.

## Entry format projects use

```markdown
## Lessons for shared skills

- 2026-11-18 · twitter-x-oauth · Token exchange hung until the gateway's 504: openid-client
  Configuration.timeout is unset by default. Evidence: war-api openIdBackedProvider.ts.
```
