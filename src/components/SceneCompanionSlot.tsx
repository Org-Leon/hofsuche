import { useSkyScene } from '../core/skyScene';
import type { ResolvedSkyScene } from '../core/skyScene';
import { AmbientCompanion } from './AmbientCompanion';
import type { CompanionId } from './CompanionArt';
import { MoundArt } from './LandscapeArt';

export type CompanionSlotId =
  | 'overviewHeader'
  | 'financeHeader'
  | 'shoppingPeek'
  | 'tasksPeek'
  | 'calendarHeader'
  | 'mentalLoadHeader'
  | 'settingsHeader';

const SLOT_MAP: Record<ResolvedSkyScene, Record<CompanionSlotId, CompanionId>> = {
  christmas: {
    overviewHeader: 'reindeer',
    financeHeader: 'giftBox',
    shoppingPeek: 'gingerbread',
    tasksPeek: 'xmasBell',
    calendarHeader: 'xmasTree',
    mentalLoadHeader: 'snowman',
    settingsHeader: 'xmasCandle',
  },
  sunny: {
    overviewHeader: 'happySun',
    financeHeader: 'kite',
    shoppingPeek: 'flowerPot',
    tasksPeek: 'paperPlane',
    calendarHeader: 'kite',
    mentalLoadHeader: 'paperPlane',
    settingsHeader: 'happySun',
  },
  rain: {
    overviewHeader: 'rainCloud',
    financeHeader: 'umbrella',
    shoppingPeek: 'rubberDuck',
    tasksPeek: 'mushroom',
    calendarHeader: 'rainCloud',
    mentalLoadHeader: 'rubberDuck',
    settingsHeader: 'umbrella',
  },
  autumn: {
    overviewHeader: 'pumpkin',
    financeHeader: 'autumnLeaf',
    shoppingPeek: 'teaMug',
    tasksPeek: 'acorn',
    calendarHeader: 'autumnLeaf',
    mentalLoadHeader: 'acorn',
    settingsHeader: 'teaMug',
  },
  birthday: {
    overviewHeader: 'balloons',
    financeHeader: 'partyHat',
    shoppingPeek: 'cake',
    tasksPeek: 'starSpark',
    calendarHeader: 'cake',
    mentalLoadHeader: 'starSpark',
    settingsHeader: 'balloons',
  },
};

interface SceneCompanionSlotProps {
  slot: CompanionSlotId;
  size?: 'sm' | 'md';
  /** „title“: steht auf einem kleinen Stück Boden neben der Überschrift */
  placement?: 'inline' | 'title';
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
      {placement === 'title' && <MoundArt scene={resolved} />}
      <AmbientCompanion key={`${resolved}-${slot}-${companionId}`} id={companionId} calm={calmBackdrop} />
    </span>
  );
}
