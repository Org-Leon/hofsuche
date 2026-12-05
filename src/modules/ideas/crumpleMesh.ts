export interface Vec2 {
  x: number;
  y: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface FoldOp {
  /** Punkt auf der schrägen Faltlinie zum Zeitpunkt dieses Schnitts */
  ox: number;
  oy: number;
  /** Einheits-Normale der Faltlinie (zeigt in die bewegte Seite) */
  nx: number;
  ny: number;
  /** Einheits-Richtung entlang der Faltachse (-ny, nx) */
  dx: number;
  dy: number;
  /** +1 klappt nach vorne über das Blatt, -1 klappt nach hinten weg */
  foldDir: 1 | -1;
  /** Öffnungs-Zeitfenster innerhalb von unfoldT ∈ [0, 1] */
  startT: number;
  endT: number;
}

export interface CrumpleVertex {
  /** Flache UV-Koordinate auf dem Zettel ([-hw..hw] × [-hh..hh]) */
  u: number;
  v: number;
  /** True, wenn die Kante von diesem Vertex zum nächsten eine echte Außenkante des Zettels ist */
  isOuter: boolean;
}

export interface CrumpleFacet {
  verts: CrumpleVertex[];
  /** Für jeden FoldOp k: true, wenn diese Facette bei Schritt k mitgedreht wird */
  movesAtStep: boolean[];
  /** 3 Vertex-Indizes mit größter UV-Fläche für numerisch stabile affine Textur-Abbildung */
  triIdx: [number, number, number];
  /** Vorzeichen der flachen UV-Dreiecksfläche (+1 oder -1) zur Rückseiten-Erkennung */
  uvAreaSign: number;
  /** Deterministischer Tiefen-Offset gegen Z-Fighting bei eng gefalteten Lagen */
  layerBias: number;
}

export interface CreaseSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  strength: number;
}

export interface CrumpleMesh {
  seed: number;
  noteW: number;
  noteH: number;
  dogEar: number;
  folds: FoldOp[];
  facets: CrumpleFacet[];
  creaseSegments: CreaseSegment[];
  foldedCenter: Vec2;
  foldedRadius: number;
}

export interface EvaluatedFacet {
  facet: CrumpleFacet;
  /** Projizierte 2D-Punkte (zentriert für direkte Canvas-Ausgabe) */
  screenPts: Vec2[];
  /** Mittlere 3D-Tiefe für Painter's-Sortierung (hinten nach vorne) */
  avgZ: number;
  /** True, wenn die beschriebene Zettel-Vorderseite zur Kamera zeigt */
  isFrontFacing: boolean;
  /** Flächennormale z-Anteil (1 = flach zur Kamera, 0 = Kante) */
  facingZ: number;
  /** Relativer Helligkeits-Delta gegenüber flachem Papier (-0.5..+0.4) */
  lightDelta: number;
  /** Projizierte 2D-Fläche in px² */
  screenArea: number;
}

interface BuildVertex {
  u: number;
  v: number;
  wx: number;
  wy: number;
  isOuter: boolean;
}

