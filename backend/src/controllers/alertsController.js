import { all } from '../db/database.js';

function getDaysUntilExpiry(dateText) {
  const today = new Date();
  const normalizedToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const expiry = new Date(`${dateText}T00:00:00`);
  return Math.floor((expiry.getTime() - normalizedToday.getTime()) / 86400000);
}

export async function getExpiryAlerts(req, res) {
  const pantryItems = await all('SELECT * FROM pantry_items ORDER BY date(expiry_date) ASC, name ASC');

  const oneDay = [];
  const threeDays = [];
  const expired = [];

  for (const item of pantryItems) {
    const daysUntilExpiry = getDaysUntilExpiry(item.expiry_date);

    const alertItem = {
      id: item.id,
      name: item.name,
      quantity: item.quantity,
      unit: item.unit,
      expiryDate: item.expiry_date,
      category: item.category,
      daysUntilExpiry,
      expired: daysUntilExpiry <= 0,
    };
    if (daysUntilExpiry <= 0) {
      expired.push(alertItem);
      continue;
    }

    if (daysUntilExpiry <= 1) {
      oneDay.push(alertItem);
    }

    if (daysUntilExpiry <= 3) {
      threeDays.push(alertItem);
    }
  }

  res.json({
    expired,
    oneDay,
    threeDays,
  });
}
