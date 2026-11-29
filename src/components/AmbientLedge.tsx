import type { ResolvedSkyScene } from '../core/skyScene';
import { AmbientCompanion } from './AmbientCompanion';
import type { CompanionId } from './AmbientCompanion';

interface SceneCompanions {
  top: readonly CompanionId[];
  bottom: readonly CompanionId[];
}

/**
 * Rahmen-Begleiter oben & unten an der App-Fläche.
 * Die übrigen Begleiter der Szene sitzen direkt in der Übersicht und den einzelnen Modulen.
 */
const SCENE_COMPANIONS: Record<ResolvedSkyScene, SceneCompanions> = {
  christmas: {
    top: ['xmasTree', 'giftBox', 'snowman'],
    bottom: ['xmasCandle', 'xmasStocking'],
  },
  sunny: {
    top: ['happySun', 'paperPlane'],
    bottom: ['flowerPot', 'kite'],
  },
  rain: {
    top: ['umbrella', 'rainCloud'],
    bottom: ['mushroom', 'rubberDuck'],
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
