import { all, run } from '../db/database.js';
import { AppError } from '../utils/errors.js';
import { parsePositiveInteger, validatePantryPayload } from '../utils/validation.js';

function normalizeCategory(category) {
  return typeof category === 'string' ? category.trim() : '';
}

export async function listPantryItems(req, res) {
  const category = normalizeCategory(req.query.category);
  const rows = category
    ? await all('SELECT * FROM pantry_items WHERE lower(category) = lower(?) ORDER BY date(expiry_date) ASC, name ASC', [category])
    : await all('SELECT * FROM pantry_items ORDER BY date(expiry_date) ASC, name ASC');

  // compute daysUntil and expired flag for each item
  const today = new Date();
  const normalizedToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  const items = rows.map((item) => {
    const expiry = new Date(`${item.expiry_date}T00:00:00`);
    const daysUntil = Math.floor((expiry.getTime() - normalizedToday.getTime()) / 86400000);
    const expired = daysUntil <= 0; // reached or passed => expired

    return {
      ...item,
      daysUntil,
      expired,
    };
  });

  res.json({ items });
}

export async function createPantryItem(req, res) {
  const payload = validatePantryPayload(req.body);

  const result = await run(
    `INSERT INTO pantry_items (name, quantity, unit, expiry_date, category) VALUES (?, ?, ?, ?, ?)`,
    [payload.name, payload.quantity, payload.unit, payload.expiryDate, payload.category]
  );

  const createdItem = await all('SELECT * FROM pantry_items WHERE id = ?', [result.id]);
  res.status(201).json({ item: createdItem[0] });
}

export async function updatePantryItem(req, res) {
  const id = parsePositiveInteger(req.params.id, 'Pantry item id');
  const existingItem = await all('SELECT * FROM pantry_items WHERE id = ?', [id]);

  if (!existingItem[0]) {
    throw new AppError('Pantry item not found.', 404);
  }

  const payload = validatePantryPayload(req.body);

  await run(
    `UPDATE pantry_items
     SET name = ?, quantity = ?, unit = ?, expiry_date = ?, category = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [payload.name, payload.quantity, payload.unit, payload.expiryDate, payload.category, id]
  );

  const updatedItem = await all('SELECT * FROM pantry_items WHERE id = ?', [id]);
  res.json({ item: updatedItem[0] });
}

export async function deletePantryItem(req, res) {
  const id = parsePositiveInteger(req.params.id, 'Pantry item id');
  const result = await run('DELETE FROM pantry_items WHERE id = ?', [id]);

  if (result.changes === 0) {
    throw new AppError('Pantry item not found.', 404);
  }

  res.status(204).send();
}