interface BuildPoly {
  verts: BuildVertex[];
  movesAtStep: boolean[];
  layerBias: number;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (Math.abs(h) % 233279) + 1;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function polyAreaWork(verts: readonly BuildVertex[]): number {
  let a = 0;
  for (let i = 0; i < verts.length; i++) {
    const p = verts[i];
    const q = verts[(i + 1) % verts.length];
    a += p.wx * q.wy - q.wx * p.wy;
  }
  return Math.abs(a) * 0.5;
}

/**
 * Entfernt zu eng beieinander liegende Nachbar-Vertices nach einem Schnitt,
 * wobei `isOuter` erhalten bleibt, falls eine echte Außenkante berührt wird.
 */
function cleanBuildVerts(verts: BuildVertex[]): BuildVertex[] {
  const out: BuildVertex[] = [];
  for (let i = 0; i < verts.length; i++) {
    const cur = verts[i];
    const prev = out[out.length - 1];
    if (prev && Math.hypot(cur.wx - prev.wx, cur.wy - prev.wy) < 0.35) {
      continue;
    }
    out.push(cur);
  }
  if (
    out.length > 2 &&
    Math.hypot(out[0].wx - out[out.length - 1].wx, out[0].wy - out[out.length - 1].wy) < 0.35
  ) {
    out.pop();
  }
  return out;
}

/**
 * Schneidet ein konvexes Arbeits-Polygon an der Geraden (p - o) · n = 0
 * in eine positive (d >= 0) und eine negative (d <= 0) Hälfte.
 */
function splitBuildPoly(
  poly: BuildPoly,
  ox: number,
  oy: number,
  nx: number,
  ny: number,
): {
  pos: BuildVertex[] | null;
  neg: BuildVertex[] | null;
  cutSeg: { x1: number; y1: number; x2: number; y2: number } | null;
} {
  const EPS = 1e-4;
  const vs = poly.verts;
  const dists = vs.map((v) => (v.wx - ox) * nx + (v.wy - oy) * ny);

  let hasPos = false;
  let hasNeg = false;
  for (const d of dists) {
    if (d > EPS) hasPos = true;
    if (d < -EPS) hasNeg = true;
  }

  if (!hasPos) {
    return { pos: null, neg: vs.map((v) => ({ ...v })), cutSeg: null };
  }
  if (!hasNeg) {
    return { pos: vs.map((v) => ({ ...v })), neg: null, cutSeg: null };
  }

  const posOut: BuildVertex[] = [];
  const negOut: BuildVertex[] = [];
  const intersections: Array<{ u: number; v: number }> = [];

  for (let i = 0; i < vs.length; i++) {
    const a = vs[i];
    const b = vs[(i + 1) % vs.length];
    const da = dists[i];
    const db = dists[(i + 1) % vs.length];

    const aInPos = da >= -EPS;
    const bInPos = db >= -EPS;
    const aInNeg = da <= EPS;
    const bInNeg = db <= EPS;

    if (aInPos) posOut.push({ ...a });
    if (aInNeg) negOut.push({ ...a });

    const crosses = (da > EPS && db < -EPS) || (da < -EPS && db > EPS);
    if (crosses) {
      const t = da / (da - db);
      const ix = a.wx + (b.wx - a.wx) * t;
      const iy = a.wy + (b.wy - a.wy) * t;
      const iu = a.u + (b.u - a.u) * t;
      const iv = a.v + (b.v - a.v) * t;
      intersections.push({ u: iu, v: iv });

      // Wenn a → b von pos nach neg geht, beginnt am Schnittpunkt in pos die neue innere Schnittkante (isOuter = false),
      // während in neg der Rest der ursprünglichen Kante (a.isOuter) weiterläuft!
      if (da > 0) {
        posOut.push({ u: iu, v: iv, wx: ix, wy: iy, isOuter: false });
        negOut.push({ u: iu, v: iv, wx: ix, wy: iy, isOuter: a.isOuter });
      } else {
        negOut.push({ u: iu, v: iv, wx: ix, wy: iy, isOuter: false });
        posOut.push({ u: iu, v: iv, wx: ix, wy: iy, isOuter: a.isOuter });
      }
    } else if (Math.abs(da) <= EPS) {
      intersections.push({ u: a.u, v: a.v });
      // Falls die Kante von hier in die positive Seite geht, beginnt in neg die innere Schnittkante (und umgekehrt)
      if (bInPos && !bInNeg && negOut.length > 0) {
        negOut[negOut.length - 1].isOuter = false;
      }
      if (bInNeg && !bInPos && posOut.length > 0) {
        posOut[posOut.length - 1].isOuter = false;
      }
    }
  }

  const posClean = cleanBuildVerts(posOut);
  const negClean = cleanBuildVerts(negOut);
  const cutSeg =
    intersections.length >= 2
      ? {
          x1: intersections[0].u,
          y1: intersections[0].v,
          x2: intersections[intersections.length - 1].u,
          y2: intersections[intersections.length - 1].v,
        }
      : null;

  return {
    pos: posClean.length >= 3 && polyAreaWork(posClean) > 10 ? posClean : null,
    neg: negClean.length >= 3 && polyAreaWork(negClean) > 10 ? negClean : null,
    cutSeg,
  };
}

/**
 * Findet das Vertex-Tripel mit größter 2D-UV-Dreiecksfläche für eine stabile affine Matrix.
 */
function findBestUvTriangle(verts: readonly CrumpleVertex[]): {
  triIdx: [number, number, number];
  uvAreaSign: number;
} {
  let bestArea = -1;
  let bestTri: [number, number, number] = [0, 1, 2];
  let bestSign = 1;
  const n = verts.length;

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        const a = verts[i];
        const b = verts[j];
        const c = verts[k];
        const cross = (b.u - a.u) * (c.v - a.v) - (b.v - a.v) * (c.u - a.u);
        const absCross = Math.abs(cross);
        if (absCross > bestArea) {
          bestArea = absCross;
          bestTri = [i, j, k];
          bestSign = cross >= 0 ? 1 : -1;
        }
      }
    }
  }

  return { triIdx: bestTri, uvAreaSign: bestSign };
}

