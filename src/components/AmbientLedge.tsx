import type { ResolvedSkyScene } from '../core/skyScene';
import { AmbientCompanion } from './AmbientCompanion';
import type { CompanionId } from './AmbientCompanion';

interface SceneCompanions {
  top: readonly CompanionId[];
  bottom: readonly CompanionId[];
}

const SCENE_COMPANIONS: Record<ResolvedSkyScene, SceneCompanions> = {
  christmas: {
    top: ['xmasTree', 'giftBox', 'xmasBell', 'snowman'],
    bottom: ['gingerbread', 'reindeer', 'xmasCandle', 'xmasStocking'],
  },
  sunny: {
    top: ['flowerPot', 'happySun'],
    bottom: ['paperPlane', 'kite'],
  },
  rain: {
    top: ['mushroom', 'umbrella'],
    bottom: ['rubberDuck', 'rainCloud'],
  },
  autumn: {
    top: ['pumpkin', 'autumnLeaf'],
    bottom: ['teaMug', 'acorn'],
  },
  birthday: {
    top: ['balloons', 'cake'],
    bottom: ['partyHat', 'starSpark'],
  },
};

interface AmbientLedgeProps {
  scene: ResolvedSkyScene;
  position: 'top' | 'bottom';
  calm: boolean;
}

export function AmbientLedge({ scene, position, calm }: AmbientLedgeProps) {
  const items = SCENE_COMPANIONS[scene][position];

  return (
    <div
      className={`ambient-ledge ambient-ledge-${position}`}
      aria-label={position === 'top' ? 'Obere Szenen-Begleiter' : 'Untere Szenen-Begleiter'}
    >
      {items.map((id) => (
        <AmbientCompanion key={`${scene}-${id}`} id={id} calm={calm} />
      ))}
    </div>
  );
}
