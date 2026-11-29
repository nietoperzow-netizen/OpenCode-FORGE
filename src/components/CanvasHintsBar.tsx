import { useState, type ComponentType } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Hand,
  MousePointerClick,
  Move,
  SquareDashedMousePointer,
  ZoomIn,
} from 'lucide-react';
import type { WorkspaceMode } from '../types/schema';

interface CanvasHintsBarProps {
  workspaceMode: WorkspaceMode;
}

interface HintItem {
  id: string;
  icon: ComponentType<{ className?: string; style?: React.CSSProperties }>;
  action: string;
  gesture: string;
  title: string;
}

const CANVAS_HINTS: HintItem[] = [
  {
    id: 'drag-card',
    icon: Move,
    action: 'Przeciągnij kartę',
    gesture: 'Klik + przeciągnięcie',
    title:
      'Najedź na kartę i przeciągnij ją myszką (po zaznaczeniu kilku kart przeniesiesz całą grupę naraz)',
  },
  {
    id: 'multi-select',
    icon: SquareDashedMousePointer,
    action: 'Zaznacz kilka',
    gesture: 'Ctrl + Klik · Shift + ramka',
    title:
      'Klikaj karty z wciśniętym Ctrl (Cmd na macOS) albo zaznacz obszar trzymając Shift + przeciągnięcie po tle, a potem przenieś je razem',
  },
  {
    id: 'pan-canvas',
    icon: Hand,
    action: 'Przesuń tło',
    gesture: 'Przeciągnij tło',
    title: 'Kliknij puste tło płótna i przeciągnij, aby przesuwać widok',
  },
  {
    id: 'zoom-canvas',
    icon: ZoomIn,
    action: 'Powiększ',
    gesture: 'Kółko myszy',
    title: 'Kręć kółkiem myszy, aby przybliżyć lub oddalić widok płótna',
  },
];

const AREA_ACCENT: Record<WorkspaceMode, string> = {
  agents: 'var(--accent-agent)',
  skills: 'var(--accent-skill)',
  config: 'var(--accent-config)',
};

export function CanvasHintsBar({ workspaceMode }: CanvasHintsBarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const areaAccent = AREA_ACCENT[workspaceMode];

  if (collapsed) {
    return (
      <div className="pointer-events-none absolute bottom-[15px] left-[59px] z-10 select-none">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          title="Pokaż wskazówki obsługi myszki i kart na płótnie"
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)]/90 px-2.5 py-1.5 font-mono text-[11px] text-[var(--text-secondary)] backdrop-blur-sm transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <MousePointerClick
            className="h-3.5 w-3.5 shrink-0"
            style={{ color: areaAccent }}
          />
          <span>Obsługa kart i płótna</span>
          <ChevronUp className="h-3 w-3 text-[var(--text-muted)]" />
        </button>
      </div>
    );
  }

  return (
    <div
      aria-label="Wskazówki obsługi kart i płótna"
      className="pointer-events-none absolute bottom-[15px] left-[59px] right-[228px] z-10 flex items-end select-none"
    >
      <div className="pointer-events-auto inline-flex max-w-full flex-wrap items-center gap-x-3.5 gap-y-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)]/90 px-3 py-1.5 backdrop-blur-sm">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] leading-tight">
          {CANVAS_HINTS.map((hint) => {
            const Icon = hint.icon;
            return (
              <span
                key={hint.id}
                title={hint.title}
                className="inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Icon
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: areaAccent }}
                />
                <span className="font-medium text-[var(--text-primary)]">
                  {hint.action}
                </span>
                <span className="text-[10px] text-[var(--text-muted)]">
                  ({hint.gesture})
                </span>
              </span>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setCollapsed(true)}
          title="Zwiń pasek wskazówek"
          aria-label="Zwiń pasek wskazówek obsługi płótna"
          className="ml-auto inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
