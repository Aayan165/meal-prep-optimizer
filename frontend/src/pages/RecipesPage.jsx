import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { EmptyState } from '../components/EmptyState';
import { Panel } from '../components/Panel';

const emptyIngredient = () => ({ name: '', quantity: '', unit: '' });

const emptyForm = {
  name: '',
  instructions: '',
  calories: '',
  protein: '',
  carbs: '',
  fats: '',
  ingredients: [emptyIngredient()],
};

export function RecipesPage() {
  const [recipes, setRecipes] = useState([]);
  const [pantryItems, setPantryItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pantryLoading, setPantryLoading] = useState(true);
  const [error, setError] = useState('');
  const [pantryError, setPantryError] = useState('');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [selectedPantryIds, setSelectedPantryIds] = useState([]);
  const [suggestionServings, setSuggestionServings] = useState('1');
  const [suggestion, setSuggestion] = useState(null);
  const [suggesting, setSuggesting] = useState(false);
  const [suggestionMessage, setSuggestionMessage] = useState('');

  async function loadRecipes(nextSearch = search) {
    setLoading(true);
    setError('');

    try {
      const response = await api.getRecipes(nextSearch);
      setRecipes(response.recipes);
    } catch (fetchError) {
      setError(fetchError.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadPantry() {
    setPantryLoading(true);
    setPantryError('');

    try {
      const response = await api.getPantry();
      setPantryItems(response.items);
    } catch (fetchError) {
      setPantryError(fetchError.message);
    } finally {
      setPantryLoading(false);
    }
  }

  useEffect(() => {
    loadRecipes();
    loadPantry();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function handleIngredientChange(index, field, value) {
    setForm((current) => {
      const ingredients = current.ingredients.map((ingredient, ingredientIndex) => (
        ingredientIndex === index ? { ...ingredient, [field]: value } : ingredient
      ));

      return { ...current, ingredients };
    });
  }

  function addIngredientRow() {
    setForm((current) => ({
      ...current,
      ingredients: [...current.ingredients, emptyIngredient()],
    }));
  }

  function removeIngredientRow(index) {
    setForm((current) => ({
      ...current,
      ingredients: current.ingredients.filter((_, ingredientIndex) => ingredientIndex !== index),
    }));
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function handleEdit(recipe) {
    setEditingId(recipe.id);
    setForm({
      name: recipe.name,
      instructions: recipe.instructions || '',
      calories: String(recipe.nutrition.calories),
      protein: String(recipe.nutrition.protein),
      carbs: String(recipe.nutrition.carbs),
      fats: String(recipe.nutrition.fats),
      ingredients:
        recipe.ingredients.length > 0
          ? recipe.ingredients.map((ingredient) => ({
              name: ingredient.name,
              quantity: String(ingredient.quantity),
              unit: ingredient.unit,
            }))
          : [emptyIngredient()],
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');

    const payload = {
      name: form.name,
      instructions: form.instructions,
      nutrition: {
        calories: form.calories,
        protein: form.protein,
        carbs: form.carbs,
        fats: form.fats,
      },
      ingredients: form.ingredients.filter((ingredient) => ingredient.name.trim()),
    };

    try {
      if (editingId) {
        await api.updateRecipe(editingId, payload);
      } else {
        await api.createRecipe(payload);
      }

      setMessage('Recipe saved successfully.');
      resetForm();
      await loadRecipes();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    const confirmed = window.confirm('Delete this recipe?');
    if (!confirmed) {
      return;
    }

    setError('');
    setMessage('');

    try {
      await api.deleteRecipe(id);
      setMessage('Recipe deleted.');
      await loadRecipes();
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  async function handleSearchSubmit(event) {
    event.preventDefault();
    await loadRecipes(search);
  }

  async function handleLogMeal(recipeId) {
    setError('');
    setMessage('');

    try {
      await api.createMealHistoryEntry({ recipeId, servings: 1 });
      setMessage('Meal logged for weekly summary.');
    } catch (logError) {
      setError(logError.message);
    }
  }

  function togglePantryItem(id) {
    setSelectedPantryIds((current) => {
      const idText = String(id);
      if (current.includes(idText)) {
        return current.filter((itemId) => itemId !== idText);
      }

      return [...current, idText];
    });
  }

  async function handleSuggestRecipe(event) {
    event.preventDefault();
    setSuggesting(true);
    setPantryError('');
    setSuggestionMessage('');

    if (selectedPantryIds.length === 0) {
      setPantryError('Select at least one pantry ingredient before asking for a recipe.');
      setSuggesting(false);
      return;
    }

    try {
      const response = await api.suggestRecipe({
        pantryItemIds: selectedPantryIds,
        servings: suggestionServings,
      });

      setSuggestion(response.suggestion);
      setSuggestionMessage('Recipe suggestion ready.');
    } catch (submitError) {
      setPantryError(submitError.message);
      setSuggestion(null);
    } finally {
      setSuggesting(false);
    }
  }

  function formatMacroValue(value) {
    return Number.isInteger(value) ? value : value.toFixed(1);
  }

  return (
    <div className="page-grid">
      <Panel title="Suggest me a recipe" description="Choose pantry ingredients and servings, then get a recipe with scaled nutrition.">
        <form className="stack" onSubmit={handleSuggestRecipe}>
          {pantryError ? <p className="notice notice--error">{pantryError}</p> : null}
          {suggestionMessage ? <p className="notice notice--success">{suggestionMessage}</p> : null}

          {pantryLoading ? <p className="muted">Loading pantry ingredients...</p> : null}

          {!pantryLoading && pantryItems.length === 0 ? (
            <EmptyState title="No pantry items yet" description="Add pantry ingredients first, then use this feature." />
          ) : null}

          {!pantryLoading && pantryItems.length > 0 ? (
            <div className="suggestion-grid">
              {pantryItems.map((item) => (
                <label key={item.id} className="suggestion-option">
                  <input
                    type="checkbox"
                    checked={selectedPantryIds.includes(String(item.id))}
                    onChange={() => togglePantryItem(item.id)}
                  />
                  <span>
                    <strong>{item.name}</strong>
                    <small>
                      {item.quantity} {item.unit} · expires {item.expiry_date}
                    </small>
                  </span>
                </label>
              ))}
            </div>
          ) : null}

          <div className="form-grid form-grid--compact">
            <label>
              <span>Serving count</span>
              <input
                type="number"
                min="1"
                step="1"
                value={suggestionServings}
                onChange={(event) => setSuggestionServings(event.target.value)}
                required
              />
            </label>
          </div>

          <div className="button-row">
            <button type="submit" disabled={suggesting || pantryItems.length === 0}>
              {suggesting ? 'Finding recipe...' : 'Suggest recipe'}
            </button>
          </div>
        </form>

        {suggestion ? (
          <article className="data-card data-card--stacked suggestion-result">
            <div className="data-card__top">
              <div>
                <h3>{suggestion.recipe.name}</h3>
                <p className="muted">Suggested for {suggestion.servings} serving(s)</p>
              </div>
              <span className="match-pill">{suggestion.matchPercentage}% match</span>
            </div>

            <div className="tag-row">
              <span className="tag">{formatMacroValue(suggestion.scaledNutrition.calories)} cal</span>
              <span className="tag">P {formatMacroValue(suggestion.scaledNutrition.protein)}</span>
              <span className="tag">C {formatMacroValue(suggestion.scaledNutrition.carbs)}</span>
              <span className="tag">F {formatMacroValue(suggestion.scaledNutrition.fats)}</span>
            </div>

            <div className="split-grid">
              <div>
                <h4>Matched pantry ingredients</h4>
                {suggestion.matchedIngredients.length === 0 ? <p className="muted">No direct matches.</p> : null}
                <ul>
                  {suggestion.matchedIngredients.map((ingredient) => (
                    <li key={`${ingredient.name}-${ingredient.expiryDate}`}>
                      {ingredient.name} · expires in {ingredient.daysUntilExpiry} day(s)
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4>Missing ingredients</h4>
                {suggestion.missingIngredients.length === 0 ? <p className="muted">Everything is available.</p> : null}
                <ul>
                  {suggestion.missingIngredients.map((ingredient) => (
                    <li key={ingredient}>{ingredient}</li>
                  ))}
                </ul>
              </div>
            </div>

            {suggestion.recipe.instructions ? <p>{suggestion.recipe.instructions}</p> : null}
          </article>
        ) : null}
      </Panel>

      <Panel title="Recipe management" description="Save recipes with ingredients and basic nutrition data.">
        <form className="stack" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label>
              <span>Recipe name</span>
              <input name="name" value={form.name} onChange={handleChange} required maxLength={160} />
            </label>
            <label>
              <span>Calories</span>
              <input name="calories" type="number" min="0" step="any" value={form.calories} onChange={handleChange} required />
            </label>
            <label>
              <span>Protein</span>
              <input name="protein" type="number" min="0" step="any" value={form.protein} onChange={handleChange} required />
            </label>
            <label>
              <span>Carbs</span>
              <input name="carbs" type="number" min="0" step="any" value={form.carbs} onChange={handleChange} required />
            </label>
            <label>
              <span>Fats</span>
              <input name="fats" type="number" min="0" step="any" value={form.fats} onChange={handleChange} required />
            </label>
          </div>

          <label>
            <span>Instructions</span>
            <textarea name="instructions" rows="4" value={form.instructions} onChange={handleChange} />
          </label>

          <div className="ingredient-editor">
            <div className="ingredient-editor__header">
              <h3>Ingredients</h3>
              <button type="button" className="button-secondary" onClick={addIngredientRow}>
                Add ingredient
              </button>
            </div>

            {form.ingredients.map((ingredient, index) => (
              <div key={index} className="ingredient-row">
                <input
                  placeholder="Ingredient name"
                  value={ingredient.name}
                  onChange={(event) => handleIngredientChange(index, 'name', event.target.value)}
                  required
                />
                <input
                  placeholder="Quantity"
                  type="number"
                  min="0.01"
                  step="any"
                  value={ingredient.quantity}
                  onChange={(event) => handleIngredientChange(index, 'quantity', event.target.value)}
                  required
                />
                <input
                  placeholder="Unit"
                  value={ingredient.unit}
                  onChange={(event) => handleIngredientChange(index, 'unit', event.target.value)}
                  required
                />
                <button
                  type="button"
                  className="button-danger"
                  onClick={() => removeIngredientRow(index)}
                  disabled={form.ingredients.length === 1}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <div className="button-row">
            <button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update recipe' : 'Add recipe'}
            </button>
            {editingId ? (
              <button type="button" className="button-secondary" onClick={resetForm}>
                Cancel edit
              </button>
            ) : null}
          </div>
        </form>
      </Panel>

      <Panel
        title="Recipes"
        description="Search by recipe name and review each recipe's ingredients and nutrition."
        actions={
          <form className="inline-field inline-field--search" onSubmit={handleSearchSubmit}>
            <span>Search</span>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Recipe name" />
            <button type="submit" className="button-secondary">
              Filter
            </button>
          </form>
        }
      >
        {error ? <p className="notice notice--error">{error}</p> : null}
        {message ? <p className="notice notice--success">{message}</p> : null}
        {loading ? <p className="muted">Loading recipes...</p> : null}
        {!loading && recipes.length === 0 ? (
          <EmptyState title="No recipes found" description="Add a recipe or clear the search filter." />
        ) : null}
        <div className="card-list">
          {recipes.map((recipe) => (
            <article key={recipe.id} className="data-card data-card--stacked">
              <div className="data-card__top">
                <div>
                  <h3>{recipe.name}</h3>
                  <p className="muted">{recipe.ingredients.length} ingredients</p>
                </div>
                <div className="tag-row">
                  <span className="tag">{recipe.nutrition.calories} cal</span>
                  <span className="tag">P {recipe.nutrition.protein}</span>
                  <span className="tag">C {recipe.nutrition.carbs}</span>
                  <span className="tag">F {recipe.nutrition.fats}</span>
                </div>
              </div>

              <ul className="ingredient-list">
                {recipe.ingredients.map((ingredient) => (
                  <li key={ingredient.id}>
                    {ingredient.name} - {ingredient.quantity} {ingredient.unit}
                  </li>
                ))}
              </ul>

              {recipe.instructions ? <p>{recipe.instructions}</p> : <p className="muted">No instructions added.</p>}

              <div className="button-row button-row--tight">
                <button type="button" className="button-secondary" onClick={() => handleLogMeal(recipe.id)}>
                  Log meal
                </button>
                <button type="button" className="button-secondary" onClick={() => handleEdit(recipe)}>
                  Edit
                </button>
                <button type="button" className="button-danger" onClick={() => handleDelete(recipe.id)}>
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      </Panel>
    </div>
  );
}
