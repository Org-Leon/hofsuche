/**
 * Wiederverwendbare Euro-Bargeld-Assets (Canvas 2D) im „Sky & Tactile“-Retro-Stil:
 * - Alle 6 Euro-Banknoten der Europa-Serie (5 €, 10 €, 20 €, 50 €, 100 €, 200 €)
 *   mit EU-Flagge, epochenspezifischem Torbogen, Smaragdzahl & Hologrammstreifen.
 * - Alle 8 Euro-Münzen (1 ct, 2 ct, 5 ct, 10 ct, 20 ct mit „Spanischer Blume“, 50 ct, 1 €, 2 €)
 *   in Bimetall, Nordischem Gold & Kupfer mit 6 Linien, 12 Sternen, Europakarte/Globus & Metallglanz.
 */

export const EURO_BILL_DENOMS = [5, 10, 20, 50, 100, 200] as const;
export type EuroBillDenom = (typeof EURO_BILL_DENOMS)[number];

export const EURO_COIN_DENOMS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2] as const;
export type EuroCoinDenom = (typeof EURO_COIN_DENOMS)[number];

export type EuroArchEpoch = 'classic' | 'romanesque' | 'gothic' | 'renaissance' | 'baroque' | 'iron';
export type EuroCoinMetal = 'copper' | 'gold' | 'bimetal1' | 'bimetal2';

export interface EuroBillStyle {
  paperL: string;
  paperR: string;
  tint: string;
  archFill: string;
  archDark: string;
  text: string;
  epoch: EuroArchEpoch;
  sizeMul: number;
  title: string;
}

export interface EuroCoinStyle {
  kind: EuroCoinMetal;
  num: string;
  unit: 'EURO' | 'EURO CENT';
  label: string;
  sizeMul: number;
  flower: boolean;
}

export const EURO_BILL_STYLES: Record<EuroBillDenom, EuroBillStyle> = {
  5: {
    paperL: '#eef1f4',
    paperR: '#cbd5df',
    tint: '#8799ad',
    archFill: '#a8b7c6',
    archDark: '#47596b',
    text: '#2d3d4e',
    epoch: 'classic',
    sizeMul: 0.92,
    title: '5 € · Klassik',
  },
  10: {
    paperL: '#fbf0f0',
    paperR: '#efb6bc',
    tint: '#d45a68',
    archFill: '#e18993',
    archDark: '#8c2937',
    text: '#75202d',
    epoch: 'romanesque',
    sizeMul: 0.96,
    title: '10 € · Romanik',
  },
  20: {
    paperL: '#eef6fe',
    paperR: '#a9cef6',
    tint: '#2e7fd6',
    archFill: '#7ab1ee',
    archDark: '#194d8f',
    text: '#16437d',
    epoch: 'gothic',
    sizeMul: 1.0,
    title: '20 € · Gotik',
  },
  50: {
    paperL: '#fdf4e8',
    paperR: '#f3c189',
    tint: '#d97b24',
    archFill: '#e8a258',
    archDark: '#87430b',
    text: '#733809',
    epoch: 'renaissance',
    sizeMul: 1.05,
    title: '50 € · Renaissance',
  },
  100: {
    paperL: '#edf9f0',
    paperR: '#9edcb5',
    tint: '#239458',
    archFill: '#6ac48f',
    archDark: '#125c35',
    text: '#0f4d2c',
    epoch: 'baroque',
    sizeMul: 1.09,
    title: '100 € · Barock',
  },
  200: {
    paperL: '#fcf9e4',
    paperR: '#edd47a',
    tint: '#c99b18',
    archFill: '#e2c04b',
    archDark: '#7a5a08',
    text: '#664a07',
    epoch: 'iron',
    sizeMul: 1.13,
    title: '200 € · Eisen & Glas',
  },
};

