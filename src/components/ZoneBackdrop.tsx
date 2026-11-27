import { ViewportPortal, useViewport } from '@xyflow/react';
import { Plus } from 'lucide-react';
import { useCanvasActions } from '../context/CanvasActionsContext';
import { HORIZONTAL_SPLIT_Y } from '../schema/opencodeAdapter';

interface ZoneBackdropProps {
  agentCount: number;
  subagentCount: number;
}

export function ZoneBackdrop({ agentCount, subagentCount }: ZoneBackdropProps) {
  const { addCardToZone } = useCanvasActions();
  const { y: viewportY, zoom } = useViewport();

  // Ekranowa pozycja linii podziału Y = 0 podczas przesuwania i skalowania (zoom)
  const dividerScreenY = HORIZONTAL_SPLIT_Y * zoom + viewportY;
  const showTopLabel = dividerScreenY > 68;
  const topLabelY = Math.min(16, dividerScreenY - 56);
  const subagentLabelY = Math.max(16, dividerScreenY + 14);

  return (
    <>
      {/* Nieskończone półpłaszczyzny w układzie współrzędnych płótna */}
      <ViewportPortal>
        <div
          className="pointer-events-none select-none"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            zIndex: 0,
          }}
        >
          {/* Górna połowa całego płótna: AGENCI */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: -50000,
              top: -50000,
              width: 100000,
              height: 50000,
              backgroundColor: 'var(--zone-agent-bg)',
            }}
          />

          {/* Pozioma linia podziału całego płótna (Y = 0) */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: -50000,
              top: HORIZONTAL_SPLIT_Y,
              width: 100000,
              height: '2px',
              backgroundColor: 'var(--zone-divider)',
              boxShadow: 'var(--glow-agent)',
            }}
          />

          {/* Dolna połowa całego płótna: SUBAGENCI */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: -50000,
              top: HORIZONTAL_SPLIT_Y,
              width: 100000,
              height: 50000,
              backgroundColor: 'var(--zone-subagent-bg)',
            }}
          />
        </div>
      </ViewportPortal>

      {/* Czytelne etykiety HUD podążające za poziomym podziałem i zoomem */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden select-none">
        {showTopLabel && (
          <div
            className="absolute left-5 flex items-center gap-3 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)]/92 px-3 py-1.5 backdrop-blur-sm"
            style={{ top: `${Math.max(12, topLabelY)}px` }}
          >
            <div className="flex items-center gap-2 text-xs font-mono">
              <span
                className="font-bold tracking-wider uppercase"
                style={{
                  fontFamily: 'var(--font-display)',
                  color: 'var(--accent-agent)',
                }}
              >
                Agenci
              </span>
              <span className="text-[var(--text-muted)]">·</span>
              <span className="text-[11px] text-[var(--text-secondary)]">
                mode: primary / all
              </span>
              <span className="text-[var(--text-muted)]">·</span>
              <span className="tabular-nums text-[11px] text-[var(--text-muted)]">
                {agentCount}
              </span>
            </div>

            <button
              type="button"
              onClick={() => addCardToZone('agent')}
              className="pointer-events-auto inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-inset)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-agent)] hover:text-[var(--accent-agent)] cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              <span>Dodaj</span>
            </button>
          </div>
        )}

        <div
          className="absolute left-5 flex items-center gap-3 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)]/92 px-3 py-1.5 backdrop-blur-sm"
          style={{ top: `${subagentLabelY}px` }}
        >
          <div className="flex items-center gap-2 text-xs font-mono">
            <span
              className="font-bold tracking-wider uppercase"
              style={{
                fontFamily: 'var(--font-display)',
                color: 'var(--accent-subagent)',
              }}
            >
              Subagenci
            </span>
            <span className="text-[var(--text-muted)]">·</span>
            <span className="text-[11px] text-[var(--text-secondary)]">
              mode: subagent
            </span>
            <span className="text-[var(--text-muted)]">·</span>
            <span className="tabular-nums text-[11px] text-[var(--text-muted)]">
              {subagentCount}
            </span>
          </div>

          <button
            type="button"
            onClick={() => addCardToZone('subagent')}
            className="pointer-events-auto inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-inset)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-subagent)] hover:text-[var(--accent-subagent)] cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            <span>Dodaj</span>
          </button>
        </div>

        {/* Aktualna skala zoomu w prawym górnym rogu płótna */}
        <div
          className="absolute right-4 top-3 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)]/90 px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums"
          title="Aktualne powiększenie płótna"
        >
          Zoom: {Math.round(zoom * 100)}%
        </div>
      </div>
    </>
  );
}
