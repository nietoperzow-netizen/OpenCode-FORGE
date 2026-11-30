import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FileCode2,
  FileJson,
  FileText,
  Folder,
  FolderOpen,
  Lock,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import {
  OPENCODE_STATIC_EMPTY_DIRS,
  sanitizeTeamPath,
} from '../schema/opencodeAdapter';
import type {
  GeneratedMarkdownFile,
  GeneratedSkillFile,
  OpenCodeTeamZoneFlowNode,
  WorkspaceMode,
} from '../types/schema';

export type SelectedEnvironmentFile =
  | { kind: 'opencode_json' }
  | { kind: 'package_json' }
  | { kind: 'agent_md'; nodeId: string }
  | { kind: 'skill_md'; skillId: string }
  | { kind: 'forge_config' }
  | { kind: 'forge_schema' }
  | { kind: 'forge_readme' };

interface EnvironmentTreePanelProps {
  isOpen: boolean;
  onClose: () => void;
  teamZones: OpenCodeTeamZoneFlowNode[];
  workspaceMode: WorkspaceMode;
  markdownFiles: GeneratedMarkdownFile[];
  skillFiles: GeneratedSkillFile[];
  selectedFile: SelectedEnvironmentFile;
  onSelectFile: (file: SelectedEnvironmentFile) => void;
}

