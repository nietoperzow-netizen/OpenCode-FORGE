import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { BookOpen, Maximize2, Minimize2, Search, X } from 'lucide-react';
import manualMarkdown from '../../docs/manual.md?raw';

interface HelpManualModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface MarkdownSection {
  id: string;
  title: string;
  level: number;
  searchText: string;
}

type MdBlock =
  | { kind: 'heading'; level: number; text: string; id: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'callout'; lines: string[] }
  | { kind: 'code'; lang: string; content: string }
  | { kind: 'ul'; items: string[] }
  | { kind: 'ol'; items: string[] }
  | { kind: 'table'; headers: string[]; rows: string[][] }
  | { kind: 'hr' };

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9ąćęłńóśźż\s-]/gi, '')
    .trim()
    .replace(/\s+/g, '-');
}

function splitTableCells(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|') || !trimmed.includes('-')) return false;
  const cells = splitTableCells(trimmed);
  return cells.length > 0 && cells.every((cell) => /^:?-{2,}:?$/.test(cell));
}

function isSpecialBlockStart(lines: string[], index: number): boolean {
  const line = lines[index];
  if (!line.trim()) return true;
  if (/^#{1,3}\s+/.test(line)) return true;
  if (/^---+$/.test(line.trim())) return true;
  if (/^```/.test(line)) return true;
  if (/^\s*>\s?/.test(line)) return true;
  if (/^\s*[-*]\s+/.test(line)) return true;
  if (/^\s*\d+\.\s+/.test(line)) return true;
  if (
    line.includes('|') &&
    index + 1 < lines.length &&
    isTableSeparatorLine(lines[index + 1])
  ) {
    return true;
  }
  return false;
}

function extractBlockSearchText(block: MdBlock): string {
  switch (block.kind) {
    case 'heading':
      return block.text;
    case 'paragraph':
      return block.text;
    case 'callout':
      return block.lines.join(' ');
    case 'code':
      return block.content;
    case 'ul':
    case 'ol':
      return block.items.join(' ');
    case 'table':
      return [
        block.headers.join(' '),
        ...block.rows.map((row) => row.join(' ')),
      ].join(' ');
    case 'hr':
      return '';
  }
}

function parseMarkdownBlocks(raw: string): {
  blocks: MdBlock[];
  sections: MarkdownSection[];
} {
  const lines = raw.split(/\r?\n/);
  const blocks: MdBlock[] = [];
  const rawSections: Array<{
    id: string;
    title: string;
    level: number;
    chunks: string[];
  }> = [];

  const appendToActiveSection = (text: string) => {
    if (!text.trim() || rawSections.length === 0) return;
    rawSections[rawSections.length - 1].chunks.push(text.toLowerCase());
  };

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
      const block: MdBlock = {
        kind: 'code',
        lang,
        content: codeLines.join('\n'),
      };
      blocks.push(block);
      appendToActiveSection(extractBlockSearchText(block));
      continue;
    }

    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2].trim();
      const id = slugifyHeading(text);
      const block: MdBlock = { kind: 'heading', level, text, id };
      blocks.push(block);
      if (level <= 2) {
        rawSections.push({
          id,
          title: text,
          level,
          chunks: [text.toLowerCase()],
        });
      } else {
        appendToActiveSection(text);
      }
      i += 1;
      continue;
    }

    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparatorLine(lines[i + 1])
    ) {
      const headers = splitTableCells(line);
      i += 2;
      const rows: string[][] = [];
      while (
        i < lines.length &&
        lines[i].trim().includes('|') &&
        !/^---+$/.test(lines[i].trim())
      ) {
        const cells = splitTableCells(lines[i]);
        const normalized = headers.map((_, idx) => cells[idx] ?? '');
        rows.push(normalized);
        i += 1;
      }
      const block: MdBlock = { kind: 'table', headers, rows };
      blocks.push(block);
      appendToActiveSection(extractBlockSearchText(block));
      continue;
    }

    if (/^\s*>\s?/.test(line)) {
      const calloutLines: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        const stripped = lines[i].replace(/^\s*>\s?/, '').trim();
        if (stripped) {
          calloutLines.push(stripped);
        }
        i += 1;
      }
      const block: MdBlock = { kind: 'callout', lines: calloutLines };
      blocks.push(block);
      appendToActiveSection(extractBlockSearchText(block));
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, '').trim());
        i += 1;
      }
      const block: MdBlock = { kind: 'ul', items };
      blocks.push(block);
      appendToActiveSection(extractBlockSearchText(block));
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, '').trim());
        i += 1;
      }
      const block: MdBlock = { kind: 'ol', items };
      blocks.push(block);
      appendToActiveSection(extractBlockSearchText(block));
      continue;
    }

    const paraLines: string[] = [line.trim()];
    i += 1;
    while (i < lines.length && !isSpecialBlockStart(lines, i)) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    const block: MdBlock = { kind: 'paragraph', text: paraLines.join(' ') };
    blocks.push(block);
    appendToActiveSection(extractBlockSearchText(block));
  }

  const sections: MarkdownSection[] = rawSections.map((sec) => ({
    id: sec.id,
    title: sec.title,
    level: sec.level,
    searchText: sec.chunks.join(' '),
  }));

  return { blocks, sections };
}

function renderInlineMarkdown(
  text: string,
  onAnchorClick?: (sectionId: string) => void
): ReactNode[] {
  const tokens = text.split(
    /(\[[^\]]+\]\([^)]+\)|`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g
  );
  return tokens.map((token, idx) => {
    const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      if (href.startsWith('#')) {
        const targetId = href.slice(1);
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onAnchorClick?.(targetId)}
            className="inline text-left font-medium text-[var(--accent-primary)] underline decoration-[var(--border-strong)] underline-offset-2 transition-colors hover:decoration-[var(--accent-primary)] cursor-pointer"
          >
            {label}
          </button>
        );
      }
      return (
        <a
          key={idx}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-[var(--accent-primary)] underline decoration-[var(--border-strong)] underline-offset-2 transition-colors hover:decoration-[var(--accent-primary)]"
        >
          {label}
        </a>
      );
    }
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
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSectionId, setActiveSectionId] = useState<string>('');
  const contentScrollRef = useRef<HTMLDivElement | null>(null);

  const { blocks, sections } = useMemo(
    () => parseMarkdownBlocks(manualMarkdown),
    []
  );

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sections;
    return sections.filter((sec) => sec.searchText.includes(q));
  }, [sections, searchQuery]);

  useEffect(() => {
    if (!isOpen) return;
    setActiveSectionId((prev) => prev || sections[0]?.id || '');
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, sections]);

  useEffect(() => {
    if (!isOpen) return;
    const container = contentScrollRef.current;
    if (!container) return;

    const updateActiveFromScroll = () => {
      const containerTop = container.getBoundingClientRect().top;
      let currentId = sections[0]?.id ?? '';
      for (const sec of sections) {
        const el = document.getElementById(`manual_${sec.id}`);
        if (!el) continue;
        const offset = el.getBoundingClientRect().top - containerTop;
        if (offset <= 64) {
          currentId = sec.id;
        } else {
          break;
        }
      }
      if (currentId) {
        setActiveSectionId(currentId);
      }
    };

    updateActiveFromScroll();
    container.addEventListener('scroll', updateActiveFromScroll, {
      passive: true,
    });
    return () => container.removeEventListener('scroll', updateActiveFromScroll);
  }, [isOpen, sections]);

  if (!isOpen) return null;

  const scrollToSection = (sectionId: string) => {
    const exactEl = document.getElementById(`manual_${sectionId}`);
    const fallbackSection =
      exactEl
        ? null
        : sections.find(
            (s) => s.id === sectionId || s.id.startsWith(sectionId)
          );
    const targetEl =
      exactEl ??
      (fallbackSection
        ? document.getElementById(`manual_${fallbackSection.id}`)
        : null);

    if (targetEl) {
      const resolvedId = fallbackSection ? fallbackSection.id : sectionId;
      setActiveSectionId(resolvedId);
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
            : 'h-[84vh] w-full max-w-5xl'
        }`}
      >
        {/* Pasek tytułowy okna dokumentacji */}
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-5 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <BookOpen className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
            <h2
              className="truncate text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Podręcznik użytkownika
            </h2>
            <span className="hidden sm:inline font-mono text-xs text-[var(--text-muted)]">
              · v0.10.0 · docs/manual.md
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsFullscreen((prev) => !prev)}
              title={
                isFullscreen
                  ? 'Przywróć rozmiar okna'
                  : 'Powiększ na cały ekran'
              }
              aria-label={
                isFullscreen
                  ? 'Przywróć rozmiar okna'
                  : 'Powiększ na cały ekran'
              }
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

        {/* Treść dokumentacji: wyszukiwarka + spis treści + wyrenderowany Markdown */}
        <div className="flex flex-1 overflow-hidden">
          {sections.length > 0 && (
            <aside
              aria-label="Spis treści podręcznika"
              className="hidden md:flex w-68 shrink-0 flex-col overflow-hidden border-r border-[var(--border-subtle)] bg-[var(--surface-inset)]"
            >
              <div className="border-b border-[var(--border-subtle)] p-3 space-y-2">
                <div className="flex items-center justify-between font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <span>Spis sekcji</span>
                  <span className="tabular-nums">
                    {filteredSections.length} / {sections.length}
                  </span>
                </div>

                <div className="relative flex items-center">
                  <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Szukaj w instrukcji..."
                    aria-label="Szukaj w spisie i treści instrukcji"
                    className="w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] py-1.5 pl-8 pr-7 font-mono text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Wyczyść wyszukiwanie"
                      title="Wyczyść filtr"
                      className="absolute right-1.5 rounded-[2px] p-0.5 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                {filteredSections.length === 0 ? (
                  <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] p-3 text-center space-y-2">
                    <p className="font-mono text-[11px] text-[var(--text-muted)]">
                      Brak sekcji pasujących do „{searchQuery.trim()}”.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-inset)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
                    >
                      Wyczyść filtr
                    </button>
                  </div>
                ) : (
                  filteredSections.map((sec) => {
                    const isActive = activeSectionId === sec.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => scrollToSection(sec.id)}
                        className={`block w-full rounded-[2px] px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                          sec.level === 1 ? 'font-semibold' : 'pl-4'
                        } ${
                          isActive
                            ? 'bg-[var(--accent-agent-soft)] text-[var(--text-primary)] font-semibold'
                            : sec.level === 1
                              ? 'text-[var(--text-primary)] hover:bg-[var(--surface-hover)] hover:text-[var(--accent-primary)]'
                              : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--accent-primary)]'
                        }`}
                      >
                        {sec.title}
                      </button>
                    );
                  })
                )}
              </nav>
            </aside>
          )}

          <div
            ref={contentScrollRef}
            className="flex-1 overflow-y-auto px-6 py-6 md:px-8"
          >
            <div className="mx-auto max-w-3xl space-y-4">
              {blocks.map((block, idx) => {
                if (block.kind === 'hr') {
                  return (
                    <hr
                      key={idx}
                      className="my-6 border-t border-[var(--border-subtle)]"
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
                        {renderInlineMarkdown(block.text, scrollToSection)}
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
                        {renderInlineMarkdown(block.text, scrollToSection)}
                      </h2>
                    );
                  }
                  return (
                    <h3
                      key={idx}
                      id={`manual_${block.id}`}
                      className="pt-2 font-mono text-sm font-semibold text-[var(--accent-subagent)]"
                    >
                      {renderInlineMarkdown(block.text, scrollToSection)}
                    </h3>
                  );
                }
                if (block.kind === 'callout') {
                  return (
                    <div
                      key={idx}
                      className="rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-inset)] px-4 py-3 text-sm leading-relaxed text-[var(--text-secondary)] space-y-1.5"
                    >
                      {block.lines.map((line, lineIdx) => (
                        <p key={lineIdx}>
                          {renderInlineMarkdown(line, scrollToSection)}
                        </p>
                      ))}
                    </div>
                  );
                }
                if (block.kind === 'table') {
                  return (
                    <div
                      key={idx}
                      className="overflow-x-auto rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)]"
                    >
                      <table className="w-full border-collapse text-left text-xs leading-relaxed">
                        <thead>
                          <tr className="border-b border-[var(--border-strong)] bg-[var(--surface-elevated)] font-mono text-[11px] uppercase tracking-wider text-[var(--text-primary)]">
                            {block.headers.map((header, hIdx) => (
                              <th
                                key={hIdx}
                                className="px-3 py-2 font-semibold whitespace-nowrap"
                              >
                                {renderInlineMarkdown(header, scrollToSection)}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-secondary)]">
                          {block.rows.map((row, rIdx) => (
                            <tr
                              key={rIdx}
                              className="transition-colors hover:bg-[var(--surface-hover)]/60"
                            >
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`px-3 py-2 align-top ${
                                    cIdx === 0
                                      ? 'font-mono font-medium text-[var(--text-primary)] whitespace-nowrap'
                                      : ''
                                  }`}
                                >
                                  {renderInlineMarkdown(cell, scrollToSection)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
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
                        <li key={itemIdx}>
                          {renderInlineMarkdown(item, scrollToSection)}
                        </li>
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
                        <li key={itemIdx}>
                          {renderInlineMarkdown(item, scrollToSection)}
                        </li>
                      ))}
                    </ol>
                  );
                }
                return (
                  <p
                    key={idx}
                    className="text-sm leading-relaxed text-[var(--text-secondary)]"
                  >
                    {renderInlineMarkdown(block.text, scrollToSection)}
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
