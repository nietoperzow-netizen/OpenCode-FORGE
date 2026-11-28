import { useEffect, useRef, useState } from 'react';
import { RotateCcw, User, X } from 'lucide-react';
import { useCanvasActions } from '../context/CanvasActionsContext';
import { getAvatarById, isHiddenEasterEggAvatarId } from '../data/avatarLibrary';
import { resolveAgentRef } from '../schema/opencodeAdapter';
import type { AgentZone, OpenCodeFlowNode } from '../types/schema';

interface PromptEditorModalProps {
  node: OpenCodeFlowNode | null;
  onClose: () => void;
}

function parseValidHexColor(raw: string): string | null {
  const trimmed = raw.trim();
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed) ? trimmed : null;
}

export function PromptEditorModal({ node, onClose }: PromptEditorModalProps) {
  const { teamName, updateCardData } = useCanvasActions();
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [initialPrompt, setInitialPrompt] = useState('');
  const [initialDescription, setInitialDescription] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!node) return;
    setAvatarFailed(false);
    setInitialPrompt(node.data.prompt);
    setInitialDescription(node.data.description);

    const frame = requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      const len = el.value.length;
      el.setSelectionRange(len, len);
    });

    return () => cancelAnimationFrame(frame);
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
  const descriptionText = node.data.description;
  const charCount = promptText.length;
  const lineCount = charCount === 0 ? 0 : promptText.split(/\r?\n/).length;
  const isModified = promptText !== initialPrompt || descriptionText !== initialDescription;

  const handlePromptChange = (nextPrompt: string) => {
    updateCardData(node.id, (prev) => ({ ...prev, prompt: nextPrompt }));
  };

  const handleDescriptionChange = (nextDesc: string) => {
    updateCardData(node.id, (prev) => ({ ...prev, description: nextDesc }));
  };

  const handleRevert = () => {
    updateCardData(node.id, (prev) => ({
      ...prev,
      prompt: initialPrompt,
      description: initialDescription,
    }));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="terminal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="flex h-[88vh] w-full max-w-[1008px] flex-col overflow-hidden rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-primary)] text-[var(--text-primary)] font-mono shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Belka tytułowa okna terminala systemowego */}
        <header className="flex h-10 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--surface-primary)] px-4 text-xs">
          <div className="flex items-center gap-2 truncate text-[var(--text-secondary)]">
            <span className="text-[var(--accent-primary)]">◆</span>
            <span className="truncate">okno terminala — {fullPath}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij okno terminala"
            title="Zamknij (Esc)"
            className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Ekran terminala ze wspólnym tłem --surface-inset */}
        <div className="flex flex-1 flex-col overflow-y-auto bg-[var(--surface-inset)] p-6 text-xs">
          {/* Przypięty nagłówek kartoteki: Avatar 300x300 po lewej + informacje po prawej */}
          <div className="flex items-start gap-6 pb-6">
            {/* Avatar 300x300 px */}
            <div
              className="h-[300px] w-[300px] shrink-0 overflow-hidden rounded-[2px] border bg-black"
              style={{ borderColor: accentColor }}
            >
              {!avatarFailed ? (
                <img
                  src={avatar.src}
                  alt={avatar.label}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className={
                    isHiddenEasterEggAvatarId(avatar.id)
                      ? 'h-full w-full object-cover'
                      : 'h-full w-full object-cover grayscale contrast-125'
                  }
                  style={{ imageRendering: 'pixelated' }}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[var(--surface-primary)] text-[var(--text-muted)]">
                  <User className="h-10 w-10" />
                </div>
              )}
            </div>

            {/* Prawa strona nagłówka w nowej kolejności */}
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-secondary)]">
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
                <span className="truncate text-[var(--text-muted)]">{fullPath}</span>
                <span aria-hidden="true" className="text-[var(--text-muted)]">
                  ·
                </span>
                <span className="text-[var(--text-muted)]">Kartoteka agenta</span>
              </div>

              {/* Nazwa / rola agenta większymi literami */}
              <h2
                id="terminal-modal-title"
                className="truncate text-2xl font-bold tracking-wider text-[var(--text-primary)]"
              >
                {node.data.agentKey.trim() || 'nowy-agent'}
              </h2>

              <div className="space-y-1 pt-1">
                <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Edycja opisu roli agenta
                </div>
                <input
                  type="text"
                  value={descriptionText}
                  onChange={(e) => handleDescriptionChange(e.target.value)}
                  placeholder="Wpisz opis roli agenta..."
                  aria-label="Edycja opisu roli agenta"
                  className="w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Poziomy separator ze znaków ---------- */}
          <div
            aria-hidden="true"
            className="overflow-hidden whitespace-nowrap py-3 text-[var(--border-strong)] select-none"
          >
            ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
          </div>

          {/* Sekcja promptu */}
          <div className="flex flex-1 flex-col space-y-2 pt-2">
            <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
              Edycja polecenia systemowego agenta
            </div>
            <textarea
              ref={textareaRef}
              value={promptText}
              onChange={(e) => handlePromptChange(e.target.value)}
              placeholder="Wpisz treść instrukcji systemowej (promptu Markdown)..."
              aria-label="Szeroki edytor polecenia systemowego agenta"
              className="h-[320px] w-full flex-1 resize-y rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] p-4 text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>
        </div>

        {/* Dolny pasek statusu terminala */}
        <footer className="flex h-12 items-center justify-between gap-4 border-t border-[var(--border-subtle)] bg-[var(--surface-primary)] px-6 text-xs">
          <div className="flex items-center gap-3 text-[var(--text-secondary)] tabular-nums">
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
                onClick={handleRevert}
                title="Przywróć stan początkowy z momentu otwarcia okna"
                className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-1.5 text-xs text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Przywróć</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              title="Zamknij okno terminala (Esc)"
              className="rounded-[2px] px-4 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer"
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
