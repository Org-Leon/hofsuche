import { useSkyScene } from '../core/skyScene';
import type { ResolvedSkyScene } from '../core/skyScene';
import { AmbientCompanion } from './AmbientCompanion';
import type { CompanionId } from './AmbientCompanion';

export type CompanionSlotId =
  | 'overviewHeader'
  | 'financeHeader'
  | 'shoppingPeek'
  | 'tasksPeek'
  | 'mentalLoadHeader'
  | 'settingsHeader';

const SLOT_MAP: Record<ResolvedSkyScene, Record<CompanionSlotId, CompanionId>> = {
  christmas: {
    overviewHeader: 'reindeer',
    financeHeader: 'giftBox',
    shoppingPeek: 'gingerbread',
    tasksPeek: 'xmasBell',
    mentalLoadHeader: 'snowman',
    settingsHeader: 'xmasCandle',
  },
  sunny: {
    overviewHeader: 'happySun',
    financeHeader: 'kite',
    shoppingPeek: 'flowerPot',
    tasksPeek: 'paperPlane',
    mentalLoadHeader: 'paperPlane',
    settingsHeader: 'happySun',
  },
  rain: {
    overviewHeader: 'rainCloud',
    financeHeader: 'umbrella',
    shoppingPeek: 'rubberDuck',
    tasksPeek: 'mushroom',
    mentalLoadHeader: 'rubberDuck',
    settingsHeader: 'umbrella',
  },
  autumn: {
    overviewHeader: 'pumpkin',
    financeHeader: 'autumnLeaf',
    shoppingPeek: 'teaMug',
    tasksPeek: 'acorn',
    mentalLoadHeader: 'acorn',
    settingsHeader: 'teaMug',
  },
  birthday: {
    overviewHeader: 'balloons',
    financeHeader: 'partyHat',
    shoppingPeek: 'cake',
    tasksPeek: 'starSpark',
    mentalLoadHeader: 'starSpark',
    settingsHeader: 'balloons',
  },
};

interface SceneCompanionSlotProps {
  slot: CompanionSlotId;
  size?: 'sm' | 'md';
  placement?: 'inline' | 'card-corner';
}

export function SceneCompanionSlot({
  slot,
  size = 'sm',
  placement = 'inline',
}: SceneCompanionSlotProps) {
  const { resolved, calmBackdrop } = useSkyScene();
  const companionId = SLOT_MAP[resolved][slot];

  return (
    <span className={`companion-slot companion-slot-${placement} companion-size-${size}`}>
      <AmbientCompanion key={`${resolved}-${slot}-${companionId}`} id={companionId} calm={calmBackdrop} />
    </span>
  );
}
