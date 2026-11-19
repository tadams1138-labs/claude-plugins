import express from 'express';
import { recipesRouter } from './recipes.js';
import { searchRouter } from './search.js';

const app = express();
app.use(express.json());
app.use('/recipes', recipesRouter);
app.use('/search', searchRouter);
export default app;

if (process.argv[1].endsWith('server.js')) app.listen(3000);
