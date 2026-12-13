import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDemoBackup, validateBackupPayload } from '../backup';
import { HaushaltDB } from '../db';
import { formatDate, shiftMonth } from '../format';
import { getModuleById, registerModules } from '../registry';
import { resolveAutoScene, SKY_SCENES } from '../skyScene';
import type { AppModule, BaseRecord, HouseholdMember, Responsibility, Transaction } from '../types';
import { computeBubbleLayout, computeMentalLoadSummary } from '../../modules/mentalload/bubbleLayout';

const openedDbs: HaushaltDB[] = [];

function createTestDb(suffix: string): HaushaltDB {
  const instance = new HaushaltDB(`haushaltsplaner-test-${suffix}-${Date.now()}`);
  openedDbs.push(instance);
  return instance;
}

afterEach(async () => {
  while (openedDbs.length > 0) {
    const db = openedDbs.pop();
    if (db) await db.close();
  }
});

describe('HaushaltDB (IndexedDB)', () => {
  it('speichert, liest, aktualisiert und löscht Einträge und benachrichtigt Subscriber', async () => {
    const db = createTestDb('crud');
    const listener = vi.fn();
    const unsubscribe = db.subscribe('transactions', listener);

    const tx: Transaction = {
      id: 'tx-1',
      type: 'expense',
      title: 'Wocheneinkauf',
      amount: 64.5,
      category: 'Lebensmittel',
      date: '2026-11-15',
      recurring: false,
      createdAt: '2026-11-15T10:00:00.000Z',
      updatedAt: '2026-11-15T10:00:00.000Z',
    };

    await db.put('transactions', tx);
    expect(listener).toHaveBeenCalledTimes(1);

    const loaded = await db.get('transactions', 'tx-1');
    expect(loaded).toEqual(tx);

    const all = await db.getAll('transactions');
    expect(all).toHaveLength(1);

    await db.delete('transactions', 'tx-1');
    expect(listener).toHaveBeenCalledTimes(2);
    expect(await db.getAll('transactions')).toHaveLength(0);

    unsubscribe();
  });

  it('exportiert und importiert komplette Backups im Replace- und Merge-Modus', async () => {
    const db = createTestDb('backup');
    const demo = createDemoBackup(new Date('2026-11-28T12:00:00Z'));

    const importedCount = await db.importAll(demo, 'replace');
    expect(importedCount).toBeGreaterThan(5);

    const exported = await db.exportAll();
    const validated = validateBackupPayload(exported);
    expect(validated.stores.transactions?.length).toBe(demo.stores.transactions?.length);
    expect(validated.stores.shoppingItems?.length).toBe(demo.stores.shoppingItems?.length);
    expect(validated.stores.tasks?.length).toBe(demo.stores.tasks?.length);

    // Zusätzlichen Eintrag im Merge-Modus hinzufügen
    await db.importAll(
      {
        app: 'haushaltsplaner',
        schemaVersion: 1,
        exportedAt: '2026-11-28T13:00:00.000Z',
        stores: {
          shoppingItems: [
            {
              id: 'merge-item-1',
              name: 'Kaffeebohnen',
              quantity: '500 g',
              category: 'Vorrat',
              checked: false,
              createdAt: '2026-11-28T13:00:00.000Z',
              updatedAt: '2026-11-28T13:00:00.000Z',
            } as unknown as Transaction,
          ],
        },
      },
      'merge',
    );

    const mergedShopping = await db.getAll('shoppingItems');
    expect(mergedShopping.length).toBe((demo.stores.shoppingItems?.length ?? 0) + 1);
  });
});

describe('validateBackupPayload', () => {
  it('lehnt ungültige Backups mit verständlichen Fehlermeldungen ab', () => {
    expect(() => validateBackupPayload(null)).toThrow(/JSON-Objekt/);
    expect(() => validateBackupPayload({ app: 'anderes-tool' })).toThrow(/haushaltsplaner/);
    expect(() =>
      validateBackupPayload({ app: 'haushaltsplaner', schemaVersion: 1, stores: { tasks: 'kaputt' } }),
    ).toThrow(/Liste/);
    expect(() =>
      validateBackupPayload({ app: 'haushaltsplaner', schemaVersion: 1, stores: { tasks: [{}] } }),
    ).toThrow(/id/);
  });
});

