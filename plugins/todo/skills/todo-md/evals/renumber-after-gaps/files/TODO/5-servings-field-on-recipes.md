# 5 — Servings field on recipes

## Summary
Recipes record how many servings they make (a positive integer, default 1).

## Technical notes
Add `servings INTEGER NOT NULL DEFAULT 1` to `recipes` in `src/db.js`; accept it in POST.
