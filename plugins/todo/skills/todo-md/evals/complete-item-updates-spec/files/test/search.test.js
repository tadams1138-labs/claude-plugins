import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/server.js';

describe('search by tag', () => {
  it('returns only recipes carrying every requested tag, case-insensitively', async () => {
    // Arrange
    const make = (title, tags) =>
      request(app).post('/recipes').send({ title, ingredients: [], steps: [], tags });
    await make('Veggie chili', ['Vegetarian', 'spicy']);
    await make('Beef chili', ['spicy']);

    // Act
    const res = await request(app).get('/search').query({ q: 'chili', tag: ['vegetarian', 'SPICY'] });

    // Assert
    expect(res.body.map((r) => r.title)).toEqual(['Veggie chili']);
  });
});
