import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Icon } from '../../components/Icon';
import { SceneCompanionSlot } from '../../components/SceneCompanionSlot';
import { useCollection } from '../../core/useCollection';

const SHOPPING_CATEGORIES = [
  'Obst & Gemüse',
  'Kühlregal',
  'Vorrat',
  'Bäckerei',
  'Drogerie',
  'Sonstiges',
] as const;

type ShoppingFilter = 'all' | 'open' | 'checked';

export function ShoppingPage() {
  const { items, loading, add, update, remove } = useCollection('shoppingItems');
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [category, setCategory] = useState<string>(SHOPPING_CATEGORIES[0]);
  const [filter, setFilter] = useState<ShoppingFilter>('all');

  async function handleAdd(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;

    await add({
      name: name.trim(),
      quantity: quantity.trim(),
      category,
      checked: false,
    });

    setName('');
    setQuantity('');
  }

  async function handleClearChecked() {
    const checkedItems = items.filter((item) => item.checked);
    for (const item of checkedItems) {
      await remove(item.id);
    }
  }

  const openCount = useMemo(() => items.filter((i) => !i.checked).length, [items]);
  const checkedCount = items.length - openCount;

  const visibleItems = useMemo(() => {
    const base =
      filter === 'open'
        ? items.filter((i) => !i.checked)
        : filter === 'checked'
          ? items.filter((i) => i.checked)
          : items;

    return [...base].sort((a, b) => {
      if (a.checked !== b.checked) return a.checked ? 1 : -1;
      return a.category.localeCompare(b.category, 'de') || a.name.localeCompare(b.name, 'de');
    });
  }, [items, filter]);

  return (
    <div className="stack-md">
      <header className="page-header">
        <div className="page-title-row">
          <div>
            <div className="page-eyebrow">Alltag</div>
            <h1>Einkaufsliste</h1>
          </div>
          <SceneCompanionSlot slot="shoppingPeek" size="md" />
        </div>
        {checkedCount > 0 && (
          <button
            type="button"
            id="btn-clear-checked-shopping"
            className="btn btn-sm"
            onClick={() => void handleClearChecked()}
          >
            <Icon name="trash" size={15} />
            {checkedCount} erledigte entfernen
          </button>
        )}
      </header>

      <section className="card card-framed tone-2" aria-label="Artikel hinzufügen">
        <div className="card-titlebar">
          <h2>Neuer Artikel</h2>
          <span className="mono" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
            {openCount} offen
          </span>
        </div>
        <div className="card-body">
          <form className="form-inline" onSubmit={(e) => void handleAdd(e)}>
            <div className="field field-grow">
              <label htmlFor="shop-name">Artikel</label>
              <input
                id="shop-name"
                className="input"
                type="text"
                placeholder="z. B. Hafermilch, Tomaten …"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="field" style={{ flex: '0 1 135px' }}>
              <label htmlFor="shop-qty">Menge</label>
              <input
                id="shop-qty"
                className="input"
                type="text"
                placeholder="z. B. 2x / 500 g"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </div>

            <div className="field" style={{ flex: '0 1 175px' }}>
              <label htmlFor="shop-cat">Bereich</label>
              <select
                id="shop-cat"
                className="select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {SHOPPING_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <button type="submit" id="btn-add-shopping" className="btn btn-primary">
              <Icon name="plus" size={16} />
              Hinzufügen
            </button>
          </form>
        </div>
      </section>

      <section className="stack-sm" aria-label="Artikelliste">
        <div className="row-between">
          <h2>
            Einträge <span className="muted mono">({openCount} offen)</span>
          </h2>
          <div className="toolbar" role="group" aria-label="Einkaufsliste filtern">
            {(
              [
                ['all', `Alle (${items.length})`],
                ['open', `Offen (${openCount})`],
                ['checked', `Erledigt (${checkedCount})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className="chip"
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="card muted">Lade Einkaufsliste …</div>
        ) : visibleItems.length === 0 ? (
          <div className="empty-state">
            <h3>Einkaufsliste ist leer</h3>
            <p>Füge oben den ersten Artikel hinzu, um deinen nächsten Einkauf zu planen.</p>
          </div>
        ) : (
          <div className="list-stack">
            {visibleItems.map((item) => (
              <article key={item.id} className={`list-row ${item.checked ? 'is-done' : ''}`}>
                <div className="list-row-main">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={item.checked}
                    aria-label={`${item.name} abhaken`}
                    className="check-btn"
                    onClick={() => void update(item.id, { checked: !item.checked })}
                  >
                    {item.checked ? '✓' : ''}
                  </button>
                  <div className="list-row-content">
                    <span className="list-row-title">{item.name}</span>
                    <span className="list-row-meta">
                      <span className="badge">{item.category}</span>
                      {item.quantity && <span>{item.quantity}</span>}
                    </span>
                  </div>
                </div>
                <div className="list-row-end">
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    aria-label={`${item.name} entfernen`}
                    onClick={() => void remove(item.id)}
                  >
                    <Icon name="trash" size={16} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
