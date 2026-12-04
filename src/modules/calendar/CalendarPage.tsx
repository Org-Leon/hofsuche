import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent, PointerEvent as ReactPointerEvent } from 'react';
import { Icon } from '../../components/Icon';
import { PushableButton } from '../../components/PushableButton';
import { SceneCompanionSlot } from '../../components/SceneCompanionSlot';
import { createId, formatDate, todayIso } from '../../core/format';
import { pushNotification } from '../../core/notifications';
import { GIFT_STATUSES } from '../../core/types';
import type { CalendarEvent, GiftIdea } from '../../core/types';
import { useCollection } from '../../core/useCollection';
import {
  addDays,
  buildCalendarLayers,
  eventDurationMinutes,
  eventLayerId,
  formatDateDE,
  hhmmToMinutes,
  minutesToHHMM,
  MONTHS_DE,
  parseIcsEvents,
  parseIsoDate,
  snapMinutes,
  startOfWeekMonday,
  TIMELINE_END_HOUR,
  TIMELINE_START_HOUR,
  toIsoDate,
  WEEKDAYS_SHORT,
} from './calendarUtils';
import type { CalendarLayerSpec } from './calendarUtils';

type CalendarView = 'day' | 'week' | 'month' | 'year';

interface DragMoveState {
  ev: CalendarEvent;
  sourceEl: HTMLElement;
  pointerId: number;
  startX: number;
  startY: number;
  offsetX: number;
  offsetY: number;
  active: boolean;
  durMin: number;
  ghost: HTMLElement | null;
  dropTarget:
    | { type: 'month'; date: string }
    | { type: 'allday'; date: string }
    | { type: 'timeline'; date: string; start: string; end: string }
    | null;
}

interface ResizeState {
  ev: CalendarEvent;
  blockEl: HTMLElement;
  edge: 'top' | 'bottom';
  pointerId: number;
  startY: number;
  hourPx: number;
  origStartMin: number;
  origEndMin: number;
  curStartMin: number;
  curEndMin: number;
  moved: boolean;
}

interface CreateDraft {
  open: boolean;
  title: string;
  layerId: string;
  date: string;
  allDay: boolean;
  start: string;
  end: string;
  note: string;
  firstGift: string;
}

const WEEK_HOURS = [8, 10, 12, 14, 16, 18, 20] as const;
const DAY_HOURS = Array.from(
  { length: TIMELINE_END_HOUR - TIMELINE_START_HOUR },
  (_, i) => i + TIMELINE_START_HOUR,
);

function parseLayerSelection(
  layerId: string,
  layers: readonly CalendarLayerSpec[],
): { category: CalendarEvent['category']; memberId: string | null } {
  const found = layers.find((l) => l.id === layerId);
  if (found) {
    return { category: found.category, memberId: found.memberId };
  }
  return { category: 'shared', memberId: null };
}

