import { useEffect, useMemo, useRef } from 'react';
import type { PersonTone } from '../../core/types';
import type { LoadBearing, PersonGroupSummary } from './bubbleLayout';

interface MentalLoadBubblesProps {
  responsibilities: readonly LoadBearing[];
  groups: readonly PersonGroupSummary[];
  merged: boolean;
  selectedId: string | null;
  onSelectTask: (id: string) => void;
  onReassignTask: (id: string, ownerId: string | null) => void;
  onToggleMerge: () => void;
}

type BubbleTone = PersonTone | 'person-open';

interface ZoneSpec {
  id: string;
  ownerId: string | null;
  name: string;
  tone: BubbleTone;
}

interface TaskNode {
  id: string;
  title: string;
  ml: number;
  /** Anzahl offener Sachen, als kleine Punkte am Rand */
  open: number;
  groupId: string;
  tone: BubbleTone;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  targetR: number;
  scaleX: number;
  scaleY: number;
  alpha: number;
  absorbed: boolean;
  phase: number;
  trail: { x: number; y: number }[];
}

interface GroupNode {
  id: string;
  name: string;
  tone: BubbleTone;
  totalScore: number;
  percent: number;
  count: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  r: number;
  targetR: number;
  scaleX: number;
  scaleY: number;
  phase: number;
}

interface RingFx {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  color: string;
}

interface SparkleFx {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  color: string;
}

interface DragState {
  kind: 'task' | 'group';
  nodeId: string;
  pointerId: number;
  offsetX: number;
  offsetY: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  moved: boolean;
  vx: number;
  vy: number;
}

interface ThemePalette {
  bg: string;
  contour: string;
  accentWarm: string;
  text: string;
  fontSans: string;
  fontDisplay: string;
  fontMono: string;
  tones: Record<BubbleTone, string>;
}

function readThemePalette(): ThemePalette {
  const styles = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: string) => styles.getPropertyValue(name).trim() || fallback;
  return {
    bg: read('--bg-subtle', '#edf6fd'),
    contour: read('--contour', '#141b26'),
    accentWarm: read('--accent-warm', '#ffd447'),
    text: read('--text', '#141b26'),
    fontSans: read('--f-sans', 'system-ui, -apple-system, sans-serif'),
    fontDisplay: read('--f-display', 'system-ui, -apple-system, sans-serif'),
    fontMono: read('--f-mono', 'ui-monospace, SFMono-Regular, Menlo, monospace'),
    tones: {
      'person-1': read('--person-1', '#58b8ff'),
      'person-2': read('--person-2', '#ff9c70'),
      'person-3': read('--person-3', '#7dd3a8'),
      'person-4': read('--person-4', '#c59bff'),
      'person-open': read('--person-open', '#ffe58f'),
    },
  };
}

function lerpRate(rate: number, dt: number): number {
  return 1 - Math.pow(1 - rate, dt);
}

function chordWidth(radius: number, dy: number): number {
  const safeR = Math.max(4, radius - 7);
  const clampedDy = Math.min(safeR - 1, Math.abs(dy));
  return Math.max(18, 2 * Math.sqrt(Math.max(0, safeR * safeR - clampedDy * clampedDy)));
}

