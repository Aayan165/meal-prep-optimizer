import { useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import { EmptyState } from '../components/EmptyState';
import { Panel } from '../components/Panel';

const emptyForm = {
  name: '',
  quantity: '',
  unit: '',
  expiryDate: '',
  category: '',
};

export function PantryPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  async function loadPantry(selectedCategory = categoryFilter) {
    setLoading(true);
    setError('');

    try {
      const response = await api.getPantry(selectedCategory);
      setItems(response.items);
    } catch (fetchError) {
      setError(fetchError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPantry();
  }, []);

  const categories = useMemo(() => {
    const values = items.map((item) => item.category).filter(Boolean);
    return Array.from(new Set(values)).sort((left, right) => left.localeCompare(right));
  }, [items]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function handleEdit(item) {
    setEditingId(item.id);
    setForm({
      name: item.name,
      quantity: String(item.quantity),
      unit: item.unit,
      expiryDate: item.expiry_date,
      category: item.category,
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');

    const payload = {
      name: form.name,
      quantity: form.quantity,
      unit: form.unit,
      expiryDate: form.expiryDate,
      category: form.category,
    };

    try {
      if (editingId) {
        await api.updatePantryItem(editingId, payload);
      } else {
        await api.createPantryItem(payload);
      }

      resetForm();
      await loadPantry();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    const confirmed = window.confirm('Delete this pantry item?');
    if (!confirmed) {
      return;
    }

    setError('');

    try {
      await api.deletePantryItem(id);
      await loadPantry();
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  async function handleCategoryChange(event) {
    const nextCategory = event.target.value;
    setCategoryFilter(nextCategory);
    await loadPantry(nextCategory);
  }

  return (
    <div className="page-grid">
      <Panel
        title="Pantry management"
        description="Add, edit, and track ingredients you already have."
      >
        <form className="stack" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label>
              <span>Name</span>
              <input name="name" value={form.name} onChange={handleChange} required maxLength={120} />
            </label>
            <label>
              <span>Quantity</span>
              <input name="quantity" type="number" step="any" min="0.01" value={form.quantity} onChange={handleChange} required />
            </label>
            <label>
              <span>Unit</span>
              <input name="unit" value={form.unit} onChange={handleChange} required maxLength={40} />
            </label>
            <label>
              <span>Expiry date</span>
              <input name="expiryDate" type="date" value={form.expiryDate} onChange={handleChange} required />
            </label>
            <label>
              <span>Category</span>
              <input name="category" value={form.category} onChange={handleChange} required maxLength={80} />
            </label>
          </div>

          <div className="button-row">
            <button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update item' : 'Add item'}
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
        title="Pantry list"
        description="Filter by category to narrow the list."
        actions={
          <label className="inline-field">
            <span>Category</span>
            <select value={categoryFilter} onChange={handleCategoryChange}>
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>
        }
      >
        {error ? <p className="notice notice--error">{error}</p> : null}
        {loading ? <p className="muted">Loading pantry items...</p> : null}
        {!loading && items.length === 0 ? (
          <EmptyState title="No pantry items found" description="Add an ingredient to get started." />
        ) : null}
        <div className="card-list">
          {items.map((item) => (
            <article key={item.id} className="data-card">
              <div>
                <h3>{item.name}</h3>
                <p>
                  {item.quantity} {item.unit} · {item.category}
                </p>
                <p className="muted">Expires on {item.expiry_date}</p>
              </div>
              <div className="button-row button-row--tight">
                <button type="button" className="button-secondary" onClick={() => handleEdit(item)}>
                  Edit
                </button>
                <button type="button" className="button-danger" onClick={() => handleDelete(item.id)}>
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