export const EURO_COIN_STYLES: Record<EuroCoinDenom, EuroCoinStyle> = {
  0.01: { kind: 'copper', num: '1', unit: 'EURO CENT', label: '1 ct', sizeMul: 0.66, flower: false },
  0.02: { kind: 'copper', num: '2', unit: 'EURO CENT', label: '2 ct', sizeMul: 0.74, flower: false },
  0.05: { kind: 'copper', num: '5', unit: 'EURO CENT', label: '5 ct', sizeMul: 0.82, flower: false },
  0.1: { kind: 'gold', num: '10', unit: 'EURO CENT', label: '10 ct', sizeMul: 0.79, flower: false },
  0.2: { kind: 'gold', num: '20', unit: 'EURO CENT', label: '20 ct', sizeMul: 0.87, flower: true },
  0.5: { kind: 'gold', num: '50', unit: 'EURO CENT', label: '50 ct', sizeMul: 0.94, flower: false },
  1: { kind: 'bimetal1', num: '1', unit: 'EURO', label: '1 €', sizeMul: 0.91, flower: false },
  2: { kind: 'bimetal2', num: '2', unit: 'EURO', label: '2 €', sizeMul: 1.0, flower: false },
};

export interface EuroMoneyDecomposition {
  bills: EuroBillDenom[];
  coins: EuroCoinDenom[];
}

/**
 * Zerlegt einen Euro-Betrag realistisch in Euro-Scheine & Euro-Münzen
 * (mit optionaler Deckelung, damit Visualisierungen wie Umschläge oder Spargläser übersichtlich bleiben).
 */
export function decomposeEuroAmount(
  amountEur: number,
  options?: { maxBills?: number; maxCoins?: number; allowLargeBills?: boolean },
): EuroMoneyDecomposition {
  const maxBills = options?.maxBills ?? 12;
  const maxCoins = options?.maxCoins ?? 12;
  const billPool: readonly EuroBillDenom[] = options?.allowLargeBills
    ? [200, 100, 50, 20, 10, 5]
    : [50, 20, 10, 5];
  const coinPool: readonly EuroCoinDenom[] = [2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01];

  let cents = Math.max(0, Math.round(amountEur * 100));
  const bills: EuroBillDenom[] = [];
  const coins: EuroCoinDenom[] = [];

  for (const denom of billPool) {
    const denomCents = Math.round(denom * 100);
    while (cents >= denomCents && bills.length < maxBills) {
      bills.push(denom);
      cents -= denomCents;
    }
  }

  for (const denom of coinPool) {
    const denomCents = Math.round(denom * 100);
    while (cents >= denomCents && coins.length < maxCoins) {
      coins.push(denom);
      cents -= denomCents;
    }
  }

  return { bills, coins };
}

