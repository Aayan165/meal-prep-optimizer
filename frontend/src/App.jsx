import { useState } from 'react';
import { PantryPage } from './pages/PantryPage';
import { RecipesPage } from './pages/RecipesPage';
import { InsightsPage } from './pages/InsightsPage';

const tabs = [
  { id: 'pantry', label: 'Pantry' },
  { id: 'recipes', label: 'Recipes' },
  { id: 'insights', label: 'Insights' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('pantry');

  return (
    <div className="app-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">Meal Prep Optimizer</p>
          <h1>Use what you have, waste less food, and plan meals with confidence.</h1>
          <p className="hero__copy">
            A simple full-stack assessment app for managing pantry ingredients, recipes, recommendations, and weekly nutrition.
          </p>
        </div>
      </header>

      <nav className="tab-bar" aria-label="Main navigation">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={tab.id === activeTab ? 'tab-button tab-button--active' : 'tab-button'}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <main>
        {activeTab === 'pantry' ? <PantryPage /> : null}
        {activeTab === 'recipes' ? <RecipesPage /> : null}
        {activeTab === 'insights' ? <InsightsPage /> : null}
      </main>
    </div>
  );
}
