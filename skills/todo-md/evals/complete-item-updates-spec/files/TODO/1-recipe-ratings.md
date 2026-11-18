# 1 — Recipe ratings

## Summary
Clients can rate a recipe from 1 to 5 stars; a recipe shows its average rating and rating count.

## Technical notes
New `ratings` table (recipe_id, score, created_at). Average computed on read in `src/recipes.js`.