/**
 * Erzeugt ein deterministisches, unstrukturiertes 3D-Knitter-Mesh aus 5 zufälligen,
 * schrägen Falt-Ebenen, die das Papierblatt (wie echtes Zerknüllen) Schicht für Schicht teilen.
 */
export function buildCrumpleMesh(
  seedId: string,
  noteW: number,
  noteH: number,
  dogEar: number,
): CrumpleMesh {
  const seed = hashSeed(`${seedId}#mesh`);
  let state = seed;
  const rand = () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };

  const hw = noteW / 2;
  const hh = noteH / 2;

  // Start-Polygon: flacher Zettel mit abgeschrägtem Eselsohr oben rechts
  let polys: BuildPoly[] = [
    {
      verts: [
        { u: -hw, v: -hh, wx: -hw, wy: -hh, isOuter: true },
        { u: hw - dogEar, v: -hh, wx: hw - dogEar, wy: -hh, isOuter: true },
        { u: hw, v: -hh + dogEar, wx: hw, wy: -hh + dogEar, isOuter: true },
        { u: hw, v: hh, wx: hw, wy: hh, isOuter: true },
        { u: -hw, v: hh, wx: -hw, wy: hh, isOuter: true },
      ],
      movesAtStep: [],
      layerBias: 0,
    },
  ];

  const folds: FoldOp[] = [];
  const creaseSegments: CreaseSegment[] = [];
  const FOLD_COUNT = 5;

  // Zeitfenster für das Entknittern:
  // Schritt k=4 (äußerster Knick) öffnet zuerst, Schritt k=0 (erster Hauptknick) streicht zuletzt glatt!
  const windows: Array<[number, number]> = [
    [0.74, 1.0], // k = 0 (letzter großer schräger Knick)
    [0.56, 0.82], // k = 1
    [0.39, 0.65], // k = 2
    [0.22, 0.48], // k = 3
    [0.06, 0.31], // k = 4 (springt als Erstes auf!)
  ];

  // Bewusst schräge Winkel-Sektoren (niemals exakt horizontal/vertikal!)
  let prevAngle = -10;
  const pickObliqueAngle = (): number => {
    for (let attempt = 0; attempt < 24; attempt++) {
      // 4 schräge Quadranten: [18°..72°], [108°..162°], [198°..252°], [288°..342°]
      const quad = Math.floor(rand() * 4);
      const deg = quad * 90 + 18 + rand() * 54;
      const rad = (deg * Math.PI) / 180;
      if (prevAngle < -5) return rad;
      const diff = Math.abs(Math.atan2(Math.sin(rad - prevAngle), Math.cos(rad - prevAngle)));
      const diffPi = Math.min(diff, Math.abs(Math.PI - diff));
      if (diffPi > 0.56) return rad; // Mindestens ~32° anders als der vorherige Knick
    }
    return prevAngle + 1.15;
  };

  for (let k = 0; k < FOLD_COUNT; k++) {
    const ang = pickObliqueAngle();
    prevAngle = ang;
    let nx = Math.cos(ang);
    let ny = Math.sin(ang);

    // Projektions-Spannweite aller aktuellen Arbeits-Vertices entlang (nx, ny)
    let minP = Infinity;
    let maxP = -Infinity;
    let sumX = 0;
    let sumY = 0;
    let countV = 0;
    for (const p of polys) {
      for (const v of p.verts) {
        const proj = v.wx * nx + v.wy * ny;
        if (proj < minP) minP = proj;
        if (proj > maxP) maxP = proj;
        sumX += v.wx;
        sumY += v.wy;
        countV++;
      }
    }

    const span = Math.max(12, maxP - minP);
    // Asymmetrischer Schnittpunkt (erste 2 Falten eher mittig-schräg, spätere auch wild über Ecken)
    const frac = k < 2 ? 0.34 + rand() * 0.32 : 0.28 + rand() * 0.44;
    const cutProj = minP + span * frac;
    const cx = countV > 0 ? sumX / countV : 0;
    const cy = countV > 0 ? sumY / countV : 0;
    const cProj = cx * nx + cy * ny;

    // Punkt auf der Faltlinie nahe Schwerpunkt
    const ox = cx + (cutProj - cProj) * nx;
    const oy = cy + (cutProj - cProj) * ny;

    // Entscheide, ob positive oder negative Seite bewegt wird (damit das Paket kompakt bleibt)
    let posWeight = 0;
    let negWeight = 0;
    for (const p of polys) {
      const area = polyAreaWork(p.verts);
      let avgD = 0;
      for (const v of p.verts) {
        avgD += (v.wx - ox) * nx + (v.wy - oy) * ny;
      }
      if (avgD / p.verts.length >= 0) posWeight += area;
      else negWeight += area;
    }

    // Bevorzugt die kleinere (oder zufällig eine) Hälfte über die größere klappen
    if (posWeight > negWeight * 1.15 && rand() < 0.78) {
      nx = -nx;
      ny = -ny;
    }

    const dx = -ny;
    const dy = nx;
    const foldDir: 1 | -1 = rand() < 0.58 ? 1 : -1;
    const [startT, endT] = windows[k];

    folds.push({
      ox,
      oy,
      nx,
      ny,
      dx,
      dy,
      foldDir,
      startT,
      endT,
    });

    const nextPolys: BuildPoly[] = [];
    const strength = 1 - k * 0.14;

    for (const p of polys) {
      const { pos, neg, cutSeg } = splitBuildPoly(p, ox, oy, nx, ny);
      if (cutSeg && Math.hypot(cutSeg.x2 - cutSeg.x1, cutSeg.y2 - cutSeg.y1) > 8) {
        creaseSegments.push({ ...cutSeg, strength });
      }

      if (neg) {
        nextPolys.push({
          verts: neg,
          movesAtStep: [...p.movesAtStep, false],
          layerBias: p.layerBias,
        });
      }

      if (pos) {
        // Spiegele alle Arbeits-Vertices der bewegten Seite an der Faltlinie (entspricht exakt 180°-Faltung!)
        const foldedVerts = pos.map((v) => {
          const d = (v.wx - ox) * nx + (v.wy - oy) * ny;
          return {
            ...v,
            wx: v.wx - 2 * d * nx,
            wy: v.wy - 2 * d * ny,
          };
        });
        nextPolys.push({
          verts: foldedVerts,
          movesAtStep: [...p.movesAtStep, true],
          layerBias: p.layerBias + foldDir * (k + 1) * 0.42,
        });
      }
    }

    polys = nextPolys;
  }

  // Schwerpunkt & Radius des voll gefalteten Knäuels für sanftes Zentrieren
  let fSumX = 0;
  let fSumY = 0;
  let fCount = 0;
  for (const p of polys) {
    for (const v of p.verts) {
      fSumX += v.wx;
      fSumY += v.wy;
      fCount++;
    }
  }
  const foldedCenter: Vec2 = {
    x: fCount > 0 ? fSumX / fCount : 0,
    y: fCount > 0 ? fSumY / fCount : 0,
  };
  let maxDist = 20;
  for (const p of polys) {
    for (const v of p.verts) {
      const dist = Math.hypot(v.wx - foldedCenter.x, v.wy - foldedCenter.y);
      if (dist > maxDist) maxDist = dist;
    }
  }

  const facets: CrumpleFacet[] = polys.map((p) => {
    const verts: CrumpleVertex[] = p.verts.map((v) => ({
      u: v.u,
      v: v.v,
      isOuter: v.isOuter,
    }));
    const { triIdx, uvAreaSign } = findBestUvTriangle(verts);
    return {
      verts,
      movesAtStep: p.movesAtStep,
      triIdx,
      uvAreaSign,
      layerBias: p.layerBias,
    };
  });

  return {
    seed,
    noteW,
    noteH,
    dogEar,
    folds,
    facets,
    creaseSegments,
    foldedCenter,
    foldedRadius: maxDist,
  };
}

