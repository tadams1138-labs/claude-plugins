import { Router } from 'express';
import { db } from './db.js';

export const searchRouter = Router();

// GET /search?q=<text>&tag=<tag>&tag=<tag>
// Every tag given must be on the recipe (AND). Tags match case-insensitively.
searchRouter.get('/', (req, res) => {
  const q = `%${req.query.q ?? ''}%`;
  const tags = [req.query.tag ?? []].flat().map((t) => String(t).toLowerCase());
  const rows = db
    .prepare('SELECT * FROM recipes WHERE title LIKE ? OR ingredients LIKE ? ORDER BY created_at DESC')
    .all(q, q)
    .filter((row) => {
      const recipeTags = JSON.parse(row.tags).map((t) => t.toLowerCase());
      return tags.every((t) => recipeTags.includes(t));
    });
  res.json(rows);
});
