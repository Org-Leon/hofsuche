interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vr: number;
  wobble: number;
  wobbleSpeed: number;
  color: string;
  shape: 'rect' | 'circle' | 'star';
  life: number;
  decay: number;
}

const CHRISTMAS_PALETTE = [
  '#c42d34',
  '#186b4a',
  '#ffd447',
  '#ffffff',
  '#e03a3e',
  '#2da16d',
] as const;

let canvasEl: HTMLCanvasElement | null = null;
let pieces: ConfettiPiece[] = [];
let rafId = 0;

function ensureCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (!canvasEl) {
    canvasEl = document.createElement('canvas');
    canvasEl.className = 'ambient-confetti-canvas';
    canvasEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvasEl);
  }
  canvasEl.width = window.innerWidth;
  canvasEl.height = window.innerHeight;
  return canvasEl;
}

function drawMiniStar(ctx: CanvasRenderingContext2D, r: number): void {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const outer = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    const inner = outer + Math.PI / 5;
    ctx.lineTo(Math.cos(outer) * r, Math.sin(outer) * r);
    ctx.lineTo(Math.cos(inner) * (r * 0.45), Math.sin(inner) * (r * 0.45));
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function stepConfetti(): void {
  if (!canvasEl) {
    rafId = 0;
    return;
  }
  const ctx = canvasEl.getContext('2d');
  if (!ctx) {
    rafId = 0;
    return;
  }

  ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);

  for (let i = pieces.length - 1; i >= 0; i--) {
    const p = pieces[i];
    p.vx *= 0.985;
    p.vy = p.vy * 0.985 + 0.28;
    p.wobble += p.wobbleSpeed;
    p.x += p.vx + Math.sin(p.wobble) * 1.1;
    p.y += p.vy;
    p.rot += p.vr;
    p.life -= p.decay;

    if (p.life <= 0 || p.y > canvasEl.height + 40) {
      pieces.splice(i, 1);
      continue;
    }

    ctx.save();
    ctx.globalAlpha = Math.min(1, p.life * 1.8);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.strokeStyle = '#141b26';
    ctx.lineWidth = 1.4;

    if (p.shape === 'star') {
      drawMiniStar(ctx, p.size * 0.65);
    } else if (p.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      const w = p.size;
      const h = p.size * 0.58 * (0.5 + 0.5 * Math.abs(Math.cos(p.wobble)));
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.strokeRect(-w / 2, -h / 2, w, h);
    }
    ctx.restore();
  }

  if (pieces.length > 0) {
    rafId = window.requestAnimationFrame(stepConfetti);
  } else {
    rafId = 0;
    canvasEl.remove();
    canvasEl = null;
  }
}

export function launchFullscreenConfetti(
  sourceEl: HTMLElement,
  palette: readonly string[] = CHRISTMAS_PALETTE,
): void {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  const canvas = ensureCanvas();
  if (!canvas) return;

  const rect = sourceEl.getBoundingClientRect();
  const ox = rect.left + rect.width * 0.5;
  const oy = rect.top + rect.height * 0.35;
  const shapes: readonly ConfettiPiece['shape'][] = ['rect', 'circle', 'star'];

  for (let i = 0; i < 105; i++) {
    const angle = -Math.PI + Math.random() * Math.PI * 1.15 - 0.08;
    const speed = 5 + Math.random() * 19;
    pieces.push({
      x: ox + (Math.random() - 0.5) * 16,
      y: oy + (Math.random() - 0.5) * 10,
      vx: Math.cos(angle) * speed * (0.9 + Math.random() * 0.7),
      vy: Math.sin(angle) * speed - (2 + Math.random() * 5),
      size: 6 + Math.random() * 7,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.24,
      wobble: Math.random() * Math.PI * 2,
      wobbleSpeed: 0.08 + Math.random() * 0.08,
      color: palette[i % palette.length],
      shape: shapes[i % shapes.length],
      life: 1,
      decay: 0.0045 + Math.random() * 0.004,
    });
  }

  if (!rafId) {
    rafId = window.requestAnimationFrame(stepConfetti);
  }
}