export function CalendarPage() {
  const {
    items: events,
    loading,
    add: addEvent,
    update: updateEvent,
    remove: removeEvent,
  } = useCollection('calendarEvents');
  const { items: members } = useCollection('members');

  const today = useMemo(() => todayIso(), []);
  const layers = useMemo(() => buildCalendarLayers(members), [members]);
  const layerMap = useMemo(() => new Map(layers.map((l) => [l.id, l])), [layers]);

  const [view, setView] = useState<CalendarView>('month');
  const [cursorIso, setCursorIso] = useState<string>(today);
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [hiddenLayers, setHiddenLayers] = useState<ReadonlySet<string>>(() => new Set());
  const [workBusyOnly, setWorkBusyOnly] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [newGiftTitle, setNewGiftTitle] = useState('');
  const [createDraft, setCreateDraft] = useState<CreateDraft>({
    open: false,
    title: '',
    layerId: 'shared',
    date: today,
    allDay: false,
    start: '10:00',
    end: '11:00',
    note: '',
    firstGift: '',
  });

  const rootRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const dragRef = useRef<DragMoveState | null>(null);
  const resizeRef = useRef<ResizeState | null>(null);
  const suppressClickRef = useRef(false);

  const cursorDate = useMemo(() => parseIsoDate(cursorIso), [cursorIso]);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2300);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const visibleEvents = useMemo(
    () => events.filter((ev) => !hiddenLayers.has(eventLayerId(ev))),
    [events, hiddenLayers],
  );

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of visibleEvents) {
      const list = map.get(ev.date) ?? [];
      list.push(ev);
      map.set(ev.date, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) =>
        a.allDay ? -1 : b.allDay ? 1 : (a.start ?? '').localeCompare(b.start ?? ''),
      );
    }
    return map;
  }, [visibleEvents]);

  const birthdayEvents = useMemo(
    () =>
      events
        .filter((ev) => ev.category === 'birthday')
        .sort((a, b) => a.date.localeCompare(b.date)),
    [events],
  );

  const selectedEvent = useMemo(
    () => events.find((ev) => ev.id === selectedEventId) ?? null,
    [events, selectedEventId],
  );

  const updateEventRef = useRef(updateEvent);
  useEffect(() => {
    updateEventRef.current = updateEvent;
  }, [updateEvent]);

  // Globale Pointer-Listener für Block-Drag-&-Drop & 15-Minuten-Resize (oben & unten)
  useEffect(() => {
    const clearDropUi = () => {
      const root = rootRef.current;
      if (!root) return;
      root.querySelectorAll('.cal-drop-target').forEach((el) => el.classList.remove('cal-drop-target'));
      root.querySelectorAll('.cal-drop-preview').forEach((el) => el.remove());
    };

    const computeTimelineSlot = (colEl: HTMLElement, blockTopY: number, durMin: number) => {
      const rect = colEl.getBoundingClientRect();
      const hourPx = Number(colEl.dataset.hourPx) || 32;
      const relY = Math.max(0, Math.min(rect.height - 10, blockTopY - rect.top));
      const rawMin = TIMELINE_START_HOUR * 60 + (relY / hourPx) * 60;
      const startMin = snapMinutes(rawMin, TIMELINE_START_HOUR * 60, TIMELINE_END_HOUR * 60 - durMin);
      const endMin = startMin + durMin;
      return {
        date: colEl.dataset.dropTimeline ?? '',
        start: minutesToHHMM(startMin),
        end: minutesToHHMM(endMin),
        topPx: (startMin / 60 - TIMELINE_START_HOUR) * hourPx,
        heightPx: Math.max(22, (durMin / 60) * hourPx - 3),
      };
    };

    const onPointerMove = (evt: PointerEvent) => {
      // 1. 15-Minuten-Resize (Ober- oder Unterkante)
      const rz = resizeRef.current;
      if (rz && evt.pointerId === rz.pointerId) {
        const deltaMin = ((evt.clientY - rz.startY) / rz.hourPx) * 60;
        const snappedDelta = Math.round(deltaMin / 15) * 15;

        if (rz.edge === 'top') {
          const nextStart = Math.max(
            TIMELINE_START_HOUR * 60,
            Math.min(rz.origEndMin - 15, rz.origStartMin + snappedDelta),
          );
          if (nextStart !== rz.curStartMin) {
            rz.curStartMin = nextStart;
            rz.moved = true;
            const dur = rz.origEndMin - nextStart;
            rz.blockEl.style.top = `${(nextStart / 60 - TIMELINE_START_HOUR) * rz.hourPx}px`;
            rz.blockEl.style.height = `${Math.max(22, (dur / 60) * rz.hourPx - 3)}px`;
            const timeEl = rz.blockEl.querySelector('.cal-ev-time');
            if (timeEl) {
              timeEl.textContent = `${minutesToHHMM(nextStart)}–${minutesToHHMM(rz.origEndMin)}`;
            }
          }
        } else {
          const nextEnd = Math.max(
            rz.origStartMin + 15,
            Math.min(TIMELINE_END_HOUR * 60, rz.origEndMin + snappedDelta),
          );
          if (nextEnd !== rz.curEndMin) {
            rz.curEndMin = nextEnd;
            rz.moved = true;
            const dur = nextEnd - rz.origStartMin;
            rz.blockEl.style.height = `${Math.max(22, (dur / 60) * rz.hourPx - 3)}px`;
            const timeEl = rz.blockEl.querySelector('.cal-ev-time');
            if (timeEl) {
              timeEl.textContent = `${minutesToHHMM(rz.origStartMin)}–${minutesToHHMM(nextEnd)}`;
            }
          }
        }
        return;
      }

      // 2. Block-Drag-&-Drop
      const dg = dragRef.current;
      if (!dg || evt.pointerId !== dg.pointerId) return;
      const dist = Math.hypot(evt.clientX - dg.startX, evt.clientY - dg.startY);
      if (!dg.active && dist > 5) {
        dg.active = true;
        const rect = dg.sourceEl.getBoundingClientRect();
        dg.offsetX = dg.startX - rect.left;
        dg.offsetY = dg.startY - rect.top;

        const ghost = dg.sourceEl.cloneNode(true) as HTMLElement;
        ghost.classList.add('cal-drag-ghost');
        ghost.style.width = `${rect.width}px`;
        ghost.style.height = `${rect.height}px`;
        ghost.style.left = `${rect.left}px`;
        ghost.style.top = `${rect.top}px`;
        ghost.style.right = 'auto';
        (rootRef.current ?? document.body).appendChild(ghost);
        dg.sourceEl.classList.add('cal-dragging-source');
        dg.ghost = ghost;
      }
      if (!dg.active || !dg.ghost) return;

      const blockLeft = evt.clientX - dg.offsetX;
      const blockTop = evt.clientY - dg.offsetY;
      dg.ghost.style.left = `${blockLeft}px`;
      dg.ghost.style.top = `${blockTop}px`;

      clearDropUi();
      dg.dropTarget = null;

      const stack = document.elementsFromPoint(evt.clientX, evt.clientY) as HTMLElement[];
      const timelineCol = stack.find((el) => el.dataset?.dropTimeline);
      const allDayCell = stack.find((el) => el.dataset?.dropAllday);
      const dayCell = stack.find((el) => el.dataset?.dropDay);
      const timeEl = dg.ghost.querySelector('.cal-ev-time');

      if (timelineCol) {
        const slot = computeTimelineSlot(timelineCol, blockTop, dg.durMin);
        dg.dropTarget = { type: 'timeline', date: slot.date, start: slot.start, end: slot.end };
        const preview = document.createElement('div');
        preview.className = 'cal-drop-preview mono';
        preview.style.top = `${slot.topPx}px`;
        preview.style.height = `${slot.heightPx}px`;
        preview.textContent = `${slot.start}–${slot.end}`;
        timelineCol.appendChild(preview);
        if (timeEl) timeEl.textContent = `${slot.start}–${slot.end}`;
      } else if (allDayCell?.dataset.dropAllday) {
        allDayCell.classList.add('cal-drop-target');
        dg.dropTarget = { type: 'allday', date: allDayCell.dataset.dropAllday };
        if (timeEl) timeEl.textContent = 'Tag';
      } else if (dayCell?.dataset.dropDay) {
        dayCell.classList.add('cal-drop-target');
        dg.dropTarget = { type: 'month', date: dayCell.dataset.dropDay };
      }
    };

    const onPointerEnd = (evt: PointerEvent) => {
      const rz = resizeRef.current;
      if (rz && evt.pointerId === rz.pointerId) {
        resizeRef.current = null;
        rz.blockEl.classList.remove('cal-resizing');
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 60);

        if (rz.moved) {
          const nextStart = minutesToHHMM(rz.curStartMin);
          const nextEnd = minutesToHHMM(rz.curEndMin);
          void updateEventRef.current(rz.ev.id, { start: nextStart, end: nextEnd, allDay: false });
          setSelectedEventId(rz.ev.id);
          showToast(`✓ ${nextStart}–${nextEnd} (${rz.curEndMin - rz.curStartMin} Min)`);
        }
        return;
      }

      const dg = dragRef.current;
      if (!dg || evt.pointerId !== dg.pointerId) return;
      dragRef.current = null;
      clearDropUi();
      if (dg.ghost) dg.ghost.remove();
      dg.sourceEl.classList.remove('cal-dragging-source');

      if (!dg.active) return;
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);

      const target = dg.dropTarget;
      if (!target) return;

      if (target.type === 'month') {
        if (dg.ev.date !== target.date) {
          void updateEventRef.current(dg.ev.id, { date: target.date });
          setSelectedDate(target.date);
          setSelectedEventId(dg.ev.id);
          showToast(`✓ Verschoben auf ${formatDateDE(target.date).slice(0, 5)}`);
        }
      } else if (target.type === 'allday') {
        void updateEventRef.current(dg.ev.id, {
          date: target.date,
          allDay: true,
          start: undefined,
          end: undefined,
        });
        setSelectedDate(target.date);
        setSelectedEventId(dg.ev.id);
        showToast(`✓ ${formatDateDE(target.date).slice(0, 5)} · Ganztägig`);
      } else if (target.type === 'timeline') {
        void updateEventRef.current(dg.ev.id, {
          date: target.date,
          allDay: false,
          start: target.start,
          end: target.end,
        });
        setSelectedDate(target.date);
        setSelectedEventId(dg.ev.id);
        showToast(`✓ ${formatDateDE(target.date).slice(0, 5)} · ${target.start}–${target.end}`);
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerEnd);
    window.addEventListener('pointercancel', onPointerEnd);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerEnd);
      window.removeEventListener('pointercancel', onPointerEnd);
    };
  }, []);

  // Escape schließt das Neuer-Termin-Modal
  useEffect(() => {
    if (!createDraft.open) return;
    const onKey = (evt: KeyboardEvent) => {
      if (evt.key === 'Escape') {
        setCreateDraft((prev) => ({ ...prev, open: false }));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [createDraft.open]);

  function openCreateModal(opts?: Partial<Omit<CreateDraft, 'open'>>) {
    setCreateDraft({
      open: true,
      title: '',
      layerId: opts?.layerId ?? 'shared',
      date: opts?.date ?? selectedDate,
      allDay: opts?.allDay ?? false,
      start: opts?.start ?? '10:00',
      end: opts?.end ?? '11:00',
      note: '',
      firstGift: '',
    });
  }

  function startEventDrag(ev: CalendarEvent, evt: ReactPointerEvent<HTMLElement>) {
    if (evt.button !== 0 && evt.pointerType === 'mouse') return;
    if ((evt.target as HTMLElement | null)?.closest('.cal-resize-handle')) return;
    evt.stopPropagation();
    dragRef.current = {
      ev,
      sourceEl: evt.currentTarget,
      pointerId: evt.pointerId,
      startX: evt.clientX,
      startY: evt.clientY,
      offsetX: 0,
      offsetY: 0,
      active: false,
      durMin: eventDurationMinutes(ev),
      ghost: null,
      dropTarget: null,
    };
  }

  function startEventResize(
    ev: CalendarEvent,
    edge: 'top' | 'bottom',
    hourPx: number,
    evt: ReactPointerEvent<HTMLElement>,
  ) {
    if (evt.button !== 0 && evt.pointerType === 'mouse') return;
    if (!ev.start) return;
    evt.stopPropagation();
    const blockEl = evt.currentTarget.closest('.cal-ev-pill') as HTMLElement | null;
    if (!blockEl) return;
    const origStartMin = hhmmToMinutes(ev.start);
    const origDur = eventDurationMinutes(ev);
    const origEndMin = origStartMin + origDur;
    blockEl.classList.add('cal-resizing');
    resizeRef.current = {
      ev,
      blockEl,
      edge,
      pointerId: evt.pointerId,
      startY: evt.clientY,
      hourPx,
      origStartMin,
      origEndMin,
      curStartMin: origStartMin,
      curEndMin: origEndMin,
      moved: false,
    };
  }

  function handleTimelineClick(dateIso: string, hourPx: number, evt: React.MouseEvent<HTMLDivElement>) {
    if (suppressClickRef.current) return;
    if ((evt.target as HTMLElement | null)?.closest('.cal-ev-pill')) return;
    const rect = evt.currentTarget.getBoundingClientRect();
    const relY = Math.max(0, evt.clientY - rect.top);
    const rawMin = TIMELINE_START_HOUR * 60 + (relY / hourPx) * 60;
    const startMin = snapMinutes(rawMin, TIMELINE_START_HOUR * 60, (TIMELINE_END_HOUR - 1) * 60);
    const endMin = Math.min(TIMELINE_END_HOUR * 60, startMin + 60);
    openCreateModal({
      date: dateIso,
      start: minutesToHHMM(startMin),
      end: minutesToHHMM(endMin),
      allDay: false,
    });
  }

  function displayTitle(ev: CalendarEvent): string {
    if (ev.category === 'work' && workBusyOnly) return 'Belegt (Arbeit)';
    if (ev.category === 'birthday') return `🎂 ${ev.title}`;
    return ev.title;
  }

  function eventToneClass(ev: CalendarEvent): string {
    return layerMap.get(eventLayerId(ev))?.toneClass ?? 'cal-tone-shared';
  }

  function toggleLayer(id: string) {
    setHiddenLayers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else if (layers.length - next.size > 1) {
        next.add(id);
      }
      return next;
    });
  }

  function stepPeriod(dir: -1 | 1) {
    const d = cursorDate;
    if (view === 'day') setCursorIso(toIsoDate(addDays(d, dir)));
    else if (view === 'week') setCursorIso(toIsoDate(addDays(d, dir * 7)));
    else if (view === 'month') setCursorIso(toIsoDate(new Date(d.getFullYear(), d.getMonth() + dir, 1)));
    else setCursorIso(toIsoDate(new Date(d.getFullYear() + dir, d.getMonth(), 1)));
  }

  const periodLabel = useMemo(() => {
    if (view === 'day') {
      const wd = WEEKDAYS_SHORT[(cursorDate.getDay() + 6) % 7];
      return `${wd}, ${formatDateDE(cursorIso)}`;
    }
    if (view === 'week') {
      const ws = startOfWeekMonday(cursorDate);
      const we = addDays(ws, 6);
      return `${ws.getDate()}.${ws.getMonth() + 1}. – ${we.getDate()}.${we.getMonth() + 1}.${we.getFullYear()}`;
    }
    if (view === 'month') {
      return `${MONTHS_DE[cursorDate.getMonth()]} ${cursorDate.getFullYear()}`;
    }
    return String(cursorDate.getFullYear());
  }, [view, cursorDate, cursorIso]);

  async function handleCreateSubmit(evt: FormEvent) {
    evt.preventDefault();
    const cleaned = createDraft.title.trim();
    if (!cleaned) return;
    const { category, memberId } = parseLayerSelection(createDraft.layerId, layers);
    const allDay = createDraft.allDay || category === 'birthday';
    const startVal = createDraft.start || '10:00';
    const endVal =
      createDraft.end && createDraft.end > startVal
        ? createDraft.end
        : minutesToHHMM(hhmmToMinutes(startVal) + 60);

    const gifts: GiftIdea[] | undefined =
      category === 'birthday'
        ? createDraft.firstGift.trim()
          ? [{ id: createId(), title: createDraft.firstGift.trim(), status: 'Idee' }]
          : []
        : undefined;

    const created = await addEvent({
      title: cleaned,
      date: createDraft.date || selectedDate,
      allDay,
      start: allDay ? undefined : startVal,
      end: allDay ? undefined : endVal,
      category,
      memberId,
      note: createDraft.note.trim(),
      gifts,
    });

    setSelectedDate(created.date);
    setSelectedEventId(created.id);
    setCreateDraft((prev) => ({ ...prev, open: false }));
    showToast(`✓ „${created.title}“ angelegt`);
    void pushNotification({
      moduleId: 'calendar',
      title:
        created.category === 'birthday'
          ? `Geburtstag eingetragen: ${created.title}`
          : `Neuer Termin: ${created.title}`,
      detail: `${formatDate(created.date)}${created.start ? ` · ${created.start} Uhr` : ' · Ganztägig'}`,
      severity: 'info',
    });
  }

  async function handleEditSubmit(evt: FormEvent<HTMLFormElement>) {
    evt.preventDefault();
    if (!selectedEvent) return;
    const fd = new FormData(evt.currentTarget);
    const title = String(fd.get('title') ?? '').trim();
    if (!title) return;
    const layerId = String(fd.get('layerId') ?? eventLayerId(selectedEvent));
    const { category, memberId } = parseLayerSelection(layerId, layers);
    const date = String(fd.get('date') ?? selectedEvent.date);
    const allDay = fd.get('allDay') === 'on';
    const note = String(fd.get('note') ?? '').trim();
    const startRaw = String(fd.get('start') ?? '09:00');
    const endRaw = String(fd.get('end') ?? '10:00');
    const endSafe =
      endRaw > startRaw ? endRaw : minutesToHHMM(hhmmToMinutes(startRaw) + 30);

    await updateEvent(selectedEvent.id, {
      title,
      date,
      allDay,
      start: allDay ? undefined : startRaw,
      end: allDay ? undefined : endSafe,
      category,
      memberId,
      note,
      gifts: category === 'birthday' ? (selectedEvent.gifts ?? []) : selectedEvent.gifts,
    });
    setSelectedDate(date);
    showToast(`✓ „${title}“ gespeichert`);
  }

  async function handleCycleGiftStatus(ev: CalendarEvent, giftId: string) {
    const nextGifts = (ev.gifts ?? []).map((g) => {
      if (g.id !== giftId) return g;
      const idx = GIFT_STATUSES.indexOf(g.status);
      return { ...g, status: GIFT_STATUSES[(idx + 1) % GIFT_STATUSES.length] };
    });
    await updateEvent(ev.id, { gifts: nextGifts });
  }

  async function handleAddGift(evt: FormEvent) {
    evt.preventDefault();
    if (!selectedEvent || !newGiftTitle.trim()) return;
    const nextGifts: GiftIdea[] = [
      ...(selectedEvent.gifts ?? []),
      { id: createId(), title: newGiftTitle.trim(), status: 'Idee' },
    ];
    await updateEvent(selectedEvent.id, { gifts: nextGifts });
    setNewGiftTitle('');
  }

  async function handleRemoveGift(ev: CalendarEvent, giftId: string) {
    const nextGifts = (ev.gifts ?? []).filter((g) => g.id !== giftId);
    await updateEvent(ev.id, { gifts: nextGifts });
  }

  async function handleIcsImport(evt: ChangeEvent<HTMLInputElement>) {
    const file = evt.target.files?.[0];
    evt.target.value = '';
    if (!file) return;
    const text = await file.text();
    const parsed = parseIcsEvents(text);
    if (parsed.length === 0) {
      showToast('Keine Termine in der .ics-Datei gefunden');
      return;
    }
    for (const item of parsed) {
      await addEvent({
        title: item.title,
        date: item.date,
        allDay: item.allDay,
        start: item.start,
        end: item.end,
        category: 'work',
        memberId: null,
        note: item.note,
      });
    }
    showToast(`✓ ${parsed.length} ${parsed.length === 1 ? 'Termin' : 'Termine'} importiert`);
    void pushNotification({
      moduleId: 'calendar',
      title: `.ics-Import abgeschlossen`,
      detail: `${parsed.length} ${parsed.length === 1 ? 'Termin' : 'Termine'} in den Kalender übernommen.`,
      severity: 'ok',
    });
  }

  // Monats-Gitter (42 Tage ab Montag)
  const monthCells = useMemo(() => {
    const first = new Date(cursorDate.getFullYear(), cursorDate.getMonth(), 1);
    const start = startOfWeekMonday(first);
    return Array.from({ length: 42 }, (_, idx) => {
      const d = addDays(start, idx);
      return {
        date: d,
        iso: toIsoDate(d),
        inMonth: d.getMonth() === cursorDate.getMonth(),
      };
    });
  }, [cursorDate]);

  // Wochen-Tage (Mo–So)
  const weekDays = useMemo(() => {
    const start = startOfWeekMonday(cursorDate);
    return Array.from({ length: 7 }, (_, idx) => {
      const d = addDays(start, idx);
      return { date: d, iso: toIsoDate(d), weekdayIdx: idx };
    });
  }, [cursorDate]);

  const selectedDayEvents = eventsByDate.get(selectedDate) ?? [];
  const currentDayEvents = eventsByDate.get(cursorIso) ?? [];

  return (
    <div ref={rootRef} className="cal-root stack-md">
      <header className="page-header">
        <div className="page-title-row">
          <div>
            <div className="page-eyebrow">Zeit & Geburtstage</div>
            <h1>Kalender</h1>
          </div>
          <SceneCompanionSlot slot="calendarHeader" size="md" />
        </div>

        <div className="toolbar">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => fileInputRef.current?.click()}
            title="Arbeitstermine oder Kalender als .ics-Datei importieren"
          >
            <Icon name="upload" size={14} />
            .ics
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".ics,text/calendar"
            hidden
            onChange={(e) => void handleIcsImport(e)}
          />
          <PushableButton
            size="sm"
            onClick={() => openCreateModal({ date: selectedDate })}
          >
            <Icon name="plus" size={15} />
            Termin
          </PushableButton>
        </div>
      </header>

      {/* Ansichten-Umschalter + Zeitraum + Ebenen-Filter */}
      <section className="card card-framed tone-1" aria-label="Kalendersteuerung">
        <div className="card-body stack-sm">
          <div className="row-between" style={{ flexWrap: 'wrap', gap: 10 }}>
            <div className="cal-view-tabs" role="tablist" aria-label="Kalenderansicht">
              {(
                [
                  ['day', 'Tag'],
                  ['week', 'Woche'],
                  ['month', 'Monat'],
                  ['year', 'Jahr'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={view === id}
                  className={`cal-view-tab ${view === id ? 'is-active' : ''}`}
                  onClick={() => setView(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="toolbar">
              <button
                type="button"
                className="btn btn-sm"
                aria-label="Zurück"
                onClick={() => stepPeriod(-1)}
              >
                <Icon name="chevronLeft" size={15} />
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setCursorIso(today);
                  setSelectedDate(today);
                }}
              >
                Heute
              </button>
              <button
                type="button"
                className="btn btn-sm"
                aria-label="Vor"
                onClick={() => stepPeriod(1)}
              >
                <Icon name="chevronRight" size={15} />
              </button>
              <span className="cal-period-badge mono">{periodLabel}</span>
            </div>
          </div>

          <div className="row-between" style={{ flexWrap: 'wrap', gap: 8 }}>
            <div className="toolbar">
              {layers.map((layer) => {
                const isOff = hiddenLayers.has(layer.id);
                return (
                  <button
                    key={layer.id}
                    type="button"
                    className={`cal-layer-chip ${layer.toneClass} ${isOff ? 'is-off' : ''}`}
                    aria-pressed={!isOff}
                    onClick={() => toggleLayer(layer.id)}
                  >
                    <span className="cal-layer-dot" />
                    <span>{layer.label}</span>
                  </button>
                );
              })}
            </div>

            <label className="cal-busy-toggle">
              <input
                type="checkbox"
                checked={workBusyOnly}
                onChange={(e) => setWorkBusyOnly(e.target.checked)}
              />
              <span>Arbeit als „Belegt“</span>
            </label>
          </div>
        </div>
      </section>

      {/* Hauptbereich: Kalender + Detail/Geburtstags-Spalte */}
      <div className="cal-layout">
        <section className="card card-framed tone-2 cal-main-card" aria-label="Kalenderansicht">
          {loading ? (
            <div className="card-body muted">Lade Termine …</div>
          ) : view === 'month' ? (
            <>
              <div className="cal-month-head">
                {WEEKDAYS_SHORT.map((wd) => (
                  <div key={wd} className="cal-month-wd">
                    {wd}
                  </div>
                ))}
              </div>
              <div className="cal-month-grid">
                {monthCells.map((cell) => {
                  const dayEvs = eventsByDate.get(cell.iso) ?? [];
                  const isToday = cell.iso === today;
                  const isSelected = cell.iso === selectedDate;
                  return (
                    <div
                      key={cell.iso}
                      data-drop-day={cell.iso}
                      className={`cal-month-cell ${cell.inMonth ? '' : 'is-other'} ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''}`}
                      onClick={() => {
                        if (suppressClickRef.current) return;
                        setSelectedDate(cell.iso);
                        setSelectedEventId(null);
                      }}
                      onDoubleClick={(e) => {
                        if ((e.target as HTMLElement | null)?.closest('.cal-ev-pill')) return;
                        openCreateModal({ date: cell.iso });
                      }}
                    >
                      <div className="cal-month-day-row">
                        <span className={`cal-day-num mono ${isToday ? 'is-today' : ''}`}>
                          {cell.date.getDate()}
                        </span>
                        {dayEvs.length > 3 && (
                          <span className="cal-month-more mono">+{dayEvs.length - 3}</span>
                        )}
                      </div>

                      {/* Mobil: Farbpunkte */}
                      <div className="cal-month-dots">
                        {dayEvs.slice(0, 4).map((ev) => (
                          <span key={ev.id} className={`cal-dot ${eventToneClass(ev)}`} />
                        ))}
                      </div>

                      {/* Desktop: Ziehbarer Termin-Block */}
                      <div className="cal-month-pills">
                        {dayEvs.slice(0, 3).map((ev) => (
                          <div
                            key={ev.id}
                            role="button"
                            tabIndex={0}
                            className={`cal-ev-pill ${eventToneClass(ev)} ${ev.category === 'work' && workBusyOnly ? 'is-work-busy' : ''}`}
                            onPointerDown={(e) => startEventDrag(ev, e)}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (suppressClickRef.current) return;
                              setSelectedEventId(ev.id);
                              setSelectedDate(ev.date);
                            }}
                          >
                            {ev.start && <span className="cal-ev-time mono">{ev.start} </span>}
                            <span className="cal-ev-title">{displayTitle(ev)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Mobile Tagesliste direkt unter der Monatsmatrix */}
              <div className="cal-mobile-agenda">
                <div className="row-between">
                  <strong className="mono">{formatDateDE(selectedDate)}</strong>
                  <div className="toolbar">
                    <PushableButton
                      size="sm"
                      onClick={() => openCreateModal({ date: selectedDate })}
                    >
                      + Termin
                    </PushableButton>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        setCursorIso(selectedDate);
                        setView('day');
                      }}
                    >
                      Zeitleiste →
                    </button>
                  </div>
                </div>
                <div className="stack-xs">
                  {selectedDayEvents.length === 0 ? (
                    <div className="muted" style={{ fontSize: '0.84rem' }}>
                      Keine Termine
                    </div>
                  ) : (
                    selectedDayEvents.map((ev) => (
                      <div
                        key={ev.id}
                        role="button"
                        tabIndex={0}
                        className={`cal-ev-pill cal-ev-row ${eventToneClass(ev)} ${ev.category === 'work' && workBusyOnly ? 'is-work-busy' : ''}`}
                        onPointerDown={(e) => startEventDrag(ev, e)}
                        onClick={() => {
                          if (suppressClickRef.current) return;
                          setSelectedEventId(ev.id);
                        }}
                      >
                        <span className="cal-ev-title">{displayTitle(ev)}</span>
                        <span className="cal-ev-time mono">
                          {ev.allDay ? 'Tag' : `${ev.start ?? ''}${ev.end ? `–${ev.end}` : ''}`}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          ) : view === 'week' ? (
            <>
              {/* Mobile-First: 7 klar abgegrenzte vertikale Tages-Karten */}
              <div className="cal-week-mobile">
                {weekDays.map(({ date, iso, weekdayIdx }) => {
                  const isToday = iso === today;
                  const isWeekend = weekdayIdx >= 5;
                  const dayEvs = eventsByDate.get(iso) ?? [];
                  return (
                    <div
                      key={iso}
                      data-drop-day={iso}
                      className={`cal-week-day-card ${isToday ? 'is-today' : isWeekend ? 'is-weekend' : ''}`}
                    >
                      <button
                        type="button"
                        className={`cal-week-day-badge ${isToday ? 'is-today' : ''}`}
                        onClick={() => {
                          setCursorIso(iso);
                          setSelectedDate(iso);
                          setView('day');
                        }}
                      >
                        <span className="cal-week-wd">{WEEKDAYS_SHORT[weekdayIdx]}</span>
                        <span className="cal-week-num mono">{date.getDate()}</span>
                        <span className="cal-week-mon mono">
                          {MONTHS_DE[date.getMonth()].slice(0, 3)}
                        </span>
                      </button>

                      <div className="cal-week-day-items">
                        {dayEvs.length === 0 ? (
                          <div className="cal-week-empty">Keine Termine</div>
                        ) : (
                          dayEvs.map((ev) => (
                            <div
                              key={ev.id}
                              role="button"
                              tabIndex={0}
                              className={`cal-ev-pill cal-ev-row ${eventToneClass(ev)} ${ev.category === 'work' && workBusyOnly ? 'is-work-busy' : ''}`}
                              onPointerDown={(e) => startEventDrag(ev, e)}
                              onClick={() => {
                                if (suppressClickRef.current) return;
                                setSelectedEventId(ev.id);
                                setSelectedDate(ev.date);
                              }}
                            >
                              <span className="cal-ev-title">{displayTitle(ev)}</span>
                              <span className="cal-ev-time mono">
                                {ev.allDay
                                  ? 'Tag'
                                  : `${ev.start ?? ''}${ev.end ? `–${ev.end}` : ''}`}
                              </span>
                            </div>
                          ))
                        )}
                      </div>

                      <button
                        type="button"
                        className="cal-week-quick-add"
                        aria-label={`Termin am ${formatDateDE(iso)} anlegen`}
                        onClick={() => openCreateModal({ date: iso })}
                      >
                        +
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Desktop/Tablet: 7-Spalten-Zeitleiste mit 15-Min-Drag & Top/Bottom-Resize */}
              <div className="cal-week-desktop">
                <div className="cal-week-grid cal-week-head">
                  <div className="cal-week-gutter mono">KW</div>
                  {weekDays.map(({ date, iso, weekdayIdx }) => {
                    const isToday = iso === today;
                    const isWeekend = weekdayIdx >= 5;
                    return (
                      <button
                        key={iso}
                        type="button"
                        className={`cal-week-col-head ${isToday ? 'is-today' : isWeekend ? 'is-weekend' : ''}`}
                        onClick={() => {
                          setCursorIso(iso);
                          setSelectedDate(iso);
                          setView('day');
                        }}
                      >
                        <span>{WEEKDAYS_SHORT[weekdayIdx]}</span>
                        <strong className="mono">
                          {date.getDate()}.{date.getMonth() + 1}.
                        </strong>
                      </button>
                    );
                  })}
                </div>

                <div className="cal-week-grid cal-week-allday">
                  <div className="cal-week-gutter">Tag</div>
                  {weekDays.map(({ iso, weekdayIdx }) => {
                    const allDay = (eventsByDate.get(iso) ?? []).filter((e) => e.allDay);
                    const isToday = iso === today;
                    const isAlt = weekdayIdx % 2 === 1;
                    return (
                      <div
                        key={iso}
                        data-drop-allday={iso}
                        className={`cal-week-allday-cell ${isToday ? 'is-today' : isAlt ? 'is-alt' : ''}`}
                      >
                        {allDay.map((ev) => (
                          <div
                            key={ev.id}
                            role="button"
                            tabIndex={0}
                            className={`cal-ev-pill ${eventToneClass(ev)}`}
                            onPointerDown={(e) => startEventDrag(ev, e)}
                            onClick={() => {
                              if (suppressClickRef.current) return;
                              setSelectedEventId(ev.id);
                              setSelectedDate(ev.date);
                            }}
                          >
                            <span className="cal-ev-title">{displayTitle(ev)}</span>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>

                <div className="cal-week-grid cal-week-body">
                  <div
                    className="cal-time-axis"
                    style={{ height: (TIMELINE_END_HOUR - TIMELINE_START_HOUR) * 32 }}
                  >
                    {WEEK_HOURS.map((h) => (
                      <span
                        key={h}
                        className="cal-time-label mono"
                        style={{ top: (h - TIMELINE_START_HOUR) * 32 - 6 }}
                      >
                        {String(h).padStart(2, '0')}:00
                      </span>
                    ))}
                  </div>

                  {weekDays.map(({ iso, weekdayIdx }) => {
                    const timed = (eventsByDate.get(iso) ?? []).filter((e) => !e.allDay && e.start);
                    const isToday = iso === today;
                    const isWeekend = weekdayIdx >= 5;
                    const isAlt = weekdayIdx % 2 === 1;
                    return (
                      <div
                        key={iso}
                        data-drop-timeline={iso}
                        data-hour-px="32"
                        className={`cal-timeline-col ${isToday ? 'is-today' : isWeekend ? 'is-weekend' : isAlt ? 'is-alt' : ''}`}
                        style={{ height: (TIMELINE_END_HOUR - TIMELINE_START_HOUR) * 32 }}
                        onClick={(e) => handleTimelineClick(iso, 32, e)}
                      >
                        {WEEK_HOURS.map((h) => (
                          <div
                            key={h}
                            className="cal-hour-line"
                            style={{ top: (h - TIMELINE_START_HOUR) * 32 }}
                          />
                        ))}
                        {timed.map((ev) => {
                          const startMin = Math.max(
                            TIMELINE_START_HOUR * 60,
                            hhmmToMinutes(ev.start ?? '09:00'),
                          );
                          const durMin = eventDurationMinutes(ev);
                          const topPx = (startMin / 60 - TIMELINE_START_HOUR) * 32;
                          const heightPx = Math.max(24, (durMin / 60) * 32 - 3);
                          return (
                            <div
                              key={ev.id}
                              role="button"
                              tabIndex={0}
                              className={`cal-ev-pill cal-ev-block ${eventToneClass(ev)} ${ev.category === 'work' && workBusyOnly ? 'is-work-busy' : ''}`}
                              style={{ top: topPx, height: heightPx }}
                              onPointerDown={(e) => startEventDrag(ev, e)}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (suppressClickRef.current) return;
                                setSelectedEventId(ev.id);
                                setSelectedDate(ev.date);
                              }}
                            >
                              <span
                                className="cal-resize-handle is-top"
                                onPointerDown={(e) => startEventResize(ev, 'top', 32, e)}
                              />
                              <span className="cal-ev-time mono">
                                {ev.start}
                                {ev.end ? `–${ev.end}` : ''}
                              </span>
                              <span className="cal-ev-title">{displayTitle(ev)}</span>
                              <span
                                className="cal-resize-handle is-bottom"
                                onPointerDown={(e) => startEventResize(ev, 'bottom', 32, e)}
                              />
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : view === 'day' ? (
            <>
              <div className="card-titlebar">
                <h2>
                  {WEEKDAYS_SHORT[(cursorDate.getDay() + 6) % 7]}, {formatDateDE(cursorIso)}
                </h2>
                <span className="badge mono">
                  {currentDayEvents.length} {currentDayEvents.length === 1 ? 'Termin' : 'Termine'}
                </span>
              </div>

              {currentDayEvents.some((e) => e.allDay) && (
                <div data-drop-allday={cursorIso} className="cal-day-allday">
                  {currentDayEvents
                    .filter((e) => e.allDay)
                    .map((ev) => (
                      <div
                        key={ev.id}
                        role="button"
                        tabIndex={0}
                        className={`cal-ev-pill ${eventToneClass(ev)}`}
                        onPointerDown={(e) => startEventDrag(ev, e)}
                        onClick={() => {
                          if (suppressClickRef.current) return;
                          setSelectedEventId(ev.id);
                        }}
                      >
                        <span className="cal-ev-title">{displayTitle(ev)}</span>
                      </div>
                    ))}
                </div>
              )}

              <div className="cal-day-grid">
                <div
                  className="cal-time-axis"
                  style={{ height: (TIMELINE_END_HOUR - TIMELINE_START_HOUR) * 38 }}
                >
                  {DAY_HOURS.map((h) => (
                    <span
                      key={h}
                      className="cal-time-label mono"
                      style={{ top: (h - TIMELINE_START_HOUR) * 38 + 4 }}
                    >
                      {String(h).padStart(2, '0')}:00
                    </span>
                  ))}
                </div>

                <div
                  data-drop-timeline={cursorIso}
                  data-hour-px="38"
                  className="cal-timeline-col"
                  style={{ height: (TIMELINE_END_HOUR - TIMELINE_START_HOUR) * 38 }}
                  onClick={(e) => handleTimelineClick(cursorIso, 38, e)}
                >
                  {DAY_HOURS.map((h) => (
                    <div
                      key={h}
                      className="cal-hour-line"
                      style={{ top: (h - TIMELINE_START_HOUR) * 38 }}
                    />
                  ))}
                  {currentDayEvents
                    .filter((e) => !e.allDay && e.start)
                    .map((ev) => {
                      const startMin = Math.max(
                        TIMELINE_START_HOUR * 60,
                        hhmmToMinutes(ev.start ?? '09:00'),
                      );
                      const durMin = eventDurationMinutes(ev);
                      const topPx = (startMin / 60 - TIMELINE_START_HOUR) * 38;
                      const heightPx = Math.max(28, (durMin / 60) * 38 - 4);
                      return (
                        <div
                          key={ev.id}
                          role="button"
                          tabIndex={0}
                          className={`cal-ev-pill cal-ev-day-block ${eventToneClass(ev)} ${ev.category === 'work' && workBusyOnly ? 'is-work-busy' : ''}`}
                          style={{ top: topPx, height: heightPx }}
                          onPointerDown={(e) => startEventDrag(ev, e)}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (suppressClickRef.current) return;
                            setSelectedEventId(ev.id);
                          }}
                        >
                          <span
                            className="cal-resize-handle is-top"
                            onPointerDown={(e) => startEventResize(ev, 'top', 38, e)}
                          />
                          <div className="cal-ev-day-main">
                            <span className="cal-ev-title">{displayTitle(ev)}</span>
                            {ev.note && durMin >= 60 && !(ev.category === 'work' && workBusyOnly) && (
                              <span className="cal-ev-note">{ev.note}</span>
                            )}
                          </div>
                          <span className="cal-ev-time mono">
                            {ev.start}
                            {ev.end ? `–${ev.end}` : ''}
                          </span>
                          <span
                            className="cal-resize-handle is-bottom"
                            onPointerDown={(e) => startEventResize(ev, 'bottom', 38, e)}
                          />
                        </div>
                      );
                    })}
                </div>
              </div>
            </>
          ) : (
            /* Jahresansicht (2 Spalten Mobil, 3 Spalten Desktop) */
            <div className="cal-year-grid">
              {MONTHS_DE.map((monthName, mIdx) => {
                const year = cursorDate.getFullYear();
                const first = new Date(year, mIdx, 1);
                const offset = (first.getDay() + 6) % 7;
                const daysInMonth = new Date(year, mIdx + 1, 0).getDate();
                return (
                  <div key={monthName} className="cal-year-card">
                    <button
                      type="button"
                      className="cal-year-title"
                      onClick={() => {
                        setCursorIso(toIsoDate(new Date(year, mIdx, 1)));
                        setView('month');
                      }}
                    >
                      {monthName}
                    </button>
                    <div className="cal-year-days">
                      {WEEKDAYS_SHORT.map((wd) => (
                        <span key={wd} className="cal-year-wd">
                          {wd[0]}
                        </span>
                      ))}
                      {Array.from({ length: offset }, (_, i) => (
                        <span key={`b-${i}`} />
                      ))}
                      {Array.from({ length: daysInMonth }, (_, i) => {
                        const day = i + 1;
                        const iso = `${year}-${String(mIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                        const dayEvs = eventsByDate.get(iso) ?? [];
                        const isToday = iso === today;
                        return (
                          <button
                            key={iso}
                            type="button"
                            className={`cal-year-day mono ${isToday ? 'is-today' : ''}`}
                            onClick={() => {
                              setCursorIso(iso);
                              setSelectedDate(iso);
                              setView('day');
                            }}
                          >
                            {day}
                            {dayEvs.length > 0 && (
                              <span className={`cal-year-dot ${eventToneClass(dayEvs[0])}`} />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Seitenleiste: Inline-Editor + Geburtstage & Geschenkideen */}
        <aside className="cal-side stack-md">
          <section className="card card-framed tone-3" aria-label="Termindetails">
            <div className="card-titlebar">
              <h2>{selectedEvent ? 'Termin bearbeiten' : formatDateDE(selectedDate)}</h2>
              {selectedEvent && (
                <PushableButton
                  size="sm"
                  tone="danger"
                  aria-label={`${selectedEvent.title} löschen`}
                  onClick={() => {
                    void removeEvent(selectedEvent.id);
                    setSelectedEventId(null);
                    showToast(`✓ „${selectedEvent.title}“ gelöscht`);
                  }}
                >
                  <Icon name="trash" size={14} />
                </PushableButton>
              )}
            </div>

            <div className="card-body stack-sm">
              {selectedEvent ? (
                <>
                  <form
                    key={selectedEvent.id}
                    className="stack-sm"
                    onSubmit={(e) => void handleEditSubmit(e)}
                  >
                    <div className="field">
                      <label htmlFor="cal-edit-title">Titel</label>
                      <input
                        id="cal-edit-title"
                        name="title"
                        type="text"
                        defaultValue={selectedEvent.title}
                        required
                      />
                    </div>

                    <div className="cal-form-row">
                      <div className="field">
                        <label htmlFor="cal-edit-layer">Ebene</label>
                        <select
                          id="cal-edit-layer"
                          name="layerId"
                          defaultValue={eventLayerId(selectedEvent)}
                        >
                          {layers.map((l) => (
                            <option key={l.id} value={l.id}>
                              {l.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="field">
                        <label htmlFor="cal-edit-date">Datum</label>
                        <input
                          id="cal-edit-date"
                          name="date"
                          type="date"
                          defaultValue={selectedEvent.date}
                          required
                        />
                      </div>
                    </div>

                    <label className="cal-busy-toggle">
                      <input
                        type="checkbox"
                        name="allDay"
                        defaultChecked={selectedEvent.allDay}
                      />
                      <span>Ganztägig</span>
                    </label>

                    <div className="cal-form-row">
                      <div className="field">
                        <label htmlFor="cal-edit-start">Beginn</label>
                        <input
                          id="cal-edit-start"
                          name="start"
                          type="time"
                          step={900}
                          defaultValue={selectedEvent.start ?? '09:00'}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="cal-edit-end">Ende</label>
                        <input
                          id="cal-edit-end"
                          name="end"
                          type="time"
                          step={900}
                          defaultValue={selectedEvent.end ?? '10:00'}
                        />
                      </div>
                    </div>

                    <div className="field">
                      <label htmlFor="cal-edit-note">Notiz</label>
                      <input
                        id="cal-edit-note"
                        name="note"
                        type="text"
                        defaultValue={selectedEvent.note}
                        placeholder="Optional …"
                      />
                    </div>

                    <PushableButton type="submit" size="sm">
                      Speichern
                    </PushableButton>
                  </form>

                  {/* Verknüpfte Geschenkideen bei Geburtstagen */}
                  {selectedEvent.category === 'birthday' && (
                    <div className="cal-gifts-box stack-xs">
                      <div className="row-between">
                        <strong>🎁 Geschenkideen ({(selectedEvent.gifts ?? []).length})</strong>
                      </div>
                      {(selectedEvent.gifts ?? []).map((gift) => (
                        <div key={gift.id} className="cal-gift-item">
                          <div style={{ minWidth: 0 }}>
                            <div className="cal-gift-title">{gift.title}</div>
                            {gift.price && <span className="muted mono">{gift.price}</span>}
                          </div>
                          <div className="toolbar">
                            <button
                              type="button"
                              className="chip"
                              onClick={() => void handleCycleGiftStatus(selectedEvent, gift.id)}
                            >
                              {gift.status}
                            </button>
                            <button
                              type="button"
                              className="ml-member-remove"
                              aria-label={`${gift.title} entfernen`}
                              onClick={() => void handleRemoveGift(selectedEvent, gift.id)}
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      ))}

                      <form className="cal-gift-add" onSubmit={(e) => void handleAddGift(e)}>
                        <input
                          type="text"
                          value={newGiftTitle}
                          onChange={(e) => setNewGiftTitle(e.target.value)}
                          placeholder="Neue Geschenkidee …"
                        />
                        <PushableButton type="submit" size="sm" aria-label="Geschenkidee hinzufügen">
                          +
                        </PushableButton>
                      </form>
                    </div>
                  )}
                </>
              ) : (
                <div className="stack-xs">
                  {selectedDayEvents.length === 0 ? (
                    <div className="muted" style={{ fontSize: '0.88rem' }}>
                      Keine Termine an diesem Tag.
                    </div>
                  ) : (
                    selectedDayEvents.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        className={`cal-ev-pill cal-ev-row ${eventToneClass(ev)}`}
                        onClick={() => setSelectedEventId(ev.id)}
                      >
                        <span className="cal-ev-title">{displayTitle(ev)}</span>
                        <span className="cal-ev-time mono">
                          {ev.allDay ? 'Tag' : (ev.start ?? '')}
                        </span>
                      </button>
                    ))
                  )}
                  <PushableButton
                    size="sm"
                    fullWidth
                    onClick={() => openCreateModal({ date: selectedDate })}
                  >
                    <Icon name="plus" size={14} />
                    Termin am {formatDateDE(selectedDate).slice(0, 5)}
                  </PushableButton>
                </div>
              )}
            </div>
          </section>

          {/* Geburtstagsplaner-Übersicht */}
          <section className="card card-framed tone-1" aria-label="Geburtstage und Geschenkideen">
            <div className="card-titlebar">
              <h2>🎂 Geburtstage & Geschenke</h2>
              <PushableButton
                size="sm"
                aria-label="Geburtstag hinzufügen"
                onClick={() =>
                  openCreateModal({ date: selectedDate, layerId: 'birthday', allDay: true })
                }
              >
                +
              </PushableButton>
            </div>
            <div className="card-body stack-xs">
              {birthdayEvents.length === 0 ? (
                <div className="muted" style={{ fontSize: '0.86rem' }}>
                  Noch keine Geburtstage eingetragen.
                </div>
              ) : (
                birthdayEvents.map((b) => {
                  const gifts = b.gifts ?? [];
                  const packed = gifts.filter((g) => g.status === 'Verpackt').length;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      className={`cal-bday-row ${b.id === selectedEventId ? 'is-selected' : ''}`}
                      onClick={() => {
                        setSelectedEventId(b.id);
                        setSelectedDate(b.date);
                        setCursorIso(b.date);
                      }}
                    >
                      <div className="row-between">
                        <strong>🎂 {b.title}</strong>
                        <span className="mono">{formatDateDE(b.date).slice(0, 5)}</span>
                      </div>
                      <span className="muted" style={{ fontSize: '0.78rem' }}>
                        🎁 {gifts.length} {gifts.length === 1 ? 'Idee' : 'Ideen'} · {packed} verpackt
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </section>
        </aside>
      </div>

      {/* Modal: Neuer Termin */}
      {createDraft.open && (
        <div
          className="cal-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setCreateDraft((prev) => ({ ...prev, open: false }));
            }
          }}
        >
          <div
            className="card card-framed tone-1 cal-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cal-create-heading"
          >
            <div className="card-titlebar">
              <h2 id="cal-create-heading">Neuer Termin</h2>
              <button
                type="button"
                className="btn btn-sm"
                aria-label="Schließen"
                onClick={() => setCreateDraft((prev) => ({ ...prev, open: false }))}
              >
                ✕
              </button>
            </div>
            <form className="card-body stack-sm" onSubmit={(e) => void handleCreateSubmit(e)}>
              <div className="field">
                <label htmlFor="cal-new-title">Titel</label>
                <input
                  id="cal-new-title"
                  type="text"
                  autoFocus
                  required
                  value={createDraft.title}
                  onChange={(e) => setCreateDraft((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="z. B. Zahnarzt, Plätzchen backen …"
                />
              </div>

              <div className="cal-form-row">
                <div className="field">
                  <label htmlFor="cal-new-layer">Ebene</label>
                  <select
                    id="cal-new-layer"
                    value={createDraft.layerId}
                    onChange={(e) => {
                      const nextLayer = e.target.value;
                      setCreateDraft((prev) => ({
                        ...prev,
                        layerId: nextLayer,
                        allDay: nextLayer === 'birthday' ? true : prev.allDay,
                      }));
                    }}
                  >
                    {layers.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="cal-new-date">Datum</label>
                  <input
                    id="cal-new-date"
                    type="date"
                    required
                    value={createDraft.date}
                    onChange={(e) => setCreateDraft((prev) => ({ ...prev, date: e.target.value }))}
                  />
                </div>
              </div>

              <label className="cal-busy-toggle">
                <input
                  type="checkbox"
                  checked={createDraft.allDay}
                  onChange={(e) =>
                    setCreateDraft((prev) => ({ ...prev, allDay: e.target.checked }))
                  }
                />
                <span>Ganztägig</span>
              </label>

              {!createDraft.allDay && (
                <div className="cal-form-row">
                  <div className="field">
                    <label htmlFor="cal-new-start">Beginn</label>
                    <input
                      id="cal-new-start"
                      type="time"
                      step={900}
                      value={createDraft.start}
                      onChange={(e) =>
                        setCreateDraft((prev) => ({ ...prev, start: e.target.value }))
                      }
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="cal-new-end">Ende</label>
                    <input
                      id="cal-new-end"
                      type="time"
                      step={900}
                      value={createDraft.end}
                      onChange={(e) =>
                        setCreateDraft((prev) => ({ ...prev, end: e.target.value }))
                      }
                    />
                  </div>
                </div>
              )}

              {createDraft.layerId === 'birthday' && (
                <div className="field">
                  <label htmlFor="cal-new-gift">🎁 Erste Geschenkidee (optional)</label>
                  <input
                    id="cal-new-gift"
                    type="text"
                    value={createDraft.firstGift}
                    onChange={(e) =>
                      setCreateDraft((prev) => ({ ...prev, firstGift: e.target.value }))
                    }
                    placeholder="z. B. Fotobuch, Konzert-Tickets …"
                  />
                </div>
              )}

              <div className="field">
                <label htmlFor="cal-new-note">Notiz (optional)</label>
                <input
                  id="cal-new-note"
                  type="text"
                  value={createDraft.note}
                  onChange={(e) => setCreateDraft((prev) => ({ ...prev, note: e.target.value }))}
                  placeholder="Ort oder Hinweis …"
                />
              </div>

              <div className="toolbar" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setCreateDraft((prev) => ({ ...prev, open: false }))}
                >
                  Abbrechen
                </button>
                <PushableButton type="submit" size="sm">
                  Termin anlegen
                </PushableButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="cal-toast mono" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