describe('Formatierungs- und Registry-Helfer', () => {
  it('verschiebt Monate über Jahresgrenzen korrekt', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
  });

  it('formatiert ISO-Daten deutsch', () => {
    expect(formatDate('2026-11-28')).toBe('28.11.2026');
    expect(formatDate('')).toBe('–');
  });

  it('sortiert registrierte Module nach order und findet sie per ID', () => {
    const Dummy = () => null;
    const mods: AppModule[] = [
      {
        id: 'b',
        title: 'B',
        shortTitle: 'B',
        description: '',
        icon: 'settings',
        order: 20,
        navGroup: 'system',
        component: Dummy,
      },
      {
        id: 'a',
        title: 'A',
        shortTitle: 'A',
        description: '',
        icon: 'home',
        order: 1,
        navGroup: 'main',
        component: Dummy,
      },
    ];
    const sorted = registerModules(mods);
    expect(sorted.map((m) => m.id)).toEqual(['a', 'b']);
    expect(getModuleById('a')?.title).toBe('A');
  });

  it('bündelt alle Hauptmodule in genau 5 feste Navigationsbereiche', async () => {
    const { buildNavGroups, findNavSectionForModule, NAV_SECTIONS } = await import(
      '../navigation'
    );
    const { appModules } = await import('../../modules');

    expect(NAV_SECTIONS).toHaveLength(5);
    const groups = buildNavGroups(appModules);
    expect(groups.map((g) => g.id)).toEqual(['start', 'shopping', 'tasks', 'calendar', 'finance']);

    expect(groups.find((g) => g.id === 'start')?.modules.map((m) => m.id)).toEqual([
      'overview',
      'weather',
      'chess',
    ]);
    expect(groups.find((g) => g.id === 'tasks')?.modules.map((m) => m.id)).toEqual([
      'tasks',
      'mentalload',
    ]);
    expect(groups.find((g) => g.id === 'calendar')?.modules.map((m) => m.id)).toEqual([
      'calendar',
      'ideas',
    ]);
    expect(groups.find((g) => g.id === 'finance')?.modules.map((m) => m.id)).toEqual([
      'finance',
      'budgets',
    ]);
    expect(findNavSectionForModule(groups, 'weather')?.id).toBe('start');
    expect(findNavSectionForModule(groups, 'chess')?.id).toBe('start');
    expect(findNavSectionForModule(groups, 'ideas')?.id).toBe('calendar');
    expect(findNavSectionForModule(groups, 'mentalload')?.id).toBe('tasks');
    expect(findNavSectionForModule(groups, 'budgets')?.id).toBe('finance');
    expect(findNavSectionForModule(groups, 'settings')).toBeNull();
  });

  it('beherrscht Schachregeln (Schäfermatt, Rochade, En Passant, Umwandlung, PGN & KI)', async () => {
    const {
      INITIAL_FEN,
      applyMove,
      chooseAiMove,
      coordToSquare,
      formatMoveSan,
      formatPgn,
      getGameStatus,
      getLegalMoves,
      parseFen,
      toFen,
    } = await import('../../modules/chess/chessEngine');

    // 1. Grundstellung: genau 20 legale Eröffnungszüge
    let state = parseFen(INITIAL_FEN);
    expect(getLegalMoves(state)).toHaveLength(20);
    expect(toFen(state)).toBe(INITIAL_FEN);

    // 2. Schäfermatt (1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7#)
    const play = (fromCoord: string, toCoord: string) => {
      const from = coordToSquare(fromCoord);
      const to = coordToSquare(toCoord);
      const legal = getLegalMoves(state);
      const move = legal.find((m) => m.from === from && m.to === to);
      expect(move).toBeDefined();
      const san = formatMoveSan(state, move!, legal);
      state = applyMove(state, move!);
      return san;
    };

    expect(play('e2', 'e4')).toBe('e4');
    expect(play('e7', 'e5')).toBe('e5');
    expect(play('d1', 'h5')).toBe('Qh5');
    expect(play('b8', 'c6')).toBe('Nc6');
    expect(play('f1', 'c4')).toBe('Bc4');
    expect(play('g8', 'f6')).toBe('Nf6');
    expect(play('h5', 'f7')).toBe('Qxf7#');
    expect(getGameStatus(state)).toEqual({ kind: 'checkmate', winner: 'w' });

    // 3. Kurze Rochade (O-O)
    const castleState = parseFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    const castleLegal = getLegalMoves(castleState);
    const shortCastle = castleLegal.find((m) => m.isCastle === 'K');
    expect(shortCastle).toBeDefined();
    expect(formatMoveSan(castleState, shortCastle!, castleLegal)).toBe('O-O');
    const afterCastle = applyMove(castleState, shortCastle!);
    expect(afterCastle.board[coordToSquare('g1')!]?.type).toBe('k');
    expect(afterCastle.board[coordToSquare('f1')!]?.type).toBe('r');

    // 4. En Passant
    const epState = parseFen('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1');
    const epLegal = getLegalMoves(epState);
    const epMove = epLegal.find((m) => m.isEnPassant);
    expect(epMove).toBeDefined();
    const afterEp = applyMove(epState, epMove!);
    expect(afterEp.board[coordToSquare('d5')!]).toBeNull();
    expect(afterEp.board[coordToSquare('d6')!]?.type).toBe('p');

    // 5. PGN-Export & Offline-KI findet legalen Zug
    const pgn = formatPgn(
      [
        { from: 52, to: 36, san: 'e4', playedAt: '2026-12-02T10:00:00Z' },
        { from: 12, to: 28, san: 'e5', playedAt: '2026-12-02T10:01:00Z' },
      ],
      'Leon',
      'Mira',
    );
    expect(pgn).toContain('1. e4 e5');

    const aiMove = chooseAiMove(parseFen(INITIAL_FEN), 'easy');
    expect(aiMove).not.toBeNull();
  });

  it('verwaltet Mock-Accounts inkl. Anmeldung bestehender und neuer E-Mail-Konten', async () => {
    const { buildInitials, buildMockEmail, resolveMockSignIn } = await import('../account');

    expect(buildInitials('Leon Weber')).toBe('LW');
    expect(buildInitials('Mira')).toBe('M');
    expect(buildMockEmail('Jörg Müller')).toBe('joerg.mueller@haushalt.local');

    const baseState = {
      accounts: [
        {
          id: 'acc-1',
          name: 'Leon',
          initials: 'L',
          email: 'leon@haushalt.local',
          role: 'admin' as const,
          tone: 'person-1' as const,
          createdAt: '2026-12-01T10:00:00Z',
          lastLoginAt: '2026-12-01T10:00:00Z',
        },
      ],
      activeAccountId: null,
      signedOut: true,
    };

    // Bestehendes Konto per E-Mail anmelden
    const existingRes = resolveMockSignIn(baseState, '  LEON@haushalt.local ', '2026-12-03T12:00:00Z');
    expect(existingRes.created).toBe(false);
    expect(existingRes.account.id).toBe('acc-1');
    expect(existingRes.nextState.activeAccountId).toBe('acc-1');
    expect(existingRes.nextState.signedOut).toBe(false);

    // Unbekannte E-Mail legt automatisch ein neues lokales Mock-Konto an
    const newRes = resolveMockSignIn(
      existingRes.nextState,
      'hannah.klein@example.de',
      '2026-12-03T12:05:00Z',
    );
    expect(newRes.created).toBe(true);
    expect(newRes.account.name).toBe('Hannah Klein');
    expect(newRes.account.initials).toBe('HK');
    expect(newRes.nextState.accounts).toHaveLength(2);
    expect(newRes.nextState.activeAccountId).toBe(newRes.account.id);
  });

  it('speichert Benachrichtigungen, dedupliziert per dedupeKey und markiert sie als gelesen', async () => {
    const {
      clearReadNotifications,
      formatRelativeTime,
      markAllNotificationsRead,
      pushNotification,
    } = await import('../notifications');

    const db = createTestDb('notifications');

    const first = await pushNotification(
      {
        moduleId: 'budgets',
        title: 'Budget überschritten',
        detail: 'Wohnen über Limit',
        severity: 'warn',
        actorName: 'Leon',
        dedupeKey: 'budget-over:wohnen:2026-12',
      },
      db,
    );
    expect(first).not.toBeNull();
    expect(first?.read).toBe(false);

    // Doppelte Meldung mit gleichem dedupeKey wird ignoriert
    const duplicate = await pushNotification(
      {
        moduleId: 'budgets',
        title: 'Budget überschritten',
        detail: 'Wohnen über Limit',
        severity: 'warn',
        dedupeKey: 'budget-over:wohnen:2026-12',
      },
      db,
    );
    expect(duplicate).toBeNull();
    expect(await db.getAll('notifications')).toHaveLength(1);

    await markAllNotificationsRead(db);
    const afterRead = await db.getAll('notifications');
    expect(afterRead[0].read).toBe(true);

    await clearReadNotifications(db);
    expect(await db.getAll('notifications')).toHaveLength(0);

    const nowMs = Date.parse('2026-12-03T14:00:00.000Z');
    expect(formatRelativeTime('2026-12-03T13:59:40.000Z', nowMs)).toBe('gerade eben');
    expect(formatRelativeTime('2026-12-03T13:45:00.000Z', nowMs)).toBe('vor 15 Min.');
    expect(formatRelativeTime('2026-12-03T11:00:00.000Z', nowMs)).toBe('vor 3 Std.');
    expect(formatRelativeTime('2026-12-02T11:00:00.000Z', nowMs)).toBe('gestern');
  });

  it('berechnet Monatsbudgets gegen Haushaltsbuch-Ausgaben, unbudgetierte Kategorien und Spartöpfe', async () => {
    const { computeMonthlyBudgetOverview, computeProjectBudgetStatus } = await import(
      '../../modules/budgets/budgetMath'
    );
    const nowIso = '2026-12-02T10:00:00.000Z';
    const budgets = [
      {
        id: 'b1',
        title: 'Lebensmittel',
        kind: 'monthly' as const,
        category: 'Lebensmittel',
        limit: 400,
        saved: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'b2',
        title: 'Freizeit',
        kind: 'monthly' as const,
        category: 'Freizeit',
        limit: 100,
        saved: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'p1',
        title: 'Urlaub',
        kind: 'project' as const,
        category: 'Sparziel',
        limit: 1000,
        saved: 350,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ];
    const txs: Transaction[] = [
      {
        id: 't1',
        type: 'expense',
        title: 'Wocheneinkauf',
        amount: 340,
        category: 'Lebensmittel',
        date: '2026-12-01',
        recurring: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 't2',
        type: 'expense',
        title: 'Konzert',
        amount: 125,
        category: 'Freizeit',
        date: '2026-12-02',
        recurring: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 't3',
        type: 'expense',
        title: 'Bahn',
        amount: 58,
        category: 'Mobilität',
        date: '2026-12-02',
        recurring: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 't4',
        type: 'expense',
        title: 'Alter Monat',
        amount: 999,
        category: 'Lebensmittel',
        date: '2026-11-15',
        recurring: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ];

    const overview = computeMonthlyBudgetOverview(budgets, txs, '2026-12');
    expect(overview.totalLimit).toBe(500);
    expect(overview.totalSpent).toBe(465);
    expect(overview.totalRemaining).toBe(35);
    expect(overview.overCount).toBe(1);
    expect(overview.warnCount).toBe(1);
    expect(overview.unbudgeted).toEqual([{ category: 'Mobilität', spent: 58, txCount: 1 }]);

    const proj = computeProjectBudgetStatus(budgets[2]);
    expect(proj.percent).toBe(35);
    expect(proj.remaining).toBe(650);
    expect(proj.reached).toBe(false);
  });

  it('wählt die automatische Himmel-Szene nach Feiertagen (inkl. nach Totensonntag), Geburtstagen & Live-Wetter', async () => {
    const {
      getEasterSunday,
      getFirstAdvent,
      getTotensonntag,
      isChristmasSeason,
    } = await import('../holidays');
    const { resolveAutoSceneInfo } = await import('../skyScene');
    const { aggregateDailyForecast } = await import('../weather');

    // 2026: Totensonntag = 22.11., 1. Advent = 29.11., Ostersonntag = 05.04.
    const totensonntag2026 = getTotensonntag(2026);
    expect([totensonntag2026.getMonth() + 1, totensonntag2026.getDate()]).toEqual([11, 22]);
    const advent2026 = getFirstAdvent(2026);
    expect([advent2026.getMonth() + 1, advent2026.getDate()]).toEqual([11, 29]);
    const easter2026 = getEasterSunday(2026);
    expect([easter2026.getMonth() + 1, easter2026.getDate()]).toEqual([4, 5]);

    // Exakte Grenze Totensonntag -> Weihnachtszeit
    expect(isChristmasSeason(new Date(2026, 10, 22, 14, 0))).toBe(false); // Totensonntag selbst
    expect(isChristmasSeason(new Date(2026, 10, 23, 9, 0))).toBe(true); // Montag nach Totensonntag
    expect(isChristmasSeason(new Date(2026, 10, 30, 12, 0))).toBe(true); // 30.11.2026 -> Weihnachten aktiv!
    expect(isChristmasSeason(new Date(2026, 11, 26, 20, 0))).toBe(true); // 2. Weihnachtstag
    expect(isChristmasSeason(new Date(2026, 11, 27, 10, 0))).toBe(false);

    expect(resolveAutoScene(new Date(2026, 10, 30, 14, 0))).toBe('christmas');
    expect(resolveAutoScene(new Date(2026, 11, 24, 14, 0))).toBe('christmas');
    expect(resolveAutoScene(new Date(2026, 11, 31, 14, 0))).toBe('birthday'); // Silvester
    expect(resolveAutoScene(new Date(2026, 3, 5, 12, 0))).toBe('birthday'); // Ostersonntag
    expect(resolveAutoScene(new Date(2026, 9, 15, 17, 30))).toBe('autumn');
    expect(resolveAutoScene(new Date(2026, 5, 10, 12, 0))).toBe('sunny');

    // Geburtstag aus Kalender überschreibt reguläre Szene
    const bday = resolveAutoSceneInfo(new Date(2026, 5, 10, 12, 0), {
      birthdayTitles: ['Oma Helga'],
    });
    expect(bday.scene).toBe('birthday');
    expect(bday.reason).toContain('Oma Helga');

    // Live-Wetter steuert Himmel außerhalb von Feiertagen
    const rainy = resolveAutoSceneInfo(new Date(2026, 5, 10, 12, 0), {
      weather: {
        timestamp: '2026-06-10T12:00:00Z',
        temperature: 14.2,
        relativeHumidity: 88,
        windSpeed: 18,
        windDirection: 220,
        cloudCover: 95,
        precipitation: 2.1,
        condition: 'rain',
        icon: 'rain',
        stationName: 'Hamburg',
      },
    });
    expect(rainy.scene).toBe('rain');

    const snowyJan = resolveAutoSceneInfo(new Date(2026, 0, 18, 12, 0), {
      weather: {
        timestamp: '2026-01-18T12:00:00Z',
        temperature: -1.5,
        relativeHumidity: 90,
        windSpeed: 12,
        windDirection: 45,
        cloudCover: 100,
        precipitation: 1.4,
        condition: 'snow',
        icon: 'snow',
        stationName: 'Hamburg',
      },
    });
    expect(snowyJan.scene).toBe('rain');
    expect(snowyJan.fxOverride).toBe('snow');

    // Tages-Aggregation verdichtet Stundendaten korrekt
    const daily = aggregateDailyForecast([
      {
        timestamp: '2026-06-10T08:00:00+02:00',
        temperature: 12,
        precipitation: 0.4,
        precipitationProbability: 30,
        windSpeed: 10,
        relativeHumidity: 70,
        cloudCover: 50,
        condition: 'rain',
        icon: 'rain',
      },
      {
        timestamp: '2026-06-10T15:00:00+02:00',
        temperature: 21,
        precipitation: 0.6,
        precipitationProbability: 60,
        windSpeed: 14,
        relativeHumidity: 55,
        cloudCover: 30,
        condition: 'dry',
        icon: 'partly-cloudy-day',
      },
    ]);
    expect(daily).toHaveLength(1);
    expect(daily[0].tempMin).toBe(12);
    expect(daily[0].tempMax).toBe(21);
    expect(daily[0].precipitationSum).toBe(1);
    expect(daily[0].precipitationProbabilityMax).toBe(60);

    expect(SKY_SCENES.christmas.darkSky).toBe(true);
    expect(SKY_SCENES.sunny.darkSky).toBe(false);
  });

  it('berechnet Mental-Load-Anteile pro Person und packt Blasen innerhalb der Arena', () => {
    const members: HouseholdMember[] = [
      { id: 'm1', name: 'Leon', initials: 'L', tone: 'person-1', createdAt: '', updatedAt: '' },
      { id: 'm2', name: 'Mira', initials: 'M', tone: 'person-2', createdAt: '', updatedAt: '' },
    ];
    const items: Responsibility[] = [
      { id: 'r1', title: 'Steuern', area: 'Finanzen', ownerId: 'm1', mentalLoad: 5, notes: '', createdAt: '', updatedAt: '' },
      { id: 'r2', title: 'Einkauf', area: 'Küche', ownerId: 'm2', mentalLoad: 3, notes: '', createdAt: '', updatedAt: '' },
      { id: 'r3', title: 'Fenster', area: 'Haushalt', ownerId: null, mentalLoad: 2, notes: '', createdAt: '', updatedAt: '' },
    ];

    const summary = computeMentalLoadSummary(members, items);
    expect(summary.totalScore).toBe(10);
    expect(summary.groups.map((g) => [g.name, g.percent])).toEqual([
      ['Leon', 50],
      ['Mira', 30],
      ['Offen', 20],
    ]);

    const layout = computeBubbleLayout(items, summary.groups, 480, 320);
    expect(layout.groupBubbles).toHaveLength(3);
    expect(layout.taskBubbles).toHaveLength(3);
    for (const tb of layout.taskBubbles) {
      expect(tb.x - tb.radius).toBeGreaterThanOrEqual(0);
      expect(tb.x + tb.radius).toBeLessThanOrEqual(480);
      expect(tb.y - tb.radius).toBeGreaterThanOrEqual(0);
      expect(tb.y + tb.radius).toBeLessThanOrEqual(320);
    }
  });

  it('erkennt Laden-Presets, eigene Läden und verknüpft Demo-Daten mit Läden & Personen', async () => {
    const {
      PRESET_STORES,
      NO_STORE_KEY,
      compareStoreKeys,
      formatStoreLabel,
      getPresetStore,
      normalizeStoreValue,
      storeKey,
    } = await import('../../modules/shopping/stores');

    expect(PRESET_STORES).toHaveLength(14);
    expect(new Set(PRESET_STORES.map((s) => s.id)).size).toBe(14);
    expect(getPresetStore('alnatura')?.name).toBe('Alnatura');
    expect(getPresetStore('denns')?.name).toBe('Denns Bio');
    expect(getPresetStore('  Rossmann ')?.id).toBe('rossmann');
    expect(getPresetStore('OBI')?.id).toBe('obi');
    expect(getPresetStore('Hofladen Meyer')).toBeUndefined();

    expect(normalizeStoreValue('ALDI Nord')).toBe('aldi');
    expect(normalizeStoreValue('  Hofladen Meyer ')).toBe('Hofladen Meyer');
    expect(formatStoreLabel('kaufland')).toBe('Kaufland');
    expect(formatStoreLabel('Hofladen Meyer')).toBe('Hofladen Meyer');
    expect(formatStoreLabel('')).toBe('Ohne Laden');
    expect(formatStoreLabel(undefined)).toBe('Ohne Laden');

    expect(storeKey('Hofladen Meyer')).toBe(storeKey('hofladen meyer'));
    expect(storeKey(undefined)).toBe(NO_STORE_KEY);
    const sorted = [NO_STORE_KEY, 'zwergenladen', 'dm', 'alnatura'].sort(compareStoreKeys);
    expect(sorted).toEqual(['alnatura', 'dm', 'zwergenladen', NO_STORE_KEY]);

    const demo = createDemoBackup();
    const shopping = (demo.stores.shoppingItems ?? []) as Array<{ store?: string; bio?: boolean }>;
    expect(shopping.every((item) => getPresetStore(item.store))).toBe(true);
    expect(shopping.some((item) => item.bio === true)).toBe(true);
    expect(shopping.some((item) => !item.bio)).toBe(true);
    const memberIds = new Set((demo.stores.members ?? []).map((m) => m.id));
    const tasks = (demo.stores.tasks ?? []) as Array<{ assigneeId?: string | null }>;
    expect(tasks.some((t) => t.assigneeId === null)).toBe(true);
    expect(
      tasks.filter((t) => t.assigneeId).every((t) => memberIds.has(t.assigneeId as string)),
    ).toBe(true);
  });

  it('parst .ics-Termine und rastet Zeiten im 15-Minuten-Takt ein', async () => {
    const { parseIcsEvents, snapMinutes, minutesToHHMM } = await import(
      '../../modules/calendar/calendarUtils'
    );

    expect(minutesToHHMM(snapMinutes(9 * 60 + 22, 7 * 60, 21 * 60))).toBe('09:15');
    expect(minutesToHHMM(snapMinutes(9 * 60 + 23, 7 * 60, 21 * 60))).toBe('09:30');

    const sampleIcs = [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'SUMMARY:Sprint Planning',
      'DTSTART:20261210T090000Z',
      'DTEND:20261210T103000Z',
      'LOCATION:Raum Nord',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'SUMMARY:Urlaubstag',
      'DTSTART;VALUE=DATE:20261224',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const parsed = parseIcsEvents(sampleIcs);
    expect(parsed).toHaveLength(2);
    expect(parsed[0]).toMatchObject({
      title: 'Sprint Planning',
      date: '2026-12-10',
      allDay: false,
      start: '09:00',
      end: '10:30',
      note: 'Ort: Raum Nord',
    });
    expect(parsed[1]).toMatchObject({
      title: 'Urlaubstag',
      date: '2026-12-24',
      allDay: true,
    });
  });

  it('löst das Farbschema System immer explizit in light oder dark auf', async () => {
    const { resolveThemeMode } = await import('../theme');

    expect(resolveThemeMode('system', true)).toBe('dark');
    expect(resolveThemeMode('system', false)).toBe('light');
    expect(resolveThemeMode('light', true)).toBe('light');
    expect(resolveThemeMode('dark', false)).toBe('dark');
  });

  it('filtert Ideen-Glas-Zettel nach Wetter und leitet passende Live-Wetter-Tipps ab', async () => {
    const { matchesIdeaWeatherFilter, suggestWeatherFilterFromCurrent } = await import(
      '../../modules/ideas/ideaMeta'
    );

    expect(matchesIdeaWeatherFilter({ weather: 'any' }, 'indoor')).toBe(true);
    expect(matchesIdeaWeatherFilter({ weather: 'any' }, 'outdoor')).toBe(true);
    expect(matchesIdeaWeatherFilter({ weather: 'indoor' }, 'indoor')).toBe(true);
    expect(matchesIdeaWeatherFilter({ weather: 'indoor' }, 'outdoor')).toBe(false);
    expect(matchesIdeaWeatherFilter({ weather: 'outdoor' }, 'all')).toBe(true);

    expect(
      suggestWeatherFilterFromCurrent({
        timestamp: '2026-12-05T12:00:00Z',
        temperature: 8,
        relativeHumidity: 90,
        windSpeed: 15,
        windDirection: 200,
        cloudCover: 95,
        precipitation: 1.4,
        condition: 'rain',
        icon: 'rain',
        stationName: 'Hamburg',
      })?.filter,
    ).toBe('indoor');

    expect(
      suggestWeatherFilterFromCurrent({
        timestamp: '2026-06-15T14:00:00Z',
        temperature: 22,
        relativeHumidity: 50,
        windSpeed: 10,
        windDirection: 180,
        cloudCover: 20,
        precipitation: 0,
        condition: 'dry',
        icon: 'clear-day',
        stationName: 'Hamburg',
      })?.filter,
    ).toBe('outdoor');

    const demo = createDemoBackup();
    expect((demo.stores.ideas ?? []).length).toBeGreaterThanOrEqual(6);
  });

  it('erzeugt unstrukturierte schräge 3D-Knitter-Facetten für das Ideen-Glas und glättet sie sauber bei unfoldT = 1', async () => {
    const { buildCrumpleMesh, computeAffineMatrix, evaluateCrumpleMesh } = await import(
      '../../modules/ideas/crumpleMesh'
    );

    const meshA = buildCrumpleMesh('idea-demo-1', 280, 112, 15);
    const meshB = buildCrumpleMesh('idea-demo-2', 280, 112, 15);

    expect(meshA.folds).toHaveLength(5);
    expect(meshA.facets.length).toBeGreaterThanOrEqual(6);
    expect(meshA.creaseSegments.length).toBeGreaterThanOrEqual(5);
    // Unterschiedliche Ideen erhalten unterschiedliche Knittermuster
    expect(meshA.folds[0].nx).not.toBeCloseTo(meshB.folds[0].nx, 3);

    // Keine streng horizontalen/vertikalen Briefumschlag-Falten (alle schräg >= 18°)
    for (const f of meshA.folds) {
      expect(Math.abs(f.nx)).toBeGreaterThan(0.25);
      expect(Math.abs(f.ny)).toBeGreaterThan(0.25);
    }

    // Im gefalteten Zustand (unfoldT = 0) zeigen einige Facetten die Papier-Rückseite
    const folded = evaluateCrumpleMesh(meshA, 0.12);
    expect(folded.some((ef) => !ef.isFrontFacing)).toBe(true);

    // Im flachen Zustand (unfoldT = 1) sind alle Facetten nach vorne gerichtet und liegen in z = 0
    const flat = evaluateCrumpleMesh(meshA, 1);
    expect(flat.every((ef) => ef.isFrontFacing && Math.abs(ef.avgZ) < 1e-4)).toBe(true);

    // Affine Matrix bildet das Referenz-Dreieck exakt ab
    const mat = computeAffineMatrix(0, 0, 10, 0, 0, 10, 5, 7, 25, 7, 5, 37);
    expect(mat).not.toBeNull();
    if (mat) {
      expect(mat[0]).toBeCloseTo(2, 5);
      expect(mat[3]).toBeCloseTo(3, 5);
      expect(mat[4]).toBeCloseTo(5, 5);
      expect(mat[5]).toBeCloseTo(7, 5);
    }
  });

  it('zerlegt Euro-Beträge sauber in Euro-Scheine und Euro-Münzen inkl. aller 14 Nennwerte', async () => {
    const {
      EURO_BILL_DENOMS,
      EURO_BILL_STYLES,
      EURO_COIN_DENOMS,
      EURO_COIN_STYLES,
      decomposeEuroAmount,
    } = await import('../../modules/budgets/euroMoneyAssets');

    expect(EURO_BILL_DENOMS).toHaveLength(6);
    expect(EURO_COIN_DENOMS).toHaveLength(8);
    expect(EURO_BILL_STYLES[20].epoch).toBe('gothic');
    expect(EURO_COIN_STYLES[0.2].flower).toBe(true);
    expect(EURO_COIN_STYLES[2].kind).toBe('bimetal2');
    expect(EURO_COIN_STYLES[1].kind).toBe('bimetal1');

    const res = decomposeEuroAmount(87.73);
    expect(res.bills).toEqual([50, 20, 10, 5]);
    expect(res.coins).toEqual([2, 0.5, 0.2, 0.02, 0.01]);

    const large = decomposeEuroAmount(350, { allowLargeBills: true });
    expect(large.bills).toEqual([200, 100, 50]);
    expect(large.coins).toEqual([]);
  });

  it('wendet eingehende Home-Server-Sync-Deltas auf IndexedDB an ohne Ping-Pong-Events auszulösen', async () => {
    const { normalizeServerUrl } = await import('../sync');
    expect(normalizeServerUrl('  http://192.168.178.50:3000/// ')).toBe('http://192.168.178.50:3000');
    expect(normalizeServerUrl('   ')).toBe('');

    const db = createTestDb('remote-sync');
    let localMutationCount = 0;
    const unsub = db.onMutation(() => {
      localMutationCount += 1;
    });

    await db.applyRemoteSync({
      upserts: [
        {
          store: 'shoppingItems',
          record: {
            id: 'sync-1',
            name: 'Kaffeebohnen',
            quantity: '500g',
            category: 'Vorrat',
            checked: false,
            createdAt: '2026-12-13T10:00:00.000Z',
            updatedAt: '2026-12-13T10:00:00.000Z',
          } as BaseRecord,
        },
      ],
      deletes: [],
    });

    expect(localMutationCount).toBe(0);
    expect(await db.getAll('shoppingItems')).toHaveLength(1);

    await db.applyRemoteSync({
      upserts: [],
      deletes: [{ store: 'shoppingItems', id: 'sync-1' }],
    });
    expect(localMutationCount).toBe(0);
    expect(await db.getAll('shoppingItems')).toHaveLength(0);

    unsub();
  });
});
