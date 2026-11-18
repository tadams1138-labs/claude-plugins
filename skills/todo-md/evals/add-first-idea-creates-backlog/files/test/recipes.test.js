import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/server.js';

describe('recipes', () => {
  it('creates and reads a recipe', async () => {
    // Arrange
    const body = { title: 'Toast', ingredients: [{ name: 'bread', quantity: 1, unit: 'slice' }], steps: ['toast it'] };

    // Act
    const created = await request(app).post('/recipes').send(body);
    const read = await request(app).get(`/recipes/${created.body.id}`);

    // Assert
    expect(read.body.title).toBe('Toast');
  });
});