/**
 * Stetige Knitter-Welligkeit direkt aus (u, v) — bleibt an gemeinsamen Kanten zweier Facetten
 * exakt identisch, damit beim Entknittern keine Risse entstehen.
 */
function sampleCrinkleZ(u: number, v: number, seed: number): number {
  const p1 = (seed % 97) * 0.065;
  const p2 = ((seed * 3) % 89) * 0.071;
  return (
    Math.sin(u * 0.043 + v * 0.031 + p1) * 5.2 +
    Math.cos(u * 0.027 - v * 0.052 + p2) * 4.4
  );
}

/**
 * Wertet alle Facetten des 3D-Knitter-Meshs für einen Fortschritt `unfoldT ∈ [0, 1]` aus,
 * projiziert sie perspektivisch nach 2D und sortiert sie nach 3D-Tiefe (hinten → vorne).
 */
export function evaluateCrumpleMesh(mesh: CrumpleMesh, unfoldT: number): EvaluatedFacet[] {
  const t = Math.max(0, Math.min(1, unfoldT));
  const foldCount = mesh.folds.length;

  // Vorberechnete Winkel pro Falt-Operation
  const cosArr = new Float64Array(foldCount);
  const sinArr = new Float64Array(foldCount);
  const activeArr = new Uint8Array(foldCount);

  for (let k = 0; k < foldCount; k++) {
    const f = mesh.folds[k];
    const localP = Math.max(0, Math.min(1, (t - f.startT) / (f.endT - f.startT)));
    const eased = easeInOutCubic(localP);
    const theta = (1 - eased) * Math.PI * f.foldDir;
    if (Math.abs(theta) > 1e-4) {
      activeArr[k] = 1;
      cosArr[k] = Math.cos(theta);
      sinArr[k] = Math.sin(theta);
    }
  }

  // Sanfte Knitter-Welle, die bis kurz vor Ende (t → 1) abklingt
  const crinkleAmt = Math.pow(1 - t, 1.35);
  const layerAmt = Math.pow(1 - t, 0.8);

  // Sanfte Zentrierung vom gefalteten Knäuel-Schwerpunkt hin zu (0, 0)
  const centerBlend = 1 - smoothstep(0.08, 0.94, t);
  const shiftX = -mesh.foldedCenter.x * centerBlend;
  const shiftY = -mesh.foldedCenter.y * centerBlend;

  // Lichtquelle von oben-links-vorne
  const lx = -0.38;
  const ly = -0.5;
  const lz = 0.778;
  const flatDot = lz;
  const focal = 640;

  const evaluated: EvaluatedFacet[] = [];

  for (const facet of mesh.facets) {
    const pts3: Vec3[] = [];
    const screenPts: Vec2[] = [];
    let zSum = 0;

    for (const v of facet.verts) {
      let px = v.u;
      let py = v.v;
      let pz = 0;

      for (let k = 0; k < foldCount; k++) {
        if (!facet.movesAtStep[k] || !activeArr[k]) continue;
        const f = mesh.folds[k];
        const rx = px - f.ox;
        const ry = py - f.oy;
        const rz = pz;

        const along = rx * f.dx + ry * f.dy;
        const perp = rx * f.nx + ry * f.ny;
        const c = cosArr[k];
        const s = sinArr[k];

        const perp2 = perp * c - rz * s;
        const rz2 = perp * s + rz * c;

        px = f.ox + along * f.dx + perp2 * f.nx;
        py = f.oy + along * f.dy + perp2 * f.ny;
        pz = rz2;
      }

      // Organische Papier-Knitter-Unebenheit + kleine Schicht-Trennung
      const crinkleZ = sampleCrinkleZ(v.u, v.v, mesh.seed) * crinkleAmt;
      const finalZ = pz + crinkleZ + facet.layerBias * layerAmt;
      const worldX = px + shiftX;
      const worldY = py + shiftY;

      pts3.push({ x: worldX, y: worldY, z: finalZ });
      zSum += finalZ;

      const persp = focal / Math.max(200, focal - finalZ);
      screenPts.push({
        x: worldX * persp,
        y: worldY * persp,
      });
    }

    const [i0, i1, i2] = facet.triIdx;
    const p0 = pts3[i0];
    const p1 = pts3[i1];
    const p2 = pts3[i2];

    // 3D-Flächennormale
    const e1x = p1.x - p0.x;
    const e1y = p1.y - p0.y;
    const e1z = p1.z - p0.z;
    const e2x = p2.x - p0.x;
    const e2y = p2.y - p0.y;
    const e2z = p2.z - p0.z;

    let nx = e1y * e2z - e1z * e2y;
    let ny = e1z * e2x - e1x * e2z;
    let nz = e1x * e2y - e1y * e2x;
    const nLen = Math.hypot(nx, ny, nz) || 1;
    nx /= nLen;
    ny /= nLen;
    nz /= nLen;

    // 2D-Fläche & exakte Vorder-/Rückseiten-Prüfung über Referenz-Dreieck
    const s0 = screenPts[i0];
    const s1 = screenPts[i1];
    const s2 = screenPts[i2];
    const screenCross = (s1.x - s0.x) * (s2.y - s0.y) - (s1.y - s0.y) * (s2.x - s0.x);
    const isFrontFacing = screenCross * facet.uvAreaSign >= 0;

    // Normale Richtung Betrachter (z >= 0) ausrichten für Beleuchtung
    if (nz < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }

    const dot = nx * lx + ny * ly + nz * lz;
    const lightDelta = dot - flatDot;

    let totalScreenArea = 0;
    for (let i = 0; i < screenPts.length; i++) {
      const a = screenPts[i];
      const b = screenPts[(i + 1) % screenPts.length];
      totalScreenArea += a.x * b.y - b.x * a.y;
    }

    evaluated.push({
      facet,
      screenPts,
      avgZ: zSum / pts3.length,
      isFrontFacing,
      facingZ: nz,
      lightDelta,
      screenArea: Math.abs(totalScreenArea) * 0.5,
    });
  }

  evaluated.sort((a, b) => a.avgZ - b.avgZ);
  return evaluated;
}

