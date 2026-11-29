import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { Responsibility } from '../../core/types';
import { computeBubbleLayout } from './bubbleLayout';
import type { PersonGroupSummary } from './bubbleLayout';

interface MentalLoadBubblesProps {
  responsibilities: readonly Responsibility[];
  groups: readonly PersonGroupSummary[];
  merged: boolean;
  selectedId: string | null;
  onSelectTask: (id: string) => void;
  onToggleMerge: () => void;
}

type BubbleStyle = CSSProperties & { '--bubble-d': string };

export function MentalLoadBubbles({
  responsibilities,
  groups,
  merged,
  selectedId,
  onSelectTask,
  onToggleMerge,
}: MentalLoadBubblesProps) {
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 560, height: 320 });

  useEffect(() => {
    const el = arenaRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ width: rect.width, height: rect.height });
      }
    };

    updateSize();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateSize);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const { groupBubbles, taskBubbles } = useMemo(
    () => computeBubbleLayout(responsibilities, groups, size.width, size.height),
    [responsibilities, groups, size.width, size.height],
  );

  const groupCenterById = useMemo(
    () => new Map(groupBubbles.map((gb) => [gb.group.id, gb])),
    [groupBubbles],
  );

  return (
    <div ref={arenaRef} className="ml-arena" role="region" aria-label="Mental-Load-Blasen" lang="de">
      {/* Einzelne Aufgaben-Blasen */}
      {taskBubbles.map((tb) => {
        const target = groupCenterById.get(tb.groupId);
        const cx = merged && target ? target.x : tb.x;
        const cy = merged && target ? target.y : tb.y;
        const diameter = tb.radius * 2;
        const isSelected = !merged && selectedId === tb.item.id;
        const bubbleStyle: BubbleStyle = {
          width: diameter,
          height: diameter,
          left: cx - tb.radius,
          top: cy - tb.radius,
          '--bubble-d': `${diameter}px`,
        };

        return (
          <button
            key={tb.item.id}
            type="button"
            className={`ml-bubble ml-bubble-task tone-${tb.tone} ${isSelected ? 'is-selected' : ''} ${merged ? 'is-collapsed' : ''}`}
            style={bubbleStyle}
            onClick={() => onSelectTask(tb.item.id)}
            tabIndex={merged ? -1 : 0}
            aria-hidden={merged}
            aria-pressed={isSelected}
            title={`${tb.item.title} · Mental Load ${tb.item.mentalLoad}/5`}
          >
            <span className="ml-bubble-label">{tb.item.title}</span>
            <span className="ml-bubble-score mono">ML {tb.item.mentalLoad}</span>
          </button>
        );
      })}

      {/* Große zusammengefasste Personen-Blasen */}
      {groupBubbles.map((gb) => {
        const diameter = gb.radius * 2;
        const bubbleStyle: BubbleStyle = {
          width: diameter,
          height: diameter,
          left: gb.x - gb.radius,
          top: gb.y - gb.radius,
          '--bubble-d': `${diameter}px`,
        };

        return (
          <button
            key={gb.group.id}
            type="button"
            className={`ml-bubble ml-bubble-group tone-${gb.group.tone} ${merged ? 'is-visible' : ''}`}
            style={bubbleStyle}
            onClick={onToggleMerge}
            tabIndex={merged ? 0 : -1}
            aria-hidden={!merged}
            title={`${gb.group.name}: ${gb.group.totalScore} Punkte (${gb.group.percent} %) – klicken zum Auffächern`}
          >
            <span className="ml-group-name">{gb.group.name}</span>
            <span className="ml-group-stat mono">
              {gb.radius >= 48
                ? `${gb.group.totalScore} Pkt · ${gb.group.percent} %`
                : `${gb.group.percent} %`}
            </span>
            {gb.radius >= 50 && (
              <span className="ml-group-count">
                {gb.group.count} {gb.group.count === 1 ? 'Bereich' : 'Bereiche'}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
