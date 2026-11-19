import { Router } from 'express';
import { db } from './db.js';

export const searchRouter = Router();

searchRouter.get('/', (req, res) => {
  const q = `%${req.query.q ?? ''}%`;
  const rows = db
    .prepare('SELECT * FROM recipes WHERE title LIKE ? OR ingredients LIKE ? ORDER BY created_at DESC')
    .all(q, q);
  res.json(rows);
});
