import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Icon } from '../../components/Icon';
import { PushableButton } from '../../components/PushableButton';
import { formatCurrency } from '../../core/format';
import type { BudgetPot } from '../../core/types';
import type { MonthlyBudgetStatus } from './budgetMath';
import {
  EURO_BILL_STYLES,
  EURO_COIN_STYLES,
  decomposeEuroAmount,
  drawEuroBill,
  drawEuroCoin,
} from './euroMoneyAssets';
import type { EuroBillDenom, EuroCoinDenom } from './euroMoneyAssets';

export interface BudgetWalletCardProps {
  item: MonthlyBudgetStatus;
  isOpen: boolean;
  isEditingLimit: boolean;
  editingLimitValue: string;
  onToggleOpen: () => void;
  onStartEditLimit: (pot: BudgetPot) => void;
  onChangeEditLimit: (value: string) => void;
  onSaveEditLimit: (id: string) => void;
  onCancelEditLimit: () => void;
  onDelete: (id: string) => void;
  onSpend: (pot: BudgetPot, amount: number, note?: string) => Promise<void> | void;
}

interface WalletPalette {
  leather: string;
  leatherDark: string;
  lining: string;
  stitch: string;
  clasp: string;
  claspMetal: string;
  contour: string;
  primary: string;
  danger: string;
  dangerSoft: string;
  ok: string;
  warn: string;
  muted: string;
  surface: string;
}

interface BillHitBox {
  cx: number;
  cy: number;
  w: number;
  h: number;
  denom: EuroBillDenom;
  index: number;
}

interface FlyingPiece {
  kind: 'bill' | 'coin';
  billDenom?: EuroBillDenom;
  coinDenom?: EuroCoinDenom;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  life: number;
}

const CATEGORY_TOKEN_MAP: Record<string, { main: string; dark: string; fbMain: string; fbDark: string }> = {
  Lebensmittel: { main: '--wallet-food', dark: '--wallet-food-dark', fbMain: '#2e7d5d', fbDark: '#1f5b43' },
  Wohnen: { main: '--wallet-home', dark: '--wallet-home-dark', fbMain: '#b56835', fbDark: '#87491f' },
  Mobilität: { main: '--wallet-mobility', dark: '--wallet-mobility-dark', fbMain: '#2b70ab', fbDark: '#1d4f7a' },
  Haushalt: { main: '--wallet-household', dark: '--wallet-household-dark', fbMain: '#c48a24', fbDark: '#946414' },
  Freizeit: { main: '--wallet-leisure', dark: '--wallet-leisure-dark', fbMain: '#bf4b5f', fbDark: '#8f3243' },
  Versicherung: { main: '--wallet-insurance', dark: '--wallet-insurance-dark', fbMain: '#68599e', fbDark: '#4a3d78' },
  Sonstiges: { main: '--wallet-other', dark: '--wallet-other-dark', fbMain: '#556475', fbDark: '#3b4754' },
};

function readWalletPalette(category: string): WalletPalette {
  const cs = getComputedStyle(document.documentElement);
  const get = (token: string, fallback: string) => cs.getPropertyValue(token).trim() || fallback;
  const catTok = CATEGORY_TOKEN_MAP[category] ?? CATEGORY_TOKEN_MAP.Sonstiges;

  return {
    leather: get(catTok.main, catTok.fbMain),
    leatherDark: get(catTok.dark, catTok.fbDark),
    lining: get('--wallet-lining', '#f7efe0'),
    stitch: get('--wallet-stitch', 'rgba(255, 250, 236, 0.56)'),
    clasp: get('--wallet-clasp', '#ffd447'),
    claspMetal: get('--wallet-clasp-metal', '#d9a426'),
    contour: get('--contour', '#141b26'),
    primary: get('--nav-active-bg', '#1b83d6'),
    danger: get('--danger', '#d13b3b'),
    dangerSoft: get('--danger-soft', '#ffe2e2'),
    ok: get('--ok', '#18864f'),
    warn: get('--warn', '#b5670b'),
    muted: get('--muted', '#50657d'),
    surface: get('--surface', '#ffffff'),
  };
}

