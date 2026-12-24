import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Disclosure } from '../../components/Disclosure';
import { EmptyState } from '../../components/EmptyState';
import { Icon } from '../../components/Icon';
import { PageCompanion } from '../../components/PageCompanion';
import { PersonBadge } from '../../components/PersonBadge';
import { PushableButton } from '../../components/PushableButton';
import { db } from '../../core/db';
import { createId } from '../../core/format';
import { homeKind, isMatch, likes, rateHomes, swipeDeck, voteId } from '../../core/homes';
import type { RatedHome } from '../../core/homes';
import { useHousehold } from '../../core/household';
import { showToast } from '../../core/toast';
import type { HomeChoice, HomeListing, ModulePageProps } from '../../core/types';
import { CriteriaForm } from './CriteriaForm';
import { HomeDetails } from './HomeDetails';
import { HomePhoto } from './HomePhoto';
import { euro, NO_QUIPS, sqm, SUPER_QUIPS, YES_QUIPS } from './homeText';
import { MatchOverlay } from './MatchOverlay';
import { SearchForm } from './SearchForm';
import { SwipeDeck } from './SwipeDeck';

const VIEWS = [['swipe', 'Wischen'], ['matches', 'Matches'], ['all', 'Alle']] as const;
type View = (typeof VIEWS)[number][0];
const QUIPS: Record<HomeChoice, readonly string[]> = { no: NO_QUIPS, yes: YES_QUIPS, super: SUPER_QUIPS };

const SEEN_KEY = 'haushaltsplaner.homes.seenMatches';

function readSeenMatches(): ReadonlySet<string> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]');
    return new Set(Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

function storeSeenMatches(ids: ReadonlySet<string>): void {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...ids]));
  } catch {
    // Ohne Speicher wird nach dem Neuladen noch einmal gefeiert
  }
}

