import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Handle,
  NodeResizer,
  Position,
  useOnViewportChange,
  type NodeProps,
} from '@xyflow/react';
import {
  Folder,
  GripHorizontal,
  Palette,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useCanvasActions } from '../context/CanvasActionsContext';
import { sanitizeTeamPath } from '../schema/opencodeAdapter';
import {
  TEAM_ZONE_COLOR_IDS,
  TEAM_ZONE_PATTERN_OPTIONS,
  getTeamZoneColorTokens,
  getTeamZonePatternStyle,
  normalizeTeamZonePatternId,
} from '../theme/palettes';
import type { OpenCodeTeamZoneFlowNode } from '../types/schema';

export function TeamZoneNode({
  id,
  data,
  selected,
  positionAbsoluteX,
  positionAbsoluteY,
}: NodeProps<OpenCodeTeamZoneFlowNode>) {
  const {
    activeTheme,
    memberCountByZoneId,
    updateTeamZoneData,
    commitTeamZoneSlug,
    resizeTeamZone,
    deleteTeamZone,
  } = useCanvasActions();

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [popoverPosition, setPopoverPosition] = useState<{
    left: number;
    top?: number;
    bottom?: number;
  } | null>(null);

  const paletteButtonRef = useRef<HTMLButtonElement | null>(null);
  const palettePopoverRef = useRef<HTMLDivElement | null>(null);

  const updatePopoverPosition = useCallback(() => {
    const trigger = paletteButtonRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    if (
      rect.width === 0 ||
      rect.bottom < 0 ||
      rect.top > window.innerHeight ||
      rect.right < 0 ||
      rect.left > window.innerWidth
    ) {
      setPaletteOpen(false);
      return;
    }

    const popoverWidth = 224;
    const estimatedHeight = 224;
    const margin = 12;
    const gap = 6;
    const clampedLeft = Math.max(
      margin,
      Math.min(rect.right - popoverWidth, window.innerWidth - popoverWidth - margin)
    );
    const openAbove = rect.top >= estimatedHeight + 68;

    setPopoverPosition(
      openAbove
        ? {
            left: clampedLeft,
            bottom: window.innerHeight - rect.top + gap,
          }
        : {
            left: clampedLeft,
            top: Math.min(rect.bottom + gap, window.innerHeight - estimatedHeight - margin),
          }
    );
  }, []);

  useLayoutEffect(() => {
    if (!paletteOpen) {
      setPopoverPosition(null);
      return;
    }
    updatePopoverPosition();
  }, [paletteOpen, selected, positionAbsoluteX, positionAbsoluteY, updatePopoverPosition]);

  useOnViewportChange({
    onChange: useCallback(() => {
      if (paletteOpen) {
        updatePopoverPosition();
      }
    }, [paletteOpen, updatePopoverPosition]),
  });

  useEffect(() => {
    if (!paletteOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (
        target &&
        (paletteButtonRef.current?.contains(target) ||
          palettePopoverRef.current?.contains(target))
      ) {
        return;
      }
      setPaletteOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPaletteOpen(false);
      }
    };

    window.addEventListener('pointerdown', handlePointerDown, true);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updatePopoverPosition);

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown, true);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updatePopoverPosition);
    };
  }, [paletteOpen, updatePopoverPosition]);

  const tokens = getTeamZoneColorTokens(data.colorId, activeTheme);
  const patternId = normalizeTeamZonePatternId(data.patternId);
  const patternStyle = getTeamZonePatternStyle(tokens, patternId);
  const memberCount = memberCountByZoneId[id] ?? 0;
  const cleanSlug = sanitizeTeamPath(data.teamSlug) || 'team';

  const selectedZoneShadow =
    activeTheme === 'light'
      ? `8px 8px 0px rgba(15, 23, 42, 0.34), 0 22px 44px -8px rgba(15, 23, 42, 0.38), 0 0 18px ${tokens.badgeBg}`
      : `8px 8px 0px rgba(0, 0, 0, 0.72), 0 24px 48px -8px rgba(0, 0, 0, 0.88), 0 0 24px ${tokens.badgeBg}`;

  const cornerOffsetClass = selected ? '3px' : '1px';

  return (
    <section
      aria-label={`Obszar zespołu ${cleanSlug}`}
      className="pointer-events-none relative flex h-full w-full flex-col rounded-[2px] transition-[transform,box-shadow,border-color] duration-150"
      style={{
        backgroundColor: tokens.surfaceBg,
        ...patternStyle,
        borderStyle: 'solid',
        borderWidth: selected ? '3px' : '1px',
        borderColor: selected ? tokens.accent : tokens.borderColor,
        transform: selected ? 'translate(-4px, -4px)' : 'translate(0, 0)',
        boxShadow: selected ? selectedZoneShadow : undefined,
      }}
    >
      <NodeResizer
        nodeId={id}
        minWidth={444}
        minHeight={420}
        isVisible
        lineClassName="team-zone-resizer-line"
        handleClassName="team-zone-resizer-handle"
        lineStyle={{
          ['--zone-resizer-accent' as string]: tokens.accent,
          borderColor: 'transparent',
          pointerEvents: 'auto',
        }}
        handleStyle={{
          ['--zone-resizer-accent' as string]: tokens.accent,
          width: 10,
          height: 10,
          borderRadius: 2,
          border: `1px solid var(--surface-primary)`,
          backgroundColor: tokens.accent,
          opacity: selected ? 1 : 0,
          pointerEvents: 'auto',
        }}
        onResizeEnd={(_event, params) => {
          resizeTeamZone(id, {
            x: Math.round(params.x),
            y: Math.round(params.y),
            width: Math.round(params.width),
            height: Math.round(params.height),
          });
        }}
      />

      {/* Narożne znaczniki HUD obszaru zespołu */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute h-3.5 w-3.5 border-l-2 border-t-2"
        style={{
          borderColor: tokens.accent,
          left: `-${cornerOffsetClass}`,
          top: `-${cornerOffsetClass}`,
        }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute h-3.5 w-3.5 border-r-2 border-t-2"
        style={{
          borderColor: tokens.accent,
          right: `-${cornerOffsetClass}`,
          top: `-${cornerOffsetClass}`,
        }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute h-3.5 w-3.5 border-b-2 border-l-2"
        style={{
          borderColor: tokens.accent,
          left: `-${cornerOffsetClass}`,
          bottom: `-${cornerOffsetClass}`,
        }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute h-3.5 w-3.5 border-b-2 border-r-2"
        style={{
          borderColor: tokens.accent,
          right: `-${cornerOffsetClass}`,
          bottom: `-${cornerOffsetClass}`,
        }}
      />

      {/* 4 porty wejściowe delegacji grupowej na krawędziach obszaru */}
      <Handle
        id="team-top"
        type="target"
        position={Position.Top}
        title="Podłącz nadzorcę do całego zespołu (delegacja grupowa)"
        className="pointer-events-auto !z-40 !h-3.5 !w-7 !-top-2 !rounded-[2px] !border !cursor-crosshair !transition-transform hover:!scale-110"
        style={{
          backgroundColor: 'var(--surface-primary)',
          borderColor: tokens.accent,
        }}
      />
      <Handle
        id="team-left"
        type="target"
        position={Position.Left}
        title="Podłącz nadzorcę do całego zespołu (delegacja grupowa)"
        className="pointer-events-auto !z-40 !h-7 !w-3.5 !-left-2 !rounded-[2px] !border !cursor-crosshair !transition-transform hover:!scale-110"
        style={{
          backgroundColor: 'var(--surface-primary)',
          borderColor: tokens.accent,
        }}
      />
      <Handle
        id="team-right"
        type="target"
        position={Position.Right}
        title="Podłącz nadzorcę do całego zespołu (delegacja grupowa)"
        className="pointer-events-auto !z-40 !h-7 !w-3.5 !-right-2 !rounded-[2px] !border !cursor-crosshair !transition-transform hover:!scale-110"
        style={{
          backgroundColor: 'var(--surface-primary)',
          borderColor: tokens.accent,
        }}
      />
      <Handle
        id="team-bottom"
        type="target"
        position={Position.Bottom}
        title="Podłącz nadzorcę do całego zespołu (delegacja grupowa)"
        className="pointer-events-auto !z-40 !h-3.5 !w-7 !-bottom-2 !rounded-[2px] !border !cursor-crosshair !transition-transform hover:!scale-110"
        style={{
          backgroundColor: 'var(--surface-primary)',
          borderColor: tokens.accent,
        }}
      />

      {/* Nagłówek obszaru — jedyny uchwyt przesuwania całej grupy wraz z kartami */}
      <header
        className="team-zone-drag-handle pointer-events-auto relative z-10 flex flex-col gap-1.5 border-b px-3.5 py-2.5 transition-colors duration-150 cursor-move"
        style={{
          backgroundColor: selected ? tokens.headerBg : 'transparent',
          borderColor: selected ? tokens.borderColor : 'transparent',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <GripHorizontal
              className="h-4 w-4 shrink-0"
              style={{ color: tokens.accent }}
            />
            <Folder
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: tokens.accent }}
            />
            <input
              type="text"
              value={data.teamSlug}
              onChange={(e) => {
                const raw = e.target.value
                  .toLowerCase()
                  .replace(/\\/g, '/')
                  .replace(/\s+/g, '-')
                  .replace(/[^a-z0-9_/-]/g, '');
                updateTeamZoneData(id, (prev) => ({
                  ...prev,
                  teamSlug: raw,
                }));
              }}
              onBlur={() => commitTeamZoneSlug(id, data.teamSlug)}
              placeholder="nazwa-zespolu"
              aria-label="Nazwa folderu zespołu"
              className="nodrag nopan min-w-[110px] max-w-[200px] rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-0.5 font-mono text-xs font-bold tracking-wide text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none cursor-text"
            />
            <span className="hidden sm:inline truncate font-mono text-[10px] text-[var(--text-muted)]">
              .opencode/agents/{cleanSlug}/
            </span>
          </div>

          <div className="nodrag nopan flex shrink-0 items-center gap-1.5">
            <span
              title={`Liczba kart przypisanych do zespołu „${cleanSlug}”`}
              className="inline-flex cursor-default items-center gap-1 rounded-[2px] border px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums"
              style={{
                backgroundColor: tokens.badgeBg,
                borderColor: tokens.borderColor,
                color: tokens.accent,
              }}
            >
              <Users className="h-3 w-3" />
              <span>{memberCount}</span>
            </span>

            <div className="relative">
              <button
                ref={paletteButtonRef}
                type="button"
                onClick={() => setPaletteOpen((prev) => !prev)}
                title={`Kolor i wzór obszaru zespołu (${tokens.label})`}
                aria-label="Zmień kolor i wzór obszaru zespołu"
                className="flex h-6 w-6 items-center justify-center rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] transition-colors hover:border-[var(--border-strong)] cursor-pointer"
              >
                <span
                  className="h-3 w-3 rounded-[1px] border border-black/25"
                  style={{ backgroundColor: tokens.accent }}
                />
              </button>

              {paletteOpen &&
                popoverPosition &&
                typeof document !== 'undefined' &&
                createPortal(
                  <div
                    ref={palettePopoverRef}
                    onMouseLeave={() => setPaletteOpen(false)}
                    onPointerDown={(e) => e.stopPropagation()}
                    style={{
                      position: 'fixed',
                      left: popoverPosition.left,
                      top: popoverPosition.top,
                      bottom: popoverPosition.bottom,
                      zIndex: 45,
                    }}
                    className="nodrag nopan w-56 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-2 shadow-2xl"
                  >
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                      <Palette className="h-3 w-3" />
                      <span>Paleta i wzór tła</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setPaletteOpen(false)}
                      aria-label="Zamknij paletę kolorów"
                      className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1">
                    {TEAM_ZONE_COLOR_IDS.map((colorId) => {
                      const opt = getTeamZoneColorTokens(colorId, activeTheme);
                      const isCurrent = tokens.id === colorId;
                      return (
                        <button
                          key={colorId}
                          type="button"
                          onClick={() => {
                            updateTeamZoneData(id, (prev) => ({
                              ...prev,
                              colorId,
                            }));
                          }}
                          className={`flex items-center gap-1.5 rounded-[2px] border px-1.5 py-1 text-left font-mono text-[10px] transition-colors cursor-pointer ${
                            isCurrent
                              ? 'border-[var(--text-primary)] bg-[var(--surface-hover)] font-semibold text-[var(--text-primary)]'
                              : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]'
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-[1px]"
                            style={{ backgroundColor: opt.accent }}
                          />
                          <span className="truncate">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-2 border-t border-[var(--border-subtle)] pt-2">
                    <div className="mb-1 font-mono text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                      Wzór rastra
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {TEAM_ZONE_PATTERN_OPTIONS.map((opt) => {
                        const isCurrent = patternId === opt.id;
                        const miniSwatchStyle =
                          opt.id === 'stripes'
                            ? {
                                backgroundImage: `repeating-linear-gradient(-45deg, ${tokens.accent} 0px, ${tokens.accent} 1.5px, transparent 1.5px, transparent 5px)`,
                              }
                            : opt.id === 'grid'
                              ? {
                                  backgroundImage: `linear-gradient(to right, ${tokens.accent} 1px, transparent 1px), linear-gradient(to bottom, ${tokens.accent} 1px, transparent 1px)`,
                                  backgroundSize: '5px 5px',
                                }
                              : {
                                  backgroundImage: `radial-gradient(circle, ${tokens.accent} 1px, transparent 1.2px)`,
                                  backgroundSize: '4.5px 4.5px',
                                };
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              updateTeamZoneData(id, (prev) => ({
                                ...prev,
                                patternId: opt.id,
                              }));
                            }}
                            className={`flex items-center gap-1.5 rounded-[2px] border px-1.5 py-1 text-left font-mono text-[10px] transition-colors cursor-pointer ${
                              isCurrent
                                ? 'border-[var(--text-primary)] bg-[var(--surface-hover)] font-semibold text-[var(--text-primary)]'
                                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]'
                            }`}
                          >
                            <span
                              className="h-3 w-3 shrink-0 rounded-[1px] border border-[var(--border-subtle)] bg-[var(--surface-inset)]"
                              style={miniSwatchStyle}
                            />
                            <span className="truncate">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>,
                  document.body
                )}
            </div>

            <button
              type="button"
              onClick={() => deleteTeamZone(id)}
              title="Usuń obszar zespołu (karty agentów pozostaną na płótnie w katalogu głównym)"
              aria-label="Usuń obszar zespołu"
              className="flex h-6 w-6 items-center justify-center rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-muted)] transition-colors hover:border-[var(--status-deny)] hover:text-[var(--status-deny)] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Krótki opis roli zespołu bezpośrednio w nagłówku obszaru */}
        <input
          type="text"
          value={data.description}
          onChange={(e) =>
            updateTeamZoneData(id, (prev) => ({
              ...prev,
              description: e.target.value,
            }))
          }
          placeholder="Dodaj krótki opis obszaru zespołu (opcjonalnie)..."
          aria-label="Opis obszaru zespołu"
          className="nodrag nopan w-full rounded-[2px] border border-transparent bg-[var(--surface-inset)]/70 px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)] focus:bg-[var(--surface-inset)] focus:text-[var(--text-primary)] focus:outline-none cursor-text"
        />
      </header>

      {/* Wnętrze pokoju pozostaje przezroczyste dla zdarzeń myszy, aby przeciąganie kart oraz przesuwanie płótna działało płynnie */}
      <div className="flex-1" />
    </section>
  );
}
