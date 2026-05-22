import { all, run, transaction } from '../db/database.js';
import { AppError } from '../utils/errors.js';
import { parsePositiveInteger, validateRecipePayload, validateRecipeSuggestionPayload } from '../utils/validation.js';

async function loadRecipesByIds(recipeIds) {
  if (recipeIds.length === 0) {
    return [];
  }

  const placeholders = recipeIds.map(() => '?').join(', ');
  const recipeRows = await all(
    `SELECT * FROM recipes WHERE id IN (${placeholders}) ORDER BY name ASC`,
    recipeIds
  );
  const ingredientRows = await all(
    `SELECT * FROM recipe_ingredients WHERE recipe_id IN (${placeholders}) ORDER BY id ASC`,
    recipeIds
  );

  const ingredientsByRecipeId = new Map();
  for (const ingredient of ingredientRows) {
    if (!ingredientsByRecipeId.has(ingredient.recipe_id)) {
      ingredientsByRecipeId.set(ingredient.recipe_id, []);
    }

    ingredientsByRecipeId.get(ingredient.recipe_id).push({
      id: ingredient.id,
      name: ingredient.name,
      quantity: ingredient.quantity,
      unit: ingredient.unit,
    });
  }

  return recipeRows.map((recipe) => ({
    id: recipe.id,
    name: recipe.name,
    instructions: recipe.instructions || '',
    nutrition: {
      calories: recipe.calories,
      protein: recipe.protein,
      carbs: recipe.carbs,
      fats: recipe.fats,
    },
    ingredients: ingredientsByRecipeId.get(recipe.id) || [],
  }));
}

function normalizeName(value) {
  return value.trim().toLowerCase();
}

function daysUntil(dateText) {
  const today = new Date();
  const normalizedToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const expiryDate = new Date(`${dateText}T00:00:00`);
  return Math.floor((expiryDate.getTime() - normalizedToday.getTime()) / 86400000);
}

function roundNumber(value) {
  return Math.round(value * 10) / 10;
}

function scaleNutrition(nutrition, servings) {
  return {
    calories: roundNumber(nutrition.calories * servings),
    protein: roundNumber(nutrition.protein * servings),
    carbs: roundNumber(nutrition.carbs * servings),
    fats: roundNumber(nutrition.fats * servings),
  };
}

export async function listRecipes(req, res) {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const recipeRows = search
    ? await all('SELECT * FROM recipes WHERE lower(name) LIKE lower(?) ORDER BY name ASC', [`%${search}%`])
    : await all('SELECT * FROM recipes ORDER BY name ASC');

  const recipes = await loadRecipesByIds(recipeRows.map((recipe) => recipe.id));
  res.json({ recipes });
}

export async function createRecipe(req, res) {
  const payload = validateRecipePayload(req.body);

  const createdRecipe = await transaction(async () => {
    const result = await run(
      `INSERT INTO recipes (name, instructions, calories, protein, carbs, fats) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        payload.name,
        payload.instructions,
        payload.nutrition.calories,
        payload.nutrition.protein,
        payload.nutrition.carbs,
        payload.nutrition.fats,
      ]
    );

    for (const ingredient of payload.ingredients) {
      await run(
        `INSERT INTO recipe_ingredients (recipe_id, name, quantity, unit) VALUES (?, ?, ?, ?)`,
        [result.id, ingredient.name, ingredient.quantity, ingredient.unit]
      );
    }

    const recipes = await loadRecipesByIds([result.id]);
    return recipes[0];
  });

  res.status(201).json({ recipe: createdRecipe });
}

export async function updateRecipe(req, res) {
  const id = parsePositiveInteger(req.params.id, 'Recipe id');
  const existingRecipe = await all('SELECT * FROM recipes WHERE id = ?', [id]);

  if (!existingRecipe[0]) {
    throw new AppError('Recipe not found.', 404);
  }

  const payload = validateRecipePayload(req.body);

  const updatedRecipe = await transaction(async () => {
    await run(
      `UPDATE recipes
       SET name = ?, instructions = ?, calories = ?, protein = ?, carbs = ?, fats = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        payload.name,
        payload.instructions,
        payload.nutrition.calories,
        payload.nutrition.protein,
        payload.nutrition.carbs,
        payload.nutrition.fats,
        id,
      ]
    );

    await run('DELETE FROM recipe_ingredients WHERE recipe_id = ?', [id]);

    for (const ingredient of payload.ingredients) {
      await run(
        `INSERT INTO recipe_ingredients (recipe_id, name, quantity, unit) VALUES (?, ?, ?, ?)`,
        [id, ingredient.name, ingredient.quantity, ingredient.unit]
      );
    }

    const recipes = await loadRecipesByIds([id]);
    return recipes[0];
  });

  res.json({ recipe: updatedRecipe });
}

