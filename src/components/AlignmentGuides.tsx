import { ViewportPortal } from '@xyflow/react';
import type { AlignmentGuide } from '../utils/snapAlignment';

interface AlignmentGuidesProps {
  guides: AlignmentGuide[];
}

export function AlignmentGuides({ guides }: AlignmentGuidesProps) {
  if (guides.length === 0) return null;

  return (
    <ViewportPortal>
      <div
        aria-hidden="true"
        className="pointer-events-none select-none"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          zIndex: 20,
        }}
      >
        {guides.map((guide, index) => {
          const lineColor =
            guide.kind === 'gap' ? 'var(--accent-skill)' : 'var(--accent-primary)';
          if (guide.orientation === 'vertical') {
            return (
              <div
                key={`v_${index}_${guide.position}`}
                style={{
                  position: 'absolute',
                  left: `${guide.position}px`,
                  top: `${guide.start}px`,
                  width: '1px',
                  height: `${Math.max(40, guide.end - guide.start)}px`,
                  borderLeft: `1.5px dashed ${lineColor}`,
                  opacity: 0.78,
                }}
              />
            );
          }
          return (
            <div
              key={`h_${index}_${guide.position}`}
              style={{
                position: 'absolute',
                left: `${guide.start}px`,
                top: `${guide.position}px`,
                width: `${Math.max(40, guide.end - guide.start)}px`,
                height: '1px',
                borderTop: `1.5px dashed ${lineColor}`,
                opacity: 0.78,
              }}
            />
          );
        })}
      </div>
    </ViewportPortal>
  );
}
