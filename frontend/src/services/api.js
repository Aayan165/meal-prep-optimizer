const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (response.status === 204) {
    return null;
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message = payload?.message || 'A request failed. Please try again.';
    throw new Error(message);
  }

  return payload;
}

export const api = {
  getPantry(category = '') {
    const query = category ? `?category=${encodeURIComponent(category)}` : '';
    return request(`/pantry${query}`);
  },
  createPantryItem(data) {
    return request('/pantry', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  updatePantryItem(id, data) {
    return request(`/pantry/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
  deletePantryItem(id) {
    return request(`/pantry/${id}`, {
      method: 'DELETE',
    });
  },
  getRecipes(search = '') {
    const query = search ? `?search=${encodeURIComponent(search)}` : '';
    return request(`/recipes${query}`);
  },
  createRecipe(data) {
    return request('/recipes', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  updateRecipe(id, data) {
    return request(`/recipes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
  deleteRecipe(id) {
    return request(`/recipes/${id}`, {
      method: 'DELETE',
    });
  },
  suggestRecipe(data) {
    return request('/recipes/suggest', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  getRecommendations() {
    return request('/recommendations');
  },
  getExpiryAlerts() {
    return request('/alerts');
  },
  getWeeklySummary() {
    return request('/summary/weekly');
  },
  getMealHistory() {
    return request('/meal-history');
  },
  createMealHistoryEntry(data) {
    return request('/meal-history', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  deleteMealHistoryEntry(id) {
    return request(`/meal-history/${id}`, {
      method: 'DELETE',
    });
  },
};
