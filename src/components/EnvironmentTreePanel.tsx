import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FileCode2,
  FileJson,
  Folder,
  FolderOpen,
  X,
} from 'lucide-react';
import {
  OPENCODE_EMPTY_DIRS,
  sanitizeTeamPath,
} from '../schema/opencodeAdapter';
import type { GeneratedMarkdownFile } from '../types/schema';

export type SelectedEnvironmentFile =
  | { kind: 'opencode_json' }
  | { kind: 'package_json' }
  | { kind: 'agent_md'; nodeId: string };

interface EnvironmentTreePanelProps {
  isOpen: boolean;
  onClose: () => void;
  teamName: string;
  markdownFiles: GeneratedMarkdownFile[];
  selectedFile: SelectedEnvironmentFile;
  onSelectFile: (file: SelectedEnvironmentFile) => void;
}

export function EnvironmentTreePanel({
  isOpen,
  onClose,
  teamName,
  markdownFiles,
  selectedFile,
  onSelectFile,
}: EnvironmentTreePanelProps) {
  const [agentsExpanded, setAgentsExpanded] = useState(true);
  const [teamExpanded, setTeamExpanded] = useState(true);

  const cleanTeam = useMemo(() => sanitizeTeamPath(teamName), [teamName]);

  if (!isOpen) return null;

  return (
    <aside
      aria-label="Drzewo środowiska .opencode"
      className="fixed right-0 lg:right-[480px] top-14 bottom-0 z-26 lg:z-24 flex w-full max-w-[340px] flex-col border-l border-[var(--border-subtle)] bg-[var(--surface-primary)] shadow-2xl"
    >
      {/* Nagłówek */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
        <div className="min-w-0">
          <h3
            className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] truncate"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Drzewo środowiska
          </h3>
          <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
            Aktualnie modyfikowana struktura
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Zamknij drzewo środowiska"
          className="rounded-[2px] p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Zawartość drzewa .opencode */}
      <div className="flex-1 overflow-y-auto p-3.5 font-mono text-xs">
        <div className="flex items-center justify-between gap-2 px-1 py-1 font-semibold text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
            <span>.opencode/</span>
          </span>
          <span className="text-[10px] font-normal text-[var(--text-muted)] tabular-nums">
            na żywo
          </span>
        </div>

        <div className="ml-2.5 mt-1 border-l border-[var(--border-subtle)] pl-2.5 space-y-1.5">
          {/* Przytłumione pliki bazowe (poza aktywną edycją agents/) */}
          <div className="space-y-0.5 opacity-55 transition-opacity hover:opacity-90">
            <button
              type="button"
              onClick={() => onSelectFile({ kind: 'opencode_json' })}
              className={`flex w-full items-center justify-between gap-2 rounded-[2px] px-2 py-1 text-left transition-colors cursor-pointer ${
                selectedFile.kind === 'opencode_json'
                  ? 'bg-[var(--accent-agent-soft)] text-[var(--text-primary)] font-semibold opacity-100'
                  : 'text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-secondary)]'
              }`}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <FileJson className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">opencode.json</span>
              </span>
              <span className="text-[10px] shrink-0">baza</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectFile({ kind: 'package_json' })}
              className={`flex w-full items-center justify-between gap-2 rounded-[2px] px-2 py-1 text-left transition-colors cursor-pointer ${
                selectedFile.kind === 'package_json'
                  ? 'bg-[var(--accent-agent-soft)] text-[var(--text-primary)] font-semibold opacity-100'
                  : 'text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-secondary)]'
              }`}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <FileJson className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">package.json</span>
              </span>
              <span className="text-[10px] shrink-0">npm</span>
            </button>
          </div>

          {/* Aktywnie konfigurowany obszar: agents/ (ciemniejsze tło, pełna wyrazista kolorystyka) */}
          <div className="rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-inset)] p-2">
            <div className="mb-1 flex items-center justify-between gap-2 px-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                Aktywny obszar edycji
              </span>
              <span className="text-[10px] text-[var(--text-muted)] tabular-nums">
                {markdownFiles.length} .md
              </span>
            </div>

            <button
              type="button"
              onClick={() => setAgentsExpanded((prev) => !prev)}
              className="flex w-full items-center justify-between gap-2 rounded-[2px] px-1.5 py-1 text-left font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                {agentsExpanded ? (
                  <ChevronDown className="h-3 w-3 text-[var(--text-muted)]" />
                ) : (
                  <ChevronRight className="h-3 w-3 text-[var(--text-muted)]" />
                )}
                <FolderOpen className="h-3.5 w-3.5 text-[var(--accent-agent)]" />
                <span>agents/</span>
              </span>
            </button>

            {agentsExpanded && (
              <div className="ml-3.5 mt-0.5 border-l border-[var(--border-subtle)] pl-2 space-y-0.5">
                {cleanTeam ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setTeamExpanded((prev) => !prev)}
                      className="flex w-full items-center gap-1.5 rounded-[2px] px-1.5 py-1 text-left text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      {teamExpanded ? (
                        <ChevronDown className="h-3 w-3 text-[var(--text-muted)]" />
                      ) : (
                        <ChevronRight className="h-3 w-3 text-[var(--text-muted)]" />
                      )}
                      <Folder className="h-3.5 w-3.5 text-[var(--accent-subagent)]" />
                      <span className="truncate">{cleanTeam}/</span>
                    </button>

                    {teamExpanded && (
                      <div className="ml-3.5 border-l border-[var(--border-subtle)] pl-2 space-y-0.5">
                        {markdownFiles.map((file) => {
                          const isSelected =
                            selectedFile.kind === 'agent_md' &&
                            selectedFile.nodeId === file.nodeId;
                          const accent =
                            file.mode === 'subagent'
                              ? 'var(--accent-subagent)'
                              : 'var(--accent-agent)';
                          return (
                            <button
                              key={file.nodeId}
                              type="button"
                              onClick={() =>
                                onSelectFile({
                                  kind: 'agent_md',
                                  nodeId: file.nodeId,
                                })
                              }
                              className={`flex w-full items-center gap-2 rounded-[2px] px-2 py-1 text-left transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[var(--accent-subagent-soft)] text-[var(--text-primary)] font-semibold'
                                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              <FileCode2
                                className="h-3.5 w-3.5 shrink-0"
                                style={{ color: accent }}
                              />
                              <span className="truncate">{file.agentKey}.md</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </>
                ) : (
                  markdownFiles.map((file) => {
                    const isSelected =
                      selectedFile.kind === 'agent_md' &&
                      selectedFile.nodeId === file.nodeId;
                    const accent =
                      file.mode === 'subagent'
                        ? 'var(--accent-subagent)'
                        : 'var(--accent-agent)';
                    return (
                      <button
                        key={file.nodeId}
                        type="button"
                        onClick={() =>
                          onSelectFile({
                            kind: 'agent_md',
                            nodeId: file.nodeId,
                          })
                        }
                        className={`flex w-full items-center gap-2 rounded-[2px] px-2 py-1 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[var(--accent-subagent-soft)] text-[var(--text-primary)] font-semibold'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <FileCode2
                          className="h-3.5 w-3.5 shrink-0"
                          style={{ color: accent }}
                        />
                        <span className="truncate">{file.agentKey}.md</span>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Przytłumione przyszłe foldery środowiska .opencode */}
          <div className="space-y-0.5 opacity-45">
            {OPENCODE_EMPTY_DIRS.map((dirName) => (
              <div
                key={dirName}
                className="flex items-center justify-between gap-2 px-2 py-1 text-[var(--text-muted)]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Folder className="h-3.5 w-3.5 shrink-0" />
                  <span>{dirName}/</span>
                </span>
                <span className="text-[10px]">pusty</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stopka informacyjna */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-inset)] px-4 py-2.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
        Kliknij plik na drzewie, aby podejrzeć jego bieżącą treść w panelu obok. W paczce <span className="font-mono text-[var(--text-secondary)]">.zip</span> agenci trafiają wyłącznie do <span className="font-mono text-[var(--text-secondary)]">agents/</span>.
      </div>
    </aside>
  );
}
