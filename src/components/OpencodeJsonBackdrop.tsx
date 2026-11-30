import { ViewportPortal, useViewport } from '@xyflow/react';
import { BookOpen, ExternalLink, FileJson, Plus } from 'lucide-react';
import { useCanvasActions } from '../context/CanvasActionsContext';

interface OpencodeJsonBackdropProps {
  configCount: number;
  enabledConfigCount: number;
}

export function OpencodeJsonBackdrop({
  configCount,
  enabledConfigCount,
}: OpencodeJsonBackdropProps) {
  const { createConfigCard } = useCanvasActions();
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
        <div className="absolute left-5 top-4 flex flex-wrap items-center gap-2.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)]/92 px-3 py-1.5 backdrop-blur-sm">
          <div className="flex items-center gap-2 text-xs font-mono">
            <FileJson
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: 'var(--accent-config)' }}
            />
            <span
              className="font-bold tracking-wider uppercase"
              style={{
                fontFamily: 'var(--font-display)',
                color: 'var(--accent-config)',
              }}
            >
              opencode.json
            </span>
            <span className="text-[var(--text-muted)]">·</span>
            <span className="text-[11px] text-[var(--text-secondary)]">
              OpenCode v2
            </span>
            {configCount > 0 && (
              <>
                <span className="text-[var(--text-muted)]">·</span>
                <span className="tabular-nums text-[11px] text-[var(--text-muted)]">
                  {enabledConfigCount}/{configCount} aktywne
                </span>
              </>
            )}
          </div>

          {configCount > 0 && (
            <button
              type="button"
              onClick={createConfigCard}
              className="pointer-events-auto inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-inset)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-config)] hover:text-[var(--accent-config)] cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              <span>Nowa karta opencode.json</span>
            </button>
          )}

          <span aria-hidden="true" className="text-[var(--border-strong)]">
            |
          </span>

          <div className="pointer-events-auto flex items-center gap-2 font-mono text-[11px]">
            <a
              href="https://opencode.ai/docs/config/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-config)] hover:underline whitespace-nowrap"
              title="Oficjalna dokumentacja konfiguracji OpenCode"
            >
              <BookOpen className="h-3 w-3 shrink-0" />
              <span>Dokumentacja OpenCode</span>
              <ExternalLink className="h-2.5 w-2.5 shrink-0" />
            </a>
            <span aria-hidden="true" className="text-[var(--text-muted)]">
              ·
            </span>
            <a
              href="https://opencode.ai/docs/references/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] hover:underline whitespace-nowrap"
              title="Referencje i opcje szczegółowe OpenCode"
            >
              <span>Referencje</span>
              <ExternalLink className="h-2.5 w-2.5 shrink-0" />
            </a>
            <span aria-hidden="true" className="text-[var(--text-muted)]">
              ·
            </span>
            <a
              href="https://opencode.ai/config.json"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] hover:underline whitespace-nowrap"
              title="Oficjalny schemat JSON Schema"
            >
              <span>config.json</span>
              <ExternalLink className="h-2.5 w-2.5 shrink-0" />
            </a>
          </div>
        </div>

        <div
          className="absolute right-4 top-3 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)]/90 px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums"
          title="Aktualne powiększenie płótna"
        >
          Zoom: {Math.round(zoom * 100)}%
        </div>

        {/* Centralny komunikat widoczny dopóki użytkownik sam nie utworzy karty konfiguracji */}
        {configCount === 0 && (
          <div className="flex h-full w-full items-center justify-center p-6">
            <div
              className="pointer-events-auto max-w-md rounded-[2px] border bg-[var(--surface-primary)]/95 p-6 text-center shadow-2xl backdrop-blur-sm"
              style={{
                borderColor: 'var(--accent-config)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-inset)]">
                <FileJson
                  className="h-5 w-5"
                  style={{ color: 'var(--accent-config)' }}
                />
              </div>

              <h2
                className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Przestrzeń pliku opencode.json (v2)
              </h2>

              <p className="mt-2 font-mono text-xs leading-relaxed text-[var(--text-secondary)]">
                Konfiguruj serwery MCP, dostawców modeli, polityki blokad LLM, referencje wiedzy, kompakcję, formatery oraz globalne uprawnienia. Szczegóły każdej opcji znajdziesz w oficjalnej dokumentacji OpenCode.
              </p>

              <div className="mt-3 flex items-center justify-center gap-3 font-mono text-[11px]">
                <a
                  href="https://opencode.ai/docs/config/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--accent-config)] hover:underline"
                >
                  <BookOpen className="h-3 w-3" />
                  <span>Dokumentacja OpenCode</span>
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
                <span aria-hidden="true" className="text-[var(--text-muted)]">
                  ·
                </span>
                <a
                  href="https://opencode.ai/config.json"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline"
                >
                  <span>Schemat config.json</span>
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              </div>

              <button
                type="button"
                onClick={createConfigCard}
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-[2px] px-4 py-2 font-mono text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-config)',
                  color: 'var(--accent-primary-fg)',
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Utwórz kartę konfiguracji opencode.json</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
