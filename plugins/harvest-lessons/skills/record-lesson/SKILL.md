---
name: record-lesson
description: Use when you learn a library, provider or platform gotcha that a strong model would otherwise get wrong and that would help other projects too (a silent failure, a misleading error, behaviour that contradicts the docs or common advice, an apply-time-only limit). Records it in the repo's harvest.md so the owner can fold it into the shared tadams-plugins skills with /harvest-lessons.
---

# Record a lesson for the shared skills

The owner keeps cross-project knowledge in the `tadams-plugins` skills (google-oauth,
cloudflare-terraform, digitalocean-app-platform, ...). Every machine loads them automatically.
You don't change those skills from a project: you record the lesson here, and the owner later
runs `/harvest-lessons`, which checks it, merges it into the right skill and removes it from
this repo.

## When it qualifies

Record it only if all hold:

- A strong model without the lesson would get it wrong or lose real time.
- It applies beyond this project. A design rule for this project belongs in its `AGENTS.md`.
- You verified it here (a failing then passing run, an error message, library source, a live
  response), and you can name the evidence.

## Steps

1. Append one bullet to `harvest.md` at the repo root, on the branch you are working on. If the
   file doesn't exist, create it starting with:

   ```markdown
   # Lessons for the shared skills

   Recorded by agents for `/harvest-lessons`, which folds them into the tadams-plugins skills and
   empties this file. One bullet per lesson.
   ```

   Entry format, one line per lesson:
   `- <date> · <target skill> · <lesson>. Evidence: <commit, file, error text or link>.`

   `<target skill>` is the existing skill it belongs in, or a short new name (e.g.
   `dotnet-mcp`) if none fits. Name versions when the lesson depends on them.
2. Commit it together with the work it came from. It reaches GitHub when the branch is pushed.
3. End your reply to the user with one line:
   `Lesson recorded for /harvest-lessons: <one-line summary>`
4. Never edit the shared skills or the claude-plugins repo yourself.
