import { useState } from 'react';
import { Icon } from '../../components/Icon';
import { PushableButton } from '../../components/PushableButton';
import { SceneCompanionSlot } from '../../components/SceneCompanionSlot';
import { useAccount } from '../../core/account';
import { createDemoBackup } from '../../core/backup';
import { db } from '../../core/db';
import {
  currentMonthIso,
  formatCurrency,
  formatMonthLabel,
  formatTodayLong,
  todayIso,
} from '../../core/format';
import { useCollection } from '../../core/useCollection';
import { formatTemperature, formatWeatherCondition, useWeather } from '../../core/weather';
import type { ModulePageProps } from '../../core/types';
import { computeMonthlyBudgetOverview } from '../budgets/budgetMath';
import { computeMentalLoadSummary } from '../mentalload/bubbleLayout';
import { WeatherIcon } from '../weather/WeatherIcon';

export function OverviewPage({ onNavigate }: ModulePageProps) {
  const weather = useWeather();
  const { activeAccount } = useAccount();
  const { items: transactions, loading: txLoading } = useCollection('transactions');
  const { items: budgets, loading: budgetsLoading } = useCollection('budgets');
  const { items: shoppingItems, loading: shopLoading } = useCollection('shoppingItems');
  const { items: tasks, loading: tasksLoading } = useCollection('tasks');
  const { items: members, loading: membersLoading } = useCollection('members');
  const { items: responsibilities, loading: respLoading } = useCollection('responsibilities');
  const { items: calendarEvents, loading: calLoading } = useCollection('calendarEvents');
  const [seeding, setSeeding] = useState(false);

  const month = currentMonthIso();
  const today = todayIso();
  const monthTx = transactions.filter((t) => t.date.startsWith(month));
  const income = monthTx.filter((t) => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const expenses = monthTx
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  const balance = income - expenses;
  const budgetSummary = computeMonthlyBudgetOverview(budgets, transactions, month);

  const openShopping = shoppingItems.filter((item) => !item.checked);
  const openTasks = tasks.filter((task) => !task.done);
  const myOpenTasksCount = activeAccount?.memberId
    ? openTasks.filter((task) => task.assigneeId === activeAccount.memberId).length
    : 0;
  const mentalSummary = computeMentalLoadSummary(members, responsibilities);
  const upcomingEvents = calendarEvents
    .filter((ev) => ev.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.start ?? '').localeCompare(b.start ?? ''));
  const todayEventsCount = upcomingEvents.filter((ev) => ev.date === today).length;
  const nextEvent = upcomingEvents[0] ?? null;

  const isLoading =
    txLoading ||
    budgetsLoading ||
    shopLoading ||
    tasksLoading ||
    membersLoading ||
    respLoading ||
    calLoading;
  const isCompletelyEmpty =
    !isLoading &&
    transactions.length === 0 &&
    budgets.length === 0 &&
    shoppingItems.length === 0 &&
    tasks.length === 0 &&
    responsibilities.length === 0 &&
    calendarEvents.length === 0;

  async function handleLoadDemo() {
    setSeeding(true);
    try {
      await db.importAll(createDemoBackup(), 'replace');
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="stack-md">
      <header className="page-header">
        <div className="page-title-row">
          <div>
            <div className="page-eyebrow">{formatTodayLong()}</div>
            <h1>{activeAccount ? `Hallo, ${activeAccount.name}` : 'Übersicht'}</h1>
          </div>
          <SceneCompanionSlot slot="overviewHeader" size="md" />
        </div>
        {isCompletelyEmpty && (
          <PushableButton
            id="btn-load-demo-overview"
            tone="warm"
            disabled={seeding}
            onClick={() => void handleLoadDemo()}
          >
            <Icon name="sparkles" size={16} />
            {seeding ? 'Lade Beispiele …' : 'Beispieldaten laden'}
          </PushableButton>
        )}
      </header>

      <section className="stat-grid" aria-label="Kennzahlen">
        <button
          type="button"
          className="card card-interactive stat-card tone-1"
          onClick={() => onNavigate('finance')}
          id="overview-card-finance"
        >
          <span className="stat-label">
            <span>Saldo · {formatMonthLabel(month)}</span>
            <span className="stat-icon-badge" aria-hidden="true">
              <Icon name="wallet" size={17} />
            </span>
          </span>
          <span
            className={`stat-value ${balance > 0 ? 'positive' : balance < 0 ? 'negative' : ''}`}
          >
            {formatCurrency(balance)}
          </span>
          <span className="stat-meta mono">
            +{formatCurrency(income)} · −{formatCurrency(expenses)}
            {budgetSummary.items.length > 0 && (
              <>
                {' · '}
                {budgetSummary.overCount > 0 ? (
                  <span className="badge badge-danger">{budgetSummary.overCount} über Limit</span>
                ) : (
                  `Budgets ${budgetSummary.overallPercent} %`
                )}
              </>
            )}
          </span>
        </button>

        <button
          type="button"
          className="card card-interactive stat-card tone-2"
          onClick={() => onNavigate('shopping')}
          id="overview-card-shopping"
        >
          <span className="stat-label">
            <span>Einkaufsliste</span>
            <span className="stat-icon-badge" aria-hidden="true">
              <Icon name="cart" size={17} />
            </span>
          </span>
          <span className="stat-value">{openShopping.length}</span>
          <span className="stat-meta">
            {openShopping.length === 1 ? 'offener Artikel' : 'offene Artikel'} (
            {shoppingItems.length} gesamt)
          </span>
        </button>

        <button
          type="button"
          className="card card-interactive stat-card tone-3"
          onClick={() => onNavigate('tasks')}
          id="overview-card-tasks"
        >
          <span className="stat-label">
            <span>Aufgaben</span>
            <span className="stat-icon-badge" aria-hidden="true">
              <Icon name="checkSquare" size={17} />
            </span>
          </span>
          <span className="stat-value">{openTasks.length}</span>
          <span className="stat-meta">
            {openTasks.length === 1 ? 'offene Aufgabe' : 'offene Aufgaben'}
            {myOpenTasksCount > 0 ? ` · ${myOpenTasksCount} für dich` : ` (${tasks.length} gesamt)`}
          </span>
        </button>

        <button
          type="button"
          className="card card-interactive stat-card tone-2"
          onClick={() => onNavigate('calendar')}
          id="overview-card-calendar"
        >
          <span className="stat-label">
            <span>Kalender</span>
            <span className="stat-icon-badge" aria-hidden="true">
              <Icon name="calendar" size={17} />
            </span>
          </span>
          <span className="stat-value">{todayEventsCount}</span>
          <span className="stat-meta">
            {nextEvent
              ? `${nextEvent.category === 'birthday' ? '🎂 ' : ''}${nextEvent.title}`
              : 'Keine anstehenden Termine'}
          </span>
        </button>

        <button
          type="button"
          className="card card-interactive stat-card tone-1"
          onClick={() => onNavigate('mentalload')}
          id="overview-card-mentalload"
        >
          <span className="stat-label">
            <span>Mental Load</span>
            <span className="stat-icon-badge" aria-hidden="true">
              <Icon name="bubbles" size={17} />
            </span>
          </span>
          <span className="stat-value">{mentalSummary.totalScore} Pkt</span>
          <span className="stat-meta mono">
            {mentalSummary.totalScore > 0
              ? mentalSummary.groups
                  .filter((g) => g.totalScore > 0)
                  .slice(0, 2)
                  .map((g) => `${g.name} ${g.percent}%`)
                  .join(' · ')
              : `${responsibilities.length} Bereiche`}
          </span>
        </button>

        <button
          type="button"
          className="card card-interactive stat-card tone-2"
          onClick={() => onNavigate('weather')}
          id="overview-card-weather"
        >
          <span className="stat-label">
            <span>Wetter · {weather.location.name}</span>
            {weather.snapshot ? (
              <WeatherIcon icon={weather.snapshot.current.icon} size={28} />
            ) : (
              <span className="stat-icon-badge" aria-hidden="true">
                <Icon name="cloudSun" size={17} />
              </span>
            )}
          </span>
          <span className="stat-value">
            {weather.snapshot
              ? `${formatTemperature(weather.snapshot.current.temperature, 1)}C`
              : weather.loading
                ? '…'
                : '–'}
          </span>
          <span className="stat-meta">
            {weather.snapshot ? (
              <>
                {formatWeatherCondition(
                  weather.snapshot.current.icon,
                  weather.snapshot.current.condition,
                )}
                {weather.snapshot.daily[0] && (
                  <span className="mono">
                    {' '}
                    · {formatTemperature(weather.snapshot.daily[0].tempMin)}/
                    {formatTemperature(weather.snapshot.daily[0].tempMax)}
                  </span>
                )}
                {weather.snapshot.alerts.length > 0 && (
                  <span className="badge badge-danger" style={{ marginLeft: 6 }}>
                    {weather.snapshot.alerts.length} Warnung
                  </span>
                )}
              </>
            ) : (
              'DWD-Daten laden'
            )}
          </span>
        </button>
      </section>

      <section className="module-grid" aria-label="Aktuelle Vorschau">
        <div className="card card-framed tone-2">
          <div className="card-titlebar">
            <div className="card-title-with-companion">
              <SceneCompanionSlot slot="shoppingPeek" size="sm" />
              <h2>Nächste Einkäufe</h2>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('shopping')}
            >
              Zur Liste
            </button>
          </div>
          <div className="card-body">
            {openShopping.length === 0 ? (
              <p className="muted">Keine offenen Artikel auf der Einkaufsliste.</p>
            ) : (
              <div className="list-stack">
                {openShopping.slice(0, 4).map((item) => (
                  <div key={item.id} className="row-between" style={{ fontSize: '0.9rem' }}>
                    <span>
                      <strong>{item.name}</strong>
                      {item.quantity ? <span className="muted"> · {item.quantity}</span> : null}
                    </span>
                    <span className="badge badge-tone-2">{item.category}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card card-framed tone-3">
          <div className="card-titlebar">
            <div className="card-title-with-companion">
              <SceneCompanionSlot slot="tasksPeek" size="sm" />
              <h2>Offene Aufgaben</h2>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('tasks')}
            >
              Zu Aufgaben
            </button>
          </div>
          <div className="card-body">
            {openTasks.length === 0 ? (
              <p className="muted">Alle Haushaltsaufgaben sind erledigt.</p>
            ) : (
              <div className="list-stack">
                {openTasks.slice(0, 4).map((task) => (
                  <div key={task.id} className="row-between" style={{ fontSize: '0.9rem' }}>
                    <span>{task.title}</span>
                    <span className="badge badge-tone-3">{task.area}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