function traceCoinOutline(
  ctx: CanvasRenderingContext2D,
  r: number,
  isFlower: boolean,
  dx = 0,
  dy = 0,
): void {
  ctx.beginPath();
  if (!isFlower) {
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    return;
  }
  // 20-Cent „Spanische Blume“: 7 sanfte Einbuchtungen am Rand
  const steps = 84;
  for (let i = 0; i <= steps; i++) {
    const a = (Math.PI * 2 * i) / steps;
    const notch = Math.pow(Math.max(0, Math.cos(a * 7)), 6);
    const rad = r * (1 - 0.055 * notch);
    const px = dx + Math.cos(a) * rad;
    const py = dy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawEuroArchMotif(
  ctx: CanvasRenderingContext2D,
  cx: number,
  bottomY: number,
  aw: number,
  ah: number,
  st: EuroBillStyle,
): void {
  ctx.save();
  ctx.fillStyle = st.archFill;
  ctx.strokeStyle = st.archDark;
  ctx.lineWidth = Math.max(0.85, ah * 0.032);
  ctx.lineJoin = 'round';

  const left = cx - aw / 2;
  const top = bottomY - ah;

  ctx.beginPath();
  if (st.epoch === 'classic') {
    ctx.rect(left, top + ah * 0.14, aw, ah * 0.86);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = st.tint;
    ctx.fillRect(left - aw * 0.06, top + ah * 0.05, aw * 1.12, ah * 0.12);
    ctx.strokeRect(left - aw * 0.06, top + ah * 0.05, aw * 1.12, ah * 0.12);
    ctx.fillStyle = st.paperL;
    ctx.beginPath();
    ctx.moveTo(cx - aw * 0.24, bottomY);
    ctx.lineTo(cx - aw * 0.24, top + ah * 0.52);
    ctx.arc(cx, top + ah * 0.52, aw * 0.24, Math.PI, 0);
    ctx.lineTo(cx + aw * 0.24, bottomY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (st.epoch === 'romanesque') {
    ctx.moveTo(left, bottomY);
    ctx.lineTo(left, top + ah * 0.36);
    ctx.arc(cx, top + ah * 0.36, aw / 2, Math.PI, 0);
    ctx.lineTo(left + aw, bottomY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = st.paperL;
    ctx.beginPath();
    ctx.moveTo(cx - aw * 0.28, bottomY);
    ctx.lineTo(cx - aw * 0.28, top + ah * 0.44);
    ctx.arc(cx, top + ah * 0.44, aw * 0.28, Math.PI, 0);
    ctx.lineTo(cx + aw * 0.28, bottomY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (st.epoch === 'gothic') {
    ctx.moveTo(left, bottomY);
    ctx.lineTo(left, top + ah * 0.46);
    ctx.quadraticCurveTo(left, top + ah * 0.12, cx, top);
    ctx.quadraticCurveTo(left + aw, top + ah * 0.12, left + aw, top + ah * 0.46);
    ctx.lineTo(left + aw, bottomY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = st.paperL;
    ctx.beginPath();
    ctx.moveTo(cx - aw * 0.32, bottomY);
    ctx.lineTo(cx - aw * 0.32, top + ah * 0.5);
    ctx.quadraticCurveTo(cx - aw * 0.3, top + ah * 0.24, cx, top + ah * 0.14);
    ctx.quadraticCurveTo(cx + aw * 0.3, top + ah * 0.24, cx + aw * 0.32, top + ah * 0.5);
    ctx.lineTo(cx + aw * 0.32, bottomY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx, top + ah * 0.44);
    ctx.lineTo(cx, bottomY);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, top + ah * 0.34, aw * 0.12, 0, Math.PI * 2);
    ctx.stroke();
  } else if (st.epoch === 'renaissance') {
    ctx.rect(left, top + ah * 0.26, aw, ah * 0.74);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = st.tint;
    ctx.beginPath();
    ctx.moveTo(left - aw * 0.08, top + ah * 0.26);
    ctx.lineTo(cx, top + ah * 0.02);
    ctx.lineTo(left + aw * 1.08, top + ah * 0.26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = st.paperL;
    ctx.beginPath();
    ctx.moveTo(cx - aw * 0.3, bottomY);
    ctx.lineTo(cx - aw * 0.3, top + ah * 0.54);
    ctx.arc(cx, top + ah * 0.54, aw * 0.3, Math.PI, 0);
    ctx.lineTo(cx + aw * 0.3, bottomY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (st.epoch === 'baroque') {
    ctx.moveTo(left, bottomY);
    ctx.lineTo(left, top + ah * 0.28);
    ctx.bezierCurveTo(left + aw * 0.15, top, left + aw * 0.85, top, left + aw, top + ah * 0.28);
    ctx.lineTo(left + aw, bottomY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = st.paperL;
    ctx.beginPath();
    ctx.moveTo(cx - aw * 0.28, bottomY);
    ctx.lineTo(cx - aw * 0.28, top + ah * 0.48);
    ctx.arc(cx, top + ah * 0.48, aw * 0.28, Math.PI, 0);
    ctx.lineTo(cx + aw * 0.28, bottomY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = st.tint;
    ctx.beginPath();
    ctx.ellipse(cx, top + ah * 0.2, aw * 0.16, ah * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.moveTo(left, bottomY);
    ctx.lineTo(left, top + ah * 0.42);
    ctx.arc(cx, top + ah * 0.42, aw / 2, Math.PI, 0);
    ctx.lineTo(left + aw, bottomY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = st.paperL;
    ctx.beginPath();
    ctx.moveTo(cx - aw * 0.34, bottomY);
    ctx.lineTo(cx - aw * 0.34, top + ah * 0.45);
    ctx.arc(cx, top + ah * 0.45, aw * 0.34, Math.PI, 0);
    ctx.lineTo(cx + aw * 0.34, bottomY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx, top + ah * 0.12);
    ctx.lineTo(cx, bottomY);
    ctx.moveTo(cx - aw * 0.34, top + ah * 0.56);
    ctx.lineTo(cx + aw * 0.34, top + ah * 0.56);
    ctx.stroke();
  }
  ctx.restore();
}

export interface DrawEuroBillOptions {
  x: number;
  y: number;
  w: number;
  h: number;
  value: EuroBillDenom;
  angle?: number;
  contour?: string;
  shadowOffset?: number;
  shimmer?: number;
}

/**
 * Zeichnet eine detailgetreue, stilisierte Euro-Banknote (Europa-Serie) auf einen 2D-Canvas-Kontext.
 */
export function drawEuroBill(ctx: CanvasRenderingContext2D, opts: DrawEuroBillOptions): void {
  const {
    x,
    y,
    w,
    h,
    value,
    angle = 0,
    contour = '#16202a',
    shadowOffset = 2.5,
    shimmer = 0,
  } = opts;
  const st = EURO_BILL_STYLES[value];

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  const hw = w / 2;
  const hh = h / 2;
  const rad = Math.max(2.5, Math.min(6, h * 0.085));

  if (shadowOffset > 0) {
    ctx.fillStyle = 'rgba(10, 18, 24, 0.22)';
    ctx.beginPath();
    ctx.roundRect(-hw + shadowOffset, -hh + shadowOffset, w, h, rad);
    ctx.fill();
  }

  const bgGrad = ctx.createLinearGradient(-hw, 0, hw, 0);
  bgGrad.addColorStop(0, st.paperL);
  bgGrad.addColorStop(0.26, st.paperL);
  bgGrad.addColorStop(0.42, st.paperR);
  bgGrad.addColorStop(1, st.paperR);
  ctx.fillStyle = bgGrad;
  ctx.beginPath();
  ctx.roundRect(-hw, -hh, w, h, rad);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-hw, -hh, w, h, rad);
  ctx.clip();

  // Taktile Randstriche links & rechts
  ctx.strokeStyle = st.tint;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = Math.max(0.7, h * 0.022);
  const tickStep = Math.max(2.8, h * 0.09);
  for (let ty = -hh + tickStep * 1.4; ty < hh - tickStep * 1.2; ty += tickStep) {
    ctx.beginPath();
    ctx.moveTo(-hw + 1, ty);
    ctx.lineTo(-hw + w * 0.036, ty);
    ctx.moveTo(hw - w * 0.036, ty);
    ctx.lineTo(hw - 1, ty);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Zartes Wasserzeichen-Oval links
  ctx.fillStyle = st.tint;
  ctx.globalAlpha = 0.12;
  ctx.beginPath();
  ctx.ellipse(-hw + w * 0.165, -hh + h * 0.44, w * 0.075, h * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Kopf-Farbband
  ctx.fillStyle = st.tint;
  ctx.globalAlpha = 0.22;
  ctx.fillRect(-hw + w * 0.3, -hh, w * 0.52, h * 0.17);
  ctx.globalAlpha = 1;

  // EU-Flagge oben links
  const flagW = w * 0.145;
  const flagH = h * 0.185;
  const flagX = -hw + w * 0.065;
  const flagY = -hh + h * 0.085;
  ctx.fillStyle = '#1246a6';
  ctx.fillRect(flagX, flagY, flagW, flagH);

  const starCx = flagX + flagW / 2;
  const starCy = flagY + flagH / 2;
  const starR = Math.min(flagW, flagH) * 0.32;
  ctx.fillStyle = '#ffd54a';
  const starCount = w >= 90 ? 12 : 8;
  const dotR = Math.max(0.55, flagH * 0.065);
  for (let s = 0; s < starCount; s++) {
    const a = (Math.PI * 2 * s) / starCount;
    ctx.beginPath();
    ctx.arc(starCx + Math.cos(a) * starR, starCy + Math.sin(a) * starR, dotR, 0, Math.PI * 2);
    ctx.fill();
  }

  if (w >= 92) {
    ctx.fillStyle = st.text;
    ctx.globalAlpha = 0.7;
    ctx.font = `700 ${Math.max(5.5, Math.round(h * 0.088))}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('BCE ECB', flagX + flagW + w * 0.025, flagY + flagH * 0.52);
    ctx.globalAlpha = 1;
  }

  // Epochen-Torbogen
  drawEuroArchMotif(ctx, -hw + w * 0.595, hh - h * 0.065, w * 0.265, h * 0.56, st);

  // Silberner Hologramm-Streifen rechts
  const holoX = -hw + w * 0.785;
  const holoW = w * 0.135;
  const shift = Math.sin(shimmer + angle * 2.2) * 0.35;
  const holoGrad = ctx.createLinearGradient(holoX, -hh, holoX + holoW, hh);
  holoGrad.addColorStop(0, '#cfd8e3');
  holoGrad.addColorStop(Math.max(0.08, Math.min(0.45, 0.28 + shift * 0.35)), '#ffffff');
  holoGrad.addColorStop(Math.max(0.35, Math.min(0.72, 0.52 + shift * 0.4)), '#9eb4cc');
  holoGrad.addColorStop(Math.max(0.62, Math.min(0.92, 0.76 + shift * 0.3)), '#e8f5ff');
  holoGrad.addColorStop(1, '#b6c5d4');
  ctx.fillStyle = holoGrad;
  ctx.fillRect(holoX, -hh, holoW, h);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(holoX, -hh);
  ctx.lineTo(holoX, hh);
  ctx.moveTo(holoX + holoW, -hh);
  ctx.lineTo(holoX + holoW, hh);
  ctx.stroke();

  // Porträtfenster-Oval im Hologramm
  ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
  ctx.strokeStyle = 'rgba(40, 62, 86, 0.35)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.ellipse(holoX + holoW * 0.5, -hh + h * 0.34, holoW * 0.32, h * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (w >= 72) {
    ctx.fillStyle = 'rgba(25, 45, 68, 0.58)';
    ctx.font = `800 ${Math.max(7.5, Math.round(h * 0.19))}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('€', holoX + holoW * 0.5, hh - h * 0.27);
  }

  // Smaragdgrün-schimmernde Zahl unten links
  const smFontSize = Math.max(10, Math.round(h * (value >= 100 ? 0.31 : 0.36)));
  const smX = -hw + w * 0.065;
  const smY = hh - h * 0.22;
  const emGrad = ctx.createLinearGradient(
    smX,
    smY - smFontSize * 0.6,
    smX + smFontSize * 1.3,
    smY + smFontSize * 0.5,
  );
  emGrad.addColorStop(0, '#0c7c54');
  emGrad.addColorStop(Math.max(0.15, Math.min(0.85, 0.5 + shift * 0.5)), '#2bd4a2');
  emGrad.addColorStop(1, '#0c5278');
  ctx.fillStyle = emGrad;
  ctx.font = `900 ${smFontSize}px ui-sans-serif, system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(value), smX, smY);

  // Nennwert oben rechts + EURO-Schriftzug
  const topNumSize = Math.max(9.5, Math.round(h * (value >= 100 ? 0.23 : 0.26)));
  ctx.fillStyle = st.text;
  ctx.font = `900 ${topNumSize}px ui-sans-serif, system-ui, sans-serif`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillText(String(value), holoX - w * 0.028, -hh + h * 0.065);

  if (w >= 96) {
    ctx.fillStyle = st.text;
    ctx.globalAlpha = 0.82;
    ctx.font = `800 ${Math.max(6.5, Math.round(h * 0.11))}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('EURO', -hw + w * 0.245, -hh + h * 0.44);
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  ctx.strokeStyle = contour;
  ctx.lineWidth = Math.max(1.5, Math.min(2.2, h * 0.036));
  ctx.beginPath();
  ctx.roundRect(-hw, -hh, w, h, rad);
  ctx.stroke();

  ctx.restore();
}

export interface DrawEuroCoinOptions {
  x: number;
  y: number;
  r: number;
  value: EuroCoinDenom;
  angle?: number;
  contour?: string;
  shimmer?: number;
}

/**
 * Zeichnet eine detailgetreue, stilisierte Euro-Münze (europäische Wertseite) auf einen 2D-Canvas-Kontext.
 */
export function drawEuroCoin(ctx: CanvasRenderingContext2D, opts: DrawEuroCoinOptions): void {
  const { x, y, r, value, angle = 0, contour = '#16202a', shimmer = 0 } = opts;
  const st = EURO_COIN_STYLES[value];

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  const silverHi = '#edf3f8';
  const silverMid = '#cfdbe6';
  const silverLo = '#9eb0c2';

  const goldHi = '#fae08c';
  const goldMid = '#ecc04c';
  const goldLo = '#be8d1d';

  const copperHi = '#f3bfa0';
  const copperMid = '#df946a';
  const copperLo = '#a85a35';

  ctx.fillStyle = 'rgba(10, 18, 24, 0.2)';
  traceCoinOutline(ctx, r, st.flower, 1.8, 2.5);
  ctx.fill();

  const makeMetalGrad = (hi: string, mid: string, lo: string, rad: number) => {
    const g = ctx.createLinearGradient(-rad, -rad, rad, rad);
    g.addColorStop(0, hi);
    g.addColorStop(0.52, mid);
    g.addColorStop(1, lo);
    return g;
  };

  let outerGrad: CanvasGradient;
  let innerGrad: CanvasGradient | null = null;
  let inkDark = '#2d2415';
  let lineInk = 'rgba(42, 34, 20, 0.32)';
  let mapFill = 'rgba(120, 82, 16, 0.34)';

  if (st.kind === 'bimetal2') {
    outerGrad = makeMetalGrad(silverHi, silverMid, silverLo, r);
    innerGrad = makeMetalGrad(goldHi, goldMid, goldLo, r * 0.72);
    inkDark = '#2b2516';
    lineInk = 'rgba(38, 48, 60, 0.32)';
    mapFill = 'rgba(145, 102, 20, 0.38)';
  } else if (st.kind === 'bimetal1') {
    outerGrad = makeMetalGrad(goldHi, goldMid, goldLo, r);
    innerGrad = makeMetalGrad(silverHi, silverMid, silverLo, r * 0.72);
    inkDark = '#1d2733';
    lineInk = 'rgba(46, 40, 20, 0.3)';
    mapFill = 'rgba(60, 82, 108, 0.34)';
  } else if (st.kind === 'gold') {
    outerGrad = makeMetalGrad(goldHi, goldMid, goldLo, r);
    inkDark = '#382609';
    lineInk = 'rgba(84, 56, 10, 0.32)';
    mapFill = 'rgba(138, 92, 14, 0.34)';
  } else {
    outerGrad = makeMetalGrad(copperHi, copperMid, copperLo, r);
    inkDark = '#3d1d0f';
    lineInk = 'rgba(82, 36, 16, 0.34)';
    mapFill = 'rgba(116, 48, 22, 0.38)';
  }

  ctx.fillStyle = outerGrad;
  traceCoinOutline(ctx, r, st.flower);
  ctx.fill();

  ctx.save();
  traceCoinOutline(ctx, r, st.flower);
  ctx.clip();

  // Geprägter Innenrand
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
  ctx.lineWidth = Math.max(0.8, r * 0.055);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.89, 0, Math.PI * 2);
  ctx.stroke();

  if (innerGrad) {
    ctx.fillStyle = innerGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.69, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20, 28, 36, 0.36)';
    ctx.lineWidth = Math.max(0.9, r * 0.042);
    ctx.stroke();
  }

  // 6 vertikale Linien + 12 Sterne rechts
  if (r >= 12) {
    const lineStartX = r * 0.08;
    const lineStep = r * 0.125;
    ctx.strokeStyle = lineInk;
    ctx.lineWidth = Math.max(0.65, r * 0.032);
    for (let i = 0; i < 6; i++) {
      const lx = lineStartX + i * lineStep;
      const chord = Math.sqrt(Math.max(0, (r * 0.84) ** 2 - lx * lx));
      if (chord < r * 0.2) continue;
      ctx.beginPath();
      ctx.moveTo(lx, -chord + r * 0.14);
      ctx.lineTo(lx, chord - r * 0.14);
      ctx.stroke();

      if (r >= 16) {
        const starR = Math.max(0.85, r * 0.042);
        ctx.fillStyle = inkDark;
        ctx.globalAlpha = 0.62;
        ctx.beginPath();
        ctx.arc(lx, -chord + r * 0.09, starR, 0, Math.PI * 2);
        ctx.arc(lx, chord - r * 0.09, starR, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  // Europakarte (10 ct – 2 €) bzw. Globus (1–5 ct)
  if (st.kind === 'copper') {
    const gx = r * 0.24;
    const gy = r * 0.26;
    const gr = r * 0.36;
    ctx.fillStyle = mapFill;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = Math.max(0.6, r * 0.03);
    ctx.beginPath();
    ctx.ellipse(gx, gy, gr * 0.48, gr, -0.25, 0, Math.PI * 2);
    ctx.moveTo(gx - gr, gy);
    ctx.lineTo(gx + gr, gy);
    ctx.stroke();
  } else {
    ctx.fillStyle = mapFill;
    ctx.beginPath();
    ctx.ellipse(r * 0.34, -r * 0.32, r * 0.14, r * 0.22, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(r * 0.33, r * 0.05, r * 0.26, r * 0.2, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(r * 0.16, r * 0.24, r * 0.13, r * 0.11, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Geprägte Wertzahl links + EURO / EURO CENT
  const isTwoDigits = st.num.length >= 2;
  const numSize = Math.max(9.5, Math.round(r * (isTwoDigits ? 0.72 : 0.96)));
  const numX = isTwoDigits ? -r * 0.34 : -r * 0.38;
  const numY = st.unit === 'EURO' ? -r * 0.04 : -r * 0.1;

  ctx.font = `900 ${numSize}px ui-sans-serif, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillText(st.num, numX - 0.7, numY - 0.7);
  ctx.fillStyle = inkDark;
  ctx.fillText(st.num, numX, numY);

  if (r >= 15) {
    const unitSize = Math.max(5.5, Math.round(r * 0.22));
    ctx.font = `800 ${unitSize}px ui-sans-serif, system-ui, sans-serif`;
    ctx.fillStyle = inkDark;
    ctx.globalAlpha = 0.85;
    if (st.unit === 'EURO') {
      ctx.textAlign = 'left';
      ctx.fillText('EURO', -r * 0.04, r * 0.02);
    } else {
      ctx.textAlign = 'center';
      ctx.fillText('EURO', -r * 0.22, r * 0.34);
      ctx.fillText('CENT', -r * 0.22, r * 0.34 + unitSize * 0.95);
    }
    ctx.globalAlpha = 1;
  }

  // Beweglicher metallischer Glanzstreifen
  const sweep = Math.sin(shimmer + angle * 1.8) * r * 0.95;
  const shineGrad = ctx.createLinearGradient(sweep - r * 0.55, -r, sweep + r * 0.55, r);
  shineGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  shineGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.34)');
  shineGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = shineGrad;
  ctx.fillRect(-r, -r, r * 2, r * 2);

  ctx.restore();

  ctx.strokeStyle = contour;
  ctx.lineWidth = Math.max(1.5, Math.min(2.2, r * 0.075));
  traceCoinOutline(ctx, r, st.flower);
  ctx.stroke();

  ctx.restore();
}