export async function deleteRecipe(req, res) {
  const id = parsePositiveInteger(req.params.id, 'Recipe id');
  const result = await run('DELETE FROM recipes WHERE id = ?', [id]);

  if (result.changes === 0) {
    throw new AppError('Recipe not found.', 404);
  }

  res.status(204).send();
}

export async function suggestRecipe(req, res) {
  const { pantryItemIds, servings } = validateRecipeSuggestionPayload(req.body);
  const pantryPlaceholders = pantryItemIds.map(() => '?').join(', ');
  const pantryItems = await all(
    `SELECT * FROM pantry_items WHERE id IN (${pantryPlaceholders})`,
    pantryItemIds
  );

  if (pantryItems.length === 0) {
    throw new AppError('Select pantry ingredients that exist in your pantry.', 400);
  }

  const pantryByName = new Map();
  for (const item of pantryItems) {
    pantryByName.set(normalizeName(item.name), item);
  }

  const recipeRows = await all('SELECT id FROM recipes ORDER BY name ASC');
  const recipes = await loadRecipesByIds(recipeRows.map((recipe) => recipe.id));

  if (recipes.length === 0) {
    throw new AppError('No recipes are available to suggest.', 404);
  }

  const rankedRecipes = recipes.map((recipe) => {
    const matchedIngredients = [];
    const missingIngredients = [];
    const closeToExpiryIngredients = [];

    for (const ingredient of recipe.ingredients) {
      const pantryItem = pantryByName.get(normalizeName(ingredient.name));

      if (!pantryItem) {
        missingIngredients.push(ingredient.name);
        continue;
      }

      const expiryDays = daysUntil(pantryItem.expiry_date);
      const matchedIngredient = {
        name: ingredient.name,
        pantryQuantity: pantryItem.quantity,
        pantryUnit: pantryItem.unit,
        expiryDate: pantryItem.expiry_date,
        daysUntilExpiry: expiryDays,
      };

      matchedIngredients.push(matchedIngredient);

      if (expiryDays >= 0 && expiryDays <= 3) {
        closeToExpiryIngredients.push(matchedIngredient);
      }
    }

    const ingredientCount = recipe.ingredients.length || 1;
    const pantryMatchScore = matchedIngredients.length / ingredientCount;
    const expiryBonus = closeToExpiryIngredients.reduce((total, item) => {
      if (item.daysUntilExpiry <= 1) {
        return total + 0.04;
      }

      return total + 0.02;
    }, 0);
    const matchPercentage = Math.min(100, Math.round((pantryMatchScore + expiryBonus) * 100));

    return {
      ...recipe,
      matchedIngredients,
      missingIngredients,
      closeToExpiryIngredients,
      matchPercentage,
    };
  });

  rankedRecipes.sort((left, right) => {
    if (right.matchPercentage !== left.matchPercentage) {
      return right.matchPercentage - left.matchPercentage;
    }

    return right.matchedIngredients.length - left.matchedIngredients.length;
  });

  const topRecipe = rankedRecipes[0];

  res.json({
    suggestion: {
      recipe: {
        id: topRecipe.id,
        name: topRecipe.name,
        instructions: topRecipe.instructions,
        nutrition: topRecipe.nutrition,
        ingredients: topRecipe.ingredients,
      },
      servings,
      matchPercentage: topRecipe.matchPercentage,
      matchedIngredients: topRecipe.matchedIngredients,
      missingIngredients: topRecipe.missingIngredients,
      scaledNutrition: scaleNutrition(topRecipe.nutrition, servings),
      selectedPantryItems: pantryItems.map((item) => ({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        expiryDate: item.expiry_date,
        category: item.category,
      })),
    },
  });
}
