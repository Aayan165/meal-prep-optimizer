import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { EmptyState } from '../components/EmptyState';
import { Panel } from '../components/Panel';
import { StatCard } from '../components/StatCard';

export function InsightsPage() {
  const [recommendations, setRecommendations] = useState([]);
  const [alerts, setAlerts] = useState({ oneDay: [], threeDays: [] });
  const [summary, setSummary] = useState(null);
  const [mealHistory, setMealHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadInsights() {
    setLoading(true);
    setError('');

    try {
      const [recommendationResponse, alertsResponse, summaryResponse, mealHistoryResponse] = await Promise.all([
        api.getRecommendations(),
        api.getExpiryAlerts(),
        api.getWeeklySummary(),
        api.getMealHistory(),
      ]);

      setRecommendations(recommendationResponse.recommendations);
      setAlerts(alertsResponse);
      setSummary(summaryResponse.totals);
      setMealHistory(mealHistoryResponse.mealHistory);
    } catch (fetchError) {
      setError(fetchError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInsights();
  }, []);

  async function handleLogMeal(recipeId) {
    setError('');
    setMessage('');

    try {
      await api.createMealHistoryEntry({ recipeId, servings: 1 });
      setMessage('Meal added to weekly summary.');
      await loadInsights();
    } catch (logError) {
      setError(logError.message);
    }
  }

  async function handleDeleteMeal(id) {
    setError('');
    setMessage('');

    try {
      await api.deleteMealHistoryEntry(id);
      setMessage('Meal history entry removed.');
      await loadInsights();
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  return (
    <div className="stack">
      <Panel title="Weekly nutrition summary" description="Totals are based on meal history logged in the last 7 days.">
        {loading && !summary ? <p className="muted">Loading summary...</p> : null}
        {summary ? (
          <div className="stat-grid">
            <StatCard label="Calories" value={Math.round(summary.calories)} hint={`${summary.mealsLogged} meals logged`} />
            <StatCard label="Protein" value={`${Math.round(summary.protein)} g`} hint="Weekly total" />
            <StatCard label="Carbs" value={`${Math.round(summary.carbs)} g`} hint="Weekly total" />
            <StatCard label="Fats" value={`${Math.round(summary.fats)} g`} hint="Weekly total" />
          </div>
        ) : null}
      </Panel>

      <Panel title="Expiry alerts" description="Ingredients that should be used soon.">
        {error ? <p className="notice notice--error">{error}</p> : null}
        {message ? <p className="notice notice--success">{message}</p> : null}
        <div className="alert-grid">
          <div className="alert-box">
            <h3>Expiring within 1 day</h3>
            {alerts.oneDay.length === 0 ? (
              <p className="muted">No urgent items right now.</p>
            ) : (
              <ul>
                {alerts.oneDay.map((item) => (
                  <li key={item.id}>
                    {item.name} - {item.quantity} {item.unit} ({item.expiryDate})
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="alert-box">
            <h3>Expiring within 3 days</h3>
            {alerts.threeDays.length === 0 ? (
              <p className="muted">No items in the 3-day window.</p>
            ) : (
              <ul>
                {alerts.threeDays.map((item) => (
                  <li key={item.id}>
                    {item.name} - {item.quantity} {item.unit} ({item.expiryDate})
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </Panel>

      <Panel title="Recommended recipes" description="Recipes ranked by pantry match and ingredients close to expiry.">
        {loading && recommendations.length === 0 ? <p className="muted">Loading recommendations...</p> : null}
        {!loading && recommendations.length === 0 ? (
          <EmptyState title="No recommendations yet" description="Add pantry items and recipes to see matches." />
        ) : null}
        <div className="card-list">
          {recommendations.map((recipe) => (
            <article key={recipe.id} className="data-card data-card--stacked">
              <div className="data-card__top">
                <div>
                  <h3>{recipe.name}</h3>
                  <p className="muted">Highest pantry match first</p>
                </div>
                <span className="match-pill">{recipe.matchPercentage}% pantry match</span>
              </div>

              <div className="tag-row">
                <span className="tag">{recipe.nutrition.calories} cal</span>
                <span className="tag">P {recipe.nutrition.protein}</span>
                <span className="tag">C {recipe.nutrition.carbs}</span>
                <span className="tag">F {recipe.nutrition.fats}</span>
              </div>

              <div className="split-grid">
                <div>
                  <h4>Matched ingredients</h4>
                  {recipe.matchedIngredients.length === 0 ? <p className="muted">No pantry matches.</p> : null}
                  <ul>
                    {recipe.matchedIngredients.map((ingredient) => (
                      <li key={`${recipe.id}-${ingredient.name}`}>
                        {ingredient.name} - expires in {ingredient.daysUntilExpiry} day(s)
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4>Missing ingredients</h4>
                  {recipe.missingIngredients.length === 0 ? <p className="muted">Everything is in the pantry.</p> : null}
                  <ul>
                    {recipe.missingIngredients.map((ingredient) => (
                      <li key={`${recipe.id}-${ingredient}`}>{ingredient}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="button-row button-row--tight">
                <button type="button" className="button-secondary" onClick={() => handleLogMeal(recipe.id)}>
                  Log meal
                </button>
              </div>
            </article>
          ))}
        </div>
      </Panel>

      <Panel title="Recent meal history" description="Use this to build the weekly nutrition summary.">
        {mealHistory.length === 0 ? (
          <EmptyState title="No meal history yet" description="Log a recipe to start tracking weekly nutrition." />
        ) : (
          <div className="card-list">
            {mealHistory.slice(0, 5).map((entry) => (
              <article key={entry.id} className="data-card data-card--stacked">
                <div>
                  <h3>{entry.recipeName}</h3>
                  <p className="muted">
                    {entry.servings} serving(s) · {entry.loggedAt}
                  </p>
                </div>
                <button type="button" className="button-secondary button-secondary--small" onClick={() => handleDeleteMeal(entry.id)}>
                  Remove
                </button>
              </article>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
