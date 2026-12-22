import type { HouseholdMember, PersonTone, Responsibility } from '../../core/types';

/** Blase mit beliebiger Punktzahl (Grundlast oder lebende Last) */
export type LoadBearing = Omit<Responsibility, 'mentalLoad'> & {
  mentalLoad: number;
  items?: readonly unknown[];
};

export interface PersonGroupSummary {
  id: string; // member.id oder 'open'
  name: string;
  initials: string;
  tone: PersonTone | 'person-open';
  totalScore: number;
  count: number;
  percent: number;
}

export interface PositionedTaskBubble {
  item: LoadBearing;
  groupId: string;
  tone: PersonTone | 'person-open';
  x: number;
  y: number;
  radius: number;
}

export interface PositionedGroupBubble {
  group: PersonGroupSummary;
  x: number;
  y: number;
  radius: number;
}

export function computeMentalLoadSummary(
  members: readonly HouseholdMember[],
  responsibilities: readonly LoadBearing[],
): {
  totalScore: number;
  groups: PersonGroupSummary[];
} {
  const memberIds = new Set(members.map((m) => m.id));
  const totalScore = responsibilities.reduce((sum, r) => sum + r.mentalLoad, 0);

  const groups: PersonGroupSummary[] = members.map((member) => {
    const owned = responsibilities.filter((r) => r.ownerId === member.id);
    const score = owned.reduce((sum, r) => sum + r.mentalLoad, 0);
    return {
      id: member.id,
      name: member.name,
      initials: member.initials,
      tone: member.tone,
      totalScore: score,
      count: owned.length,
      percent: totalScore > 0 ? Math.round((score / totalScore) * 100) : 0,
    };
  });

  const openItems = responsibilities.filter(
    (r) => r.ownerId === null || !memberIds.has(r.ownerId),
  );
  const openScore = openItems.reduce((sum, r) => sum + r.mentalLoad, 0);

  if (openItems.length > 0 || groups.length === 0) {
    groups.push({
      id: 'open',
      name: 'Offen',
      initials: '?',
      tone: 'person-open',
      totalScore: openScore,
      count: openItems.length,
      percent: totalScore > 0 ? Math.round((openScore / totalScore) * 100) : 0,
    });
  }

  return { totalScore, groups };
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function computeBubbleLayout(
  responsibilities: readonly LoadBearing[],
  groups: readonly PersonGroupSummary[],
  width: number,
  height: number,
): {
  groupBubbles: PositionedGroupBubble[];
  taskBubbles: PositionedTaskBubble[];
} {
  const safeW = Math.max(280, width);
  const safeH = Math.max(260, height);
  const scale = Math.min(1, safeW / 540);

  // 1. Große Personen-Blasen (Fläche proportional zum Gesamt-Score)
  const nonEmptyGroups = groups.filter((g) => g.totalScore > 0 || g.id !== 'open');
  const activeGroups = nonEmptyGroups.length > 0 ? nonEmptyGroups : groups;
  const maxGroupScore = Math.max(1, ...activeGroups.map((g) => g.totalScore));
  const maxGroupRadius = Math.min(84 * scale, safeH * 0.35, safeW / Math.max(2.6, activeGroups.length * 1.9));
  const minGroupRadius = Math.max(38 * scale, 34);

  const groupBubbles: PositionedGroupBubble[] = activeGroups.map((group, idx) => {
    const ratio = group.totalScore > 0 ? Math.sqrt(group.totalScore / maxGroupScore) : 0.35;
    const radius = Math.round(minGroupRadius + ratio * (maxGroupRadius - minGroupRadius));
    const count = activeGroups.length;
    const x =
      count === 1
        ? safeW / 2
        : (safeW / (count + 1)) * (idx + 1);
    const yOffset = count > 2 && idx % 2 === 1 ? 14 : -6;
    const y = Math.min(safeH - radius - 10, Math.max(radius + 10, safeH * 0.5 + yOffset));
    return { group, x, y, radius };
  });

  const groupById = new Map(groupBubbles.map((gb) => [gb.group.id, gb]));

  // 2. Einzelne Aufgaben-Blasen (Fläche proportional zu mentalLoad 1..5)
  const maxTaskRadius = Math.min(52 * scale, 50);
  const minTaskRadius = Math.max(30 * scale, 28);

  const taskBubbles: PositionedTaskBubble[] = responsibilities.map((item) => {
    const targetGroup =
      (item.ownerId && groupById.get(item.ownerId)) ||
      groupById.get('open') ||
      groupBubbles[0];

    const ratio = Math.sqrt(Math.min(1, item.mentalLoad / 5));
    const radius = Math.round(minTaskRadius + ratio * (maxTaskRadius - minTaskRadius));

    const seed = hashSeed(item.id);
    const angle = ((seed % 360) * Math.PI) / 180;
    const dist = 24 + (seed % 46);
    const baseX = targetGroup ? targetGroup.x : safeW / 2;
    const baseY = targetGroup ? targetGroup.y : safeH / 2;

    return {
      item,
      groupId: targetGroup ? targetGroup.group.id : 'open',
      tone: targetGroup ? targetGroup.group.tone : 'person-open',
      x: Math.min(safeW - radius - 8, Math.max(radius + 8, baseX + Math.cos(angle) * dist)),
      y: Math.min(safeH - radius - 8, Math.max(radius + 8, baseY + Math.sin(angle) * dist)),
      radius,
    };
  });

  // 3. Schnelle deterministische Kollisionsauflösung (Circle Packing)
  const pad = 7;
  for (let iter = 0; iter < 48; iter++) {
    for (let i = 0; i < taskBubbles.length; i++) {
      const a = taskBubbles[i];
      // Sanfte Anziehung Richtung eigener Personengruppe
      const g = groupById.get(a.groupId);
      if (g) {
        a.x += (g.x - a.x) * 0.035;
        a.y += (g.y - a.y) * 0.035;
      }

      for (let j = i + 1; j < taskBubbles.length; j++) {
        const b = taskBubbles[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.01;
        const minDist = a.radius + b.radius + pad;
        if (dist < minDist) {
          const push = (minDist - dist) * 0.5;
          const nx = dx / dist;
          const ny = dy / dist;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
        }
      }

      a.x = Math.min(safeW - a.radius - 8, Math.max(a.radius + 8, a.x));
      a.y = Math.min(safeH - a.radius - 8, Math.max(a.radius + 8, a.y));
    }
  }

  return { groupBubbles, taskBubbles };
}
