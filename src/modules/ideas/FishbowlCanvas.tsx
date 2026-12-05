import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type { IdeaCategory, IdeaItem } from '../../core/types';
import {
  IDEA_CATEGORY_META,
  IDEA_WEATHER_META,
  matchesIdeaWeatherFilter,
} from './ideaMeta';
import type { IdeaWeatherFilter } from './ideaMeta';

export interface FishbowlHandle {
  drawRandom: () => void;
  shake: () => void;
  crumpleBack: () => void;
  celebrateAccept: () => void;
}

export interface FishbowlCanvasProps {
  /** Nur offene (noch im Glas liegende) Ideen */
  ideas: readonly IdeaItem[];
  weatherFilter: IdeaWeatherFilter;
  onOpenIdeaChange: (idea: IdeaItem | null) => void;
  onHintChange?: (hint: string) => void;
}

interface Vec2 {
  x: number;
  y: number;
}

interface CrumpleShape {
  verts: Vec2[];
  edgeWobble: Array<{ dx: number; dy: number }>;
  p1: Vec2;
  p2: Vec2;
  noteTilt: number;
}

type SlipState =
  | 'dropping'
  | 'inside'
  | 'grabbed'
  | 'rising'
  | 'unfolding'
  | 'open'
  | 'draggingBack'
  | 'crumpling';

interface SlipBody {
  id: string;
  title: string;
  category: IdeaCategory;
  weather: IdeaItem['weather'];
  r: number;
  shape: CrumpleShape;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  state: SlipState;
  driftPhase: number;
  scale: number;
  unfoldT: number;
}

interface SparkleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  rot: number;
  vRot: number;
}

interface BowlGeometry {
  w: number;
  h: number;
  cx: number;
  cy: number;
  R: number;
  neckHalfW: number;
  neckY: number;
  rimY: number;
  rimHalfW: number;
  baseHalfW: number;
  baseY: number;
  topAngle: number;
  botAngle: number;
  noteW: number;
  noteH: number;
  openTargetY: number;
  shakeX: number;
  shakeVx: number;
  shakeRot: number;
  shakeVrot: number;
}

interface FishbowlPalette {
  contour: string;
  primary: string;
  accent: string;
  warm: string;
  muted: string;
  glassTop: string;
  glassBot: string;
  glassRim: string;
  coaster: string;
  coasterEdge: string;
  slips: Record<IdeaCategory, string>;
  seals: Record<IdeaCategory, string>;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function buildCrumpleShape(seedId: string, r: number): CrumpleShape {
  let s = (hashString(seedId) % 233279) + 1;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  const count = 12;
  const verts: Vec2[] = [];
  for (let i = 0; i < count; i++) {
    const baseAng = (Math.PI * 2 * i) / count;
    const jitterAng = (rand() - 0.5) * 0.2;
    const ang = baseAng + jitterAng;
    const radScale = (i % 2 === 0 ? 0.96 : 0.78) + rand() * 0.22;
    verts.push({
      x: Math.cos(ang) * r * radScale,
      y: Math.sin(ang) * r * radScale,
    });
  }

  const edgeWobble = Array.from({ length: count }, () => ({
    dx: (rand() - 0.5) * 2.4,
    dy: (rand() - 0.5) * 2.4,
  }));

  const p1 = {
    x: (rand() - 0.5) * r * 0.36 - r * 0.16,
    y: (rand() - 0.5) * r * 0.32 - r * 0.08,
  };
  const p2 = {
    x: (rand() - 0.5) * r * 0.36 + r * 0.2,
    y: (rand() - 0.5) * r * 0.32 + r * 0.14,
  };

  const noteTilt = (rand() - 0.5) * 0.065;
  return { verts, edgeWobble, p1, p2, noteTilt };
}

/**
 * 12-Punkt-Umriss des noch zusammengefalteten Papier-Päckchens ([-xF..+xF] × [yTop..yBot]),
 * passend zu den 12 Winkeln der geknüllten Kugel für nahtloses Entknüllen vor dem Aufklappen.
 */
function getFoldedPacketVerts(xF: number, yTop: number, yBot: number): Vec2[] {
  const ym = (yTop + yBot) / 2;
  const qy = (yBot - yTop) * 0.25;
  return [
    { x: xF, y: ym },
    { x: xF, y: ym + qy },
    { x: xF, y: yBot },
    { x: 0, y: yBot },
    { x: -xF, y: yBot },
    { x: -xF, y: ym + qy },
    { x: -xF, y: ym },
    { x: -xF, y: ym - qy },
    { x: -xF, y: yTop },
    { x: 0, y: yTop },
    { x: xF * 0.5, y: yTop },
    { x: xF, y: yTop },
  ];
}

function readFishbowlPalette(): FishbowlPalette {
  const cs = getComputedStyle(document.documentElement);
  const get = (token: string, fallback: string) => cs.getPropertyValue(token).trim() || fallback;

  return {
    contour: get('--contour', '#141b26'),
    primary: get('--nav-active-bg', '#1b83d6'),
    accent: get('--accent', '#175c41'),
    warm: get('--accent-warm', '#ffd447'),
    muted: get('--muted', '#50657d'),
    glassTop: get('--idea-glass-top', 'rgba(224, 247, 242, 0.36)'),
    glassBot: get('--idea-glass-bot', 'rgba(162, 214, 198, 0.28)'),
    glassRim: get('--idea-glass-rim', 'rgba(255, 255, 255, 0.72)'),
    coaster: get('--idea-coaster', '#d9ae4c'),
    coasterEdge: get('--idea-coaster-edge', '#9d7722'),
    slips: {
      date: get('--idea-slip-date', '#ffd9de'),
      cook: get('--idea-slip-cook', '#ffecbe'),
      trip: get('--idea-slip-trip', '#d0f2e4'),
      home: get('--idea-slip-home', '#dfecff'),
      surprise: get('--idea-slip-surprise', '#f0e1ff'),
    },
    seals: {
      date: get('--idea-seal-date', '#e04f68'),
      cook: get('--idea-seal-cook', '#e28b1a'),
      trip: get('--idea-seal-trip', '#1b9466'),
      home: get('--idea-seal-home', '#2c7be5'),
      surprise: get('--idea-seal-surprise', '#8f4fd4'),
    },
  };
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function tracePoly(ctx: CanvasRenderingContext2D, pts: Vec2[], dx = 0, dy = 0): void {
  ctx.beginPath();
  ctx.moveTo(pts[0].x + dx, pts[0].y + dy);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x + dx, pts[i].y + dy);
  }
  ctx.closePath();
}

