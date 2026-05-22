import { all } from '../db/database.js';

export async function getWeeklySummary(req, res) {
  const rows = await all(
    `SELECT
        COALESCE(SUM(r.calories * mh.servings), 0) AS calories,
        COALESCE(SUM(r.protein * mh.servings), 0) AS protein,
        COALESCE(SUM(r.carbs * mh.servings), 0) AS carbs,
        COALESCE(SUM(r.fats * mh.servings), 0) AS fats,
        COUNT(mh.id) AS mealsLogged
     FROM meal_history mh
     INNER JOIN recipes r ON r.id = mh.recipe_id
     WHERE date(mh.logged_at) >= date('now', '-6 days')`
  );

  res.json({
    periodDays: 7,
    totals: rows[0],
  });
}