export function EnvironmentTreePanel({
  isOpen,
  onClose,
  teamZones,
  workspaceMode,
  markdownFiles,
  skillFiles,
  selectedFile,
  onSelectFile,
}: EnvironmentTreePanelProps) {
  const [agentsExpanded, setAgentsExpanded] = useState(true);
  const [expandedTeamFolders, setExpandedTeamFolders] = useState<Record<string, boolean>>({});
  const [skillsExpanded, setSkillsExpanded] = useState(true);
  const [forgeExpanded, setForgeExpanded] = useState(true);

  const { rootFiles, folderEntries } = useMemo(() => {
    const byFolder = new Map<string, GeneratedMarkdownFile[]>();
    const roots: GeneratedMarkdownFile[] = [];

    for (const zone of teamZones) {
      const slug = sanitizeTeamPath(zone.data.teamSlug) || 'team';
      if (!byFolder.has(slug)) {
        byFolder.set(slug, []);
      }
    }

    for (const file of markdownFiles) {
      const normalized = file.relativePath.replace(/\\/g, '/');
      const slashIdx = normalized.lastIndexOf('/');
      if (slashIdx >= 0) {
        const folder = normalized.slice(0, slashIdx);
        const list = byFolder.get(folder) ?? [];
        list.push(file);
        byFolder.set(folder, list);
      } else {
        roots.push(file);
      }
    }

    return {
      rootFiles: roots,
      folderEntries: Array.from(byFolder.entries()),
    };
  }, [teamZones, markdownFiles]);

  if (!isOpen) return null;

  const isAgentsWorkspace = workspaceMode === 'agents';
  const isSkillsWorkspace = workspaceMode === 'skills';
  const isConfigWorkspace = workspaceMode === 'config';

  const activeSpaceLabel = isConfigWorkspace
    ? 'Aktywna przestrzeń: opencode.json'
    : isSkillsWorkspace
      ? 'Aktywna przestrzeń: skills/'
      : 'Aktywna przestrzeń: agents/';

  const activeSpaceColor = isConfigWorkspace
    ? 'var(--accent-config)'
    : isSkillsWorkspace
      ? 'var(--accent-skill)'
      : 'var(--accent-agent)';

  const agentsBlock = (
    <div
      className={
        isAgentsWorkspace
          ? 'rounded-[2px] border p-2 transition-colors'
          : 'rounded-[2px] border border-transparent px-1 py-0.5 opacity-60 transition-opacity hover:opacity-95'
      }
      style={
        isAgentsWorkspace
          ? {
              backgroundColor: 'var(--tree-active-agent-bg)',
              borderColor: 'var(--accent-agent)',
            }
          : undefined
      }
    >
      {isAgentsWorkspace && (
        <div className="mb-1 flex items-center justify-between gap-2 px-1">
          <span
            className="text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--accent-agent)' }}
          >
            Aktywny obszar edycji
          </span>
          <span className="text-[10px] text-[var(--text-muted)] tabular-nums">
            {markdownFiles.length} .md
          </span>
        </div>
      )}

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
          <FolderOpen
            className="h-3.5 w-3.5"
            style={{ color: 'var(--accent-agent)' }}
          />
          <span>agents/</span>
        </span>
        {!isAgentsWorkspace && (
          <span className="text-[10px] font-normal text-[var(--text-muted)] tabular-nums">
            {markdownFiles.length}
          </span>
        )}
      </button>

      {agentsExpanded && (
        <div className="ml-3.5 mt-0.5 border-l border-[var(--border-subtle)] pl-2 space-y-0.5">
          {folderEntries.length === 0 && rootFiles.length === 0 ? (
            <div className="px-2 py-1 text-[11px] text-[var(--text-muted)]">
              brak agentów ani obszarów zespołów
            </div>
          ) : (
            <>
              {folderEntries.map(([folderSlug, files]) => {
                const isExpanded = expandedTeamFolders[folderSlug] !== false;
                return (
                  <div key={folderSlug} className="space-y-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedTeamFolders((prev) => ({
                          ...prev,
                          [folderSlug]: !(prev[folderSlug] !== false),
                        }))
                      }
                      className="flex w-full items-center justify-between gap-1.5 rounded-[2px] px-1.5 py-1 text-left text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <span className="inline-flex min-w-0 items-center gap-1.5">
                        {isExpanded ? (
                          <ChevronDown className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                        ) : (
                          <ChevronRight className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                        )}
                        <Folder className="h-3.5 w-3.5 shrink-0 text-[var(--accent-subagent)]" />
                        <span className="truncate">{folderSlug}/</span>
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)] tabular-nums shrink-0">
                        {files.length > 0 ? files.length : 'pusty'}
                      </span>
                    </button>

                    {isExpanded && (
                      <div className="ml-3.5 border-l border-[var(--border-subtle)] pl-2 space-y-0.5">
                        {files.length === 0 ? (
                          <div className="px-2 py-1 text-[10px] text-[var(--text-muted)]">
                            pusty folder zespołu
                          </div>
                        ) : (
                          files.map((file) => {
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
                                    ? 'bg-[var(--accent-agent-soft)] text-[var(--text-primary)] font-semibold'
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
                );
              })}

              {rootFiles.map((file) => {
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
                        ? 'bg-[var(--accent-agent-soft)] text-[var(--text-primary)] font-semibold'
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
            </>
          )}
        </div>
      )}
    </div>
  );

  const skillsBlock = (
    <div
      className={
        isSkillsWorkspace
          ? 'rounded-[2px] border p-2 transition-colors'
          : 'rounded-[2px] border border-transparent px-1 py-0.5 opacity-60 transition-opacity hover:opacity-95'
      }
      style={
        isSkillsWorkspace
          ? {
              backgroundColor: 'var(--tree-active-skill-bg)',
              borderColor: 'var(--accent-skill)',
            }
          : undefined
      }
    >
      {isSkillsWorkspace && (
        <div className="mb-1 flex items-center justify-between gap-2 px-1">
          <span
            className="text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--accent-skill)' }}
          >
            Aktywny obszar edycji
          </span>
          <span className="text-[10px] text-[var(--text-muted)] tabular-nums">
            {skillFiles.length} SKILL.md
          </span>
        </div>
      )}

      <button
        type="button"
        onClick={() => setSkillsExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 rounded-[2px] px-1.5 py-1 text-left font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5">
          {skillsExpanded ? (
            <ChevronDown className="h-3 w-3 text-[var(--text-muted)]" />
          ) : (
            <ChevronRight className="h-3 w-3 text-[var(--text-muted)]" />
          )}
          <FolderOpen
            className="h-3.5 w-3.5"
            style={{ color: 'var(--accent-skill)' }}
          />
          <span>skills/</span>
        </span>
        {!isSkillsWorkspace && (
          <span className="text-[10px] font-normal text-[var(--text-muted)] tabular-nums">
            {skillFiles.length > 0 ? skillFiles.length : 'pusty'}
          </span>
        )}
      </button>

      {skillsExpanded && (
        <div className="ml-3.5 mt-0.5 border-l border-[var(--border-subtle)] pl-2 space-y-0.5">
          {skillFiles.length === 0 ? (
            <div className="px-2 py-1 text-[11px] text-[var(--text-muted)]">
              brak zdefiniowanych skilli
            </div>
          ) : (
            skillFiles.map((skill) => {
              const isSelected =
                selectedFile.kind === 'skill_md' &&
                selectedFile.skillId === skill.nodeId;
              return (
                <button
                  key={skill.nodeId}
                  type="button"
                  onClick={() =>
                    onSelectFile({
                      kind: 'skill_md',
                      skillId: skill.nodeId,
                    })
                  }
                  className={`flex w-full items-center gap-2 rounded-[2px] px-2 py-1 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'text-[var(--text-primary)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                  }`}
                  style={
                    isSelected
                      ? { backgroundColor: 'var(--accent-skill-soft)' }
                      : undefined
                  }
                >
                  <Sparkles
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: 'var(--accent-skill)' }}
                  />
                  <span className="truncate">{skill.skillKey}/SKILL.md</span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );

  return (
    <aside
      aria-label="Drzewo środowiska .opencode"
      className="fixed right-0 lg:right-[480px] top-14 bottom-0 z-26 lg:z-24 flex w-full max-w-[340px] flex-col border-l border-[var(--border-subtle)] bg-[var(--surface-primary)] shadow-2xl"
    >
      {/* Nagłówek */}
      <div className="flex items-start justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
        <div className="min-w-0">
          <h3
            className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] truncate"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Drzewo środowiska
          </h3>
          <p
            className="mt-0.5 font-mono text-[11px] font-medium"
            style={{ color: activeSpaceColor }}
          >
            {activeSpaceLabel}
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

      {/* Zawartość drzewa .opencode (stała kolejność folderów niezależnie od wybranego płótna) */}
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
          {/* Stała pozycja 1: opencode.json (z podświetleniem aktywnej przestrzeni gdy wybrane płótno config) */}
          <div
            className={
              isConfigWorkspace
                ? 'rounded-[2px] border p-2 transition-colors'
                : 'rounded-[2px] border border-transparent px-1 py-0.5 opacity-60 transition-opacity hover:opacity-95'
            }
            style={
              isConfigWorkspace
                ? {
                    backgroundColor: 'var(--tree-active-config-bg)',
                    borderColor: 'var(--accent-config)',
                  }
                : undefined
            }
          >
            {isConfigWorkspace && (
              <div className="mb-1 flex items-center justify-between gap-2 px-1">
                <span
                  className="text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--accent-config)' }}
                >
                  Aktywny obszar edycji
                </span>
                <span className="text-[10px] text-[var(--text-muted)]">json</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => onSelectFile({ kind: 'opencode_json' })}
              className={`flex w-full items-center justify-between gap-2 rounded-[2px] px-2 py-1 text-left transition-colors cursor-pointer ${
                selectedFile.kind === 'opencode_json'
                  ? 'text-[var(--text-primary)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
              }`}
              style={
                selectedFile.kind === 'opencode_json'
                  ? { backgroundColor: 'var(--accent-config-soft)' }
                  : undefined
              }
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <FileJson
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: 'var(--accent-config)' }}
                />
                <span className="truncate">opencode.json</span>
              </span>
              <span className="text-[10px] shrink-0 text-[var(--text-muted)]">baza</span>
            </button>
          </div>

          {/* Stała pozycja 2: package.json */}
          <div className="relative pl-1 opacity-65 transition-opacity hover:opacity-95">
            <span
              aria-hidden="true"
              title="Plik pomocniczy — podgląd tylko do odczytu"
              className="pointer-events-none absolute -left-[17px] top-1/2 flex h-3.5 w-3.5 -translate-y-1/2 items-center justify-center rounded-[2px] bg-[var(--surface-primary)] text-[var(--text-muted)]"
            >
              <Lock className="h-2.5 w-2.5" />
            </span>
            <button
              type="button"
              onClick={() => onSelectFile({ kind: 'package_json' })}
              title="Plik pomocniczy .opencode/package.json — podgląd tylko do odczytu"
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

          {/* Stała pozycja 3: agents/ */}
          {agentsBlock}

          {/* Stała pozycja 4: skills/ */}
          {skillsBlock}

          {/* Stała pozycja 5: opencode-forge/ (konfiguracja samego edytora — ignorowana przez OpenCode) */}
          <div className="rounded-[2px] border border-transparent px-1 py-0.5 opacity-85 transition-opacity hover:opacity-100">
            <button
              type="button"
              onClick={() => setForgeExpanded((prev) => !prev)}
              className="flex w-full items-center justify-between gap-2 rounded-[2px] px-1.5 py-1 text-left font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5 min-w-0">
                {forgeExpanded ? (
                  <ChevronDown className="h-3 w-3 text-[var(--text-muted)] shrink-0" />
                ) : (
                  <ChevronRight className="h-3 w-3 text-[var(--text-muted)] shrink-0" />
                )}
                <Wrench className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                <span className="truncate">opencode-forge/</span>
              </span>
              <span className="text-[10px] font-normal text-[var(--text-muted)] shrink-0">
                edytor
              </span>
            </button>

            {forgeExpanded && (
              <div className="ml-3.5 mt-0.5 border-l border-[var(--border-subtle)] pl-3 space-y-0.5">
                <div className="relative">
                  <span
                    aria-hidden="true"
                    title="Plik konfiguracyjny edytora — podgląd tylko do odczytu"
                    className="pointer-events-none absolute -left-[19px] top-1/2 flex h-3.5 w-3.5 -translate-y-1/2 items-center justify-center rounded-[2px] bg-[var(--surface-primary)] text-[var(--text-muted)]"
                  >
                    <Lock className="h-2.5 w-2.5" />
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectFile({ kind: 'forge_config' })}
                    title="Plik konfiguracyjny edytora — podgląd tylko do odczytu (nie edytuj ręcznie)"
                    className={`flex w-full items-center gap-2 rounded-[2px] px-2 py-1 text-left transition-colors cursor-pointer ${
                      selectedFile.kind === 'forge_config'
                        ? 'bg-[var(--accent-agent-soft)] text-[var(--text-primary)] font-semibold'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <FileJson className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                    <span className="truncate">forge-config.json</span>
                  </button>
                </div>

                <div className="relative">
                  <span
                    aria-hidden="true"
                    title="Plik konfiguracyjny edytora — podgląd tylko do odczytu"
                    className="pointer-events-none absolute -left-[19px] top-1/2 flex h-3.5 w-3.5 -translate-y-1/2 items-center justify-center rounded-[2px] bg-[var(--surface-primary)] text-[var(--text-muted)]"
                  >
                    <Lock className="h-2.5 w-2.5" />
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectFile({ kind: 'forge_schema' })}
                    title="Schemat konfiguracji edytora — podgląd tylko do odczytu (nie edytuj ręcznie)"
                    className={`flex w-full items-center gap-2 rounded-[2px] px-2 py-1 text-left transition-colors cursor-pointer ${
                      selectedFile.kind === 'forge_schema'
                        ? 'bg-[var(--accent-agent-soft)] text-[var(--text-primary)] font-semibold'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <FileJson className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                    <span className="truncate">forge-config.schema.json</span>
                  </button>
                </div>

                <div className="relative">
                  <span
                    aria-hidden="true"
                    title="Plik konfiguracyjny edytora — podgląd tylko do odczytu"
                    className="pointer-events-none absolute -left-[19px] top-1/2 flex h-3.5 w-3.5 -translate-y-1/2 items-center justify-center rounded-[2px] bg-[var(--surface-primary)] text-[var(--text-muted)]"
                  >
                    <Lock className="h-2.5 w-2.5" />
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectFile({ kind: 'forge_readme' })}
                    title="Dokumentacja folderu opencode-forge — podgląd tylko do odczytu (nie edytuj ręcznie)"
                    className={`flex w-full items-center gap-2 rounded-[2px] px-2 py-1 text-left transition-colors cursor-pointer ${
                      selectedFile.kind === 'forge_readme'
                        ? 'bg-[var(--accent-agent-soft)] text-[var(--text-primary)] font-semibold'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                    <span className="truncate">forge-readme.md</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Stała pozycja 6: przytłumione przyszłe foldery środowiska .opencode */}
          <div className="space-y-0.5 opacity-45">
            {OPENCODE_STATIC_EMPTY_DIRS.map((dirName) => (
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
        Kliknij plik na drzewie, aby podejrzeć jego treść. Paczka <span className="font-mono text-[var(--text-secondary)]">.zip</span> zawiera <span className="font-mono text-[var(--text-secondary)]">agents/</span>, <span className="font-mono text-[var(--text-secondary)]">skills/</span> oraz <span className="font-mono text-[var(--text-secondary)]">opencode-forge/</span>.
      </div>
    </aside>
  );
}
