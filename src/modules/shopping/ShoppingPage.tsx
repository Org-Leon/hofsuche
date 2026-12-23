import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { EmptyState } from '../../components/EmptyState';
import { Disclosure } from '../../components/Disclosure';
import { Icon } from '../../components/Icon';
import { PushableButton } from '../../components/PushableButton';
import { PageCompanion } from '../../components/PageCompanion';
import { QuickAdd } from '../../components/QuickAdd';
import { cheer } from '../../core/cheer';
import { openCapture } from '../../core/captureSheet';
import { pushNotification } from '../../core/notifications';
import { showToast } from '../../core/toast';
import type { ShoppingItem } from '../../core/types';
import { useCollection } from '../../core/useCollection';
import { BioBadge } from './BioBadge';
import { StoreLogo } from './StoreLogo';
import {
  compareStoreKeys,
  formatStoreLabel,
  normalizeStoreValue,
  NO_STORE_KEY,
  PRESET_STORES,
  STORE_GROUPS,
  storeKey,
} from './stores';

const SHOPPING_CATEGORIES = [
  'Obst & Gemüse',
  'Kühlregal',
  'Vorrat',
  'Bäckerei',
  'Drogerie',
  'Sonstiges',
] as const;

type ShoppingFilter = 'all' | 'open' | 'checked';

/** Auswahlwert im Formular für „Eigener Laden …“ */
const CUSTOM_STORE_OPTION = '__eigener__';
const GROUP_STORAGE_KEY = 'haushaltsplaner.shopping.groupByStore';

function readGroupPreference(): boolean {
  try {
    return localStorage.getItem(GROUP_STORAGE_KEY) !== 'false';
  } catch {
    return true;
  }
}

interface StoreOptionsProps {
  customStores: readonly string[];
}