export function HomesPage({ onNavigate }: ModulePageProps) {
  const { homes, homeVotes, homeCriteria, homeSearch, members, me, loading, today } = useHousehold();
  const [view, setView] = useState<View>('swipe');
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [seen, setSeen] = useState(readSeenMatches);
  const [history, setHistory] = useState<string[]>([]);
  const [quip, setQuip] = useState('');

  const rated = useMemo(() => rateHomes(homes, homeCriteria), [homes, homeCriteria]);
  const deck = useMemo(() => (me ? swipeDeck(rated, homeVotes, me.id) : []), [rated, homeVotes, me]);
  const byId = (id: string | null) => rated.find((entry) => entry.home.id === id) ?? null;
  const choiceOf = (homeId: string, memberId: string) =>
    homeVotes.find((vote) => vote.homeId === homeId && vote.memberId === memberId)?.choice;
  const matches = rated.filter(({ home }) => isMatch(home.id, homeVotes, members));
  const waiting = rated.filter(({ home }) => me && likes(choiceOf(home.id, me.id)) && !matches.some((m) => m.home.id === home.id));
  const details = byId(detailsId);
  // Auch wer zuerst gewischt hat, erfährt vom Match: beim nächsten Öffnen
  const match = members.length > 1 ? (matches.find((entry) => !seen.has(entry.home.id)) ?? null) : null;
  const year = Number(today.slice(0, 4));

  function markSeen() {
    const next = new Set([...seen, ...matches.map((entry) => entry.home.id)]);
    storeSeenMatches(next);
    setSeen(next);
  }

  async function castVote({ home }: RatedHome, choice: HomeChoice) {
    if (!me) return;
    const now = new Date().toISOString();
    const vote = { id: voteId(home.id, me.id), createdAt: now, updatedAt: now, homeId: home.id, memberId: me.id, choice };
    await db.put('homeVotes', vote);
    setHistory((prev) => [...prev, vote.id]);
    setQuip(QUIPS[choice][Math.floor(Math.random() * QUIPS[choice].length)]);
  }

  async function takeBack(id: string) {
    await db.delete('homeVotes', id);
    setHistory((prev) => prev.filter((entry) => entry !== id));
    setQuip('');
  }

  async function saveHome(home: HomeListing, patch: Partial<HomeListing>) {
    const current = (await db.get('homes', home.id)) ?? home;
    await db.put('homes', { ...current, ...patch, updatedAt: new Date().toISOString() });
  }

  async function addHome(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const url = String(data.get('url') ?? '').trim();
    if (!/^https?:\/\//i.test(url) || !URL.canParse(url)) return;
    const text = String(data.get('text') ?? '').trim();
    const now = new Date().toISOString();
    await db.put('homes', {
      id: `home-hand-${createId()}`, createdAt: now, updatedAt: now, url,
      source: new URL(url).hostname.replace(/^www\./, ''),
      title: String(data.get('title') ?? '').trim() || text.split('\n')[0]?.slice(0, 120) || 'Hof ohne Namen',
      description: text.slice(0, 12_000), images: [],
    });
    form.reset();
    showToast({ text: 'Neuer Hof im Stapel.' });
  }

  const row = ({ home, facts, score }: RatedHome) => (
    <li key={home.id}>
      <button type="button" className="home-row" onClick={() => setDetailsId(home.id)}>
        <span className="home-row-photo"><HomePhoto home={home} /></span>
        <span className="home-row-text">
          <strong>{homeKind(home)}{facts.town ? ` · ${facts.town}` : ''}</strong>
          <span className="mono home-row-numbers"><span>{facts.price ? euro(facts.price) : 'Preis fehlt'}</span>{facts.plot && <span>{sqm(facts.plot)}</span>}</span>
          {score.misses.length > 0 && <span className="home-row-miss">{score.misses[0]}</span>}
          <span className="home-row-votes">
            {members.map((member) => {
              const choice = choiceOf(home.id, member.id);
              // Erst nach dem eigenen Wisch wird verraten, was die anderen denken
              if (!choice || (member.id !== me?.id && !(me && choiceOf(home.id, me.id)))) return null;
              return (
                <span key={member.id} className={`home-vote is-${choice}`}>
                  <PersonBadge member={member} />
                  <Icon name={choice === 'no' ? 'close' : choice === 'super' ? 'star' : 'heart'} size={14} />
                  <span className="sr-only">{choice === 'no' ? 'nö' : choice === 'super' ? 'Traumhof' : 'will ich'}</span>
                </span>
              );
            })}
          </span>
        </span>
        {score.total !== null && <span className="mono home-row-score">{score.total} %</span>}
      </button>
    </li>
  );

  const counts: Record<View, number> = { swipe: deck.length, matches: matches.length, all: rated.length };

  return (
    <div className="stack-md homes">
      <header className="page-header">
        <div className="page-title-row">
          <h1>Hofsuche</h1>
          <PageCompanion slot="overviewHeader" moduleId="homes" />
        </div>
      </header>

      <div className="segmented" role="group" aria-label="Ansicht">
        {VIEWS.map(([id, label]) => (
          <button key={id} type="button" id={`homes-view-${id}`} aria-pressed={view === id} onClick={() => setView(id)}>
            {label} <span className="mono">{counts[id]}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card muted">Lade Höfe …</div>
      ) : view === 'swipe' ? (
        !me ? (
          <EmptyState>
            <h2>Wer wischt denn da?</h2>
            <PushableButton size="sm" onClick={() => onNavigate('overview')}>Person wählen</PushableButton>
          </EmptyState>
        ) : deck.length > 0 ? (
          <SwipeDeck
            deck={deck}
            year={year}
            othersFor={(homeId) => members.filter((m) => m.id !== me.id && choiceOf(homeId, m.id)).map((m) => m.name)}
            onVote={(home, choice) => void castVote(home, choice)}
            onDetails={(home) => setDetailsId(home.home.id)}
            onUndo={history.length ? () => void takeBack(history[history.length - 1]) : null}
          />
        ) : (
          <EmptyState>
            <h2>{rated.length ? 'Alle Höfe durchgewischt' : 'Noch keine Höfe da'}</h2>
            {history.length > 0 && (
              <button type="button" className="btn btn-sm" onClick={() => void takeBack(history[history.length - 1])}>
                <Icon name="undo" size={16} /> Letzten zurückholen
              </button>
            )}
          </EmptyState>
        )
      ) : view === 'matches' ? (
        <>
          {matches.length > 0 ? <ul className="home-list" aria-label="Matches">{matches.map(row)}</ul> : (
            <EmptyState><h2>Noch kein Match</h2></EmptyState>
          )}
          {waiting.length > 0 && (
            <section className="stack-sm" aria-label="Wartet auf die anderen">
              <h2 className="list-group-title">Du willst schon <span className="muted mono">{waiting.length}</span></h2>
              <ul className="home-list">{waiting.map(row)}</ul>
            </section>
          )}
        </>
      ) : rated.length > 0 ? (
        <ul className="home-list" aria-label="Alle Höfe">{rated.map(row)}</ul>
      ) : (
        <EmptyState><h2>Noch keine Höfe da</h2></EmptyState>
      )}

      <p className="home-quip" aria-live="polite">{view === 'swipe' ? quip : ''}</p>

      <SearchForm saved={homeSearch} criteria={homeCriteria} />

      <CriteriaForm key={homeCriteria.updatedAt} criteria={homeCriteria} />

      <Disclosure title="Hof selbst hinzufügen" tone={2}>
        <form className="form-grid" onSubmit={(event) => void addHome(event)}>
          <div className="field form-wide">
            <label htmlFor="home-new-url">Link zum Inserat</label>
            <input id="home-new-url" name="url" type="url" className="input" placeholder="https://…" required />
          </div>
          <div className="field form-wide">
            <label htmlFor="home-new-title">Titel</label>
            <input id="home-new-title" name="title" className="input" maxLength={200} />
          </div>
          <div className="field form-wide">
            <label htmlFor="home-new-text">Text aus dem Inserat</label>
            <textarea id="home-new-text" name="text" className="input" rows={5} />
          </div>
          <PushableButton type="submit" id="btn-home-add" size="sm">In den Stapel</PushableButton>
        </form>
      </Disclosure>

      {details && (
        <HomeDetails key={details.home.id} rated={details} year={year} onSave={(patch) => void saveHome(details.home, patch)} onClose={() => setDetailsId(null)} />
      )}
      {match && !details && (
        <MatchOverlay
          rated={match}
          members={members}
          onDetails={() => {
            markSeen();
            setDetailsId(match.home.id);
          }}
          onClose={markSeen}
        />
      )}
    </div>
  );
}