function fitLine(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

function layoutBubbleLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  radius: number,
  centerDy: number,
  fontSizes: readonly number[],
  fontFamily: string,
): { size: number; lineH: number; lines: string[] } {
  const tokens = text
    .split(/\s+/)
    .flatMap((word) => {
      if (!word.includes('-')) return [word];
      const parts = word.split('-');
      return parts.map((p, idx) => (idx < parts.length - 1 ? `${p}-` : p)).filter(Boolean);
    });

  for (const size of fontSizes) {
    ctx.font = `700 ${size}px ${fontFamily}`;
    const lineH = size + 2;
    const maxW = chordWidth(radius, centerDy + lineH * 0.45);
    const lines: string[] = [];
    let current = '';

    for (const tok of tokens) {
      const sep = current && !current.endsWith('-') ? ' ' : '';
      const test = current ? `${current}${sep}${tok}` : tok;
      if (ctx.measureText(test).width <= maxW) {
        current = test;
      } else if (!current) {
        lines.push(tok);
      } else {
        lines.push(current);
        current = tok;
      }
    }
    if (current) lines.push(current);

    const fitsAll =
      lines.length <= 2 &&
      lines.every((l, idx) => {
        const lineDy = centerDy + (idx - (lines.length - 1) / 2) * lineH;
        return ctx.measureText(l).width <= chordWidth(radius, lineDy);
      });

    if (fitsAll) {
      return { size, lineH, lines };
    }
  }

  const size = fontSizes[fontSizes.length - 1];
  const lineH = size + 2;
  ctx.font = `700 ${size}px ${fontFamily}`;
  const maxW = chordWidth(radius, centerDy);
  if (tokens.length >= 2) {
    const mid = Math.ceil(tokens.length / 2);
    const l1 = fitLine(
      ctx,
      tokens.slice(0, mid).join(' ').replace(/- /g, '-'),
      chordWidth(radius, centerDy - lineH / 2),
    );
    const l2 = fitLine(
      ctx,
      tokens.slice(mid).join(' ').replace(/- /g, '-'),
      chordWidth(radius, centerDy + lineH / 2),
    );
    return { size, lineH, lines: [l1, l2] };
  }
  return { size, lineH, lines: [fitLine(ctx, text, maxW)] };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function MentalLoadBubbles({
  responsibilities,
  groups,
  merged,
  selectedId,
  onSelectTask,
  onReassignTask,
  onToggleMerge,
}: MentalLoadBubblesProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Stabile Drop-Zonen (alle Personen + immer eine "Offen"-Zone zum Ablegen)
  const dropZones = useMemo<ZoneSpec[]>(() => {
    const list: ZoneSpec[] = groups.map((g) => ({
      id: g.id,
      ownerId: g.id === 'open' ? null : g.id,
      name: g.name,
      tone: g.tone,
    }));
    if (!list.some((z) => z.id === 'open')) {
      list.push({ id: 'open', ownerId: null, name: 'Offen', tone: 'person-open' });
    }
    return list;
  }, [groups]);

  // Aktuelle Props über Ref für den 60fps-Loop ohne Neustart
  const latestRef = useRef({
    responsibilities,
    groups,
    dropZones,
    merged,
    selectedId,
    onSelectTask,
    onReassignTask,
    onToggleMerge,
  });

  useEffect(() => {
    latestRef.current = {
      responsibilities,
      groups,
      dropZones,
      merged,
      selectedId,
      onSelectTask,
      onReassignTask,
      onToggleMerge,
    };
  }, [responsibilities, groups, dropZones, merged, selectedId, onSelectTask, onReassignTask, onToggleMerge]);

  // Physik-Zustand über Ref (bleibt zwischen Re-Renders erhalten)
  const simRef = useRef({
    width: 560,
    height: 320,
    dpr: 1,
    time: 0,
    zoneAlpha: 0,
    prevMerged: merged,
    hoverTaskId: null as string | null,
    hoverGroupId: null as string | null,
    drag: null as DragState | null,
    tasks: [] as TaskNode[],
    groups: [] as GroupNode[],
    rings: [] as RingFx[],
    sparkles: [] as SparkleFx[],
    palette: readThemePalette(),
    reducedMotion:
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  });

  // Synchronisiert Aufgaben- & Gruppen-Knoten mit neuen Daten (ohne bestehende Positionen zu verlieren)
  useEffect(() => {
    const sim = simRef.current;
    const { width, height } = sim;
    const minSide = Math.min(width, height);
    const activeGroups = groups.filter((g) => g.count > 0 || g.id !== 'open');
    const visibleGroups = activeGroups.length > 0 ? activeGroups : groups;
    const maxScore = Math.max(1, ...visibleGroups.map((g) => g.totalScore));
    const maxGroupR = Math.min(
      minSide * 0.34,
      width / Math.max(2.4, visibleGroups.length * 2.1),
      84,
    );

    const oldGroupMap = new Map(sim.groups.map((g) => [g.id, g]));
    const nextGroups: GroupNode[] = visibleGroups.map((g, idx) => {
      const frac = visibleGroups.length === 1 ? 0.5 : (idx + 0.5) / visibleGroups.length;
      const targetX = width * (0.14 + frac * 0.72);
      const targetY = height * (idx % 2 === 0 ? 0.49 : 0.53);
      const targetR =
        g.count > 0 ? Math.max(38, Math.sqrt(g.totalScore / maxScore) * maxGroupR) : 0;
      const prev = oldGroupMap.get(g.id);
      if (prev) {
        prev.name = g.name;
        prev.tone = g.tone;
        prev.totalScore = g.totalScore;
        prev.percent = g.percent;
        prev.count = g.count;
        prev.targetX = targetX;
        prev.targetY = targetY;
        prev.targetR = targetR;
        return prev;
      }
      return {
        id: g.id,
        name: g.name,
        tone: g.tone,
        totalScore: g.totalScore,
        percent: g.percent,
        count: g.count,
        x: targetX,
        y: targetY,
        targetX,
        targetY,
        r: merged ? targetR : 0,
        targetR,
        scaleX: 1,
        scaleY: 1,
        phase: idx * 1.7,
      };
    });
    sim.groups = nextGroups;

    const groupById = new Map(nextGroups.map((g) => [g.id, g]));
    const baseTaskR = Math.min(minSide * 0.155, width * 0.095, 46);
    const oldTaskMap = new Map(sim.tasks.map((t) => [t.id, t]));

    sim.tasks = responsibilities.map((item, idx) => {
      const groupId =
        item.ownerId && groupById.has(item.ownerId)
          ? item.ownerId
          : groupById.has('open')
            ? 'open'
            : (nextGroups[0]?.id ?? 'open');
      const group = groupById.get(groupId);
      const tone: BubbleTone = group ? group.tone : 'person-open';
      const targetR = Math.max(29, Math.sqrt(item.mentalLoad / 6) * baseTaskR);
      const prev = oldTaskMap.get(item.id);
      if (prev) {
        prev.title = item.title;
        prev.ml = item.mentalLoad;
        prev.open = item.items?.length ?? 0;
        prev.groupId = groupId;
        prev.tone = tone;
        prev.targetR = targetR;
        return prev;
      }
      const ang = (idx * 2.1) % (Math.PI * 2);
      const cx = group ? group.targetX : width / 2;
      const cy = group ? group.targetY : height / 2;
      return {
        id: item.id,
        title: item.title,
        ml: item.mentalLoad,
        open: item.items?.length ?? 0,
        groupId,
        tone,
        x: Math.min(width - targetR - 10, Math.max(targetR + 10, cx + Math.cos(ang) * 44)),
        y: Math.min(height - targetR - 10, Math.max(targetR + 10, cy + Math.sin(ang) * 40)),
        vx: 0,
        vy: 0,
        r: targetR,
        targetR,
        scaleX: 0.78,
        scaleY: 1.22,
        alpha: merged ? 0 : 1,
        absorbed: merged,
        phase: idx * 0.9,
        trail: [],
      };
    });
  }, [responsibilities, groups, merged]);

  // Übergangs-Choreografie beim Umschalten zwischen Einzelblasen und Bündeln
  useEffect(() => {
    const sim = simRef.current;
    if (sim.prevMerged === merged) return;
    sim.prevMerged = merged;

    const spawnBurst = (x: number, y: number, color: string, count: number) => {
      if (sim.reducedMotion) return;
      sim.rings.push({ x, y, r: 10, maxR: 72, alpha: 0.75, color });
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.35;
        const spd = 1.4 + Math.random() * 2.2;
        sim.sparkles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          r: 2.4 + Math.random() * 2.2,
          alpha: 1,
          color,
        });
      }
    };

    if (merged) {
      sim.tasks.forEach((tn) => {
        tn.absorbed = false;
        tn.trail = [];
        const gn = sim.groups.find((g) => g.id === tn.groupId);
        if (gn) {
          const dx = gn.targetX - tn.x;
          const dy = gn.targetY - tn.y;
          const len = Math.hypot(dx, dy) || 1;
          tn.vx += (-dy / len) * 1.4;
          tn.vy += (dx / len) * 1.4;
        }
      });
      sim.groups.forEach((gn) => {
        gn.x = gn.targetX;
        gn.y = gn.targetY;
        gn.r = sim.reducedMotion ? gn.targetR : Math.max(12, gn.r);
      });
    } else {
      sim.groups.forEach((gn) => {
        if (gn.count > 0) {
          spawnBurst(gn.x, gn.y, sim.palette.tones[gn.tone], 8);
        }
      });
      const byGroup = new Map<string, TaskNode[]>();
      sim.tasks.forEach((tn) => {
        const list = byGroup.get(tn.groupId) ?? [];
        list.push(tn);
        byGroup.set(tn.groupId, list);
      });
      byGroup.forEach((list, groupId) => {
        const gn = sim.groups.find((g) => g.id === groupId);
        const cx = gn ? gn.x : sim.width / 2;
        const cy = gn ? gn.y : sim.height / 2;
        list.forEach((tn, idx) => {
          const ang = (Math.PI * 2 * idx) / list.length - Math.PI / 2 + 0.25;
          tn.absorbed = false;
          tn.alpha = 1;
          tn.x = cx + Math.cos(ang) * 10;
          tn.y = cy + Math.sin(ang) * 10;
          tn.vx = Math.cos(ang) * (sim.reducedMotion ? 0 : 4.2);
          tn.vy = Math.sin(ang) * (sim.reducedMotion ? 0 : 4.2);
          tn.scaleX = 0.78;
          tn.scaleY = 1.22;
          tn.trail = [];
        });
      });
    }
  }, [merged]);

  // Haupt-Effect: ResizeObserver, Theme-Observer, 60fps-Loop & Pointer-Events
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sim = simRef.current;

    const refreshPalette = () => {
      sim.palette = readThemePalette();
    };
    refreshPalette();

    const themeObserver = new MutationObserver(refreshPalette);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-scene', 'class'],
    });
    const darkMq = window.matchMedia('(prefers-color-scheme: dark)');
    darkMq.addEventListener('change', refreshPalette);

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(280, Math.round(rect.width));
      const h = Math.max(260, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sim.width = w;
      sim.height = h;
      sim.dpr = dpr;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);

      // Zielpositionen & Radien bei Größenänderung neu berechnen
      const { groups: latestGroups } = latestRef.current;
      const minSide = Math.min(w, h);
      const visibleGroups = sim.groups;
      const maxScore = Math.max(1, ...latestGroups.map((g) => g.totalScore));
      const maxGroupR = Math.min(
        minSide * 0.34,
        w / Math.max(2.4, visibleGroups.length * 2.1),
        84,
      );
      visibleGroups.forEach((gn, idx) => {
        const frac = visibleGroups.length === 1 ? 0.5 : (idx + 0.5) / visibleGroups.length;
        gn.targetX = w * (0.14 + frac * 0.72);
        gn.targetY = h * (idx % 2 === 0 ? 0.49 : 0.53);
        gn.targetR =
          gn.count > 0 ? Math.max(38, Math.sqrt(gn.totalScore / maxScore) * maxGroupR) : 0;
      });
      const baseTaskR = Math.min(minSide * 0.155, w * 0.095, 46);
      sim.tasks.forEach((tn) => {
        tn.targetR = Math.max(29, Math.sqrt(tn.ml / 6) * baseTaskR);
      });
    };

    updateSize();
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(updateSize);
      resizeObserver.observe(container);
    } else {
      window.addEventListener('resize', updateSize);
    }

    const getZoneForX = (x: number): ZoneSpec => {
      const zones = latestRef.current.dropZones;
      const idx = Math.min(zones.length - 1, Math.max(0, Math.floor((x / sim.width) * zones.length)));
      return zones[idx];
    };

    const spawnBurst = (x: number, y: number, color: string, count: number) => {
      if (sim.reducedMotion) return;
      sim.rings.push({ x, y, r: 10, maxR: 72, alpha: 0.75, color });
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.35;
        const spd = 1.4 + Math.random() * 2.2;
        sim.sparkles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          r: 2.4 + Math.random() * 2.2,
          alpha: 1,
          color,
        });
      }
    };

    const drawBubble = (
      x: number,
      y: number,
      r: number,
      scaleX: number,
      scaleY: number,
      fillColor: string,
      isHovered: boolean,
      isSelected: boolean,
      isDashed: boolean,
      isDragged: boolean,
      drawContent: (radius: number) => void,
    ) => {
      if (r < 2) return;
      const { contour, accentWarm } = sim.palette;
      ctx.save();
      ctx.translate(x, y);
      const boost = isDragged ? 1.09 : isHovered ? 1.05 : 1;
      ctx.scale(scaleX * boost, scaleY * boost);

      // Auswahl-Halo
      if (isSelected && !isDragged) {
        ctx.beginPath();
        ctx.arc(0, 0, r + 4.5, 0, Math.PI * 2);
        ctx.fillStyle = accentWarm;
        ctx.fill();
      }

      // Harter Cartoon-Offset-Schatten (angehoben beim Ziehen)
      ctx.beginPath();
      ctx.arc(isDragged ? 2 : 2, isDragged ? 9 : 3.5, r, 0, Math.PI * 2);
      ctx.fillStyle = contour;
      ctx.globalAlpha = isDragged ? 0.32 : 0.9;
      ctx.fill();
      ctx.globalAlpha = 1;

      // Hauptkreis
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = fillColor;
      ctx.fill();

      // Sanfter Licht-Glanz oben links
      ctx.beginPath();
      ctx.ellipse(-r * 0.32, -r * 0.36, r * 0.22, r * 0.12, -0.6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.fill();

      // Garantiertes Kreis-Clipping für alle Texte im Inneren
      if (r > 12) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1, r - 4), 0, Math.PI * 2);
        ctx.clip();
        drawContent(r);
        ctx.restore();
      }

      // 2px Ink-Kontur
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.lineWidth = isDragged ? 2.8 : isHovered ? 2.5 : 2;
      ctx.strokeStyle = contour;
      if (isDashed) ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.restore();
    };

    const stepPhysics = (dt: number) => {
      const { merged: isMerged } = latestRef.current;
      sim.time += 0.011 * dt;

      const isDraggingTask = Boolean(sim.drag && sim.drag.kind === 'task' && sim.drag.moved);
      sim.zoneAlpha += ((isDraggingTask ? 1 : 0) - sim.zoneAlpha) * lerpRate(0.12, dt);

      // 1. Gruppen-Blasen
      sim.groups.forEach((gn) => {
        const beingDragged = sim.drag?.kind === 'group' && sim.drag.nodeId === gn.id;
        if (!beingDragged) {
          const posK = lerpRate(0.08, dt);
          gn.x += (gn.targetX - gn.x) * posK;
          gn.y += (gn.targetY - gn.y) * posK;
        }

        if (isMerged && gn.count > 0) {
          const absorbedScore = sim.tasks
            .filter((tn) => tn.groupId === gn.id && tn.absorbed)
            .reduce((s, tn) => s + tn.ml, 0);
          const ratio = gn.totalScore > 0 ? Math.max(0.28, absorbedScore / gn.totalScore) : 0;
          const desiredR = sim.reducedMotion ? gn.targetR : gn.targetR * Math.sqrt(ratio);
          gn.r += (desiredR - gn.r) * lerpRate(0.095, dt);
        } else {
          gn.r += (0 - gn.r) * lerpRate(0.14, dt);
        }

        const scaleK = lerpRate(0.11, dt);
        gn.scaleX += (1 - gn.scaleX) * scaleK;
        gn.scaleY += (1 - gn.scaleY) * scaleK;
      });

      // 2. Aufgaben-Blasen
      const dampFloat = Math.pow(0.89, dt);
      const dampMerge = Math.pow(0.84, dt);
      sim.tasks.forEach((tn) => {
        tn.r += (tn.targetR - tn.r) * lerpRate(0.1, dt);
        const scaleK = lerpRate(0.11, dt);
        tn.scaleX += (1 - tn.scaleX) * scaleK;
        tn.scaleY += (1 - tn.scaleY) * scaleK;

        if (sim.drag?.kind === 'task' && sim.drag.nodeId === tn.id) return;

        const gn = sim.groups.find((g) => g.id === tn.groupId);
        const targetX = gn ? gn.targetX : sim.width / 2;
        const targetY = gn ? gn.targetY : sim.height / 2;

        if (isMerged) {
          if (!tn.absorbed) {
            const gx = gn ? gn.x : targetX;
            const gy = gn ? gn.y : targetY;
            const dx = gx - tn.x;
            const dy = gy - tn.y;
            const dist = Math.hypot(dx, dy);

            if (!sim.reducedMotion) {
              tn.trail.push({ x: tn.x, y: tn.y });
              if (tn.trail.length > 7) tn.trail.shift();
            }

            tn.vx = tn.vx * dampMerge + dx * 0.055 * dt;
            tn.vy = tn.vy * dampMerge + dy * 0.055 * dt;
            tn.x += tn.vx * dt;
            tn.y += tn.vy * dt;

            if (dist < Math.max(18, (gn?.r ?? 30) * 0.55) || sim.reducedMotion) {
              tn.absorbed = true;
              tn.alpha = 0;
              tn.trail = [];
              if (gn) {
                gn.scaleX = 1.12;
                gn.scaleY = 0.9;
                spawnBurst(gn.x, gn.y, sim.palette.tones[gn.tone], 5);
              }
            }
          }
        } else {
          tn.alpha += (1 - tn.alpha) * lerpRate(0.12, dt);
          const bobX = sim.reducedMotion ? 0 : Math.cos(sim.time * 0.95 + tn.phase) * 0.038;
          const bobY = sim.reducedMotion ? 0 : Math.sin(sim.time * 1.1 + tn.phase) * 0.038;
          tn.vx += ((targetX - tn.x) * 0.0052 + bobX) * dt;
          tn.vy += ((targetY - tn.y) * 0.0062 + bobY) * dt;
          tn.vx *= dampFloat;
          tn.vy *= dampFloat;
          tn.x += tn.vx * dt;
          tn.y += tn.vy * dt;
        }
      });

      // 3. Weiche Kreis-Kollisionen im Einzel-Modus
      if (!isMerged) {
        const pushFactor = 0.19 * Math.min(1.2, dt);
        for (let pass = 0; pass < 3; pass++) {
          for (let i = 0; i < sim.tasks.length; i++) {
            for (let j = i + 1; j < sim.tasks.length; j++) {
              const a = sim.tasks[i];
              const b = sim.tasks[j];
              const aDrag = sim.drag?.kind === 'task' && sim.drag.nodeId === a.id;
              const bDrag = sim.drag?.kind === 'task' && sim.drag.nodeId === b.id;
              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const dist = Math.hypot(dx, dy) || 0.01;
              const minDist = a.r + b.r + 7;
              if (dist < minDist) {
                const push = (minDist - dist) * pushFactor;
                const nx = dx / dist;
                const ny = dy / dist;
                if (aDrag) {
                  b.x += nx * push * 1.5;
                  b.y += ny * push * 1.5;
                } else if (bDrag) {
                  a.x -= nx * push * 1.5;
                  a.y -= ny * push * 1.5;
                } else {
                  a.x -= nx * push;
                  a.y -= ny * push;
                  b.x += nx * push;
                  b.y += ny * push;
                }
              }
            }
          }
        }

        sim.tasks.forEach((tn) => {
          const pad = tn.r + 10;
          if (tn.x < pad) {
            tn.x = pad;
            tn.vx *= -0.3;
          }
          if (tn.x > sim.width - pad) {
            tn.x = sim.width - pad;
            tn.vx *= -0.3;
          }
          if (tn.y < pad) {
            tn.y = pad;
            tn.vy *= -0.3;
          }
          if (tn.y > sim.height - pad) {
            tn.y = sim.height - pad;
            tn.vy *= -0.3;
          }
        });
      }

      // 4. Ringe & Partikel
      const ringDecay = Math.pow(0.91, dt);
      const sparkVelDecay = Math.pow(0.95, dt);
      const sparkAlphaDecay = Math.pow(0.92, dt);
      for (let i = sim.rings.length - 1; i >= 0; i--) {
        const r = sim.rings[i];
        r.r += (r.maxR - r.r) * lerpRate(0.095, dt);
        r.alpha *= ringDecay;
        if (r.alpha < 0.03) sim.rings.splice(i, 1);
      }
      for (let i = sim.sparkles.length - 1; i >= 0; i--) {
        const p = sim.sparkles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= sparkVelDecay;
        p.vy *= sparkVelDecay;
        p.alpha *= sparkAlphaDecay;
        if (p.alpha < 0.04) sim.sparkles.splice(i, 1);
      }
    };

    const render = () => {
      const { merged: isMerged, selectedId: activeSelectedId, dropZones: zones } = latestRef.current;
      const { width, height, dpr, palette } = sim;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Hintergrund aus Design-Token
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, width, height);

      // Dezentes Retro-Punktraster
      ctx.fillStyle = palette.text;
      ctx.globalAlpha = 0.06;
      for (let gx = 20; gx < width; gx += 26) {
        for (let gy = 20; gy < height; gy += 26) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // Personen-Ablagezonen beim Ziehen einblenden
      if (sim.zoneAlpha > 0.02 && !isMerged && zones.length > 0) {
        const draggedNode =
          sim.drag?.kind === 'task' ? sim.tasks.find((t) => t.id === sim.drag?.nodeId) : null;
        const activeZoneId = draggedNode ? getZoneForX(draggedNode.x).id : null;
        const gap = 8;
        const zoneW = (width - gap * (zones.length + 1)) / zones.length;

        zones.forEach((zone, idx) => {
          const zx = gap + idx * (zoneW + gap);
          const zy = 10;
          const zh = height - 20;
          const fill = palette.tones[zone.tone];
          const isTarget = activeZoneId === zone.id;

          ctx.save();
          ctx.globalAlpha = sim.zoneAlpha * (isTarget ? 0.24 : 0.1);
          drawRoundedRect(ctx, zx, zy, zoneW, zh, 12);
          ctx.fillStyle = fill;
          ctx.fill();

          ctx.globalAlpha = sim.zoneAlpha * (isTarget ? 0.85 : 0.35);
          ctx.lineWidth = isTarget ? 2.2 : 1.5;
          ctx.strokeStyle = isTarget ? palette.contour : fill;
          ctx.setLineDash([5, 4]);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.globalAlpha = sim.zoneAlpha * (isTarget ? 1 : 0.78);
          ctx.font = `800 11.5px ${palette.fontSans}`;
          const labelText = fitLine(ctx, zone.name, Math.max(24, zoneW - 24));
          const pillW = Math.min(zoneW - 10, ctx.measureText(labelText).width + 20);
          const pillX = zx + (zoneW - pillW) / 2;
          drawRoundedRect(ctx, pillX, zy + 8, pillW, 22, 11);
          ctx.fillStyle = fill;
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = palette.contour;
          ctx.stroke();

          ctx.fillStyle = palette.contour;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(labelText, zx + zoneW / 2, zy + 19);
          ctx.restore();
        });
      }

      // Schockwellen-Ringe
      sim.rings.forEach((r) => {
        ctx.save();
        ctx.globalAlpha = r.alpha;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = r.color;
        ctx.stroke();
        ctx.restore();
      });

      // Bewegungs-Spuren beim Bündeln
      sim.tasks.forEach((tn) => {
        if (tn.trail.length > 1 && !tn.absorbed) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(tn.trail[0].x, tn.trail[0].y);
          for (let i = 1; i < tn.trail.length; i++) {
            ctx.lineTo(tn.trail[i].x, tn.trail[i].y);
          }
          ctx.strokeStyle = palette.tones[tn.tone];
          ctx.globalAlpha = 0.36;
          ctx.lineWidth = 3;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.restore();
        }
      });

      // Einzelne Aufgaben-Blasen (gezogene Bubble obenauf)
      const draggedId = sim.drag?.kind === 'task' ? sim.drag.nodeId : null;
      const orderedTasks = draggedId
        ? [...sim.tasks.filter((t) => t.id !== draggedId), ...sim.tasks.filter((t) => t.id === draggedId)]
        : sim.tasks;

      orderedTasks.forEach((tn) => {
        if (tn.absorbed || tn.alpha < 0.05) return;
        const isDragged = tn.id === draggedId;
        const previewTone =
          isDragged && sim.drag?.moved ? getZoneForX(tn.x).tone : tn.tone;
        const fillColor = palette.tones[previewTone];
        const isHover = !isMerged && sim.hoverTaskId === tn.id;
        const isSelected = !isMerged && activeSelectedId === tn.id;

        ctx.save();
        ctx.globalAlpha = tn.alpha;
        drawBubble(
          tn.x,
          tn.y,
          tn.r,
          tn.scaleX,
          tn.scaleY,
          fillColor,
          isHover,
          isSelected,
          previewTone === 'person-open',
          isDragged,
          (r) => {
            ctx.fillStyle = palette.contour;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            const labelCenterY = -r * 0.16;
            const sizes = r >= 40 ? [11.5, 10.5, 9.5] : [10.5, 9.5, 8.8];
            const fitted = layoutBubbleLines(
              ctx,
              tn.title,
              r,
              labelCenterY,
              sizes,
              palette.fontSans,
            );

            ctx.font = `700 ${fitted.size}px ${palette.fontSans}`;
            const startY = labelCenterY - ((fitted.lines.length - 1) * fitted.lineH) / 2;
            fitted.lines.forEach((line, idx) => {
              ctx.fillText(line, 0, startY + idx * fitted.lineH);
            });

            const scoreSize = r >= 38 ? 10.5 : 9.5;
            ctx.font = `700 ${scoreSize}px ${palette.fontMono}`;
            ctx.globalAlpha = 0.85;
            ctx.fillText(`${tn.ml} Pkt`, 0, r * 0.44);

            // Offene Sachen kreisen als kleine Punkte auf dem Rand
            ctx.globalAlpha = 1;
            const dots = Math.min(5, tn.open);
            for (let i = 0; i < dots; i++) {
              const angle = -Math.PI / 2 + (i - (dots - 1) / 2) * (13 / r) + Math.PI / 5;
              ctx.beginPath();
              ctx.arc(Math.cos(angle) * r, Math.sin(angle) * r, 4.6, 0, Math.PI * 2);
              ctx.fillStyle = palette.accentWarm;
              ctx.fill();
              ctx.lineWidth = 1.6;
              ctx.strokeStyle = palette.contour;
              ctx.stroke();
            }
          },
        );
        ctx.restore();
      });

      // Große Personen-Blasen
      sim.groups.forEach((gn) => {
        if (gn.r < 4 || gn.count === 0) return;
        const isDragged = sim.drag?.kind === 'group' && sim.drag.nodeId === gn.id;
        const isHover = isMerged && sim.hoverGroupId === gn.id;
        const floatY = sim.reducedMotion || isDragged ? 0 : Math.sin(sim.time * 1.4 + gn.phase) * 3;
        const cy = gn.y + floatY;

        drawBubble(
          gn.x,
          cy,
          gn.r,
          gn.scaleX,
          gn.scaleY,
          palette.tones[gn.tone],
          isHover,
          false,
          gn.tone === 'person-open',
          isDragged,
          (r) => {
            if (r < 24) return;
            ctx.fillStyle = palette.contour;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            const showCount = r >= 52;
            const nameY = showCount ? -15 : -8;
            const statY = showCount ? 4 : 9;

            const nameSize = r > 58 ? 16 : r > 44 ? 13.5 : 11.5;
            ctx.font = `800 ${nameSize}px ${palette.fontDisplay}`;
            ctx.fillText(fitLine(ctx, gn.name, chordWidth(r, nameY)), 0, nameY);

            const statText = r >= 48 ? `${gn.totalScore} Pkt · ${gn.percent} %` : `${gn.percent} %`;
            const statSize = r > 58 ? 12.5 : r > 44 ? 11 : 10;
            ctx.font = `700 ${statSize}px ${palette.fontMono}`;
            ctx.fillText(fitLine(ctx, statText, chordWidth(r, statY)), 0, statY);

            if (showCount) {
              ctx.globalAlpha = 0.85;
              ctx.font = `600 10.5px ${palette.fontSans}`;
              const countText = `${gn.count} ${gn.count === 1 ? 'Bereich' : 'Bereiche'}`;
              ctx.fillText(fitLine(ctx, countText, chordWidth(r, 22)), 0, 22);
            }
          },
        );
      });

      // Ink-Sparkles
      sim.sparkles.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = palette.contour;
        ctx.stroke();
        ctx.restore();
      });

      ctx.restore();
    };

    const getPointerPos = (evt: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: evt.clientX - rect.left, y: evt.clientY - rect.top };
    };

    const updateCursor = () => {
      if (sim.drag) {
        canvas.style.cursor = 'grabbing';
      } else if (sim.hoverTaskId || sim.hoverGroupId) {
        canvas.style.cursor = 'grab';
      } else {
        canvas.style.cursor = 'default';
      }
    };

    const onPointerDown = (evt: PointerEvent) => {
      const { x, y } = getPointerPos(evt);
      const { merged: isMerged } = latestRef.current;

      if (isMerged) {
        for (let i = sim.groups.length - 1; i >= 0; i--) {
          const gn = sim.groups[i];
          if (gn.r > 4 && Math.hypot(x - gn.x, y - gn.y) <= gn.r) {
            sim.drag = {
              kind: 'group',
              nodeId: gn.id,
              pointerId: evt.pointerId,
              offsetX: gn.x - x,
              offsetY: gn.y - y,
              startX: x,
              startY: y,
              lastX: x,
              lastY: y,
              moved: false,
              vx: 0,
              vy: 0,
            };
            canvas.setPointerCapture(evt.pointerId);
            updateCursor();
            return;
          }
        }
        return;
      }

      for (let i = sim.tasks.length - 1; i >= 0; i--) {
        const tn = sim.tasks[i];
        if (!tn.absorbed && Math.hypot(x - tn.x, y - tn.y) <= tn.r) {
          sim.drag = {
            kind: 'task',
            nodeId: tn.id,
            pointerId: evt.pointerId,
            offsetX: tn.x - x,
            offsetY: tn.y - y,
            startX: x,
            startY: y,
            lastX: x,
            lastY: y,
            moved: false,
            vx: 0,
            vy: 0,
          };
          tn.scaleX = 1.08;
          tn.scaleY = 0.94;
          canvas.setPointerCapture(evt.pointerId);
          updateCursor();
          return;
        }
      }
    };

    const onPointerMove = (evt: PointerEvent) => {
      const { x, y } = getPointerPos(evt);
      const { merged: isMerged } = latestRef.current;

      if (sim.drag && sim.drag.pointerId === evt.pointerId) {
        if (Math.hypot(x - sim.drag.startX, y - sim.drag.startY) > 5) {
          sim.drag.moved = true;
        }
        sim.drag.vx = x - sim.drag.lastX;
        sim.drag.vy = y - sim.drag.lastY;
        sim.drag.lastX = x;
        sim.drag.lastY = y;

        const targetNode =
          sim.drag.kind === 'task'
            ? sim.tasks.find((t) => t.id === sim.drag?.nodeId)
            : sim.groups.find((g) => g.id === sim.drag?.nodeId);
        if (targetNode) {
          const pad = targetNode.r + 8;
          targetNode.x = Math.min(sim.width - pad, Math.max(pad, x + sim.drag.offsetX));
          targetNode.y = Math.min(sim.height - pad, Math.max(pad, y + sim.drag.offsetY));
        }
        updateCursor();
        return;
      }

      sim.hoverTaskId = null;
      sim.hoverGroupId = null;
      if (isMerged) {
        for (const gn of sim.groups) {
          if (gn.r > 4 && Math.hypot(x - gn.x, y - gn.y) <= gn.r) {
            sim.hoverGroupId = gn.id;
            break;
          }
        }
      } else {
        for (let i = sim.tasks.length - 1; i >= 0; i--) {
          const tn = sim.tasks[i];
          if (!tn.absorbed && Math.hypot(x - tn.x, y - tn.y) <= tn.r) {
            sim.hoverTaskId = tn.id;
            break;
          }
        }
      }
      updateCursor();
    };

    const finishDrag = (evt: PointerEvent) => {
      const current = sim.drag;
      if (!current || current.pointerId !== evt.pointerId) return;
      sim.drag = null;

      if (canvas.hasPointerCapture(evt.pointerId)) {
        canvas.releasePointerCapture(evt.pointerId);
      }

      const { onSelectTask: selectTask, onReassignTask: reassignTask, onToggleMerge: toggleMerge } =
        latestRef.current;

      if (current.kind === 'group') {
        const gn = sim.groups.find((g) => g.id === current.nodeId);
        if (!current.moved) {
          toggleMerge();
        } else if (gn) {
          gn.scaleX = 1.12;
          gn.scaleY = 0.9;
        }
        updateCursor();
        return;
      }

      const tn = sim.tasks.find((t) => t.id === current.nodeId);
      if (!tn) {
        updateCursor();
        return;
      }

      if (current.moved) {
        tn.vx = Math.max(-5.5, Math.min(5.5, current.vx * 0.36));
        tn.vy = Math.max(-5.5, Math.min(5.5, current.vy * 0.36));

        const targetZone = getZoneForX(tn.x);
        if (targetZone.id !== tn.groupId) {
          tn.groupId = targetZone.id;
          tn.tone = targetZone.tone;
          tn.scaleX = 1.24;
          tn.scaleY = 0.8;
          spawnBurst(tn.x, tn.y, sim.palette.tones[targetZone.tone], 8);
          reassignTask(tn.id, targetZone.ownerId);
        } else {
          tn.scaleX = 1.12;
          tn.scaleY = 0.9;
        }
      } else {
        selectTask(tn.id);
      }
      updateCursor();
    };

    const onPointerLeave = () => {
      if (!sim.drag) {
        sim.hoverTaskId = null;
        sim.hoverGroupId = null;
        updateCursor();
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', finishDrag);
    canvas.addEventListener('pointercancel', finishDrag);
    canvas.addEventListener('pointerleave', onPointerLeave);

    let rafId = 0;
    let lastFrameTime = performance.now();
    const tick = (now: number) => {
      const elapsed = now - lastFrameTime;
      lastFrameTime = now;
      const dt = Math.min(2, Math.max(0.2, elapsed / 16.6667));
      stepPhysics(dt);
      render();
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      themeObserver.disconnect();
      darkMq.removeEventListener('change', refreshPalette);
      if (resizeObserver) {
        resizeObserver.disconnect();
      } else {
        window.removeEventListener('resize', updateSize);
      }
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', finishDrag);
      canvas.removeEventListener('pointercancel', finishDrag);
      canvas.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <div ref={containerRef} className="ml-arena" role="region" aria-label="Mental-Load-Blasen">
      <canvas
        ref={canvasRef}
        className="ml-arena-canvas"
        aria-label="Interaktive Mental-Load-Blasen: zum Umverteilen ziehen oder zum Bearbeiten anklicken"
      />
    </div>
  );
}
