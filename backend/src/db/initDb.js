import { all, run, transaction } from './database.js';

function addDays(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

const schemaStatements = [
  `PRAGMA foreign_keys = ON`,
  `CREATE TABLE IF NOT EXISTS pantry_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    quantity REAL NOT NULL CHECK (quantity > 0),
    unit TEXT NOT NULL,
    expiry_date TEXT NOT NULL,
    category TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS recipes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    instructions TEXT DEFAULT '',
    calories REAL NOT NULL DEFAULT 0,
    protein REAL NOT NULL DEFAULT 0,
    carbs REAL NOT NULL DEFAULT 0,
    fats REAL NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS recipe_ingredients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recipe_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    quantity REAL NOT NULL CHECK (quantity > 0),
    unit TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (recipe_id) REFERENCES recipes(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS meal_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recipe_id INTEGER NOT NULL,
    servings REAL NOT NULL DEFAULT 1 CHECK (servings > 0),
    logged_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (recipe_id) REFERENCES recipes(id) ON DELETE CASCADE
  )`,
  `CREATE INDEX IF NOT EXISTS idx_pantry_category ON pantry_items(category)`,
  `CREATE INDEX IF NOT EXISTS idx_pantry_expiry ON pantry_items(expiry_date)`,
  `CREATE INDEX IF NOT EXISTS idx_recipes_name ON recipes(name)`,
  `CREATE INDEX IF NOT EXISTS idx_meal_history_logged_at ON meal_history(logged_at)`
];

const pantrySeedData = [
  { name: 'Chicken Breast', quantity: 1.5, unit: 'kg', expiryDate: addDays(2), category: 'Protein' },
  { name: 'Broccoli', quantity: 2, unit: 'heads', expiryDate: addDays(1), category: 'Vegetable' },
  { name: 'Rice', quantity: 4, unit: 'cups', expiryDate: addDays(20), category: 'Grain' },
  { name: 'Garlic', quantity: 6, unit: 'cloves', expiryDate: addDays(3), category: 'Vegetable' },
  { name: 'Tomatoes', quantity: 5, unit: 'pieces', expiryDate: addDays(4), category: 'Vegetable' },
  { name: 'Pasta', quantity: 2, unit: 'boxes', expiryDate: addDays(25), category: 'Grain' },
  { name: 'Eggs', quantity: 12, unit: 'pieces', expiryDate: addDays(5), category: 'Dairy' },
  { name: 'Spinach', quantity: 1, unit: 'bag', expiryDate: addDays(1), category: 'Vegetable' },
  { name: 'Olive Oil', quantity: 1, unit: 'bottle', expiryDate: addDays(180), category: 'Pantry' },
  { name: 'Tuna', quantity: 2, unit: 'cans', expiryDate: addDays(12), category: 'Protein' },
  { name: 'Tortillas', quantity: 6, unit: 'pieces', expiryDate: addDays(8), category: 'Grain' },
  { name: 'Lettuce', quantity: 1, unit: 'head', expiryDate: addDays(2), category: 'Vegetable' }
];

const recipeSeedData = [
  {
    name: 'Chicken Stir Fry',
    instructions: 'Cook chicken, add vegetables, and finish with soy sauce. Serve over rice.',
    nutrition: { calories: 420, protein: 32, carbs: 38, fats: 14 },
    ingredients: [
      { name: 'Chicken Breast', quantity: 250, unit: 'g' },
      { name: 'Broccoli', quantity: 1, unit: 'head' },
      { name: 'Garlic', quantity: 2, unit: 'cloves' },
      { name: 'Rice', quantity: 1.5, unit: 'cups' }
    ]
  },
  {
    name: 'Tomato Pasta',
    instructions: 'Simmer tomatoes with garlic, toss with pasta, and drizzle olive oil on top.',
    nutrition: { calories: 510, protein: 15, carbs: 68, fats: 18 },
    ingredients: [
      { name: 'Pasta', quantity: 100, unit: 'g' },
      { name: 'Tomatoes', quantity: 3, unit: 'pieces' },
      { name: 'Garlic', quantity: 2, unit: 'cloves' },
      { name: 'Olive Oil', quantity: 1, unit: 'tbsp' }
    ]
  },
  {
    name: 'Veggie Omelette',
    instructions: 'Whisk eggs, fold in spinach, and cook until just set.',
    nutrition: { calories: 280, protein: 20, carbs: 8, fats: 18 },
    ingredients: [
      { name: 'Eggs', quantity: 3, unit: 'pieces' },
      { name: 'Spinach', quantity: 1, unit: 'handful' },
      { name: 'Garlic', quantity: 1, unit: 'clove' }
    ]
  },
  {
    name: 'Tuna Wrap',
    instructions: 'Mix tuna filling, add lettuce, and wrap in tortillas.',
    nutrition: { calories: 360, protein: 24, carbs: 30, fats: 14 },
    ingredients: [
      { name: 'Tuna', quantity: 1, unit: 'can' },
      { name: 'Tortillas', quantity: 2, unit: 'pieces' },
      { name: 'Lettuce', quantity: 2, unit: 'leaves' }
    ]
  }
];

const mealHistorySeedData = [
  { recipeName: 'Chicken Stir Fry', servings: 1, loggedAt: addDays(-1) },
  { recipeName: 'Veggie Omelette', servings: 1.5, loggedAt: addDays(-2) },
  { recipeName: 'Tuna Wrap', servings: 2, loggedAt: addDays(-5) }
];

async function seedDatabase() {
  const pantryCount = await all('SELECT COUNT(*) AS count FROM pantry_items');
  if (pantryCount[0].count === 0) {
    for (const item of pantrySeedData) {
      await run(
        `INSERT INTO pantry_items (name, quantity, unit, expiry_date, category) VALUES (?, ?, ?, ?, ?)`,
        [item.name, item.quantity, item.unit, item.expiryDate, item.category]
      );
    }
  }

  const recipeCount = await all('SELECT COUNT(*) AS count FROM recipes');
  if (recipeCount[0].count === 0) {
    for (const recipe of recipeSeedData) {
      const result = await run(
        `INSERT INTO recipes (name, instructions, calories, protein, carbs, fats) VALUES (?, ?, ?, ?, ?, ?)`,
        [recipe.name, recipe.instructions, recipe.nutrition.calories, recipe.nutrition.protein, recipe.nutrition.carbs, recipe.nutrition.fats]
      );

      for (const ingredient of recipe.ingredients) {
        await run(
          `INSERT INTO recipe_ingredients (recipe_id, name, quantity, unit) VALUES (?, ?, ?, ?)`,
          [result.id, ingredient.name, ingredient.quantity, ingredient.unit]
        );
      }
    }
  }

  const mealHistoryCount = await all('SELECT COUNT(*) AS count FROM meal_history');
  if (mealHistoryCount[0].count === 0) {
    for (const meal of mealHistorySeedData) {
      const recipe = await all('SELECT id FROM recipes WHERE name = ?', [meal.recipeName]);
      if (recipe[0]) {
        await run(
          `INSERT INTO meal_history (recipe_id, servings, logged_at) VALUES (?, ?, ?)`,
          [recipe[0].id, meal.servings, meal.loggedAt]
        );
      }
    }
  }
}

export async function initializeDatabase() {
  for (const statement of schemaStatements) {
    await run(statement);
  }

  await transaction(async () => {
    await seedDatabase();
  });
}