function easeOutBack(t: number): number {
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function parseEuroInput(raw: string): number {
  const normalized = raw.replace(/\s+/g, '').replace(',', '.');
  const num = Number(normalized);
  return Number.isFinite(num) ? Math.round(num * 100) / 100 : Number.NaN;
}

export function BudgetWalletCard({
  item,
  isOpen,
  isEditingLimit,
  editingLimitValue,
  onToggleOpen,
  onStartEditLimit,
  onChangeEditLimit,
  onSaveEditLimit,
  onCancelEditLimit,
  onDelete,
  onSpend,
}: BudgetWalletCardProps) {
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [customSpend, setCustomSpend] = useState('');
  const [customNote, setCustomNote] = useState('');
  const [hoveredBillDenom, setHoveredBillDenom] = useState<EuroBillDenom | null>(null);

  // Zerlegung des noch verfügbaren Restbetrags in echte Euro-Scheine & Euro-Münzen
  const money = useMemo(
    () =>
      decomposeEuroAmount(Math.max(0, item.remaining), {
        maxBills: 7,
        maxCoins: 6,
        allowLargeBills: item.remaining >= 220,
      }),
    [item.remaining],
  );

  // Persistenter Animationszustand ohne unnötige React-Rerenders
  const animRef = useRef<{
    openT: number;
    targetOpen: number;
    hoverWallet: boolean;
    hoverBillIdx: number;
    shimmer: number;
    hitBoxes: BillHitBox[];
    flying: FlyingPiece[];
    palette: WalletPalette;
    reducedMotion: boolean;
    w: number;
    h: number;
    rafId: number | null;
    lastTs: number;
    bills: EuroBillDenom[];
    coins: EuroCoinDenom[];
    remaining: number;
    limit: number;
    state: MonthlyBudgetStatus['state'];
    title: string;
    scheduleDraw: () => void;
  }>({
    openT: isOpen ? 1 : 0,
    targetOpen: isOpen ? 1 : 0,
    hoverWallet: false,
    hoverBillIdx: -1,
    shimmer: 0,
    hitBoxes: [],
    flying: [],
    palette: {
      leather: '#2e7d5d',
      leatherDark: '#1f5b43',
      lining: '#f7efe0',
      stitch: 'rgba(255, 250, 236, 0.56)',
      clasp: '#ffd447',
      claspMetal: '#d9a426',
      contour: '#141b26',
      primary: '#1b83d6',
      danger: '#d13b3b',
      dangerSoft: '#ffe2e2',
      ok: '#18864f',
      warn: '#b5670b',
      muted: '#50657d',
      surface: '#ffffff',
    },
    reducedMotion: false,
    w: 320,
    h: 204,
    rafId: null,
    lastTs: 0,
    bills: money.bills,
    coins: money.coins,
    remaining: item.remaining,
    limit: item.pot.limit,
    state: item.state,
    title: item.pot.title,
    scheduleDraw: () => {},
  });

  // Herausflatternde Scheine/Münzen auslösen, sobald Geld aus dem Portemonnaie geholt wird
  const spawnWithdrawFlight = useCallback((amount: number, origin?: { x: number; y: number }) => {
    const a = animRef.current;
    if (a.reducedMotion) return;
    const dec = decomposeEuroAmount(amount, { maxBills: 2, maxCoins: 2, allowLargeBills: amount >= 100 });
    const startX = origin?.x ?? a.w / 2;
    const startY = origin?.y ?? a.h * 0.44;

    if (dec.bills.length > 0) {
      dec.bills.forEach((denom, idx) => {
        a.flying.push({
          kind: 'bill',
          billDenom: denom,
          x: startX + (idx - (dec.bills.length - 1) / 2) * 18,
          y: startY,
          vx: (idx === 0 ? -1 : 1) * (28 + Math.random() * 34),
          vy: -145 - Math.random() * 35,
          angle: (Math.random() - 0.5) * 0.28,
          vAngle: (Math.random() - 0.5) * 2.8,
          life: 1,
        });
      });
    } else if (dec.coins.length > 0) {
      dec.coins.forEach((denom, idx) => {
        a.flying.push({
          kind: 'coin',
          coinDenom: denom,
          x: startX + (idx - 0.5) * 16,
          y: a.h * 0.78,
          vx: (Math.random() - 0.5) * 80,
          vy: -155 - Math.random() * 35,
          angle: 0,
          vAngle: (Math.random() - 0.5) * 6,
          life: 1,
        });
      });
    } else {
      a.flying.push({
        kind: 'bill',
        billDenom: 10,
        x: startX,
        y: startY,
        vx: (Math.random() - 0.5) * 50,
        vy: -145,
        angle: 0,
        vAngle: 1.8,
        life: 1,
      });
    }
    a.scheduleDraw();
  }, []);

  const handleQuickWithdraw = useCallback(
    async (amount: number, origin?: { x: number; y: number }, note?: string) => {
      if (!Number.isFinite(amount) || amount <= 0) return;
      spawnWithdrawFlight(amount, origin);
      await onSpend(item.pot, amount, note);
    },
    [item.pot, onSpend, spawnWithdrawFlight],
  );

  // Sync Props -> Ref & animierten Übergang starten
  useEffect(() => {
    const a = animRef.current;
    a.targetOpen = isOpen ? 1 : 0;
    if (a.reducedMotion) {
      a.openT = a.targetOpen;
    }
    a.bills = money.bills;
    a.coins = money.coins;
    a.remaining = item.remaining;
    a.limit = item.pot.limit;
    a.state = item.state;
    a.title = item.pot.title;
    a.palette = readWalletPalette(item.pot.category);
    if (!isOpen) {
      a.hoverBillIdx = -1;
    }
    a.scheduleDraw();
  }, [isOpen, money, item.remaining, item.pot.limit, item.state, item.pot.title, item.pot.category]);

  // Canvas-Setup, Theme-Observer & bedarfsgesteuerte 60-FPS-Schleife
  useEffect(() => {
    const wrap = canvasWrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const a = animRef.current;
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => {
      a.reducedMotion = motionMq.matches;
      if (a.reducedMotion) a.openT = a.targetOpen;
    };
    syncMotion();
    motionMq.addEventListener('change', syncMotion);

    a.palette = readWalletPalette(item.pot.category);
    const refreshPalette = () => {
      a.palette = readWalletPalette(item.pot.category);
      a.scheduleDraw();
    };

    const themeObserver = new MutationObserver(refreshPalette);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-scene', 'class'],
    });

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(220, Math.round(rect.width));
      const h = 216;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      a.w = w;
      a.h = h;
      scheduleDraw();
    };

    const drawWalletScene = () => {
      const { w, h, palette: pal, bills, coins, openT } = a;
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2;
      const walletW = Math.min(234, w - 34);
      const walletH = 92;

      // Beim Öffnen gleitet der Portemonnaie-Körper sanft etwas tiefer, damit oben Platz für den Geldschein-Fächer entsteht
      const openEase = easeInOutCubic(openT);
      const moneyEase = openT > 0.14 ? easeOutBack(Math.min(1, (openT - 0.14) / 0.86)) : 0;
      const flapEase = easeInOutCubic(Math.min(1, openT / 0.56));
      const hoverLift = !a.reducedMotion && a.hoverWallet && openT < 0.08 ? -3 : 0;

      const wx = cx - walletW / 2;
      const wy = 90 + openEase * 16 + hoverLift;
      const rad = 14;

      // 1) Weicher Bodenschatten unter dem Portemonnaie
      ctx.fillStyle = 'rgba(12, 22, 30, 0.16)';
      ctx.beginPath();
      ctx.ellipse(cx, wy + walletH + 8, walletW * 0.48, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // 2) Hinterwand des Portemonnaies (dunkleres Leder + helles Innenfutter beim Öffnen)
      ctx.save();
      ctx.fillStyle = pal.leatherDark;
      ctx.beginPath();
      ctx.roundRect(wx, wy - 7 - openEase * 4, walletW, walletH + 7 + openEase * 4, rad);
      ctx.fill();
      ctx.strokeStyle = pal.contour;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Helles Innenfutter sichtbar im geöffneten Scheinfach
      ctx.fillStyle = pal.lining;
      ctx.beginPath();
      ctx.roundRect(wx + 6, wy - 3 - openEase * 3, walletW - 12, 26 + openEase * 10, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(20, 27, 38, 0.18)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      // 3) ECHTE EURO-SCHEINE (lugen geschlossen dezent hervor, fächern beim Öffnen groß heraus!)
      const nextHitBoxes: BillHitBox[] = [];
      const baseBillW = Math.min(104, walletW * 0.48);

      if (bills.length > 0) {
        bills.forEach((denom, idx) => {
          const st = EURO_BILL_STYLES[denom];
          const bw = baseBillW * st.sizeMul;
          const bh = bw * 0.525;
          const spread = bills.length > 1 ? idx / (bills.length - 1) - 0.5 : 0;

          // Geschlossen: kompakte bunte Kanten lugen 9–14 px oben aus dem Scheinfach
          const closedX = cx + spread * Math.min(62, walletW * 0.28);
          const closedY = wy + 12 - (idx % 2) * 2.5;
          const closedAng = spread * 0.09;

          // Geöffnet: fächerförmig hoch herausgezogen, gestaffelt für lebendigen Griff-Effekt
          const stagger = Math.max(0, Math.min(1, (moneyEase - idx * 0.045) / (1 - idx * 0.045 * 0.5)));
          const isHoverBill = openT > 0.85 && a.hoverBillIdx === idx;
          const extraPull = isHoverBill ? 12 : 0;

          const openX = cx + spread * Math.min(116, walletW * 0.56);
          const openY = wy - 34 - Math.cos(spread * 2.1) * 14 - extraPull;
          const openAng = spread * 0.34;

          const bx = closedX + (openX - closedX) * stagger;
          const by = closedY + (openY - closedY) * stagger;
          const bang = closedAng + (openAng - closedAng) * stagger;

          drawEuroBill(ctx, {
            x: bx,
            y: by,
            w: bw,
            h: bh,
            value: denom,
            angle: bang,
            contour: isHoverBill ? pal.primary : pal.contour,
            shadowOffset: isHoverBill ? 4.5 : 2,
            shimmer: a.shimmer + idx * 0.75,
          });

          if (openT > 0.7) {
            nextHitBoxes.push({ cx: bx, cy: by, w: bw, h: bh, denom, index: idx });
          }
        });
      } else if (openT > 0.25) {
        // Leeres / überzogenes Portemonnaie: charmante kleine „Leer“-Notiz schwebt heraus
        const notePop = easeOutBack(Math.min(1, (openT - 0.25) / 0.75));
        const ny = wy - 28 * notePop;
        ctx.save();
        ctx.translate(cx, ny);
        ctx.rotate(-0.05 * notePop);
        ctx.fillStyle = a.state === 'over' ? pal.dangerSoft : pal.lining;
        ctx.beginPath();
        ctx.roundRect(-58, -17, 116, 34, 8);
        ctx.fill();
        ctx.strokeStyle = a.state === 'over' ? pal.danger : pal.contour;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.fillStyle = a.state === 'over' ? pal.danger : pal.muted;
        ctx.font = '800 11.5px "IBM Plex Mono", ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(a.state === 'over' ? 'ÜBER LIMIT' : 'FACH LEER', 0, 1);
        ctx.restore();
      }
      a.hitBoxes = nextHitBoxes;

      // 4) VORDERSEITE DES LEDER-PORTEMONNAIES (deckt unteren Teil der Scheine ab!)
      ctx.save();
      // Taktiler Offset-Schatten
      ctx.fillStyle = pal.contour;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.roundRect(wx + 3, wy + 4, walletW, walletH, rad);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Leder-Körper mit dezentem Verlauf
      const leatherGrad = ctx.createLinearGradient(wx, wy, wx, wy + walletH);
      leatherGrad.addColorStop(0, pal.leather);
      leatherGrad.addColorStop(1, pal.leatherDark);
      ctx.fillStyle = leatherGrad;
      ctx.beginPath();
      ctx.roundRect(wx, wy, walletW, walletH, rad);
      ctx.fill();

      // Gesteppte Ziernaht rundherum
      ctx.save();
      ctx.strokeStyle = pal.stitch;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4.5, 3.5]);
      ctx.beginPath();
      ctx.roundRect(wx + 6.5, wy + 6.5, walletW - 13, walletH - 13, rad - 5);
      ctx.stroke();
      ctx.restore();

      // Kleines geprägtes Karten-/Münzfach-Detail vorne
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.beginPath();
      ctx.roundRect(wx + 12, wy + 12, walletW - 24, 14, 6);
      ctx.fill();

      // Außenkontur des Portemonnaie-Körpers
      ctx.strokeStyle = a.state === 'over' ? pal.danger : pal.contour;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.roundRect(wx, wy, walletW, walletH, rad);
      ctx.stroke();

      // 5) GEPRÄGTES LEDER-ETIKETT MIT RESTBETRAG DIREKT AUF DEM PORTEMONNAIE
      const plateW = Math.min(138, walletW - 44);
      const plateH = 38;
      const plateX = cx - plateW / 2;
      const plateY = wy + walletH * 0.5 - plateH * 0.36;

      ctx.fillStyle = pal.surface;
      ctx.beginPath();
      ctx.roundRect(plateX, plateY, plateW, plateH, 9);
      ctx.fill();
      ctx.strokeStyle = pal.contour;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = a.remaining < 0 ? pal.danger : a.state === 'warn' ? pal.warn : pal.ok;
      ctx.font = '800 15px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(formatCurrency(a.remaining), cx, plateY + plateH / 2 + 0.5);

      // 6) DRUCKKNOPF-VERSCHLUSSRIEMEN (klappt beim Öffnen auf & schwingt nach oben/zur Seite!)
      const strapW = 36;
      const strapClosedH = 32;
      const strapY = wy - 4;
      const strapScaleY = Math.cos(flapEase * Math.PI);

      ctx.save();
      ctx.translate(cx, strapY + 2);
      // Wenn > 90° aufgeklappt: Riemen zeigt kurz nach oben hinter die Kante und verschwindet hinter den Scheinen
      if (flapEase < 0.5) {
        const curH = Math.max(4, strapClosedH * strapScaleY);
        ctx.fillStyle = pal.leather;
        ctx.beginPath();
        ctx.roundRect(-strapW / 2, 0, strapW, curH, [4, 4, 12, 12]);
        ctx.fill();
        ctx.strokeStyle = pal.contour;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Messing-Druckknopf
        if (curH > 12) {
          ctx.fillStyle = a.state === 'over' ? pal.danger : pal.clasp;
          ctx.beginPath();
          ctx.arc(0, curH - 10, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = pal.contour;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      } else {
        // Kleiner geöffneter Messing-Gegenknopf bleibt dezent am Rand sichtbar
        ctx.fillStyle = pal.claspMetal;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(0, 12, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pal.contour;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      ctx.restore();

      // 7) ECHTE EURO-MÜNZEN (rollen beim Öffnen glänzend vorne aus dem Münzfach heraus!)
      if (coins.length > 0 && openT > 0.16) {
        const coinT = Math.max(0, Math.min(1, (openT - 0.16) / 0.84));
        const coinEase = easeOutBack(coinT);
        const spacing = Math.min(31, (walletW - 26) / Math.max(1, coins.length));
        const startX = cx - ((coins.length - 1) * spacing) / 2;

        coins.forEach((denom, idx) => {
          const cst = EURO_COIN_STYLES[denom];
          const cr = Math.max(11.5, Math.round(15.5 * cst.sizeMul));
          const targetX = startX + idx * spacing;
          const targetY = wy + walletH - 2 + (idx % 2 === 0 ? 4 : -1);
          const originX = cx;
          const originY = wy + walletH - 14;

          const mx = originX + (targetX - originX) * coinEase;
          const my = originY + (targetY - originY) * coinEase;
          const rollAngle = (1 - coinT) * (idx % 2 === 0 ? -2.2 : 2.2);

          ctx.save();
          ctx.globalAlpha = Math.min(1, coinT * 2.2);
          drawEuroCoin(ctx, {
            x: mx,
            y: my,
            r: cr,
            value: denom,
            angle: rollAngle,
            contour: pal.contour,
            shimmer: a.shimmer + idx * 0.6,
          });
          ctx.restore();
        });
      }

      // 8) WEGFLATTERNDE SCHEINE / MÜNZEN BEIM AUSGEBEN!
      for (const f of a.flying) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, f.life);
        if (f.kind === 'bill' && f.billDenom) {
          const st = EURO_BILL_STYLES[f.billDenom];
          const bw = 90 * st.sizeMul;
          drawEuroBill(ctx, {
            x: f.x,
            y: f.y,
            w: bw,
            h: bw * 0.525,
            value: f.billDenom,
            angle: f.angle,
            contour: pal.contour,
            shadowOffset: 1.5,
            shimmer: a.shimmer,
          });
        } else if (f.coinDenom) {
          drawEuroCoin(ctx, {
            x: f.x,
            y: f.y,
            r: 14,
            value: f.coinDenom,
            angle: f.angle,
            contour: pal.contour,
            shimmer: a.shimmer,
          });
        }
        ctx.restore();
      }
    };

    const tick = (now: number) => {
      a.rafId = null;
      const dt = a.lastTs ? Math.min(0.04, (now - a.lastTs) / 1000) : 0.016;
      a.lastTs = now;

      let needsNext = false;

      // Sanfter Auf-/Zuklapp-Fortschritt (ca. 0.56 s)
      const diff = a.targetOpen - a.openT;
      if (Math.abs(diff) > 0.002) {
        const step = dt / 0.52;
        if (Math.abs(diff) <= step) {
          a.openT = a.targetOpen;
        } else {
          a.openT += Math.sign(diff) * step;
          needsNext = true;
        }
      } else {
        a.openT = a.targetOpen;
      }

      // Wegflatternde Scheine & Münzen
      for (let i = a.flying.length - 1; i >= 0; i--) {
        const f = a.flying[i];
        f.vy += (f.kind === 'bill' ? 140 : 420) * dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.angle += f.vAngle * dt;
        f.life -= dt * 1.45;
        if (f.life <= 0) {
          a.flying.splice(i, 1);
        } else {
          needsNext = true;
        }
      }

      // Dezenter Hologramm-Schimmer während Bewegung oder Hover auf einem Schein
      if (needsNext || a.hoverBillIdx >= 0) {
        a.shimmer += dt * 2.2;
      }

      drawWalletScene();

      if (needsNext || a.hoverBillIdx >= 0) {
        a.rafId = requestAnimationFrame(tick);
      } else {
        a.lastTs = 0;
      }
    };

    const scheduleDraw = () => {
      if (a.rafId === null) {
        a.lastTs = performance.now();
        a.rafId = requestAnimationFrame(tick);
      }
    };
    a.scheduleDraw = scheduleDraw;

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    return () => {
      if (a.rafId !== null) cancelAnimationFrame(a.rafId);
      ro.disconnect();
      themeObserver.disconnect();
      motionMq.removeEventListener('change', syncMotion);
    };
  }, [item.pot.category]);

  // Pointer-Interaktion auf dem Portemonnaie-Canvas:
  // - Geschlossen: Klick öffnet das Portemonnaie und holt das Geld raus
  // - Geöffnet: Klick auf einen Euro-Schein holt diesen Betrag direkt heraus (bucht Ausgabe), Klick daneben schließt es!
  const hitTestBill = (clientX: number, clientY: number): BillHitBox | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const boxes = animRef.current.hitBoxes;
    // Von vorne (höchster Index) nach hinten testen
    for (let i = boxes.length - 1; i >= 0; i--) {
      const box = boxes[i];
      if (
        px >= box.cx - box.w / 2 &&
        px <= box.cx + box.w / 2 &&
        py >= box.cy - box.h / 2 &&
        py <= box.cy + box.h / 2
      ) {
        return box;
      }
    }
    return null;
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const a = animRef.current;
    a.hoverWallet = true;
    if (isOpen && a.openT > 0.75) {
      const hit = hitTestBill(e.clientX, e.clientY);
      const nextIdx = hit ? hit.index : -1;
      if (nextIdx !== a.hoverBillIdx) {
        a.hoverBillIdx = nextIdx;
        setHoveredBillDenom(hit ? hit.denom : null);
        a.scheduleDraw();
      }
    } else if (a.hoverBillIdx !== -1) {
      a.hoverBillIdx = -1;
      setHoveredBillDenom(null);
      a.scheduleDraw();
    } else {
      a.scheduleDraw();
    }
  };

  const handleCanvasPointerLeave = () => {
    const a = animRef.current;
    a.hoverWallet = false;
    a.hoverBillIdx = -1;
    setHoveredBillDenom(null);
    a.scheduleDraw();
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isOpen && animRef.current.openT > 0.75) {
      const hit = hitTestBill(e.clientX, e.clientY);
      if (hit) {
        void handleQuickWithdraw(hit.denom, { x: hit.cx, y: hit.cy });
        return;
      }
    }
    onToggleOpen();
  };

  const handleCustomSpendSubmit = (event: FormEvent) => {
    event.preventDefault();
    const amount = parseEuroInput(customSpend);
    if (!Number.isFinite(amount) || amount <= 0) return;
    void handleQuickWithdraw(amount, undefined, customNote.trim() || undefined);
    setCustomSpend('');
    setCustomNote('');
  };

  const activeHoveredDenom = isOpen ? hoveredBillDenom : null;
  const barWidth = Math.min(100, item.percent);
  const vuClass =
    item.state === 'over' ? 'vu-danger' : item.state === 'warn' ? 'vu-warn' : 'vu-ok';
  const badgeClass =
    item.state === 'over' ? 'badge-danger' : item.state === 'warn' ? 'badge-warn' : 'badge-ok';

  return (
    <article
      className={`wallet-card ${isOpen ? 'is-open' : ''} ${item.state === 'over' ? 'is-over' : ''}`}
    >
      {/* Interaktive Portemonnaie-Bühne */}
      <div className="wallet-stage" ref={canvasWrapRef}>
        <canvas
          ref={canvasRef}
          className={`wallet-canvas ${activeHoveredDenom !== null ? 'is-bill-hover' : ''}`}
          onPointerMove={handleCanvasPointerMove}
          onPointerLeave={handleCanvasPointerLeave}
          onClick={handleCanvasClick}
        />

        {/* Barrierefreier Kopf-Overlay-Button für Tastatur & Status-Hinweis */}
        <button
          type="button"
          className="wallet-toggle-pill"
          aria-expanded={isOpen}
          aria-label={
            isOpen
              ? `${item.pot.title}-Portemonnaie schließen`
              : `${item.pot.title}-Portemonnaie öffnen`
          }
          onClick={onToggleOpen}
        >
          <span>
            {activeHoveredDenom !== null
              ? `Klick: -${activeHoveredDenom} € herausholen`
              : isOpen
                ? 'Zuklappen'
                : 'Öffnen'}
          </span>
        </button>
      </div>

      {/* Kompakte Kennzahlen direkt unter dem Portemonnaie */}
      <div className="wallet-summary">
        <div className="budget-item-head">
          <div className="budget-item-title-wrap">
            <strong>{item.pot.title}</strong>
            {item.pot.title !== item.pot.category && (
              <span className="badge">{item.pot.category}</span>
            )}
          </div>
          <span className={`badge mono ${badgeClass}`}>
            {item.state === 'over'
              ? `+${formatCurrency(Math.abs(item.remaining))} über Limit`
              : `${item.percent} %`}
          </span>
        </div>

        <div className="progress-track" aria-hidden="true">
          <div className={`progress-fill ${vuClass}`} style={{ width: `${barWidth}%` }} />
        </div>

        <div className="budget-item-meta mono">
          <span>
            Ausgegeben: <strong>{formatCurrency(item.spent)}</strong> ({item.txCount})
          </span>
          <span>Limit: {formatCurrency(item.pot.limit)}</span>
        </div>
      </div>

      {/* Aufklappbare Schublade: Geld direkt herausholen & Limit verwalten */}
      {isOpen && (
        <div className="wallet-drawer">
          <div className="wallet-drawer-section">
            <div className="wallet-drawer-label">
              <span>Geld herausholen</span>
              <span className="mono muted">bucht ins Haushaltsbuch</span>
            </div>
            <div className="toolbar">
              {[5, 10, 20, 50].map((step) => (
                <button
                  key={step}
                  type="button"
                  className="chip mono"
                  onClick={() => void handleQuickWithdraw(step)}
                >
                  -{step} €
                </button>
              ))}
            </div>
            <form className="wallet-spend-form" onSubmit={handleCustomSpendSubmit}>
              <label htmlFor={`wallet-spend-${item.pot.id}`} className="sr-only">
                Ausgabe in Euro
              </label>
              <input
                id={`wallet-spend-${item.pot.id}`}
                className="input wallet-spend-amount"
                type="text"
                inputMode="decimal"
                placeholder="Betrag €"
                value={customSpend}
                onChange={(e) => setCustomSpend(e.target.value)}
              />
              <label htmlFor={`wallet-note-${item.pot.id}`} className="sr-only">
                Wofür (optional)
              </label>
              <input
                id={`wallet-note-${item.pot.id}`}
                className="input wallet-spend-note"
                type="text"
                placeholder="Wofür (optional)"
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
              />
              <PushableButton type="submit" size="sm">
                Raus
              </PushableButton>
            </form>
          </div>

          <div className="wallet-drawer-footer">
            {isEditingLimit ? (
              <form
                className="budget-inline-edit"
                onSubmit={(e) => {
                  e.preventDefault();
                  onSaveEditLimit(item.pot.id);
                }}
              >
                <label htmlFor={`edit-limit-${item.pot.id}`} className="sr-only">
                  Neues Limit in Euro
                </label>
                <input
                  id={`edit-limit-${item.pot.id}`}
                  className="input"
                  type="text"
                  inputMode="decimal"
                  value={editingLimitValue}
                  onChange={(e) => onChangeEditLimit(e.target.value)}
                  autoFocus
                />
                <PushableButton type="submit" size="sm">
                  OK
                </PushableButton>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={onCancelEditLimit}
                >
                  ×
                </button>
              </form>
            ) : (
              <button
                type="button"
                className="btn btn-ghost btn-sm mono"
                title="Monatslimit anpassen"
                onClick={() => onStartEditLimit(item.pot)}
              >
                Limit ändern
              </button>
            )}

            <button
              type="button"
              className="btn btn-ghost btn-icon"
              aria-label={`${item.pot.title} löschen`}
              onClick={() => onDelete(item.pot.id)}
            >
              <Icon name="trash" size={15} />
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
