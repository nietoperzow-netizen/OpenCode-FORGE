import { useEffect, useRef, useState } from 'react';
import { RotateCcw, User, X } from 'lucide-react';
import { getAvatarById } from '../data/avatarLibrary';
import { resolveAgentRef } from '../schema/opencodeAdapter';
import type { AgentZone, OpenCodeFlowNode } from '../types/schema';

interface PromptEditorModalProps {
  node: OpenCodeFlowNode | null;
  teamName: string;
  onChangePrompt: (nodeId: string, nextPrompt: string) => void;
  onClose: () => void;
}

function parseValidHexColor(raw: string): string | null {
  const trimmed = raw.trim();
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed) ? trimmed : null;
}

export function PromptEditorModal({
  node,
  teamName,
  onChangePrompt,
  onClose,
}: PromptEditorModalProps) {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [initialPrompt, setInitialPrompt] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!node) return;
    setAvatarFailed(false);
    setInitialPrompt(node.data.prompt);

    const frame = requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      const len = el.value.length;
      el.setSelectionRange(len, len);
    });

    return () => cancelAnimationFrame(frame);
    // Inicjalizujemy migawkę wyłącznie przy otwarciu okna lub przełączeniu agenta
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node?.id]);

  useEffect(() => {
    if (!node) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key === 'Enter')) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [node, onClose]);

  if (!node) return null;

  const isSubagent = node.data.mode === 'subagent';
  const roleZone: AgentZone = isSubagent ? 'subagent' : 'agent';
  const customHex = parseValidHexColor(node.data.color);
  const zoneAccent = isSubagent ? 'var(--accent-subagent)' : 'var(--accent-agent)';
  const accentColor = customHex ?? zoneAccent;

  const fullRef = resolveAgentRef(node.data.agentKey, teamName);
  const fullPath = `.opencode/agents/${fullRef}.md`;
  const avatar = getAvatarById(node.data.avatarId, roleZone);

  const promptText = node.data.prompt;
  const charCount = promptText.length;
  const lineCount = charCount === 0 ? 0 : promptText.split(/\r?\n/).length;
  const isModified = promptText !== initialPrompt;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="prompt-dossier-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="flex h-[84vh] w-full max-w-[840px] flex-col overflow-hidden rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-primary)] text-[var(--text-primary)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Nagłówek na wzór kartoteki służbowej + pełnoszerokościowe podkreślenie pod avatarem */}
        <header className="border-b border-[var(--border-strong)] bg-[var(--surface-primary)] px-6 py-5">
          <div className="flex items-start gap-5">
            {/* Powiększony avatar 112x112 px */}
            <div
              className="h-[112px] w-[112px] shrink-0 overflow-hidden rounded-[2px] border bg-black"
              style={{ borderColor: accentColor }}
            >
              {!avatarFailed ? (
                <img
                  src={avatar.src}
                  alt={avatar.label}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="h-full w-full object-cover grayscale contrast-125"
                  style={{ imageRendering: 'pixelated' }}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[var(--surface-inset)] text-[var(--text-muted)]">
                  <User className="h-8 w-8" />
                </div>
              )}
            </div>

            {/* Prawa strona od avataru: nazwa, pełna ścieżka i reszta nagłówka kartoteki */}
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--text-secondary)]">
                  <span className="font-semibold uppercase" style={{ color: zoneAccent }}>
                    {isSubagent ? 'SUBAGENT' : 'AGENT'}
                  </span>
                  <span aria-hidden="true" className="text-[var(--text-muted)]">
                    ·
                  </span>
                  <span className="uppercase text-[var(--text-primary)]">
                    {node.data.mode}
                  </span>
                  <span aria-hidden="true" className="text-[var(--text-muted)]">
                    ·
                  </span>
                  <span className="truncate text-[var(--text-secondary)]">{fullPath}</span>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Zamknij edytor promptu"
                  title="Zamknij (Esc)"
                  className="rounded-[2px] border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-1.5 flex items-center gap-2.5">
                {customHex && (
                  <span
                    aria-hidden="true"
                    className="h-5 w-1.5 shrink-0 rounded-[1px]"
                    style={{ backgroundColor: customHex }}
                  />
                )}
                <h2
                  id="prompt-dossier-title"
                  className="truncate text-2xl font-bold tracking-wider text-[var(--text-primary)]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {node.data.agentKey.trim() || 'nowy-agent'}
                </h2>
              </div>

              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                {node.data.description.trim() ||
                  'Brak opisu roli (description) — uzupełnij na karcie agenta.'}
              </p>

              <div className="mt-2 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                Kartoteka agenta · Edycja promptu systemowego Markdown
              </div>
            </div>
          </div>
        </header>

        {/* Główny obszar szerokiego edytora monospace */}
        <div className="flex flex-1 flex-col overflow-hidden p-5">
          <textarea
            ref={textareaRef}
            value={promptText}
            onChange={(e) => onChangePrompt(node.id, e.target.value)}
            placeholder="Wpisz instrukcję systemową agenta w formacie Markdown (zapisywaną poniżej --- w pliku .md oraz jako prompt w opencode.json)..."
            aria-label="Szeroki edytor promptu systemowego Markdown"
            className="h-full w-full flex-1 resize-none rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-4 font-mono text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        {/* Stopka statystyk i akcji */}
        <footer className="flex items-center justify-between gap-4 border-t border-[var(--border-subtle)] px-6 py-3">
          <div className="flex items-center gap-3 font-mono text-xs text-[var(--text-secondary)] tabular-nums">
            <span>Znaki: {charCount}</span>
            <span aria-hidden="true" className="text-[var(--text-muted)]">
              ·
            </span>
            <span>Linie: {lineCount}</span>
          </div>

          <div className="flex items-center gap-2">
            {isModified && (
              <button
                type="button"
                onClick={() => onChangePrompt(node.id, initialPrompt)}
                title="Przywróć treść promptu sprzed otwarcia okna"
                className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-subtle)] px-3 py-1.5 font-mono text-xs text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Przywróć</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              title="Zamknij edytor (Esc / Ctrl+Enter)"
              className="rounded-[2px] px-4 py-1.5 font-mono text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-fg)',
              }}
            >
              Zamknij (Esc)
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
