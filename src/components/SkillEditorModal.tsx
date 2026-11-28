import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Sparkles, X } from 'lucide-react';
import { useCanvasActions } from '../context/CanvasActionsContext';
import { sanitizeSlug } from '../schema/opencodeAdapter';
import type { OpenCodeSkillFlowNode } from '../types/schema';

interface SkillEditorModalProps {
  skill: OpenCodeSkillFlowNode | null;
  onClose: () => void;
}

function parseValidHexColor(raw: string): string | null {
  const trimmed = raw.trim();
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed) ? trimmed : null;
}

export function SkillEditorModal({ skill, onClose }: SkillEditorModalProps) {
  const { updateSkillData } = useCanvasActions();
  const [initialContent, setInitialContent] = useState('');
  const [initialDescription, setInitialDescription] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!skill) return;
    setInitialContent(skill.data.content);
    setInitialDescription(skill.data.description);

    const frame = requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      const len = el.value.length;
      el.setSelectionRange(len, len);
    });

    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skill?.id]);

  useEffect(() => {
    if (!skill) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key === 'Enter')) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [skill, onClose]);

  if (!skill) return null;

  const customHex = parseValidHexColor(skill.data.color);
  const accentColor = customHex ?? 'var(--accent-skill)';
  const cleanKey = sanitizeSlug(skill.data.skillKey, 'skill');
  const fullPath = `.opencode/skills/${cleanKey}/SKILL.md`;

  const contentText = skill.data.content;
  const descriptionText = skill.data.description;
  const charCount = contentText.length;
  const lineCount = charCount === 0 ? 0 : contentText.split(/\r?\n/).length;
  const isModified =
    contentText !== initialContent || descriptionText !== initialDescription;

  const handleContentChange = (nextContent: string) => {
    updateSkillData(skill.id, (prev) => ({ ...prev, content: nextContent }));
  };

  const handleDescriptionChange = (nextDesc: string) => {
    updateSkillData(skill.id, (prev) => ({ ...prev, description: nextDesc }));
  };

  const handleRevert = () => {
    updateSkillData(skill.id, (prev) => ({
      ...prev,
      content: initialContent,
      description: initialDescription,
    }));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="skill-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="flex h-[86vh] w-full max-w-[960px] flex-col overflow-hidden rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-primary)] text-[var(--text-primary)] font-mono shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Belka tytułowa okna edytora skilla */}
        <header className="flex h-10 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--surface-primary)] px-4 text-xs">
          <div className="flex items-center gap-2 truncate text-[var(--text-secondary)]">
            <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} />
            <span className="truncate">edytor skilla — {fullPath}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij edytor skilla"
            title="Zamknij (Esc)"
            className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Obszar roboczy edytora SKILL.md */}
        <div className="flex flex-1 flex-col overflow-y-auto bg-[var(--surface-inset)] p-6 text-xs">
          <div className="space-y-2 pb-4">
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-secondary)]">
              <span className="font-semibold uppercase" style={{ color: accentColor }}>
                SKILL
              </span>
              <span aria-hidden="true" className="text-[var(--text-muted)]">
                ·
              </span>
              <span className="truncate text-[var(--text-muted)]">{fullPath}</span>
              <span aria-hidden="true" className="text-[var(--text-muted)]">
                ·
              </span>
              <span className="text-[var(--text-muted)] tabular-nums">
                {skill.data.triggers.length} trig.
              </span>
            </div>

            <h2
              id="skill-modal-title"
              className="truncate text-2xl font-bold tracking-wider text-[var(--text-primary)]"
            >
              {skill.data.skillKey.trim() || 'nowy-skill'}
            </h2>

            <div className="space-y-1 pt-1">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                Edycja opisu skilla (description)
              </div>
              <input
                type="text"
                value={descriptionText}
                onChange={(e) => handleDescriptionChange(e.target.value)}
                placeholder="description: kiedy agent powinien użyć tego skilla..."
                aria-label="Edycja opisu skilla"
                className="w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
          </div>

          <div
            aria-hidden="true"
            className="overflow-hidden whitespace-nowrap py-2 text-[var(--border-strong)] select-none"
          >
            ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
          </div>

          <div className="flex flex-1 flex-col space-y-2 pt-2">
            <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
              Edycja instrukcji Markdown (SKILL.md)
            </div>
            <textarea
              ref={textareaRef}
              value={contentText}
              onChange={(e) => handleContentChange(e.target.value)}
              placeholder="# Nazwa skilla&#10;&#10;Opisz instrukcje i kroki procedury dla OpenCode..."
              aria-label="Szeroki edytor instrukcji SKILL.md"
              className="h-[320px] w-full flex-1 resize-y rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] p-4 text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>
        </div>

        {/* Dolny pasek statusu edytora skilla */}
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
              title="Zamknij edytor skilla (Esc)"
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