/**
 * Berechnet die exakte 2D-Affine-Transformationsmatrix (a, b, c, d, e, f) für `ctx.transform`,
 * die das flache UV-Dreieck (u0,v0)-(u1,v1)-(u2,v2) auf (x0,y0)-(x1,y1)-(x2,y2) abbildet.
 */
export function computeAffineMatrix(
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  u2: number,
  v2: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): [number, number, number, number, number, number] | null {
  const du1 = u1 - u0;
  const dv1 = v1 - v0;
  const du2 = u2 - u0;
  const dv2 = v2 - v0;
  const det = du1 * dv2 - du2 * dv1;
  if (Math.abs(det) < 1e-5) return null;

  const invDet = 1 / det;
  const dx1 = x1 - x0;
  const dy1 = y1 - y0;
  const dx2 = x2 - x0;
  const dy2 = y2 - y0;

  const a = (dx1 * dv2 - dx2 * dv1) * invDet;
  const c = (dx2 * du1 - dx1 * du2) * invDet;
  const b = (dy1 * dv2 - dy2 * dv1) * invDet;
  const d = (dy2 * du1 - dy1 * du2) * invDet;
  const e = x0 - a * u0 - c * v0;
  const f = y0 - b * u0 - d * v0;

  return [a, b, c, d, e, f];
}
