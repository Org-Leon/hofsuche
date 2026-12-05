import { useCallback, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Icon } from '../../components/Icon';
import { PushableButton } from '../../components/PushableButton';
import { SceneCompanionSlot } from '../../components/SceneCompanionSlot';
import { useAccount } from '../../core/account';
import { pushNotification } from '../../core/notifications';
import { IDEA_CATEGORIES } from '../../core/types';
import type { IdeaCategory, IdeaItem, IdeaWeather } from '../../core/types';
import { useCollection } from '../../core/useCollection';
import { useWeather } from '../../core/weather';
import { FishbowlCanvas } from './FishbowlCanvas';
import type { FishbowlHandle } from './FishbowlCanvas';
import {
  IDEA_CATEGORY_META,
  IDEA_WEATHER_META,
  STARTER_IDEAS,
  matchesIdeaWeatherFilter,
  suggestWeatherFilterFromCurrent,
} from './ideaMeta';
import type { IdeaWeatherFilter } from './ideaMeta';

export function IdeasPage() {
  const { items, add, update, remove } = useCollection('ideas');
  const { activeAccount } = useAccount();
  const weather = useWeather();

  const fishbowlRef = useRef<FishbowlHandle | null>(null);

  const [weatherFilter, setWeatherFilter] = useState<IdeaWeatherFilter>('all');
  const [openIdea, setOpenIdea] = useState<IdeaItem | null>(null);
  const [bowlHint, setBowlHint] = useState<string>('Zettel greifen & nach oben rausziehen');
  const [listTab, setListTab] = useState<'jar' | 'done'>('jar');

  // Formular für neue Zettel
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<IdeaCategory>('date');
  const [ideaWeather, setIdeaWeather] = useState<IdeaWeather>('any');

  const jarIdeas = useMemo(() => items.filter((item) => !item.done), [items]);
  const doneIdeas = useMemo(
    () =>
      items
        .filter((item) => item.done)
        .sort((a, b) => (b.doneAt ?? b.updatedAt).localeCompare(a.doneAt ?? a.updatedAt)),
    [items],
  );

  const matchingCount = useMemo(
    () => jarIdeas.filter((idea) => matchesIdeaWeatherFilter(idea, weatherFilter)).length,
    [jarIdeas, weatherFilter],
  );

  const liveSuggestion = useMemo(
    () => suggestWeatherFilterFromCurrent(weather.snapshot?.current),
    [weather.snapshot],
  );

  const handleOpenIdeaChange = useCallback((idea: IdeaItem | null) => {
    setOpenIdea(idea);
  }, []);

  async function handleAddIdea(e: FormEvent) {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    await add({
      title: clean,
      category,
      weather: ideaWeather,
      done: false,
      authorName: activeAccount?.name,
    });
    setTitle('');
  }

  async function handleSeedStarterIdeas() {
    for (const tpl of STARTER_IDEAS) {
      await add({
        title: tpl.title,
        category: tpl.category,
        weather: tpl.weather,
        done: false,
        authorName: activeAccount?.name,
      });
    }
  }

  async function handleAcceptOpenIdea() {
    if (!openIdea) return;
    const accepted = openIdea;
    fishbowlRef.current?.celebrateAccept();
    setOpenIdea(null);
    await update(accepted.id, {
      done: true,
      doneAt: new Date().toISOString(),
    });
    const catMeta = IDEA_CATEGORY_META[accepted.category];
    void pushNotification({
      moduleId: 'ideas',
      title: `Idee gezogen: ${accepted.title}`,
      detail: `${catMeta.emoji} ${catMeta.label} · ${IDEA_WEATHER_META[accepted.weather].label}`,
      severity: 'ok',
      actorName: activeAccount?.name,
    });
  }

  async function handleReturnDoneIdea(item: IdeaItem) {
    await update(item.id, {
      done: false,
      doneAt: undefined,
    });
  }

  const visibleList = listTab === 'jar' ? jarIdeas : doneIdeas;

  return (
    <div className="stack-md">
      <header className="page-header">
        <div className="page-title-row">
          <div>
            <div className="page-eyebrow">Gemeinsam</div>
            <h1>Ideen-Glas</h1>
          </div>
          <SceneCompanionSlot slot="calendarHeader" size="md" />
        </div>

        <div className="toolbar" role="group" aria-label="Wetter-Filter">
          {(
            [
              ['all', '✨ Alle'],
              ['indoor', '🌧️ Drinnen'],
              ['outdoor', '☀️ Draußen'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="chip"
              aria-pressed={weatherFilter === id}
              onClick={() => setWeatherFilter(id)}
            >
              {label}
            </button>
          ))}
          {liveSuggestion && weatherFilter !== liveSuggestion.filter && (
            <button
              type="button"
              className="chip"
              onClick={() => setWeatherFilter(liveSuggestion.filter)}
            >
              {liveSuggestion.filter === 'indoor' ? '🌧️' : '☀️'} {liveSuggestion.label}
            </button>
          )}
        </div>
      </header>

      <div className="ideas-grid">
        {/* Linke Spalte: 60-FPS-Fishbowl + Aktionen sauber unter dem Glas */}
        <section className="card card-framed tone-1" aria-label="Fishbowl Ideen-Glas">
          <div className="card-titlebar">
            <h2>Fishbowl</h2>
            <span className="badge badge-tone-1 mono">
              {matchingCount} / {jarIdeas.length} passend
            </span>
          </div>

          <div className="card-body stack-sm">
            <div className="ideas-bowl-frame">
              {bowlHint && (
                <div className="ideas-bowl-hint mono" aria-live="polite">
                  {bowlHint}
                </div>
              )}
              <FishbowlCanvas
                ref={fishbowlRef}
                ideas={jarIdeas}
                weatherFilter={weatherFilter}
                onOpenIdeaChange={handleOpenIdeaChange}
                onHintChange={setBowlHint}
              />
            </div>

            {openIdea ? (
              <div className="ideas-action-bar" role="group" aria-label="Gezogener Zettel">
                <PushableButton
                  id="btn-idea-accept"
                  tone="accent"
                  onClick={() => void handleAcceptOpenIdea()}
                >
                  ✓ Machen wir!
                </PushableButton>
                <button
                  type="button"
                  id="btn-idea-put-back"
                  className="btn"
                  onClick={() => fishbowlRef.current?.crumpleBack()}
                >
                  ↩ Zurück knüllen
                </button>
                <PushableButton
                  id="btn-idea-draw-again"
                  onClick={() => fishbowlRef.current?.drawRandom()}
                >
                  <Icon name="sparkles" size={16} />
                  Neu ziehen
                </PushableButton>
              </div>
            ) : (
              <div className="ideas-action-bar" role="group" aria-label="Glas-Aktionen">
                <PushableButton
                  id="btn-idea-draw"
                  disabled={matchingCount === 0}
                  onClick={() => fishbowlRef.current?.drawRandom()}
                >
                  <Icon name="sparkles" size={16} />
                  Idee ziehen
                </PushableButton>
                <button
                  type="button"
                  id="btn-idea-shake"
                  className="btn"
                  disabled={jarIdeas.length === 0}
                  onClick={() => fishbowlRef.current?.shake()}
                >
                  <Icon name="refresh" size={15} />
                  Schütteln
                </button>
                {jarIdeas.length === 0 && (
                  <PushableButton
                    id="btn-idea-starter"
                    tone="warm"
                    size="sm"
                    onClick={() => void handleSeedStarterIdeas()}
                  >
                    + Starter-Zettel
                  </PushableButton>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Rechte Spalte: Zettel reinwerfen + Zettel-Übersicht */}
        <div className="stack-md">
          <section className="card card-framed tone-2" aria-label="Neuen Zettel reinwerfen">
            <div className="card-titlebar">
              <h2>Zettel reinwerfen</h2>
              <span className="badge badge-tone-2 mono">knüllt &amp; fällt</span>
            </div>
            <div className="card-body">
              <form className="stack-sm" onSubmit={(e) => void handleAddIdea(e)}>
                <div className="field">
                  <label htmlFor="idea-title-input">Idee</label>
                  <input
                    id="idea-title-input"
                    className="input"
                    type="text"
                    required
                    maxLength={70}
                    placeholder="z. B. Selbstgemachte Ramen kochen"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label>Kategorie</label>
                  <div className="toolbar" role="group" aria-label="Kategorie wählen">
                    {IDEA_CATEGORIES.map((catId) => {
                      const meta = IDEA_CATEGORY_META[catId];
                      return (
                        <button
                          key={catId}
                          type="button"
                          className="chip"
                          aria-pressed={category === catId}
                          onClick={() => setCategory(catId)}
                        >
                          {meta.emoji} {meta.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="field">
                  <label>Wetter</label>
                  <div className="toolbar" role="group" aria-label="Wetter-Eignung wählen">
                    {(['any', 'indoor', 'outdoor'] as const).map((w) => {
                      const meta = IDEA_WEATHER_META[w];
                      return (
                        <button
                          key={w}
                          type="button"
                          className="chip"
                          aria-pressed={ideaWeather === w}
                          onClick={() => setIdeaWeather(w)}
                        >
                          {meta.emoji} {meta.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <PushableButton type="submit" id="btn-add-idea" fullWidth>
                  <Icon name="plus" size={16} />
                  Knüllen &amp; reinwerfen
                </PushableButton>
              </form>
            </div>
          </section>

          <section className="card card-framed tone-3" aria-label="Zettel-Liste">
            <div className="card-titlebar">
              <h2>Zettel</h2>
              <div className="segmented" role="group" aria-label="Liste umschalten">
                <button
                  type="button"
                  aria-pressed={listTab === 'jar'}
                  onClick={() => setListTab('jar')}
                >
                  Im Glas ({jarIdeas.length})
                </button>
                <button
                  type="button"
                  aria-pressed={listTab === 'done'}
                  onClick={() => setListTab('done')}
                >
                  Gemacht ({doneIdeas.length})
                </button>
              </div>
            </div>

            <div className="card-body">
              {visibleList.length === 0 ? (
                <div className="empty-state">
                  {listTab === 'jar'
                    ? 'Noch keine Zettel im Glas.'
                    : 'Noch keine gezogene Idee abgehakt.'}
                </div>
              ) : (
                <div className="list-stack ideas-list-scroll">
                  {visibleList.map((idea) => {
                    const catMeta = IDEA_CATEGORY_META[idea.category];
                    const weatherMeta = IDEA_WEATHER_META[idea.weather];
                    return (
                      <div key={idea.id} className="list-row">
                        <div className="list-row-main">
                          <span
                            className={`ideas-cat-dot ideas-dot-${idea.category}`}
                            aria-hidden="true"
                          />
                          <div className="list-row-content">
                            <span className="list-row-title">{idea.title}</span>
                            <span className="list-row-meta mono">
                              {catMeta.emoji} {catMeta.label} · {weatherMeta.emoji}{' '}
                              {weatherMeta.label}
                            </span>
                          </div>
                        </div>
                        <div className="list-row-end">
                          {idea.done && (
                            <button
                              type="button"
                              className="btn btn-sm"
                              title="Zurück ins Glas knüllen"
                              onClick={() => void handleReturnDoneIdea(idea)}
                            >
                              ↩ Ins Glas
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            aria-label={`${idea.title} löschen`}
                            onClick={() => void remove(idea.id)}
                          >
                            <Icon name="trash" size={15} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
