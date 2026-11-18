import { Router } from 'express';
import { db } from './db.js';

export const recipesRouter = Router();

recipesRouter.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM recipes WHERE id = ?').get(req.params.id);
  row ? res.json(row) : res.sendStatus(404);
});

recipesRouter.post('/', (req, res) => {
  const { title, ingredients, steps, tags = [] } = req.body;
  const info = db
    .prepare('INSERT INTO recipes (title, ingredients, steps, tags) VALUES (?, ?, ?, ?)')
    .run(title, JSON.stringify(ingredients), JSON.stringify(steps), JSON.stringify(tags));
  res.status(201).json({ id: info.lastInsertRowid });
});

recipesRouter.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM recipes WHERE id = ?').run(req.params.id);
  res.sendStatus(204);
});
