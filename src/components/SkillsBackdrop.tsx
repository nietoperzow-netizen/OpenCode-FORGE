import { ViewportPortal, useViewport } from '@xyflow/react';
import { Plus } from 'lucide-react';
import { useCanvasActions } from '../context/CanvasActionsContext';

interface SkillsBackdropProps {
  skillCount: number;
}

export function SkillsBackdrop({ skillCount }: SkillsBackdropProps) {
  const { addSkillCard } = useCanvasActions();
  const { zoom } = useViewport();

  return (
    <>
      <ViewportPortal>
        <div
          aria-hidden="true"
          className="pointer-events-none select-none"
          style={{
            position: 'absolute',
            left: -50000,
            top: -50000,
            width: 100000,
            height: 100000,
            zIndex: 0,
            backgroundColor: 'var(--zone-agent-bg)',
          }}
        />
      </ViewportPortal>

      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden select-none">
        <div className="absolute left-5 top-4 flex items-center gap-3 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)]/92 px-3 py-1.5 backdrop-blur-sm">
          <div className="flex items-center gap-2 text-xs font-mono">
            <span
              className="font-bold tracking-wider uppercase"
              style={{
                fontFamily: 'var(--font-display)',
                color: 'var(--accent-skill)',
              }}
            >
              Skille
            </span>
            <span className="text-[var(--text-muted)]">·</span>
            <span className="text-[11px] text-[var(--text-secondary)]">
              skills/&lt;nazwa&gt;/SKILL.md
            </span>
            <span className="text-[11px] text-[var(--text-muted)]">·</span>
            <span className="tabular-nums text-[11px] text-[var(--text-muted)]">
              {skillCount}
            </span>
          </div>

          <button
            type="button"
            onClick={addSkillCard}
            className="pointer-events-auto inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-inset)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-skill)] hover:text-[var(--accent-skill)] cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            <span>Dodaj skill</span>
          </button>
        </div>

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
