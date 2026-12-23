import type { ResolvedSkyScene } from '../core/skyScene';
import { AmbientCompanion } from './AmbientCompanion';
import type { CompanionId } from './CompanionArt';

/**
 * Figuren auf der Oberkante der App-Fläche. Die übrigen der Szene stehen neben den
 * Seitentiteln (`SceneCompanionSlot`) und in der Landschaft (`SceneLandscape`).
 */
const LEDGE: Record<ResolvedSkyScene, readonly CompanionId[]> = {
  christmas: ['xmasTree', 'giftBox', 'snowman'],
  sunny: ['happySun', 'paperPlane'],
  rain: ['umbrella', 'rainCloud'],
  autumn: ['pumpkin', 'autumnLeaf'],
  birthday: ['balloons', 'cake'],
};

export function AmbientLedge({ scene, calm }: { scene: ResolvedSkyScene; calm: boolean }) {
  return (
    <div className="ambient-ledge ambient-ledge-top" role="group" aria-label="Begleiter">
      {LEDGE[scene].map((id) => (
        <AmbientCompanion key={`${scene}-${id}`} id={id} calm={calm} />
      ))}
    </div>
  );
}