/** Gemeinsame Optionsliste: Ohne Laden, Presets nach Gruppe, bereits genutzte eigene Läden */
function StoreOptions({ customStores }: StoreOptionsProps) {
  return (
    <>
      <option value="">Ohne Laden</option>
      {STORE_GROUPS.map((group) => (
        <optgroup key={group} label={group}>
          {PRESET_STORES.filter((store) => store.group === group).map((store) => (
            <option key={store.id} value={store.id}>
              {store.name}
            </option>
          ))}
        </optgroup>
      ))}
      {customStores.length > 0 && (
        <optgroup label="Eigene Läden">
          {customStores.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </optgroup>
      )}
    </>
  );
}

interface ShoppingRowProps {
  item: ShoppingItem;
  customStores: readonly string[];
  onToggle: () => void;
  onToggleBio: () => void;
  onStoreChange: (store: string) => void;
  onRemove: () => void;
}

function ShoppingRow({
  item,
  customStores,
  onToggle,
  onToggleBio,
  onStoreChange,
  onRemove,
}: ShoppingRowProps) {
  const storeValue =
    customStores.find((s) => storeKey(s) === storeKey(item.store)) ?? normalizeStoreValue(item.store);
  const storeLabel = formatStoreLabel(item.store);
  const isBio = Boolean(item.bio);

  return (
    <article className={`list-row ${item.checked ? 'is-done' : ''}`}>
      <div className="list-row-main">
        <button
          type="button"
          role="checkbox"
          aria-checked={item.checked}
          aria-label={`${item.name} abhaken`}
          className="check-btn"
          onClick={onToggle}
        >
          {item.checked ? '✓' : ''}
        </button>
        <div className="list-row-content">
          <div className="list-row-title-row">
            <span className="list-row-title">{item.name}</span>
            {isBio && (
              <button
                type="button"
                className="bio-inline-badge"
                title="Bio kaufen (antippen zum Entfernen)"
                aria-label={`${item.name}: Bio-Markierung entfernen`}
                onClick={onToggleBio}
              >
                <BioBadge width={32} />
              </button>
            )}
          </div>
          <span className="list-row-meta">
            <span className="badge">{item.category}</span>
            {item.quantity && <span className="mono">{item.quantity}</span>}
            {!isBio && (
              <button
                type="button"
                className="bio-add-btn"
                aria-label={`${item.name} in Bio kaufen`}
                onClick={onToggleBio}
              >
                + Bio
              </button>
            )}
          </span>
        </div>
      </div>
      <div className="list-row-end">
        <label className="overlay-select store-switch" title={`Laden: ${storeLabel}`}>
          <StoreLogo store={item.store} size={30} />
          <span className="store-switch-name">{storeLabel}</span>
          <span className="sr-only">Laden für {item.name} ändern</span>
          <select value={storeValue} onChange={(e) => onStoreChange(e.target.value)}>
            <StoreOptions customStores={customStores} />
          </select>
        </label>
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          aria-label={`${item.name} entfernen`}
          onClick={onRemove}
        >
          <Icon name="trash" size={16} />
        </button>
      </div>
    </article>
  );
}

export function ShoppingPage() {
  const { items, loading, add, update, remove } = useCollection('shoppingItems');
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [category, setCategory] = useState<string>(SHOPPING_CATEGORIES[0]);
  const [storeChoice, setStoreChoice] = useState('');
  const [customStoreName, setCustomStoreName] = useState('');
  const [bio, setBio] = useState(false);
  const [filter, setFilter] = useState<ShoppingFilter>('all');
  const [storeFilter, setStoreFilter] = useState<string>('all');
  const [bioOnly, setBioOnly] = useState(false);
  const [grouped, setGrouped] = useState(readGroupPreference);

  /** Eigene (nicht voreingestellte) Ladennamen, die bereits verwendet werden */
  const customStores = useMemo(() => {
    const byKey = new Map<string, string>();
    for (const item of items) {
      const value = normalizeStoreValue(item.store);
      if (!value || PRESET_STORES.some((store) => store.id === value)) continue;
      const key = storeKey(value);
      if (!byKey.has(key)) byKey.set(key, value);
    }
    return [...byKey.values()].sort((a, b) => a.localeCompare(b, 'de'));
  }, [items]);

  const resolvedStore =
    storeChoice === CUSTOM_STORE_OPTION ? normalizeStoreValue(customStoreName) : storeChoice;

  async function handleAdd(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;

    await add({
      name: name.trim(),
      quantity: quantity.trim(),
      category,
      checked: false,
      store: resolvedStore,
      bio,
    });

    if (storeChoice === CUSTOM_STORE_OPTION && resolvedStore) {
      // Neuer eigener Laden steht danach direkt in der Auswahl
      setStoreChoice(resolvedStore);
      setCustomStoreName('');
    }
    setName('');
    setQuantity('');
    if (!bioOnly) setBio(false);
  }

  async function handleClearChecked() {
    const checkedItems = items.filter((item) => item.checked);
    for (const item of checkedItems) {
      await remove(item.id);
    }
    if (checkedItems.length > 0) {
      showToast(
        {
          text: `${checkedItems.length} Artikel eingekauft. Was hat es gekostet?`,
          actionLabel: 'Betrag eintragen',
          onAction: () => openCapture({ text: 'Wocheneinkauf ' }),
        },
        9000,
      );
      void pushNotification({
        moduleId: 'shopping',
        title: `Einkauf abgeschlossen (${checkedItems.length})`,
        detail: `${checkedItems.length} erledigte ${checkedItems.length === 1 ? 'Artikel' : 'Artikel'} von der Liste entfernt.`,
        severity: 'ok',
      });
    }
  }

  function handleToggleGrouped() {
    setGrouped((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(GROUP_STORAGE_KEY, String(next));
      } catch {
        // Speichern der Vorliebe ist optional
      }
      return next;
    });
  }

  function handleStoreFilter(key: string) {
    const next = storeFilter === key && key !== 'all' ? 'all' : key;
    setStoreFilter(next);
    // Neue Artikel landen automatisch im gefilterten Laden
    if (next === 'all') return;
    if (next === NO_STORE_KEY) {
      setStoreChoice('');
      return;
    }
    const preset = PRESET_STORES.find((store) => store.id === next);
    setStoreChoice(preset?.id ?? customStores.find((s) => storeKey(s) === next) ?? '');
  }

  function handleToggleBioFilter() {
    setBioOnly((prev) => {
      const next = !prev;
      if (next) setBio(true);
      return next;
    });
  }

  const openCount = useMemo(() => items.filter((i) => !i.checked).length, [items]);
  const checkedCount = items.length - openCount;
  const bioCount = useMemo(() => items.filter((i) => Boolean(i.bio)).length, [items]);

  /** Läden mit Artikeln inkl. Anzahl offener Einträge (für die Filter-Chips) */
  const storeStats = useMemo(() => {
    const stats = new Map<string, { value: string; total: number; open: number }>();
    for (const item of items) {
      const key = storeKey(item.store);
      const entry = stats.get(key) ?? { value: normalizeStoreValue(item.store), total: 0, open: 0 };
      entry.total += 1;
      if (!item.checked) entry.open += 1;
      stats.set(key, entry);
    }
    return [...stats.entries()]
      .sort(([a], [b]) => compareStoreKeys(a, b))
      .map(([key, entry]) => ({ key, ...entry }));
  }, [items]);

  const activeStoreFilter =
    storeFilter !== 'all' && storeStats.some((s) => s.key === storeFilter) ? storeFilter : 'all';
  const activeBioOnly = bioOnly && bioCount > 0;

  const visibleItems = useMemo(() => {
    const byStatus =
      filter === 'open'
        ? items.filter((i) => !i.checked)
        : filter === 'checked'
          ? items.filter((i) => i.checked)
          : items;
    const byStore =
      activeStoreFilter === 'all'
        ? byStatus
        : byStatus.filter((i) => storeKey(i.store) === activeStoreFilter);
    const base = activeBioOnly ? byStore.filter((i) => Boolean(i.bio)) : byStore;

    return [...base].sort((a, b) => {
      if (a.checked !== b.checked) return a.checked ? 1 : -1;
      return a.category.localeCompare(b.category, 'de') || a.name.localeCompare(b.name, 'de');
    });
  }, [items, filter, activeStoreFilter, activeBioOnly]);

  const groups = useMemo(() => {
    const map = new Map<string, ShoppingItem[]>();
    for (const item of visibleItems) {
      const key = storeKey(item.store);
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    return [...map.entries()]
      .sort(([a], [b]) => compareStoreKeys(a, b))
      .map(([key, list]) => ({ key, store: normalizeStoreValue(list[0]?.store), items: list }));
  }, [visibleItems]);

  const showGroups = grouped && activeStoreFilter === 'all' && groups.length > 0;

  function renderRow(item: ShoppingItem) {
    return (
      <ShoppingRow
        key={item.id}
        item={item}
        customStores={customStores}
        onToggle={() => {
          // Letzter offener Artikel: Einkauf geschafft
          if (!item.checked && items.filter((other) => !other.checked).length === 1) cheer();
          void update(item.id, { checked: !item.checked });
        }}
        onToggleBio={() => void update(item.id, { bio: !item.bio })}
        onStoreChange={(store) => void update(item.id, { store: normalizeStoreValue(store) })}
        onRemove={() => void remove(item.id)}
      />
    );
  }

  return (
    <div className="stack-md">
      <header className="page-header">
        <div className="page-title-row">
          <h1>Einkaufsliste</h1>
          <PageCompanion slot="shoppingPeek" moduleId="shopping" />
        </div>
        {checkedCount > 0 && (
          <PushableButton
            id="btn-clear-checked-shopping"
            size="sm"
            onClick={() => void handleClearChecked()}
          >
            <Icon name="checkSquare" size={15} />
            {checkedCount} eingekauft
          </PushableButton>
        )}
      </header>

      <QuickAdd
        id="shop-quick-add"
        kind="shopping"
        label="Artikel notieren"
        placeholder="Milch, 6 Eier, Brot"
      />

      <section className="stack-sm" aria-label="Artikelliste">
        <div className="row-between">
          <div className="toolbar scroll-row" role="group" aria-label="Einkaufsliste filtern">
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
            {bioCount > 0 && (
              <button
                type="button"
                className="chip bio-filter-chip"
                aria-pressed={activeBioOnly}
                onClick={handleToggleBioFilter}
              >
                <BioBadge width={24} />
                <span>Bio</span>
                <span className="mono store-chip-count">{bioCount}</span>
              </button>
            )}
          </div>
        </div>

        {storeStats.length > 0 && (
          <div className="store-chip-bar scroll-row" role="group" aria-label="Nach Laden filtern">
            <button
              type="button"
              className="chip"
              aria-pressed={activeStoreFilter === 'all'}
              onClick={() => handleStoreFilter('all')}
            >
              Alle Läden
            </button>
            {storeStats.map((entry) => (
              <button
                key={entry.key}
                type="button"
                className="chip store-chip"
                aria-pressed={activeStoreFilter === entry.key}
                onClick={() => handleStoreFilter(entry.key)}
              >
                <StoreLogo store={entry.value} size={22} />
                <span>{formatStoreLabel(entry.value)}</span>
                <span className="mono store-chip-count">{entry.open}</span>
              </button>
            ))}
            <button
              type="button"
              className="chip store-group-toggle"
              aria-pressed={grouped}
              onClick={handleToggleGrouped}
            >
              Nach Laden gruppieren
            </button>
          </div>
        )}

        {loading ? (
          <div className="card muted">Lade Einkaufsliste …</div>
        ) : visibleItems.length === 0 ? (
          <EmptyState>
            <h3>
              {activeBioOnly
                ? 'Keine Bio-Artikel in dieser Ansicht'
                : activeStoreFilter === 'all'
                  ? 'Einkaufsliste ist leer'
                  : `Nichts für ${formatStoreLabel(storeStats.find((s) => s.key === activeStoreFilter)?.value)}`}
            </h3>
          </EmptyState>
        ) : showGroups ? (
          <div className="store-groups">
            {groups.map((group) => (
              <section
                key={group.key}
                className="store-group"
                aria-label={formatStoreLabel(group.store)}
              >
                <header className="store-group-head">
                  <StoreLogo store={group.store} size={28} />
                  <h3>{formatStoreLabel(group.store)}</h3>
                  <span className="mono store-chip-count">
                    {group.items.filter((i) => !i.checked).length}
                  </span>
                </header>
                <div className="list-stack">{group.items.map(renderRow)}</div>
              </section>
            ))}
          </div>
        ) : (
          <div className="list-stack">{visibleItems.map(renderRow)}</div>
        )}
      </section>

      <Disclosure title="Artikel mit Laden und Bio" tone={2}>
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

          <div className="field store-field">
            <label htmlFor="shop-store">Laden</label>
            <div className="select-with-logo">
              <StoreLogo store={resolvedStore} size={34} />
              <select
                id="shop-store"
                className="select"
                value={storeChoice}
                onChange={(e) => setStoreChoice(e.target.value)}
              >
                <StoreOptions customStores={customStores} />
                <option value={CUSTOM_STORE_OPTION}>Eigener Laden …</option>
              </select>
            </div>
          </div>

          {storeChoice === CUSTOM_STORE_OPTION && (
            <div className="field" style={{ flex: '1 1 170px' }}>
              <label htmlFor="shop-store-custom">Name des Ladens</label>
              <input
                id="shop-store-custom"
                className="input"
                type="text"
                placeholder="z. B. Hofladen Meyer"
                value={customStoreName}
                onChange={(e) => setCustomStoreName(e.target.value)}
                autoFocus
              />
            </div>
          )}

          <button
            type="button"
            id="btn-shop-bio"
            className="btn bio-toggle-btn"
            aria-pressed={bio}
            onClick={() => setBio((prev) => !prev)}
          >
            <BioBadge width={30} muted={!bio} />
            <span>Bio</span>
          </button>

          <PushableButton type="submit" id="btn-add-shopping">
            <Icon name="plus" size={16} />
            Hinzufügen
          </PushableButton>
        </form>
      </Disclosure>
    </div>
  );
}
