import { all, run } from '../db/database.js';
import { AppError } from '../utils/errors.js';
import { parsePositiveInteger, validateMealHistoryPayload } from '../utils/validation.js';

export async function listMealHistory(req, res) {
  const rows = await all(
    `SELECT mh.id, mh.recipe_id AS recipeId, mh.servings, mh.logged_at AS loggedAt, r.name AS recipeName,
            r.calories, r.protein, r.carbs, r.fats
     FROM meal_history mh
     INNER JOIN recipes r ON r.id = mh.recipe_id
     ORDER BY datetime(mh.logged_at) DESC`
  );

  res.json({ mealHistory: rows });
}

export async function createMealHistoryEntry(req, res) {
  const payload = validateMealHistoryPayload(req.body);
  const recipe = await all('SELECT * FROM recipes WHERE id = ?', [payload.recipeId]);

  if (!recipe[0]) {
    throw new AppError('Recipe not found.', 404);
  }

  const result = await run(
    'INSERT INTO meal_history (recipe_id, servings) VALUES (?, ?)',
    [payload.recipeId, payload.servings]
  );

  const createdEntry = await all(
    `SELECT mh.id, mh.recipe_id AS recipeId, mh.servings, mh.logged_at AS loggedAt, r.name AS recipeName
     FROM meal_history mh
     INNER JOIN recipes r ON r.id = mh.recipe_id
     WHERE mh.id = ?`,
    [result.id]
  );

  res.status(201).json({ mealHistoryEntry: createdEntry[0] });
}

export async function deleteMealHistoryEntry(req, res) {
  const id = parsePositiveInteger(req.params.id, 'Meal history id');
  const result = await run('DELETE FROM meal_history WHERE id = ?', [id]);

  if (result.changes === 0) {
    throw new AppError('Meal history entry not found.', 404);
  }

  res.status(204).send();
}
