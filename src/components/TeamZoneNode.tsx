import { useState } from 'react';
import {
  Handle,
  NodeResizer,
  Position,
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
  getTeamZoneColorTokens,
} from '../theme/palettes';
import type { OpenCodeTeamZoneFlowNode } from '../types/schema';

export function TeamZoneNode({
  id,
  data,
  selected,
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

  const tokens = getTeamZoneColorTokens(data.colorId, activeTheme);
  const memberCount = memberCountByZoneId[id] ?? 0;
  const cleanSlug = sanitizeTeamPath(data.teamSlug) || 'team';

  return (
    <section
      aria-label={`Obszar zespołu ${cleanSlug}`}
      className="pointer-events-none relative flex h-full w-full flex-col rounded-[2px] border transition-colors"
      style={{
        backgroundColor: tokens.surfaceBg,
        borderColor: selected ? tokens.accent : tokens.borderColor,
        boxShadow: selected ? `0 0 0 1px ${tokens.accent}` : undefined,
      }}
    >
      <NodeResizer
        minWidth={444}
        minHeight={420}
        isVisible={Boolean(selected)}
        color={tokens.accent}
        lineStyle={{
          borderColor: tokens.accent,
          borderWidth: 1,
          pointerEvents: 'auto',
        }}
        handleStyle={{
          width: 10,
          height: 10,
          borderRadius: 2,
          border: `1px solid var(--surface-primary)`,
          backgroundColor: tokens.accent,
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
        className="pointer-events-none absolute -left-[1px] -top-[1px] h-3 w-3 border-l-2 border-t-2"
        style={{ borderColor: tokens.accent }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-[1px] -top-[1px] h-3 w-3 border-r-2 border-t-2"
        style={{ borderColor: tokens.accent }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[1px] -left-[1px] h-3 w-3 border-b-2 border-l-2"
        style={{ borderColor: tokens.accent }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[1px] -right-[1px] h-3 w-3 border-b-2 border-r-2"
        style={{ borderColor: tokens.accent }}
      />

      {/* 4 porty wejściowe delegacji grupowej na krawędziach obszaru */}
      <Handle
        id="team-top"
        type="target"
        position={Position.Top}
        title="Podłącz nadzorcę do całego zespołu (delegacja grupowa)"
        className="pointer-events-auto !h-3.5 !w-7 !-top-2 !rounded-[2px] !border !transition-transform hover:!scale-110"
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
        className="pointer-events-auto !h-7 !w-3.5 !-left-2 !rounded-[2px] !border !transition-transform hover:!scale-110"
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
        className="pointer-events-auto !h-7 !w-3.5 !-right-2 !rounded-[2px] !border !transition-transform hover:!scale-110"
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
        className="pointer-events-auto !h-3.5 !w-7 !-bottom-2 !rounded-[2px] !border !transition-transform hover:!scale-110"
        style={{
          backgroundColor: 'var(--surface-primary)',
          borderColor: tokens.accent,
        }}
      />

      {/* Nagłówek obszaru — jedyny uchwyt przesuwania całej grupy wraz z kartami */}
      <header
        className="team-zone-drag-handle pointer-events-auto relative flex flex-col gap-1.5 border-b px-3.5 py-2.5 cursor-move"
        style={{
          backgroundColor: tokens.headerBg,
          borderColor: tokens.borderColor,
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
              className="inline-flex items-center gap-1 rounded-[2px] border px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums"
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
                type="button"
                onClick={() => setPaletteOpen((prev) => !prev)}
                title={`Kolor obszaru zespołu (${tokens.label})`}
                aria-label="Zmień kolor obszaru zespołu"
                className="flex h-6 w-6 items-center justify-center rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] transition-colors hover:border-[var(--border-strong)] cursor-pointer"
              >
                <span
                  className="h-3 w-3 rounded-[1px] border border-black/25"
                  style={{ backgroundColor: tokens.accent }}
                />
              </button>

              {paletteOpen && (
                <div
                  onMouseLeave={() => setPaletteOpen(false)}
                  className="nodrag nopan absolute right-0 top-full z-50 mt-1.5 w-48 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-2 shadow-2xl"
                >
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                      <Palette className="h-3 w-3" />
                      <span>Paleta motywu</span>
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
                            setPaletteOpen(false);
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
                </div>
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
