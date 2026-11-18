# 2 — Filter search results by tag

## Summary
Search accepts one or more tags and returns only recipes carrying all of them.

## Behavior
- `GET /search?q=chili&tag=vegetarian&tag=spicy` returns recipes matching the text that have
  both tags.
- Tag matching ignores case.
- No `tag` parameter means no tag filtering.

## Acceptance criteria
- A recipe missing any requested tag is excluded.
- `Vegetarian` matches `vegetarian`.

## Technical notes
Tags are stored as a JSON array in `recipes.tags`. Filter in JS after the LIKE query for
now; move to SQLite `json_each` if the table gets large.
