import { AppError } from './errors.js';

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function parseRequiredString(value, fieldName, maxLength = 200) {
  const text = normalizeText(value);

  if (!text) {
    throw new AppError(`${fieldName} is required.`, 400);
  }

  if (text.length > maxLength) {
    throw new AppError(`${fieldName} must be ${maxLength} characters or less.`, 400);
  }

  return text;
}

export function parseOptionalString(value, maxLength = 1000) {
  const text = normalizeText(value);
  if (!text) {
    return '';
  }

  if (text.length > maxLength) {
    throw new AppError(`Text must be ${maxLength} characters or less.`, 400);
  }

  return text;
}

export function parsePositiveNumber(value, fieldName) {
  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new AppError(`${fieldName} must be a positive number.`, 400);
  }

  return parsed;
}

export function parsePositiveInteger(value, fieldName) {
  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new AppError(`${fieldName} must be a positive integer.`, 400);
  }

  return parsed;
}

export function parseNonNegativeNumber(value, fieldName) {
  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new AppError(`${fieldName} must be a number greater than or equal to 0.`, 400);
  }

  return parsed;
}

export function parseDate(value, fieldName) {
  const text = parseRequiredString(value, fieldName, 10);
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;

  if (!datePattern.test(text)) {
    throw new AppError(`${fieldName} must use YYYY-MM-DD format.`, 400);
  }

  const parsedDate = new Date(`${text}T00:00:00`);
  if (Number.isNaN(parsedDate.getTime())) {
    throw new AppError(`${fieldName} is not a valid date.`, 400);
  }

  return text;
}

export function parseIngredientList(value) {
  if (!Array.isArray(value) || value.length === 0) {
    throw new AppError('Ingredients list must contain at least one item.', 400);
  }

  return value.map((ingredient, index) => {
    if (!isPlainObject(ingredient)) {
      throw new AppError(`Ingredient ${index + 1} must be an object.`, 400);
    }

    return {
      name: parseRequiredString(ingredient.name, `Ingredient ${index + 1} name`, 120),
      quantity: parsePositiveNumber(ingredient.quantity, `Ingredient ${index + 1} quantity`),
      unit: parseRequiredString(ingredient.unit, `Ingredient ${index + 1} unit`, 40),
    };
  });
}

export function parseNutrition(value) {
  if (!isPlainObject(value)) {
    throw new AppError('Nutrition values are required.', 400);
  }

  return {
    calories: parseNonNegativeNumber(value.calories, 'Calories'),
    protein: parseNonNegativeNumber(value.protein, 'Protein'),
    carbs: parseNonNegativeNumber(value.carbs, 'Carbs'),
    fats: parseNonNegativeNumber(value.fats, 'Fats'),
  };
}

export function validatePantryPayload(body) {
  return {
    name: parseRequiredString(body.name, 'Name', 120),
    quantity: parsePositiveNumber(body.quantity, 'Quantity'),
    unit: parseRequiredString(body.unit, 'Unit', 40),
    expiryDate: (function() {
      const dateText = parseDate(body.expiryDate, 'Expiry date');
      // expiry must be today or later
      const today = new Date();
      const normalizedToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const parsed = new Date(`${dateText}T00:00:00`);
      if (parsed.getTime() < normalizedToday.getTime()) {
        throw new AppError('Expiry date must be today or a future date.', 400);
      }
      return dateText;
    })(),
    category: parseRequiredString(body.category, 'Category', 80),
  };
}

export function validateRecipePayload(body) {
  return {
    name: parseRequiredString(body.name, 'Name', 160),
    ingredients: parseIngredientList(body.ingredients),
    instructions: parseOptionalString(body.instructions, 3000),
    nutrition: parseNutrition(body.nutrition),
  };
}

export function validateMealHistoryPayload(body) {
  return {
    recipeId: parsePositiveNumber(body.recipeId, 'Recipe id'),
    servings: body.servings === undefined || body.servings === '' ? 1 : parsePositiveNumber(body.servings, 'Servings'),
  };
}

export function validateRecipeSuggestionPayload(body) {
  if (!isPlainObject(body)) {
    throw new AppError('Request body must be an object.', 400);
  }

  if (!Array.isArray(body.pantryItemIds) || body.pantryItemIds.length === 0) {
    throw new AppError('Select at least one pantry ingredient.', 400);
  }

  const pantryItemIds = Array.from(
    new Set(body.pantryItemIds.map((value, index) => parsePositiveInteger(value, `Pantry item ${index + 1} id`)))
  );

  return {
    pantryItemIds,
    servings: body.servings === undefined || body.servings === '' ? 1 : parsePositiveNumber(body.servings, 'Servings'),
  };
}
