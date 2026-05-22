import { all } from '../db/database.js';

function normalizeName(value) {
  return value.trim().toLowerCase();
}

function daysUntil(dateText) {
  const now = new Date();
  const expiryDate = new Date(`${dateText}T00:00:00`);
  const diff = expiryDate.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.floor(diff / 86400000);
}

export async function getRecipeRecommendations(req, res) {
  const pantryItems = await all('SELECT * FROM pantry_items');
  const recipes = await all(
    `SELECT r.*, ri.id AS ingredient_id, ri.name AS ingredient_name, ri.quantity AS ingredient_quantity, ri.unit AS ingredient_unit
     FROM recipes r
     LEFT JOIN recipe_ingredients ri ON ri.recipe_id = r.id
     ORDER BY r.name ASC, ri.id ASC`
  );

  const pantryByName = new Map();
  for (const item of pantryItems) {
    pantryByName.set(normalizeName(item.name), item);
  }

  const recipesById = new Map();
  for (const row of recipes) {
    if (!recipesById.has(row.id)) {
      recipesById.set(row.id, {
        id: row.id,
        name: row.name,
        instructions: row.instructions || '',
        nutrition: {
          calories: row.calories,
          protein: row.protein,
          carbs: row.carbs,
          fats: row.fats,
        },
        ingredients: [],
      });
    }

    if (row.ingredient_id) {
      recipesById.get(row.id).ingredients.push({
        id: row.ingredient_id,
        name: row.ingredient_name,
        quantity: row.ingredient_quantity,
        unit: row.ingredient_unit,
      });
    }
  }

  const recommendations = Array.from(recipesById.values()).map((recipe) => {
    const matchedIngredients = [];
    const missingIngredients = [];
    const expiringSoonIngredients = [];

    for (const ingredient of recipe.ingredients) {
      const pantryItem = pantryByName.get(normalizeName(ingredient.name));

      if (!pantryItem) {
        missingIngredients.push(ingredient.name);
        continue;
      }

      const expiryDays = daysUntil(pantryItem.expiry_date);
      const matchDetails = {
        name: ingredient.name,
        pantryQuantity: pantryItem.quantity,
        pantryUnit: pantryItem.unit,
        expiryDate: pantryItem.expiry_date,
        daysUntilExpiry: expiryDays,
      };

      matchedIngredients.push(matchDetails);

      if (expiryDays >= 0 && expiryDays <= 3) {
        expiringSoonIngredients.push(matchDetails);
      }
    }

    const ingredientCount = recipe.ingredients.length || 1;
    const baseScore = (matchedIngredients.length / ingredientCount) * 100;
    const expiryBonus = expiringSoonIngredients.reduce((total, item) => {
      if (item.daysUntilExpiry <= 1) {
        return total + 4;
      }

      if (item.daysUntilExpiry <= 3) {
        return total + 2;
      }

      return total;
    }, 0);

    const score = Math.min(100, Math.round(baseScore + expiryBonus));

    return {
      id: recipe.id,
      name: recipe.name,
      instructions: recipe.instructions,
      nutrition: recipe.nutrition,
      matchPercentage: score,
      matchedIngredients,
      missingIngredients,
      expiringSoonIngredients,
    };
  });

  recommendations.sort((left, right) => {
    if (right.matchPercentage !== left.matchPercentage) {
      return right.matchPercentage - left.matchPercentage;
    }

    return right.matchedIngredients.length - left.matchedIngredients.length;
  });

  res.json({ recommendations });
}
