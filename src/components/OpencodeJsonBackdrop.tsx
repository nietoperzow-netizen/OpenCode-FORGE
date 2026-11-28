import { ViewportPortal, useViewport } from '@xyflow/react';
import { FileJson } from 'lucide-react';

export function OpencodeJsonBackdrop() {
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
        <div className="absolute left-5 top-4 flex items-center gap-2.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)]/92 px-3 py-1.5 backdrop-blur-sm">
          <FileJson
            className="h-3.5 w-3.5 shrink-0"
            style={{ color: 'var(--accent-config)' }}
          />
          <div className="flex items-center gap-2 text-xs font-mono">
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
              globalna konfiguracja środowiska
            </span>
          </div>
        </div>

        <div
          className="absolute right-4 top-3 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)]/90 px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums"
          title="Aktualne powiększenie płótna"
        >
          Zoom: {Math.round(zoom * 100)}%
        </div>

        {/* Centralny komunikat rezerwacji przestrzeni pod kolejny etap prac */}
        <div className="flex h-full w-full items-center justify-center p-6">
          <div
            className="max-w-md rounded-[2px] border bg-[var(--surface-primary)]/95 p-6 text-center shadow-2xl backdrop-blur-sm"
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
              Przestrzeń pliku opencode.json
            </h2>

            <p className="mt-2 font-mono text-xs leading-relaxed text-[var(--text-secondary)]">
              To płótno zostało przygotowane pod wizualny konfigurator ustawień globalnych (dostawcy modeli, MCP, domyślne uprawnienia i motywy TUI).
            </p>

            <p className="mt-3 font-mono text-[11px] text-[var(--text-muted)]">
              Bieżącą zawartość <span className="text-[var(--text-primary)]">opencode.json</span> możesz podejrzeć i skopiować w panelu bocznym <span className="text-[var(--text-primary)]">Wynik .opencode</span>.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
