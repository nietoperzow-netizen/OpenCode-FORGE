import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { BookOpen, Maximize2, Minimize2, X } from 'lucide-react';
import manualMarkdown from '../../docs/manual.md?raw';

interface HelpManualModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface MarkdownSection {
  id: string;
  title: string;
  level: number;
}

type MdBlock =
  | { kind: 'heading'; level: number; text: string; id: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'code'; lang: string; content: string }
  | { kind: 'ul'; items: string[] }
  | { kind: 'ol'; items: string[] }
  | { kind: 'hr' };

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9ąćęłńóśźż\s-]/gi, '')
    .trim()
    .replace(/\s+/g, '-');
}

function parseMarkdownBlocks(raw: string): {
  blocks: MdBlock[];
  sections: MarkdownSection[];
} {
  const lines = raw.split(/\r?\n/);
  const blocks: MdBlock[] = [];
  const sections: MarkdownSection[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i += 1;
      continue;
    }

    if (/^---+$/.test(line.trim())) {
      blocks.push({ kind: 'hr' });
      i += 1;
      continue;
    }

    const fenceMatch = line.match(/^```(.*)$/);
    if (fenceMatch) {
      const lang = fenceMatch[1].trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i])) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      blocks.push({ kind: 'code', lang, content: codeLines.join('\n') });
      continue;
    }

    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2].trim();
      const id = slugifyHeading(text);
      blocks.push({ kind: 'heading', level, text, id });
      if (level <= 2) {
        sections.push({ id, title: text, level });
      }
      i += 1;
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, '').trim());
        i += 1;
      }
      blocks.push({ kind: 'ul', items });
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, '').trim());
        i += 1;
      }
      blocks.push({ kind: 'ol', items });
      continue;
    }

    const paraLines: string[] = [line.trim()];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^#{1,3}\s+/.test(lines[i]) &&
      !/^---+$/.test(lines[i].trim()) &&
      !/^```/.test(lines[i]) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push({ kind: 'paragraph', text: paraLines.join(' ') });
  }

  return { blocks, sections };
}

function renderInlineMarkdown(text: string): ReactNode[] {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('`') && token.endsWith('`') && token.length >= 2) {
      return (
        <code
          key={idx}
          className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-1.5 py-0.5 font-mono text-[12px] text-[var(--accent-primary)]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith('**') && token.endsWith('**') && token.length >= 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--text-primary)]">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length >= 2) {
      return (
        <em key={idx} className="italic text-[var(--text-secondary)]">
          {token.slice(1, -1)}
        </em>
      );
    }
    return <span key={idx}>{token}</span>;
  });
}

export function HelpManualModal({ isOpen, onClose }: HelpManualModalProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  const { blocks, sections } = useMemo(
    () => parseMarkdownBlocks(manualMarkdown),
    []
  );

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(`manual_${sectionId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Dokumentacja użytkownika (docs/manual.md)"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex flex-col overflow-hidden rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-primary)] text-[var(--text-primary)] shadow-2xl transition-all duration-150 ${
          isFullscreen
            ? 'h-[calc(100vh-2rem)] w-[calc(100vw-2rem)]'
            : 'h-[82vh] w-full max-w-4xl'
        }`}
      >
        {/* Pasek tytułowy okna dokumentacji */}
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-5 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
            <h2
              className="truncate text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Podręcznik użytkownika
            </h2>
            <span className="hidden sm:inline font-mono text-xs text-[var(--text-muted)]">
              · v0.9.0 · docs/manual.md
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsFullscreen((prev) => !prev)}
              title={isFullscreen ? 'Przywróć rozmiar okna' : 'Powiększ na cały ekran'}
              aria-label={isFullscreen ? 'Przywróć rozmiar okna' : 'Powiększ na cały ekran'}
              className="rounded-[2px] p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Zamknij okno dokumentacji (Esc)"
              aria-label="Zamknij dokumentację"
              className="rounded-[2px] p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--status-deny)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Treść dokumentacji: spis treści + wyrenderowany Markdown */}
        <div className="flex flex-1 overflow-hidden">
          {sections.length > 0 && (
            <nav
              aria-label="Spis treści podręcznika"
              className="hidden md:block w-60 shrink-0 overflow-y-auto border-r border-[var(--border-subtle)] bg-[var(--surface-inset)] p-4"
            >
              <div className="mb-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Spis sekcji
              </div>
              <div className="space-y-1">
                {sections.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => scrollToSection(sec.id)}
                    className={`block w-full rounded-[2px] px-2 py-1.5 text-left text-xs transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--accent-primary)] cursor-pointer ${
                      sec.level === 1
                        ? 'font-semibold text-[var(--text-primary)]'
                        : 'pl-4 text-[var(--text-secondary)]'
                    }`}
                  >
                    {sec.title}
                  </button>
                ))}
              </div>
            </nav>
          )}

          <div className="flex-1 overflow-y-auto px-6 py-6 md:px-8">
            <div className="mx-auto max-w-2xl space-y-4">
              {blocks.map((block, idx) => {
                if (block.kind === 'hr') {
                  return (
                    <hr
                      key={idx}
                      className="my-5 border-t border-[var(--border-subtle)]"
                    />
                  );
                }
                if (block.kind === 'heading') {
                  if (block.level === 1) {
                    return (
                      <h1
                        key={idx}
                        id={`manual_${block.id}`}
                        className="text-2xl font-bold tracking-wide text-[var(--accent-primary)]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {renderInlineMarkdown(block.text)}
                      </h1>
                    );
                  }
                  if (block.level === 2) {
                    return (
                      <h2
                        key={idx}
                        id={`manual_${block.id}`}
                        className="pt-3 text-lg font-bold tracking-wide text-[var(--text-primary)]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {renderInlineMarkdown(block.text)}
                      </h2>
                    );
                  }
                  return (
                    <h3
                      key={idx}
                      id={`manual_${block.id}`}
                      className="pt-2 font-mono text-sm font-semibold text-[var(--accent-subagent)]"
                    >
                      {renderInlineMarkdown(block.text)}
                    </h3>
                  );
                }
                if (block.kind === 'code') {
                  return (
                    <pre
                      key={idx}
                      className="overflow-x-auto rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3.5 font-mono text-xs leading-relaxed text-[var(--text-secondary)]"
                    >
                      <code>{block.content}</code>
                    </pre>
                  );
                }
                if (block.kind === 'ul') {
                  return (
                    <ul
                      key={idx}
                      className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[var(--text-secondary)]"
                    >
                      {block.items.map((item, itemIdx) => (
                        <li key={itemIdx}>{renderInlineMarkdown(item)}</li>
                      ))}
                    </ul>
                  );
                }
                if (block.kind === 'ol') {
                  return (
                    <ol
                      key={idx}
                      className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-[var(--text-secondary)]"
                    >
                      {block.items.map((item, itemIdx) => (
                        <li key={itemIdx}>{renderInlineMarkdown(item)}</li>
                      ))}
                    </ol>
                  );
                }
                return (
                  <p
                    key={idx}
                    className="text-sm leading-relaxed text-[var(--text-secondary)]"
                  >
                    {renderInlineMarkdown(block.text)}
                  </p>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