function traceBowlPath(ctx: CanvasRenderingContext2D, bowl: BowlGeometry): void {
  const { cx, cy, R, rimY, rimHalfW, neckY, neckHalfW, topAngle, botAngle } = bowl;
  const leftTopA = -Math.PI / 2 - topAngle;
  const leftBotA = Math.PI / 2 + botAngle;
  const rightBotA = Math.PI / 2 - botAngle;
  const rightTopA = -Math.PI / 2 + topAngle;

  ctx.beginPath();
  ctx.moveTo(cx - rimHalfW, rimY);
  ctx.quadraticCurveTo(cx - neckHalfW - 4, neckY - 4, cx - neckHalfW, neckY);
  ctx.arc(cx, cy, R, leftTopA, leftBotA, true);
  ctx.lineTo(cx + bowl.baseHalfW, bowl.baseY);
  ctx.arc(cx, cy, R, rightBotA, rightTopA, true);
  ctx.quadraticCurveTo(cx + neckHalfW + 4, neckY - 4, cx + rimHalfW, rimY);
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  font: string,
): string[] {
  ctx.font = font;
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

/**
 * Interaktives 60-FPS-Fishbowl-Canvas für das Ideen-Glas:
 * - Geknüllte Papierkugeln ohne wildes Spinnen (ruhige 2D-Stapelphysik)
 * - Per Drag & Drop nach oben aus dem Glas ziehbar → echtes mehrstufiges Entknüllen
 *   direkt über dem Glas als echter Sky-&-Tactile-Papier-Zettel
 * - Per Drag & Drop (mit Live-Zusammenknüllen) oder per Button zurück ins Glas
 */
export const FishbowlCanvas = forwardRef<FishbowlHandle, FishbowlCanvasProps>(
  function FishbowlCanvas({ ideas, weatherFilter, onOpenIdeaChange, onHintChange }, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    const latestPropsRef = useRef({
      ideas,
      weatherFilter,
      onOpenIdeaChange,
      onHintChange,
    });

    useEffect(() => {
      latestPropsRef.current = {
        ideas,
        weatherFilter,
        onOpenIdeaChange,
        onHintChange,
      };
    }, [ideas, weatherFilter, onOpenIdeaChange, onHintChange]);

    const simRef = useRef<{
      bowl: BowlGeometry;
      palette: FishbowlPalette;
      slips: SlipBody[];
      particles: SparkleParticle[];
      grabbedSlip: SlipBody | null;
      dragBackSlip: SlipBody | null;
      dragTarget: Vec2;
      dragOffset: Vec2;
      stirPointer: { down: boolean; x: number; y: number };
      pendingDrawTimer: number | null;
      globalTime: number;
      lastOpenId: string | null;
      lastHint: string;
      initialized: boolean;
      reducedMotion: boolean;
      triggerShake: (strength?: number) => void;
      drawRandom: () => void;
      crumpleBack: () => void;
      celebrateAccept: () => void;
    }>({
      bowl: {
        w: 520,
        h: 440,
        cx: 260,
        cy: 298,
        R: 122,
        neckHalfW: 66,
        neckY: 196,
        rimY: 181,
        rimHalfW: 75,
        baseHalfW: 64,
        baseY: 400,
        topAngle: 0.58,
        botAngle: 0.56,
        noteW: 274,
        noteH: 112,
        openTargetY: 96,
        shakeX: 0,
        shakeVx: 0,
        shakeRot: 0,
        shakeVrot: 0,
      },
      palette: {
        contour: '#141b26',
        primary: '#1b83d6',
        accent: '#175c41',
        warm: '#ffd447',
        muted: '#50657d',
        glassTop: 'rgba(224, 247, 242, 0.36)',
        glassBot: 'rgba(162, 214, 198, 0.28)',
        glassRim: 'rgba(255, 255, 255, 0.72)',
        coaster: '#d9ae4c',
        coasterEdge: '#9d7722',
        slips: {
          date: '#ffd9de',
          cook: '#ffecbe',
          trip: '#d0f2e4',
          home: '#dfecff',
          surprise: '#f0e1ff',
        },
        seals: {
          date: '#e04f68',
          cook: '#e28b1a',
          trip: '#1b9466',
          home: '#2c7be5',
          surprise: '#8f4fd4',
        },
      },
      slips: [],
      particles: [],
      grabbedSlip: null,
      dragBackSlip: null,
      dragTarget: { x: 0, y: 0 },
      dragOffset: { x: 0, y: 0 },
      stirPointer: { down: false, x: 0, y: 0 },
      pendingDrawTimer: null,
      globalTime: 0,
      lastOpenId: null,
      lastHint: '',
      initialized: false,
      reducedMotion: false,
      triggerShake: () => {},
      drawRandom: () => {},
      crumpleBack: () => {},
      celebrateAccept: () => {},
    });

    useImperativeHandle(
      ref,
      () => ({
        drawRandom: () => simRef.current.drawRandom(),
        shake: () => simRef.current.triggerShake(1),
        crumpleBack: () => simRef.current.crumpleBack(),
        celebrateAccept: () => simRef.current.celebrateAccept(),
      }),
      [],
    );

    // Sync IndexedDB-Ideen in die laufende 60-FPS-Physik (ohne Reset der ruhenden Kugeln!)
    useEffect(() => {
      const sim = simRef.current;
      const incomingMap = new Map(ideas.map((item) => [item.id, item]));

      // Entfernte / erledigte Ideen aus der Simulation nehmen
      for (let i = sim.slips.length - 1; i >= 0; i--) {
        const slip = sim.slips[i];
        const fresh = incomingMap.get(slip.id);
        if (!fresh) {
          if (sim.grabbedSlip?.id === slip.id) sim.grabbedSlip = null;
          if (sim.dragBackSlip?.id === slip.id) sim.dragBackSlip = null;
          sim.slips.splice(i, 1);
        } else {
          slip.title = fresh.title;
          slip.category = fresh.category;
          slip.weather = fresh.weather;
        }
      }

      // Neue Ideen als geknüllte Papierkugel oben einwerfen!
      const existingIds = new Set(sim.slips.map((s) => s.id));
      let stagger = 0;
      for (const idea of ideas) {
        if (existingIds.has(idea.id)) continue;
        const h = hashString(idea.id);
        const radius = 19.5 + (h % 4) * 1.4;
        const dropOffset = ((h % 100) / 100 - 0.5) * 44;
        const dropIn = true;
        sim.slips.push({
          id: idea.id,
          title: idea.title,
          category: idea.category,
          weather: idea.weather,
          r: radius,
          shape: buildCrumpleShape(idea.id, radius),
          x: sim.bowl.cx + dropOffset,
          y: sim.bowl.rimY - 46 - stagger * 22,
          vx: ((h % 31) - 15) * 1.8,
          vy: dropIn ? 75 + (h % 25) : 0,
          angle: ((h % 360) * Math.PI) / 180,
          vAngle: 0,
          state: 'dropping',
          driftPhase: (h % 62) / 10,
          scale: 1,
          unfoldT: 0,
        });
        stagger += 1;
      }

      sim.initialized = true;

      // Falls der offene Zettel gelöscht/abgehakt wurde, Eltern-State synchron halten
      const openSlip = sim.slips.find((s) => s.state === 'open' || s.state === 'draggingBack');
      const nextOpenId = openSlip?.id ?? null;
      if (nextOpenId !== sim.lastOpenId) {
        sim.lastOpenId = nextOpenId;
        onOpenIdeaChange(nextOpenId ? (incomingMap.get(nextOpenId) ?? null) : null);
      }
    }, [ideas, onOpenIdeaChange]);

    // Haupt-Canvas-Loop, Pointer-Events & Theme-Beobachter
    useEffect(() => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const sim = simRef.current;

      const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const syncMotion = () => {
        sim.reducedMotion = motionMq.matches;
      };
      syncMotion();
      motionMq.addEventListener('change', syncMotion);

      const refreshPalette = () => {
        sim.palette = readFishbowlPalette();
      };
      refreshPalette();

      const themeObserver = new MutationObserver(refreshPalette);
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme', 'data-scene', 'class'],
      });

      const updateGeometry = () => {
        const rect = container.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(260, Math.round(rect.width));
        const h = Math.max(390, Math.round(rect.height));
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const prevCx = sim.bowl.cx;
        const b = sim.bowl;
        b.w = w;
        b.h = h;
        b.cx = w / 2;
        b.R = Math.min(w * 0.32, h * 0.285, 128);
        b.cy = h * 0.675;

        const topAngle = 0.58;
        const botAngle = 0.56;
        b.neckHalfW = b.R * Math.sin(topAngle);
        b.neckY = b.cy - b.R * Math.cos(topAngle);
        b.rimY = b.neckY - 15;
        b.rimHalfW = b.neckHalfW + 9;
        b.baseHalfW = b.R * Math.sin(botAngle);
        b.baseY = b.cy + b.R * Math.cos(botAngle);
        b.topAngle = topAngle;
        b.botAngle = botAngle;

        b.noteW = Math.min(282, w - 28);
        b.noteH = 112;
        b.openTargetY = Math.max(96, b.rimY - 80);

        // Bestehende Zettel horizontal zentriert halten, wenn sich die Breite ändert
        const dx = b.cx - prevCx;
        if (Math.abs(dx) > 0.5) {
          for (const s of sim.slips) {
            s.x += dx;
          }
        }
      };

      updateGeometry();
      const resizeObserver = new ResizeObserver(updateGeometry);
      resizeObserver.observe(container);

      const spawnSparkles = (x: number, y: number, count = 16) => {
        if (sim.reducedMotion) return;
        const colors = [sim.palette.primary, sim.palette.warm, sim.palette.accent, '#ffffff'];
        for (let i = 0; i < count; i++) {
          const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
          const speed = 60 + Math.random() * 125;
          sim.particles.push({
            x,
            y,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed - 30,
            size: 2.8 + Math.random() * 3,
            life: 0.5 + Math.random() * 0.32,
            maxLife: 0.82,
            color: colors[i % colors.length],
            rot: Math.random() * Math.PI,
            vRot: (Math.random() - 0.5) * 5,
          });
        }
      };

      const emitOpenIdea = (slip: SlipBody | null) => {
        const nextId = slip?.id ?? null;
        if (nextId === sim.lastOpenId) return;
        sim.lastOpenId = nextId;
        const matched = nextId
          ? (latestPropsRef.current.ideas.find((item) => item.id === nextId) ?? null)
          : null;
        latestPropsRef.current.onOpenIdeaChange(matched);
      };

      const emitHint = () => {
        const cb = latestPropsRef.current.onHintChange;
        if (!cb) return;
        let hint = 'Zettel greifen & nach oben rausziehen';
        const busy =
          sim.pendingDrawTimer !== null ||
          sim.slips.some(
            (s) => s.state === 'rising' || s.state === 'unfolding' || s.state === 'crumpling',
          );
        if (busy) {
          hint = '';
        } else if (sim.dragBackSlip) {
          hint =
            sim.dragBackSlip.unfoldT < 0.65
              ? 'Loslassen → fällt zurück ins Glas'
              : 'Ins Glas ziehen zum Zurückknüllen';
        } else if (sim.slips.some((s) => s.state === 'open')) {
          hint = 'Zettel packen & zurück ins Glas ziehen';
        } else if (sim.grabbedSlip) {
          hint =
            sim.grabbedSlip.y < sim.bowl.rimY + 14
              ? 'Loslassen zum Entknüllen'
              : 'Über den Glasrand ziehen';
        } else if (sim.slips.length === 0) {
          hint = 'Noch keine Zettel im Glas';
        }

        if (hint !== sim.lastHint) {
          sim.lastHint = hint;
          cb(hint);
        }
      };

      const triggerShake = (strength = 1) => {
        if (!sim.reducedMotion) {
          sim.bowl.shakeVx += (Math.random() > 0.5 ? 1 : -1) * 260 * strength;
          sim.bowl.shakeVrot += (Math.random() > 0.5 ? 1 : -1) * 1.4 * strength;
        }
        for (const s of sim.slips) {
          if (s.state !== 'inside') continue;
          const dx = s.x - sim.bowl.cx;
          s.vx += ((Math.random() - 0.5) * 185 - dx * 0.45) * strength;
          s.vy += (-190 - Math.random() * 140) * strength;
          s.vAngle += (Math.random() - 0.5) * 0.7 * strength;
        }
      };

      const crumpleBack = () => {
        const openSlip = sim.slips.find(
          (s) => s.state === 'open' || s.state === 'unfolding' || s.state === 'draggingBack',
        );
        if (!openSlip) return;
        sim.dragBackSlip = null;
        if (sim.reducedMotion) {
          openSlip.unfoldT = 0;
          openSlip.x = sim.bowl.cx;
          openSlip.y = sim.bowl.rimY + 20;
          openSlip.state = 'inside';
        } else {
          openSlip.state = 'crumpling';
        }
        emitOpenIdea(null);
        emitHint();
      };

      const startRisingAndUnfolding = (slip: SlipBody) => {
        if (sim.reducedMotion) {
          slip.x = sim.bowl.cx;
          slip.y = sim.bowl.openTargetY;
          slip.angle = slip.shape.noteTilt;
          slip.unfoldT = 1;
          slip.state = 'open';
          emitOpenIdea(slip);
          emitHint();
          return;
        }
        slip.state = 'rising';
        slip.vAngle = 0;
        slip.unfoldT = 0;
        emitOpenIdea(null);
        emitHint();
      };

      const drawRandom = () => {
        if (sim.pendingDrawTimer !== null) return;
        const busy = sim.slips.some(
          (s) => s.state === 'rising' || s.state === 'unfolding' || s.state === 'crumpling',
        );
        if (busy) return;

        crumpleBack();

        const filter = latestPropsRef.current.weatherFilter;
        const candidates = sim.slips.filter(
          (s) => s.state === 'inside' && matchesIdeaWeatherFilter(s, filter),
        );
        if (candidates.length === 0) return;

        if (sim.reducedMotion) {
          const chosen = candidates[Math.floor(Math.random() * candidates.length)];
          const idx = sim.slips.indexOf(chosen);
          if (idx >= 0) {
            sim.slips.splice(idx, 1);
            sim.slips.push(chosen);
          }
          startRisingAndUnfolding(chosen);
          return;
        }

        triggerShake(0.95);
        emitHint();

        sim.pendingDrawTimer = window.setTimeout(() => {
          sim.pendingDrawTimer = null;
          const activeFilter = latestPropsRef.current.weatherFilter;
          const pool = sim.slips.filter(
            (s) => s.state === 'inside' && matchesIdeaWeatherFilter(s, activeFilter),
          );
          if (pool.length === 0) {
            emitHint();
            return;
          }
          const chosen = pool[Math.floor(Math.random() * pool.length)];
          const idx = sim.slips.indexOf(chosen);
          if (idx >= 0) {
            sim.slips.splice(idx, 1);
            sim.slips.push(chosen);
          }
          spawnSparkles(sim.bowl.cx, sim.bowl.rimY, 16);
          startRisingAndUnfolding(chosen);
        }, 350);
      };

      const celebrateAccept = () => {
        spawnSparkles(sim.bowl.cx, sim.bowl.openTargetY, 22);
      };

      sim.triggerShake = triggerShake;
      sim.drawRandom = drawRandom;
      sim.crumpleBack = crumpleBack;
      sim.celebrateAccept = celebrateAccept;

      // Pointer-Events: Drag & Drop raus UND Drag & Drop zurück ins Glas
      const getCanvasPos = (e: PointerEvent): Vec2 => {
        const rect = canvas.getBoundingClientRect();
        return { x: e.clientX - rect.left, y: e.clientY - rect.top };
      };

      const findOpenNoteAt = (px: number, py: number): SlipBody | null => {
        const openSlip = sim.slips.find((s) => s.state === 'open');
        if (!openSlip) return null;
        const hw = sim.bowl.noteW / 2 + 8;
        const hh = sim.bowl.noteH / 2 + 8;
        if (Math.abs(px - openSlip.x) <= hw && Math.abs(py - openSlip.y) <= hh) {
          return openSlip;
        }
        return null;
      };

      const findSlipAt = (px: number, py: number): { slip: SlipBody; index: number } | null => {
        const filter = latestPropsRef.current.weatherFilter;
        for (let i = sim.slips.length - 1; i >= 0; i--) {
          const s = sim.slips[i];
          if (s.state !== 'inside') continue;
          if (!matchesIdeaWeatherFilter(s, filter)) continue;
          if (Math.hypot(s.x - px, s.y - py) <= s.r + 9) {
            return { slip: s, index: i };
          }
        }
        return null;
      };

      const onPointerDown = (e: PointerEvent) => {
        const busy = sim.slips.some(
          (s) => s.state === 'rising' || s.state === 'unfolding' || s.state === 'crumpling',
        );
        if (busy) return;
        const p = getCanvasPos(e);

        // 1) Geöffneten Zettel packen zum Zurückziehen ins Glas
        const hitOpen = findOpenNoteAt(p.x, p.y);
        if (hitOpen) {
          sim.dragBackSlip = hitOpen;
          hitOpen.state = 'draggingBack';
          sim.dragOffset = { x: hitOpen.x - p.x, y: hitOpen.y - p.y };
          sim.dragTarget = { x: p.x + sim.dragOffset.x, y: p.y + sim.dragOffset.y };
          canvas.setPointerCapture(e.pointerId);
          emitHint();
          return;
        }

        // 2) Papierkugel im Glas greifen zum Rausziehen
        const hit = findSlipAt(p.x, p.y);
        if (hit) {
          crumpleBack();
          sim.slips.splice(hit.index, 1);
          sim.slips.push(hit.slip);
          sim.grabbedSlip = hit.slip;
          hit.slip.state = 'grabbed';
          hit.slip.vx = 0;
          hit.slip.vy = 0;
          hit.slip.vAngle = 0;
          sim.dragOffset = { x: hit.slip.x - p.x, y: hit.slip.y - p.y };
          sim.dragTarget = { x: p.x + sim.dragOffset.x, y: p.y + sim.dragOffset.y };
          canvas.setPointerCapture(e.pointerId);
          emitHint();
          return;
        }

        // 3) Sonst sanft im Glas rühren
        sim.stirPointer = { down: true, x: p.x, y: p.y };
        canvas.setPointerCapture(e.pointerId);
        let nudged = false;
        for (const s of sim.slips) {
          if (s.state !== 'inside') continue;
          const dx = s.x - p.x;
          const dy = s.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 68) {
            nudged = true;
            const force = (1 - dist / 68) * 190;
            const nx = dist > 1 ? dx / dist : 0;
            const ny = dist > 1 ? dy / dist : -1;
            s.vx += nx * force;
            s.vy += ny * force - 75;
          }
        }
        if (!nudged && sim.slips.length > 0) {
          triggerShake(0.4);
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        const p = getCanvasPos(e);

        if (sim.dragBackSlip) {
          sim.dragTarget = { x: p.x + sim.dragOffset.x, y: p.y + sim.dragOffset.y };
          if (sim.dragBackSlip.y > sim.bowl.rimY + 18) {
            const dropped = sim.dragBackSlip;
            sim.dragBackSlip = null;
            dropped.unfoldT = 0;
            dropped.state = 'inside';
            dropped.vx = (Math.random() - 0.5) * 28;
            dropped.vy = 95;
            dropped.vAngle = 0;
            emitOpenIdea(null);
            emitHint();
          } else {
            emitHint();
          }
          return;
        }

        if (sim.grabbedSlip) {
          sim.dragTarget = { x: p.x + sim.dragOffset.x, y: p.y + sim.dragOffset.y };
          if (sim.grabbedSlip.y < sim.bowl.rimY - 34) {
            const pulled = sim.grabbedSlip;
            sim.grabbedSlip = null;
            spawnSparkles(pulled.x, pulled.y, 16);
            startRisingAndUnfolding(pulled);
          } else {
            emitHint();
          }
          return;
        }

        if (!sim.stirPointer.down) return;
        const mvx = (p.x - sim.stirPointer.x) * 13;
        const mvy = (p.y - sim.stirPointer.y) * 13;
        sim.stirPointer.x = p.x;
        sim.stirPointer.y = p.y;
        for (const s of sim.slips) {
          if (s.state !== 'inside') continue;
          const dist = Math.hypot(s.x - p.x, s.y - p.y);
          if (dist < 62) {
            const f = 1 - dist / 62;
            s.vx += mvx * f * 0.4;
            s.vy += mvy * f * 0.4;
          }
        }
      };

      const onPointerRelease = () => {
        sim.stirPointer.down = false;

        if (sim.dragBackSlip) {
          const s = sim.dragBackSlip;
          sim.dragBackSlip = null;
          if (s.y > sim.bowl.openTargetY + 42 || s.unfoldT < 0.65) {
            s.state = 'crumpling';
            emitOpenIdea(null);
          } else {
            s.state = 'unfolding';
          }
          emitHint();
          return;
        }

        if (!sim.grabbedSlip) return;
        const s = sim.grabbedSlip;
        sim.grabbedSlip = null;
        if (s.y < sim.bowl.rimY + 14) {
          spawnSparkles(s.x, sim.bowl.rimY - 6, 16);
          startRisingAndUnfolding(s);
        } else {
          s.state = 'inside';
          s.vx *= 0.35;
          s.vy *= 0.35;
          emitHint();
        }
      };

      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointermove', onPointerMove);
      canvas.addEventListener('pointerup', onPointerRelease);
      canvas.addEventListener('pointercancel', onPointerRelease);

      // Physik-Step (60 FPS, 4 Substeps)
      const stepPhysics = (dt: number) => {
        sim.globalTime += dt;
        const b = sim.bowl;
        const substeps = 4;
        const sdt = Math.min(dt, 0.033) / substeps;

        const k = 180;
        const damp = 12;
        b.shakeVx += (-k * b.shakeX - damp * b.shakeVx) * dt;
        b.shakeX += b.shakeVx * dt;
        b.shakeVrot += (-k * b.shakeRot - damp * b.shakeVrot) * dt;
        b.shakeRot += b.shakeVrot * dt;

        for (let step = 0; step < substeps; step++) {
          for (let i = sim.slips.length - 1; i >= 0; i--) {
            const s = sim.slips[i];

            if (s.state === 'grabbed') {
              const prevX = s.x;
              const prevY = s.y;
              const follow = 1 - Math.exp(-26 * sdt);
              s.x += (sim.dragTarget.x - s.x) * follow;
              s.y += (sim.dragTarget.y - s.y) * follow;
              s.vx = (s.x - prevX) / Math.max(sdt, 0.001);
              s.vy = (s.y - prevY) / Math.max(sdt, 0.001);
              if (s.y < b.neckY && s.y > b.rimY - 12) {
                const maxPullX = b.rimHalfW - s.r * 0.4;
                if (Math.abs(s.x - b.cx) > maxPullX) {
                  s.x = b.cx + Math.sign(s.x - b.cx) * maxPullX;
                }
              }
              s.scale += (1.14 - s.scale) * follow;
              continue;
            }

            if (s.state === 'rising') {
              const tx = b.cx;
              const ty = b.openTargetY;
              const ease = 1 - Math.exp(-10 * sdt);
              s.x += (tx - s.x) * ease;
              s.y += (ty - s.y) * ease;
              let diff = s.shape.noteTilt - s.angle;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              s.angle += diff * ease;
              s.scale += (1 - s.scale) * ease;
              if (s.y < b.rimY) {
                s.unfoldT = Math.min(0.14, s.unfoldT + sdt * 0.45);
              }
              if (Math.hypot(tx - s.x, ty - s.y) < 10) {
                s.x = tx;
                s.y = ty;
                s.state = 'unfolding';
              }
              continue;
            }

            if (s.state === 'unfolding') {
              s.x += (b.cx - s.x) * Math.min(1, sdt * 16);
              s.y += (b.openTargetY - s.y) * Math.min(1, sdt * 16);
              let diff = s.shape.noteTilt - s.angle;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              s.angle += diff * Math.min(1, sdt * 14);
              s.scale += (1 - s.scale) * Math.min(1, sdt * 16);

              s.unfoldT = Math.min(1, s.unfoldT + sdt / 0.96);
              if (s.unfoldT >= 1) {
                s.unfoldT = 1;
                s.state = 'open';
                spawnSparkles(b.cx, b.openTargetY - b.noteH * 0.45, 10);
                emitOpenIdea(s);
                emitHint();
              }
              continue;
            }

            if (s.state === 'open') {
              s.x = b.cx;
              s.y = sim.reducedMotion
                ? b.openTargetY
                : b.openTargetY + Math.sin(sim.globalTime * 2.1) * 2.1;
              s.angle = sim.reducedMotion
                ? s.shape.noteTilt
                : s.shape.noteTilt + Math.sin(sim.globalTime * 1.4) * 0.008;
              s.scale = 1;
              s.unfoldT = 1;
              continue;
            }

            if (s.state === 'draggingBack') {
              const follow = 1 - Math.exp(-26 * sdt);
              const clampedY = Math.max(46, Math.min(b.rimY + 26, sim.dragTarget.y));
              s.x += (sim.dragTarget.x - s.x) * follow;
              s.y += (clampedY - s.y) * follow;
              const travel = Math.max(36, b.rimY - b.openTargetY);
              const downProgress = Math.max(0, Math.min(1, (s.y - b.openTargetY) / travel));
              const targetUnfold = 1 - downProgress;
              s.unfoldT += (targetUnfold - s.unfoldT) * Math.min(1, sdt * 24);
              s.angle += (s.shape.noteTilt * s.unfoldT - s.angle) * follow;
              s.scale = 1;
              continue;
            }

            if (s.state === 'crumpling') {
              s.unfoldT = Math.max(0, s.unfoldT - sdt / 0.54);
              s.x += (b.cx - s.x) * Math.min(1, sdt * 10);
              s.y += (b.rimY - 26 - s.y) * Math.min(1, sdt * 5);
              if (s.unfoldT <= 0) {
                s.unfoldT = 0;
                s.state = 'dropping';
                s.vx = (Math.random() - 0.5) * 30;
                s.vy = 95;
                s.vAngle = 0;
                emitHint();
              }
              continue;
            }

            // Normales Fallen & ruhiges Ruhen im Glas (kein Spinnen!)
            s.scale += (1 - s.scale) * Math.min(1, sdt * 14);
            if (s.state === 'dropping') {
              s.driftPhase += sdt * 5.5;
              s.vx += Math.sin(s.driftPhase) * 20 * sdt;
              s.vy += 780 * sdt;
              s.vx *= Math.pow(0.55, sdt);
              s.vy *= Math.pow(0.8, sdt);
            } else {
              s.vy += 880 * sdt;
              s.vx *= Math.pow(0.45, sdt);
              s.vy *= Math.pow(0.75, sdt);
            }

            s.x += s.vx * sdt;
            s.y += s.vy * sdt;

            s.vAngle *= Math.pow(0.04, sdt);
            if (Math.abs(s.vAngle) > 1.3) s.vAngle = Math.sign(s.vAngle) * 1.3;
            if (Math.abs(s.vAngle) < 0.04) s.vAngle = 0;
            s.angle += s.vAngle * sdt;

            if (s.state === 'dropping') {
              const maxNeck = b.neckHalfW - s.r * 0.7;
              if (s.y > b.rimY - 10 && Math.abs(s.x - b.cx) > maxNeck) {
                s.x = b.cx + Math.sign(s.x - b.cx) * maxNeck;
                s.vx *= -0.18;
              }
              if (s.y > b.rimY + s.r * 0.95) {
                s.state = 'inside';
              }
            }

            if (s.state === 'inside') {
              const innerR = b.R - s.r - 4;
              const dx = s.x - b.cx;
              const dy = s.y - b.cy;
              const dist = Math.hypot(dx, dy);
              if (dist > innerR && dist > 0.001) {
                const nx = dx / dist;
                const ny = dy / dist;
                s.x = b.cx + nx * innerR;
                s.y = b.cy + ny * innerR;
                const vn = s.vx * nx + s.vy * ny;
                if (vn > 0) {
                  s.vx -= 1.15 * vn * nx;
                  s.vy -= 1.15 * vn * ny;
                  s.vx *= 0.84;
                  s.vy *= 0.84;
                }
              }

              const floorY = b.baseY - s.r - 3;
              if (s.y > floorY) {
                s.y = floorY;
                if (s.vy > 0) s.vy *= -0.12;
                s.vx *= 0.72;
                if (Math.abs(s.vx) > 16) {
                  s.vAngle = (s.vx / s.r) * 0.22;
                } else {
                  s.vx *= 0.5;
                  s.vAngle = 0;
                }
              }

              const ceilingY = b.neckY + s.r * 0.65;
              if (s.y < ceilingY) {
                s.y = ceilingY;
                if (s.vy < 0) s.vy *= -0.2;
              }
            }
          }

          // Papierkugel-Kollisionen
          for (let i = 0; i < sim.slips.length; i++) {
            const a = sim.slips[i];
            if (a.state !== 'inside' && a.state !== 'dropping') continue;
            for (let j = i + 1; j < sim.slips.length; j++) {
              const bSlip = sim.slips[j];
              if (bSlip.state !== 'inside' && bSlip.state !== 'dropping') continue;
              const dx = bSlip.x - a.x;
              const dy = bSlip.y - a.y;
              const dist = Math.hypot(dx, dy);
              const minDist = (a.r + bSlip.r) * 0.88;
              if (dist < minDist && dist > 0.01) {
                const nx = dx / dist;
                const ny = dy / dist;
                const overlap = (minDist - dist) * 0.5;
                a.x -= nx * overlap;
                a.y -= ny * overlap;
                bSlip.x += nx * overlap;
                bSlip.y += ny * overlap;

                const rvx = bSlip.vx - a.vx;
                const rvy = bSlip.vy - a.vy;
                const vn = rvx * nx + rvy * ny;
                if (vn < 0) {
                  const imp = -0.56 * vn;
                  a.vx -= imp * nx;
                  a.vy -= imp * ny;
                  bSlip.vx += imp * nx;
                  bSlip.vy += imp * ny;

                  const tx = -ny;
                  const ty = nx;
                  const vt = rvx * tx + rvy * ty;
                  a.vx += vt * 0.14 * tx;
                  a.vy += vt * 0.14 * ty;
                  bSlip.vx -= vt * 0.14 * tx;
                  bSlip.vy -= vt * 0.14 * ty;
                }
              }
            }
          }
        }

        for (let i = sim.particles.length - 1; i >= 0; i--) {
          const p = sim.particles[i];
          p.vy += 260 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vRot * dt;
          p.life -= dt;
          if (p.life <= 0) sim.particles.splice(i, 1);
        }
      };

      const drawSlip = (s: SlipBody) => {
        const pal = sim.palette;
        const b = sim.bowl;
        const filter = latestPropsRef.current.weatherFilter;
        const isMatch = matchesIdeaWeatherFilter(s, filter);
        const bg = pal.slips[s.category];
        const seal = pal.seals[s.category];
        const catMeta = IDEA_CATEGORY_META[s.category];
        const wm = IDEA_WEATHER_META[s.weather];
        const { verts, p1, p2 } = s.shape;

        const hw = b.noteW / 2;
        const hh = b.noteH / 2;
        const xF = hw * 0.42; // linke & rechte vertikale Faltkante
        const wingW = hw - xF;
        const dogEar = 15;
        const rawU = s.unfoldT;

        const isElevated =
          s.state === 'grabbed' ||
          s.state === 'draggingBack' ||
          s.state === 'rising' ||
          s.state === 'unfolding' ||
          s.state === 'open' ||
          s.state === 'crumpling';
        const baseAlpha = isMatch || isElevated ? 1 : 0.3;
        const strokeColor =
          s.state === 'grabbed' || s.state === 'draggingBack' ? pal.primary : pal.contour;
        const strokeWidth =
          s.state === 'grabbed' || s.state === 'draggingBack' ? 2.4 : rawU >= 0.24 ? 2.1 : 1.9;

        // Hilfsfunktion: Innenfläche des kompletten Zettels (Linien, Text, Knickspuren, Eselsohr)
        const drawFullNoteContent = () => {
          // Schreiblinien wie auf einem echten Block-Zettel
          ctx.strokeStyle = 'rgba(20, 32, 28, 0.08)';
          ctx.lineWidth = 1;
          for (let ly = -hh + 34; ly < hh - 8; ly += 22) {
            ctx.beginPath();
            ctx.moveTo(-hw + 10, ly);
            ctx.lineTo(hw - 10, ly);
            ctx.stroke();
          }

          // Dezenter farbiger Kopfstreifen
          ctx.save();
          ctx.fillStyle = seal;
          ctx.globalAlpha = baseAlpha * 0.16;
          ctx.fillRect(-hw, -hh, b.noteW, 27);
          ctx.restore();

          // Bleibende zarte Falt-Knicklinien (horizontal + zwei vertikale Flügelknicke)
          ctx.strokeStyle = 'rgba(19, 41, 30, 0.14)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(-hw, 0);
          ctx.lineTo(hw, 0);
          ctx.moveTo(-xF, -hh);
          ctx.lineTo(-xF, hh);
          ctx.moveTo(xF, -hh);
          ctx.lineTo(xF, hh);
          ctx.stroke();

          // Zarte Lichtkante neben den Faltknicken
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(-hw, 1.2);
          ctx.lineTo(hw, 1.2);
          ctx.moveTo(-xF + 1.2, -hh);
          ctx.lineTo(-xF + 1.2, hh);
          ctx.moveTo(xF + 1.2, -hh);
          ctx.lineTo(xF + 1.2, hh);
          ctx.stroke();

          // Kategorie-Punkt + Label oben links
          ctx.fillStyle = seal;
          ctx.beginPath();
          ctx.arc(-hw + 15, -hh + 14.5, 4.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = pal.contour;
          ctx.lineWidth = 1.1;
          ctx.stroke();

          ctx.fillStyle = '#141b26';
          ctx.font = '800 11px "DM Sans", system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(catMeta.label.toUpperCase(), -hw + 25, -hh + 15);

          // Wetter-Tag oben rechts (links neben dem Eselsohr)
          ctx.fillStyle = 'rgba(20, 27, 38, 0.68)';
          ctx.font = '700 11px "IBM Plex Mono", ui-monospace, monospace';
          ctx.textAlign = 'right';
          ctx.fillText(wm.label, hw - 21, -hh + 15);

          // Ideen-Titel zentriert
          const titleFont = '800 16.5px "Plus Jakarta Sans", system-ui, sans-serif';
          const lines = wrapCanvasLines(ctx, s.title, b.noteW - 34, titleFont);
          ctx.fillStyle = '#141b26';
          ctx.font = titleFont;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const lineH = 21;
          const startY = 12 - ((lines.length - 1) * lineH) / 2;
          lines.forEach((line, idx) => {
            ctx.fillText(line, 0, startY + idx * lineH);
          });

          // Umgeknicktes Eselsohr oben rechts
          ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
          ctx.beginPath();
          ctx.moveTo(hw - dogEar, -hh);
          ctx.lineTo(hw - dogEar, -hh + dogEar);
          ctx.lineTo(hw, -hh + dogEar);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = pal.contour;
          ctx.lineWidth = 1.5;
          ctx.lineJoin = 'round';
          ctx.stroke();
        };

        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);
        ctx.scale(s.scale, s.scale);
        ctx.globalAlpha = baseAlpha;

        // ====================================================================
        // PHASE 1 (rawU < 0.24): Geknüllte Papierkugel -> zusammengefaltetes Päckchen
        // ====================================================================
        if (rawU < 0.24) {
          const tCrumple = easeOutCubic(Math.min(1, rawU / 0.24));
          // Zentriertes gefaltetes Päckchen [-xF..+xF] × [-hh/2..+hh/2]
          const packetVerts = getFoldedPacketVerts(xF, -hh * 0.5, hh * 0.5);
          const activeVerts =
            tCrumple > 0.001
              ? verts.map((v, idx) => ({
                  x: v.x + (packetVerts[idx].x - v.x) * tCrumple,
                  y: v.y + (packetVerts[idx].y - v.y) * tCrumple,
                }))
              : verts;

          // Schatten
          ctx.fillStyle = s.state === 'grabbed' ? 'rgba(10, 20, 18, 0.24)' : 'rgba(10, 20, 18, 0.16)';
          tracePoly(ctx, activeVerts, 2, s.state === 'grabbed' ? 6 : 3);
          ctx.fill();

          // Papierkörper
          ctx.fillStyle = bg;
          tracePoly(ctx, activeVerts);
          ctx.fill();

          // Knüll-Facetten & Falten
          ctx.save();
          tracePoly(ctx, activeVerts);
          ctx.clip();

          const cp1 = { x: p1.x * (1 - tCrumple * 0.65), y: p1.y * (1 - tCrumple * 0.65) };
          const cp2 = { x: p2.x * (1 - tCrumple * 0.65), y: p2.y * (1 - tCrumple * 0.65) };

          ctx.fillStyle = 'rgba(255, 255, 255, 0.44)';
          ctx.beginPath();
          ctx.moveTo(cp1.x, cp1.y);
          ctx.lineTo(activeVerts[7].x, activeVerts[7].y);
          ctx.lineTo(activeVerts[8].x, activeVerts[8].y);
          ctx.lineTo(activeVerts[9].x, activeVerts[9].y);
          ctx.lineTo(activeVerts[10].x, activeVerts[10].y);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = 'rgba(20, 32, 28, 0.16)';
          ctx.beginPath();
          ctx.moveTo(cp2.x, cp2.y);
          ctx.lineTo(activeVerts[1].x, activeVerts[1].y);
          ctx.lineTo(activeVerts[2].x, activeVerts[2].y);
          ctx.lineTo(activeVerts[3].x, activeVerts[3].y);
          ctx.closePath();
          ctx.fill();

          // Kategorie-Farb-Ecke im Knäuel
          ctx.fillStyle = seal;
          ctx.globalAlpha = baseAlpha * 0.7;
          ctx.beginPath();
          ctx.moveTo(cp1.x, cp1.y);
          ctx.lineTo((cp1.x + activeVerts[8].x) * 0.55, (cp1.y + activeVerts[8].y) * 0.55);
          ctx.lineTo((cp1.x + activeVerts[9].x) * 0.55, (cp1.y + activeVerts[9].y) * 0.55);
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = baseAlpha;

          // Knicklinien
          ctx.strokeStyle = 'rgba(19, 41, 30, 0.42)';
          ctx.lineWidth = 1.3;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(activeVerts[5].x, activeVerts[5].y);
          ctx.lineTo(cp1.x, cp1.y);
          ctx.lineTo(cp2.x, cp2.y);
          ctx.lineTo(activeVerts[1].x, activeVerts[1].y);
          ctx.moveTo(cp1.x, cp1.y);
          ctx.lineTo(activeVerts[9].x, activeVerts[9].y);
          ctx.moveTo(cp2.x, cp2.y);
          ctx.lineTo(activeVerts[3].x, activeVerts[3].y);
          ctx.stroke();

          // Sichtbare doppelte Papier-Faltkante entsteht gegen Ende von Phase 1
          if (tCrumple > 0.45) {
            const spineAlpha = (tCrumple - 0.45) / 0.55;
            ctx.strokeStyle = `rgba(19, 41, 30, ${(0.28 * spineAlpha).toFixed(2)})`;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(-xF, -hh * 0.5 + 3.5);
            ctx.lineTo(xF, -hh * 0.5 + 3.5);
            ctx.stroke();
          }

          ctx.restore();

          ctx.strokeStyle = strokeColor;
          ctx.lineWidth = strokeWidth;
          ctx.lineJoin = 'round';
          tracePoly(ctx, activeVerts);
          ctx.stroke();

          ctx.restore();
          return;
        }

        // ====================================================================
        // PHASE 2 & 3 (rawU >= 0.24): Echtes 3D-Aufklappen an 3 Falt-Scharnieren!
        //   - Scharnier 1 (horizontal y = 0): Obere Hälfte klappt nach oben auf (0.24 -> 0.54)
        //   - Scharnier 2 (rechts x = +xF): Rechter Flügel klappt nach rechts auf (0.50 -> 0.88)
        //   - Scharnier 3 (links  x = -xF): Linker Flügel klappt nach links auf (0.58 -> 1.00)
        // ====================================================================
        const tTop = easeInOutQuad(Math.max(0, Math.min(1, (rawU - 0.24) / 0.3)));
        const tRight = easeInOutQuad(Math.max(0, Math.min(1, (rawU - 0.5) / 0.38)));
        const tLeft = easeInOutQuad(Math.max(0, Math.min(1, (rawU - 0.58) / 0.42)));

        // Sanfte vertikale Zentrierung: Paket startet bei y = -hh/2..+hh/2 und gleitet auf -hh..+hh
        const shiftY = -hh * 0.5 * (1 - tTop);
        ctx.translate(0, shiftY);

        const thetaTop = (1 - tTop) * Math.PI * 0.98;
        const cosTop = Math.cos(thetaTop);
        const sinTop = Math.sin(thetaTop);
        const topEdgeY = -hh * cosTop;
        const topFlareX = sinTop * 14;

        const thetaR = (1 - tRight) * Math.PI * 0.98;
        const cosR = Math.cos(thetaR);
        const sinR = Math.sin(thetaR);
        const rightEdgeX = xF + wingW * cosR;
        const rightFlareY = sinR * 13;

        const thetaL = (1 - tLeft) * Math.PI * 0.98;
        const cosL = Math.cos(thetaL);
        const sinL = Math.sin(thetaL);
        const leftEdgeX = -xF - wingW * cosL;
        const leftFlareY = sinL * 13;

        // Hilfsfunktion: Papier-Rückseite (beim Umklappen > 90° sichtbar!)
        const fillPaperBack = (quad: Vec2[], shade: number) => {
          ctx.fillStyle = bg;
          tracePoly(ctx, quad);
          ctx.fill();
          // Leicht hellere/kühlere Papier-Rückseite + Lichtverlauf durch Winkel
          ctx.fillStyle = `rgba(255, 255, 255, ${(0.28 + shade * 0.16).toFixed(3)})`;
          tracePoly(ctx, quad);
          ctx.fill();
          ctx.fillStyle = `rgba(19, 41, 30, ${(0.07 + (1 - shade) * 0.14).toFixed(3)})`;
          tracePoly(ctx, quad);
          ctx.fill();
        };

        // 1) TAKTILER OFFSET-SCHATTEN für alle bereits aufgeklappten flachen Flächen
        const drawPanelShadow = (quad: Vec2[]) => {
          ctx.save();
          ctx.fillStyle = pal.contour;
          ctx.globalAlpha = baseAlpha * 0.92;
          tracePoly(ctx, quad, 3.5, 4.5);
          ctx.fill();
          ctx.restore();
        };

        const bottomCenterQuad: Vec2[] = [
          { x: -xF, y: 0 },
          { x: xF, y: 0 },
          { x: xF, y: hh },
          { x: -xF, y: hh },
        ];

        const topCenterQuad: Vec2[] = [
          { x: -xF, y: 0 },
          { x: xF, y: 0 },
          { x: xF + topFlareX, y: topEdgeY },
          { x: -xF - topFlareX, y: topEdgeY },
        ];

        const rightWingQuadOpen: Vec2[] =
          tRight > 0.92
            ? [
                { x: xF, y: -hh },
                { x: rightEdgeX - dogEar, y: -hh - rightFlareY },
                { x: rightEdgeX, y: -hh + dogEar - rightFlareY },
                { x: rightEdgeX, y: hh + rightFlareY },
                { x: xF, y: hh },
              ]
            : [
                { x: xF, y: -hh },
                { x: rightEdgeX, y: -hh - rightFlareY },
                { x: rightEdgeX, y: hh + rightFlareY },
                { x: xF, y: hh },
              ];

        const leftWingQuad: Vec2[] = [
          { x: -xF, y: -hh },
          { x: leftEdgeX, y: -hh - leftFlareY },
          { x: leftEdgeX, y: hh + leftFlareY },
          { x: -xF, y: hh },
        ];

        // Schatten unter den flachen Teilen zeichnen
        drawPanelShadow(bottomCenterQuad);
        if (thetaTop <= Math.PI / 2) {
          drawPanelShadow(topCenterQuad);
        }
        if (thetaR <= Math.PI / 2 && tTop > 0.65) {
          drawPanelShadow(rightWingQuadOpen);
        }
        if (thetaL <= Math.PI / 2 && tTop > 0.65) {
          drawPanelShadow(leftWingQuad);
        }

        // 2) MITTELTEIL — UNTERE HÄLFTE (immer flach nach vorne sichtbar)
        ctx.fillStyle = bg;
        tracePoly(ctx, bottomCenterQuad);
        ctx.fill();
        ctx.save();
        tracePoly(ctx, bottomCenterQuad);
        ctx.clip();
        drawFullNoteContent();
        // Wenn obere Hälfte noch > 90° drüber liegt, wirft sie Schatten aufs untere Feld
        if (thetaTop > Math.PI / 2) {
          ctx.fillStyle = `rgba(15, 28, 22, ${(0.22 * sinTop).toFixed(3)})`;
          ctx.fillRect(-xF, 0, xF * 2, hh);
        }
        ctx.restore();

        // 3) MITTELTEIL — OBERE HÄLFTE (klappt ab 90° -> 0° nach oben auf!)
        if (thetaTop <= Math.PI / 2) {
          ctx.fillStyle = bg;
          tracePoly(ctx, topCenterQuad);
          ctx.fill();

          ctx.save();
          tracePoly(ctx, topCenterQuad);
          ctx.clip();
          // Perspektivische Stauchung beim Aufklappen um y = 0!
          ctx.scale(1, Math.max(0.03, cosTop));
          drawFullNoteContent();
          ctx.restore();

          // Dynamischer Falt-Schatten am horizontalen Scharnier (verschwindet bei 0°)
          if (sinTop > 0.03) {
            const gTop = ctx.createLinearGradient(0, 0, 0, topEdgeY);
            gTop.addColorStop(0, `rgba(19, 41, 30, ${(0.24 * sinTop).toFixed(3)})`);
            gTop.addColorStop(1, 'rgba(19, 41, 30, 0)');
            ctx.fillStyle = gTop;
            tracePoly(ctx, topCenterQuad);
            ctx.fill();
          }

          ctx.strokeStyle = strokeColor;
          ctx.lineWidth = strokeWidth;
          ctx.lineJoin = 'round';
          tracePoly(ctx, topCenterQuad);
          ctx.stroke();
        }

        // Außenkontur untere Mitte
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidth;
        ctx.lineJoin = 'round';
        tracePoly(ctx, bottomCenterQuad);
        ctx.stroke();

        // 4) SEITENFLÜGEL — AUFGEKLAPPTE SEITEN (theta <= 90°, schwingen nach außen!)
        if (tTop > 0.65) {
          // Rechter Flügel (offen)
          if (thetaR <= Math.PI / 2) {
            ctx.fillStyle = bg;
            tracePoly(ctx, rightWingQuadOpen);
            ctx.fill();

            ctx.save();
            tracePoly(ctx, rightWingQuadOpen);
            ctx.clip();
            ctx.translate(xF, 0);
            ctx.scale(Math.max(0.03, cosR), 1);
            ctx.translate(-xF, 0);
            drawFullNoteContent();
            ctx.restore();

            if (sinR > 0.03) {
              const gR = ctx.createLinearGradient(xF, 0, rightEdgeX, 0);
              gR.addColorStop(0, `rgba(19, 41, 30, ${(0.26 * sinR).toFixed(3)})`);
              gR.addColorStop(1, 'rgba(19, 41, 30, 0)');
              ctx.fillStyle = gR;
              tracePoly(ctx, rightWingQuadOpen);
              ctx.fill();
            }

            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = strokeWidth;
            ctx.lineJoin = 'round';
            tracePoly(ctx, rightWingQuadOpen);
            ctx.stroke();
          }

          // Linker Flügel (offen)
          if (thetaL <= Math.PI / 2) {
            ctx.fillStyle = bg;
            tracePoly(ctx, leftWingQuad);
            ctx.fill();

            ctx.save();
            tracePoly(ctx, leftWingQuad);
            ctx.clip();
            ctx.translate(-xF, 0);
            ctx.scale(Math.max(0.03, cosL), 1);
            ctx.translate(xF, 0);
            drawFullNoteContent();
            ctx.restore();

            if (sinL > 0.03) {
              const gL = ctx.createLinearGradient(-xF, 0, leftEdgeX, 0);
              gL.addColorStop(0, `rgba(19, 41, 30, ${(0.26 * sinL).toFixed(3)})`);
              gL.addColorStop(1, 'rgba(19, 41, 30, 0)');
              ctx.fillStyle = gL;
              tracePoly(ctx, leftWingQuad);
              ctx.fill();
            }

            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = strokeWidth;
            ctx.lineJoin = 'round';
            tracePoly(ctx, leftWingQuad);
            ctx.stroke();
          }
        }

        // 5) NOCH ZUGEFALTETE FLÜGEL ÜBER DEM MITTELTEIL (theta > 90° → Papier-Rückseite + Schatten!)
        // Solange der horizontale Knick noch öffnet, passen sich die geschlossenen Flügel der sichtbaren Höhe an.
        const visibleTopY = thetaTop <= Math.PI / 2 ? topEdgeY : 0;

        // Zuerst rechter noch geschlossener Flügel (wenn > 90°)
        if (thetaR > Math.PI / 2) {
          const clampedRightX = Math.max(-xF + 2, rightEdgeX);
          const closedRightQuad: Vec2[] = [
            { x: xF, y: visibleTopY },
            { x: clampedRightX, y: visibleTopY - rightFlareY * 0.7 },
            { x: clampedRightX, y: hh + rightFlareY * 0.7 },
            { x: xF, y: hh },
          ];
          ctx.fillStyle = `rgba(15, 28, 22, ${(0.22 * (0.4 + sinR * 0.6)).toFixed(3)})`;
          tracePoly(ctx, closedRightQuad, -4 * sinR - 1.5, 2);
          ctx.fill();

          fillPaperBack(closedRightQuad, sinR);
          ctx.strokeStyle = strokeColor;
          ctx.lineWidth = 1.9;
          ctx.lineJoin = 'round';
          tracePoly(ctx, closedRightQuad);
          ctx.stroke();
        }

        // Darüber linker noch geschlossener Flügel (wenn > 90°)
        if (thetaL > Math.PI / 2) {
          const clampedLeftX = Math.min(xF - 2, leftEdgeX);
          const closedLeftQuad: Vec2[] = [
            { x: -xF, y: visibleTopY },
            { x: clampedLeftX, y: visibleTopY - leftFlareY * 0.7 },
            { x: clampedLeftX, y: hh + leftFlareY * 0.7 },
            { x: -xF, y: hh },
          ];
          ctx.fillStyle = `rgba(15, 28, 22, ${(0.22 * (0.4 + sinL * 0.6)).toFixed(3)})`;
          tracePoly(ctx, closedLeftQuad, 4 * sinL + 1.5, 2);
          ctx.fill();

          fillPaperBack(closedLeftQuad, sinL);
          ctx.strokeStyle = strokeColor;
          ctx.lineWidth = 1.9;
          ctx.lineJoin = 'round';
          tracePoly(ctx, closedLeftQuad);
          ctx.stroke();
        }

        // 6) OBERE HÄLFTE NOCH NACH UNTEN ZUGEFALTET (thetaTop > 90° → ganz vorne gezeichnet!)
        if (thetaTop > Math.PI / 2) {
          ctx.fillStyle = `rgba(15, 28, 22, ${(0.22 * sinTop).toFixed(3)})`;
          tracePoly(ctx, topCenterQuad, 0, 4 * sinTop + 1.5);
          ctx.fill();

          fillPaperBack(topCenterQuad, sinTop);

          // Feine Knickspur auf der Rückseite des gefalteten Päckchens
          ctx.strokeStyle = 'rgba(19, 41, 30, 0.18)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, topEdgeY);
          ctx.stroke();

          ctx.strokeStyle = strokeColor;
          ctx.lineWidth = strokeWidth;
          ctx.lineJoin = 'round';
          tracePoly(ctx, topCenterQuad);
          ctx.stroke();
        }

        // 7) Wenn alle 3 Falten komplett offen sind (rawU >= 0.995): saubere durchgehende Außenkontur ohne doppelte Innennähte
        if (rawU >= 0.995) {
          const fullOuter: Vec2[] = [
            { x: -hw, y: -hh },
            { x: hw - dogEar, y: -hh },
            { x: hw, y: -hh + dogEar },
            { x: hw, y: hh },
            { x: -hw, y: hh },
          ];
          ctx.fillStyle = bg;
          tracePoly(ctx, fullOuter);
          ctx.fill();

          ctx.save();
          tracePoly(ctx, fullOuter);
          ctx.clip();
          drawFullNoteContent();
          ctx.restore();

          ctx.strokeStyle = strokeColor;
          ctx.lineWidth = 2.2;
          ctx.lineJoin = 'round';
          tracePoly(ctx, fullOuter);
          ctx.stroke();
        }

        ctx.restore();
      };

      const drawScene = () => {
        const b = sim.bowl;
        const pal = sim.palette;
        ctx.clearRect(0, 0, b.w, b.h);

        ctx.save();
        ctx.translate(b.cx + b.shakeX, b.baseY);
        ctx.rotate(b.shakeRot);
        ctx.translate(-b.cx, -b.baseY);

        // Ziel-Markierung beim Drag & Drop raus oder zurück hinein
        if (sim.grabbedSlip) {
          const ready = sim.grabbedSlip.y < b.rimY + 14;
          ctx.save();
          ctx.setLineDash([6, 5]);
          ctx.strokeStyle = ready ? pal.primary : pal.muted;
          ctx.lineWidth = ready ? 2.2 : 1.5;
          ctx.globalAlpha = ready ? 0.85 : 0.42;
          ctx.beginPath();
          ctx.roundRect(b.cx - b.noteW / 2, b.openTargetY - b.noteH / 2, b.noteW, b.noteH, 6);
          ctx.stroke();
          ctx.restore();
        } else if (sim.dragBackSlip) {
          const ready = sim.dragBackSlip.unfoldT < 0.65;
          ctx.save();
          ctx.setLineDash([6, 5]);
          ctx.strokeStyle = ready ? pal.primary : pal.accent;
          ctx.lineWidth = ready ? 2.8 : 2;
          ctx.globalAlpha = ready ? 0.9 : 0.55;
          ctx.beginPath();
          ctx.ellipse(b.cx, b.rimY, b.rimHalfW + 10, 17, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // 1) Untersetzer & Schatten
        ctx.fillStyle = 'rgba(10, 24, 20, 0.14)';
        ctx.beginPath();
        ctx.ellipse(b.cx, b.baseY + 17, b.baseHalfW * 1.48, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = pal.coasterEdge;
        ctx.beginPath();
        ctx.ellipse(b.cx, b.baseY + 11, b.baseHalfW * 1.24, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pal.contour;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = pal.coaster;
        ctx.beginPath();
        ctx.ellipse(b.cx, b.baseY + 5, b.baseHalfW * 1.24, 9.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pal.contour;
        ctx.lineWidth = 2;
        ctx.stroke();

        // 2) Hinterer Glas-Bauch
        traceBowlPath(ctx, b);
        const glassGrad = ctx.createLinearGradient(b.cx, b.rimY, b.cx, b.baseY);
        glassGrad.addColorStop(0, pal.glassTop);
        glassGrad.addColorStop(1, pal.glassBot);
        ctx.fillStyle = glassGrad;
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(b.cx, b.rimY, b.rimHalfW, 11, 0, Math.PI, Math.PI * 2);
        ctx.strokeStyle = pal.contour;
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // 3) Zettel im Glas
        const frontSlips: SlipBody[] = [];
        for (const s of sim.slips) {
          if (
            s.state === 'open' ||
            s.state === 'unfolding' ||
            s.state === 'crumpling' ||
            (s.state === 'draggingBack' && s.y < b.rimY + 4) ||
            (s.state === 'grabbed' && s.y < b.rimY) ||
            (s.state === 'rising' && s.y < b.rimY)
          ) {
            frontSlips.push(s);
          } else {
            drawSlip(s);
          }
        }

        // 4) Vorderer Glas-Glanz
        ctx.save();
        traceBowlPath(ctx, b);
        ctx.clip();

        ctx.strokeStyle = pal.glassRim;
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(b.cx, b.cy, b.R * 0.84, Math.PI * 0.78, Math.PI * 1.18);
        ctx.stroke();

        ctx.fillStyle = pal.glassRim;
        ctx.beginPath();
        ctx.ellipse(b.cx - b.R * 0.62, b.cy - b.R * 0.45, 5.5, 12, 0.55, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(b.cx, b.cy + 4, b.R * 0.87, -0.25, 0.32);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(b.cx, b.baseY - 4, b.baseHalfW * 0.9, 6, 0, 0, Math.PI);
        ctx.stroke();

        ctx.restore();

        // 5) Äußere Glas-Kontur + vorderer Glas-Rand
        traceBowlPath(ctx, b);
        ctx.strokeStyle = pal.contour;
        ctx.lineWidth = 2.8;
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(b.cx, b.rimY, b.rimHalfW, 11, 0, 0, Math.PI);
        ctx.strokeStyle = pal.glassRim;
        ctx.lineWidth = 6;
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(b.cx, b.rimY, b.rimHalfW, 11, 0, 0, Math.PI);
        ctx.strokeStyle = pal.contour;
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // 6) Gezogene / entknüllte Zettel ganz oben
        for (const s of frontSlips) {
          drawSlip(s);
        }

        // 7) Funkel-Partikel
        for (const p of sim.particles) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
          ctx.fillStyle = p.color;
          ctx.strokeStyle = pal.contour;
          ctx.lineWidth = 1;
          ctx.fillRect(-p.size, -p.size * 0.6, p.size * 2, p.size * 1.2);
          ctx.strokeRect(-p.size, -p.size * 0.6, p.size * 2, p.size * 1.2);
          ctx.restore();
        }

        ctx.restore();
      };

      let rafId = 0;
      let lastTs = performance.now();

      const loop = (ts: number) => {
        const dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;
        stepPhysics(dt);
        drawScene();
        rafId = window.requestAnimationFrame(loop);
      };

      emitHint();
      rafId = window.requestAnimationFrame(loop);

      return () => {
        window.cancelAnimationFrame(rafId);
        if (sim.pendingDrawTimer !== null) {
          window.clearTimeout(sim.pendingDrawTimer);
          sim.pendingDrawTimer = null;
        }
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerup', onPointerRelease);
        canvas.removeEventListener('pointercancel', onPointerRelease);
        resizeObserver.disconnect();
        themeObserver.disconnect();
        motionMq.removeEventListener('change', syncMotion);
      };
    }, []);

    return (
      <div ref={containerRef} className="ideas-bowl-stage">
        <canvas
          ref={canvasRef}
          className="ideas-bowl-canvas"
          role="img"
          aria-label={`Ideen-Glas mit ${ideas.length} geknüllten Zetteln`}
        />
      </div>
    );
  },
);
