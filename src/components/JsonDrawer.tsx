import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Crosshair,
  Download,
  FileCode2,
  FileJson,
  FileText,
  FolderOutput,
  FolderTree,
  Lock,
  Maximize2,
  PackageOpen,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import {
  FORGE_CONFIG_SCHEMA_STRING,
  FORGE_README_STRING,
} from '../schema/forgeConfig';
import { OPENCODE_PACKAGE_JSON_STRING } from '../schema/opencodeAdapter';
import type {
  GeneratedMarkdownFile,
  GeneratedSkillFile,
  WorkspaceMode,
} from '../types/schema';
import { supportsDirectoryPicker } from '../utils/folderReader';
import type { SelectedEnvironmentFile } from './EnvironmentTreePanel';

interface JsonDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  workspaceMode: WorkspaceMode;
  baseJsonString: string;
  fullJsonString: string;
  forgeConfigString: string;
  markdownFiles: GeneratedMarkdownFile[];
  skillFiles: GeneratedSkillFile[];
  agentCount: number;
  subagentCount: number;
  connectionCount: number;
  selectedFile: SelectedEnvironmentFile;
  selectedFileSeq: number;
  onSelectFile: (file: SelectedEnvironmentFile) => void;
  onFocusNode: (nodeId: string) => void;
  isTreePanelOpen: boolean;
  onToggleTreePanel: () => void;
  onExportJsonFile: () => void;
  onExportZip: () => void;
  onSaveToDiskFolder: () => void;
  onLoadPastedJson: (rawJson: string) => { ok: true } | { ok: false; error: string };
  selectedNodeId: string | null;
  selectedNodePrompt: string | null;
  onChangeNodePrompt: (nodeId: string, nextPrompt: string) => void;
  onOpenPromptModal: (nodeId: string) => void;
  selectedSkillId: string | null;
  selectedSkillContent: string | null;
  onChangeSkillContent: (skillId: string, nextContent: string) => void;
  onOpenSkillModal: (skillId: string) => void;
  configCardsSummary?: Array<{
    id: string;
    label: string;
    enabled: boolean;
    mcpCount: number;
    providerCount: number;
  }>;
}

export function JsonDrawer({
  isOpen,
  onClose,
  workspaceMode,
  baseJsonString,
  fullJsonString,
  forgeConfigString,
  markdownFiles,
  skillFiles,
  agentCount,
  subagentCount,
  connectionCount,
  selectedFile,
  selectedFileSeq,
  onSelectFile,
  onFocusNode,
  isTreePanelOpen,
  onToggleTreePanel,
  onExportJsonFile,
  onExportZip,
  onSaveToDiskFolder,
  onLoadPastedJson,
  selectedNodeId,
  selectedNodePrompt,
  onChangeNodePrompt,
  onOpenPromptModal,
  selectedSkillId,
  selectedSkillContent,
  onChangeSkillContent,
  onOpenSkillModal,
  configCardsSummary = [],
}: JsonDrawerProps) {
  const [activeTab, setActiveTab] = useState<'markdown' | 'json'>('markdown');
  const [mdViewMode, setMdViewMode] = useState<'preview' | 'edit_prompt'>('preview');
  const [jsonMode, setJsonMode] = useState<'base' | 'with_agents' | 'paste'>('base');
  const [pasteInput, setPasteInput] = useState('');
  const [pasteError, setPasteError] = useState<string | null>(null);
  const [confirmJsonExport, setConfirmJsonExport] = useState(false);
  const [copied, setCopied] = useState(false);

  // Po kliknięciu pliku w drzewie środowiska / na liście zawsze przełączamy podgląd na właściwą zakładkę pliku
  useEffect(() => {
    if (selectedFileSeq === 0) return;
    setActiveTab('markdown');
    setMdViewMode('preview');
  }, [selectedFileSeq]);

  // Bezpieczny powrót do podglądu przy przełączeniu przestrzeni na config lub wybraniu pliku tylko do odczytu
  useEffect(() => {
    if (
      workspaceMode === 'config' ||
      selectedFile.kind === 'opencode_json' ||
      selectedFile.kind === 'package_json' ||
      selectedFile.kind === 'forge_config' ||
      selectedFile.kind === 'forge_schema' ||
      selectedFile.kind === 'forge_readme'
    ) {
      setMdViewMode('preview');
    }
  }, [workspaceMode, selectedFile.kind]);

  useEffect(() => {
    if (
      selectedFile.kind === 'agent_md' &&
      markdownFiles.length > 0 &&
      !markdownFiles.some((f) => f.nodeId === selectedFile.nodeId)
    ) {
      onSelectFile({ kind: 'agent_md', nodeId: markdownFiles[0].nodeId });
    } else if (
      selectedFile.kind === 'skill_md' &&
      skillFiles.length > 0 &&
      !skillFiles.some((f) => f.nodeId === selectedFile.skillId)
    ) {
      onSelectFile({ kind: 'skill_md', skillId: skillFiles[0].nodeId });
    }
  }, [markdownFiles, skillFiles, selectedFile, onSelectFile]);

  const handleSelectAgentFromList = (nodeId: string) => {
    setActiveTab('markdown');
    onSelectFile({ kind: 'agent_md', nodeId });
  };

  const handleSelectSkillFromList = (skillId: string) => {
    setActiveTab('markdown');
    onSelectFile({ kind: 'skill_md', skillId });
  };

  if (!isOpen) return null;

  const isAgentsWorkspace = workspaceMode === 'agents';
  const isSkillsWorkspace = workspaceMode === 'skills';
  const isConfigWorkspace = workspaceMode === 'config';

  const activeMdFile =
    selectedFile.kind === 'agent_md'
      ? markdownFiles.find((f) => f.nodeId === selectedFile.nodeId) ?? null
      : null;

  const activeSkillFile =
    selectedFile.kind === 'skill_md'
      ? skillFiles.find((f) => f.nodeId === selectedFile.skillId) ?? null
      : null;

  const isForgeFolderSelected =
    selectedFile.kind === 'forge_config' ||
    selectedFile.kind === 'forge_schema' ||
    selectedFile.kind === 'forge_readme';

  const isPackageFileSelected = selectedFile.kind === 'package_json';

  const isReadOnlyLockedFile = isPackageFileSelected || isForgeFolderSelected;

  const workspaceAccent = isConfigWorkspace
    ? 'var(--accent-config)'
    : isSkillsWorkspace
      ? 'var(--accent-skill)'
      : 'var(--accent-agent)';

  const workspaceAccentSoft = isConfigWorkspace
    ? 'var(--accent-config-soft)'
    : isSkillsWorkspace
      ? 'var(--accent-skill-soft)'
      : 'var(--accent-agent-soft)';

  const previewTitle =
    selectedFile.kind === 'opencode_json'
      ? '.opencode/opencode.json (baza)'
      : selectedFile.kind === 'package_json'
        ? '.opencode/package.json'
        : selectedFile.kind === 'forge_config'
          ? '.opencode/opencode-forge/forge-config.json'
          : selectedFile.kind === 'forge_schema'
            ? '.opencode/opencode-forge/forge-config.schema.json'
            : selectedFile.kind === 'forge_readme'
              ? '.opencode/opencode-forge/forge-readme.md'
              : selectedFile.kind === 'skill_md'
                ? activeSkillFile?.archivePath ?? '.opencode/skills/'
                : selectedFile.kind === 'agent_md'
                  ? activeMdFile?.archivePath ?? '.opencode/agents/'
                  : isConfigWorkspace
                    ? '.opencode/opencode.json (baza)'
                    : isSkillsWorkspace
                      ? '.opencode/skills/'
                      : '.opencode/agents/';

  const previewContent =
    selectedFile.kind === 'opencode_json'
      ? baseJsonString
      : selectedFile.kind === 'package_json'
        ? OPENCODE_PACKAGE_JSON_STRING
        : selectedFile.kind === 'forge_config'
          ? forgeConfigString
          : selectedFile.kind === 'forge_schema'
            ? FORGE_CONFIG_SCHEMA_STRING
            : selectedFile.kind === 'forge_readme'
              ? FORGE_README_STRING
              : selectedFile.kind === 'skill_md'
                ? activeSkillFile?.content ?? ''
                : selectedFile.kind === 'agent_md'
                  ? activeMdFile?.content ?? ''
                  : isConfigWorkspace
                    ? baseJsonString
                    : '';

  const activeJsonPreview =
    jsonMode === 'with_agents' ? fullJsonString : baseJsonString;

  const handleCopyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadSingleMd = (mdFile: GeneratedMarkdownFile) => {
    const blob = new Blob([mdFile.content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${mdFile.agentKey}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadSingleSkill = (skillFile: GeneratedSkillFile) => {
    const blob = new Blob([skillFile.content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${skillFile.skillKey}-SKILL.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleApplyPaste = () => {
    const result = onLoadPastedJson(pasteInput);
    if (result.ok) {
      setPasteError(null);
      setPasteInput('');
      setJsonMode('with_agents');
    } else {
      setPasteError(result.error);
    }
  };

  const canEditSkillMd =
    isSkillsWorkspace &&
    selectedFile.kind === 'skill_md' &&
    activeSkillFile !== null &&
    selectedSkillId === activeSkillFile.nodeId &&
    selectedSkillContent !== null;

  const canEditAgentMd =
    isAgentsWorkspace &&
    selectedFile.kind === 'agent_md' &&
    activeMdFile !== null &&
    selectedNodeId === activeMdFile.nodeId &&
    selectedNodePrompt !== null;

  return (
    <aside
      aria-label="Środowisko .opencode i eksport"
      className="fixed right-0 top-14 bottom-0 z-25 flex w-full max-w-[480px] flex-col border-l border-[var(--border-subtle)] bg-[var(--surface-primary)] shadow-2xl"
    >
      {/* Nagłówek */}
      <div className="space-y-2 border-b border-[var(--border-subtle)] px-5 py-3">
        <div className="flex items-center justify-between gap-2">
          <h2
            className="text-base font-bold uppercase tracking-wider text-[var(--text-primary)]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Środowisko .opencode
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij panel wyników"
            className="shrink-0 rounded-[2px] p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
            <span>{agentCount} Agenci</span>
            <span aria-hidden="true">·</span>
            <span>{subagentCount} Subagenci</span>
            <span aria-hidden="true">·</span>
            <span>{skillFiles.length} Skille</span>
            <span aria-hidden="true">·</span>
            <span>{connectionCount} Relacje</span>
          </div>

          <button
            type="button"
            onClick={onToggleTreePanel}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-[2px] border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap hover:text-[var(--text-primary)]"
            style={
              isTreePanelOpen
                ? {
                    borderColor: workspaceAccent,
                    backgroundColor: workspaceAccentSoft,
                    color: 'var(--text-primary)',
                  }
                : {
                    borderColor: 'var(--border-strong)',
                    backgroundColor: 'var(--surface-inset)',
                    color: 'var(--text-secondary)',
                  }
            }
          >
            <FolderTree className="h-3.5 w-3.5" style={{ color: isTreePanelOpen ? workspaceAccent : undefined }} />
            <span>Zobacz drzewo środowiska</span>
          </button>
        </div>
      </div>

      {/* Zakładki: Pliki .md (lista agentów) vs opencode.json */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-5 py-2.5">
        <div className="flex items-center gap-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-0.5 font-mono">
          <button
            type="button"
            onClick={() => setActiveTab('markdown')}
            className={`rounded-[1px] px-3 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'markdown'
                ? 'bg-[var(--surface-elevated)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
            style={
              activeTab === 'markdown'
                ? {
                    color: isReadOnlyLockedFile ? 'var(--text-primary)' : workspaceAccent,
                  }
                : undefined
            }
          >
            {isForgeFolderSelected
              ? 'opencode-forge/ (3)'
              : isPackageFileSelected
                ? 'package.json'
                : isSkillsWorkspace
                  ? `Skille .md (${skillFiles.length})`
                  : isConfigWorkspace
                    ? 'Pliki konfiguracji'
                    : `Agenci .md (${markdownFiles.length})`}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('json')}
            className={`rounded-[1px] px-3 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'json'
                ? 'bg-[var(--surface-elevated)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
            style={
              activeTab === 'json'
                ? { color: 'var(--accent-config)' }
                : undefined
            }
          >
            opencode.json
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            handleCopyText(
              activeTab === 'markdown' ? previewContent : activeJsonPreview
            )
          }
          title={
            activeTab === 'markdown'
              ? `Skopiuj do schowka pełną treść aktualnie podglądanego pliku (${previewTitle}), aby wkleić ją bezpośrednio w swoim projekcie lub edytorze.`
              : jsonMode === 'with_agents'
                ? 'Skopiuj do schowka zawartość pliku opencode.json z definicjami agentów, aby szybko wkleić go do projektu.'
                : 'Skopiuj do schowka zawartość bazowego pliku opencode.json.'
          }
          aria-label="Skopiuj zawartość aktualnie podglądanego pliku do schowka"
          className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-subtle)] px-2.5 py-1 font-mono text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer whitespace-nowrap"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[var(--status-allow)]" />
              <span>Skopiowano</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Kopiuj</span>
            </>
          )}
        </button>
      </div>

      {/* Zawartość zakładki */}
      {activeTab === 'markdown' ? (
        <div className="flex flex-1 flex-col gap-3 overflow-hidden p-4">
          {/* Lista plików w zależności od wybranego folderu zablokowanego lub aktywnego płótna */}
          <div className="max-h-48 overflow-y-auto rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-1.5">
            {isForgeFolderSelected ? (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => onSelectFile({ kind: 'forge_config' })}
                  className={`flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-left font-mono text-xs transition-colors cursor-pointer ${
                    selectedFile.kind === 'forge_config'
                      ? 'border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--text-primary)] font-semibold'
                      : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <Lock className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                    <Wrench className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                    <span className="truncate">opencode-forge/forge-config.json</span>
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)] shrink-0">edytor</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectFile({ kind: 'forge_schema' })}
                  className={`flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-left font-mono text-xs transition-colors cursor-pointer ${
                    selectedFile.kind === 'forge_schema'
                      ? 'border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--text-primary)] font-semibold'
                      : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <Lock className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                    <FileJson className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                    <span className="truncate">opencode-forge/forge-config.schema.json</span>
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)] shrink-0">schema</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectFile({ kind: 'forge_readme' })}
                  className={`flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-left font-mono text-xs transition-colors cursor-pointer ${
                    selectedFile.kind === 'forge_readme'
                      ? 'border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--text-primary)] font-semibold'
                      : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <Lock className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                    <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                    <span className="truncate">opencode-forge/forge-readme.md</span>
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)] shrink-0">opis</span>
                </button>
              </div>
            ) : isPackageFileSelected ? (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => onSelectFile({ kind: 'package_json' })}
                  className="flex w-full items-center justify-between gap-2 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-left font-mono text-xs font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <Lock className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                    <FileJson className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                    <span className="truncate">package.json</span>
                  </span>
                  <span className="text-[10px] font-normal text-[var(--text-muted)] shrink-0">
                    npm · tylko do odczytu
                  </span>
                </button>
              </div>
            ) : isConfigWorkspace ? (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => onSelectFile({ kind: 'opencode_json' })}
                  className={`flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-left font-mono text-xs transition-colors cursor-pointer ${
                    selectedFile.kind === 'opencode_json'
                      ? 'text-[var(--text-primary)] font-semibold'
                      : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]'
                  }`}
                  style={
                    selectedFile.kind === 'opencode_json'
                      ? {
                          borderColor: 'var(--accent-config)',
                          backgroundColor: 'var(--accent-config-soft)',
                        }
                      : undefined
                  }
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <FileJson
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: 'var(--accent-config)' }}
                    />
                    <span className="truncate">opencode.json</span>
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)] shrink-0">baza</span>
                </button>

                {configCardsSummary.map((card) => (
                  <div
                    key={card.id}
                    className="flex items-center justify-between gap-2 rounded-[2px] border border-transparent px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]"
                  >
                    <span className="inline-flex min-w-0 items-center gap-2">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{
                          backgroundColor: card.enabled
                            ? 'var(--status-allow)'
                            : 'var(--text-muted)',
                        }}
                      />
                      <span className="truncate">{card.label}</span>
                      <span className="shrink-0 text-[10px] text-[var(--text-muted)] tabular-nums">
                        {card.enabled ? 'ON' : 'OFF'}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onFocusNode(card.id)}
                      title={`Wycentruj widok płótna na karcie ${card.label}`}
                      aria-label={`Wycentruj widok na karcie ${card.label}`}
                      className="rounded-[2px] p-1 text-[var(--text-muted)] hover:text-[var(--accent-config)] cursor-pointer shrink-0"
                    >
                      <Crosshair className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : isSkillsWorkspace ? (
              skillFiles.length === 0 ? (
                <div className="px-3 py-4 text-center font-mono text-xs text-[var(--text-muted)]">
                  Brak kart skilli na płótnie.
                </div>
              ) : (
                <div className="space-y-1">
                  {skillFiles.map((skill) => {
                    const isActive =
                      selectedFile.kind === 'skill_md' &&
                      selectedFile.skillId === skill.nodeId;
                    const customHex = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(
                      skill.color
                    )
                      ? skill.color
                      : null;
                    return (
                      <div
                        key={skill.nodeId}
                        className={`flex items-stretch justify-between gap-2 overflow-hidden rounded-[2px] border pr-2.5 transition-colors ${
                          customHex ? 'pl-0' : 'pl-2.5'
                        } ${
                          isActive
                            ? 'bg-[var(--surface-elevated)]'
                            : 'border-transparent hover:bg-[var(--surface-hover)]'
                        }`}
                        style={
                          isActive
                            ? {
                                borderColor: customHex ?? 'var(--accent-skill)',
                                backgroundColor: 'var(--accent-skill-soft)',
                              }
                            : undefined
                        }
                      >
                        <div className="flex min-w-0 flex-1 items-stretch gap-2">
                          {customHex && (
                            <span
                              aria-hidden="true"
                              className="w-[4px] shrink-0 self-stretch"
                              style={{ backgroundColor: customHex }}
                            />
                          )}
                          <button
                            type="button"
                            onClick={() => handleSelectSkillFromList(skill.nodeId)}
                            className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left cursor-pointer"
                          >
                            <Sparkles
                              className="h-3.5 w-3.5 shrink-0"
                              style={{ color: customHex ?? 'var(--accent-skill)' }}
                            />
                            <span className="truncate font-mono text-xs font-medium text-[var(--text-primary)]">
                              {skill.relativePath}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                              {skill.triggers.length} trig.
                            </span>
                          </button>
                        </div>

                        <div className="flex items-center gap-0.5 py-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab('markdown');
                              onFocusNode(skill.nodeId);
                            }}
                            title={`Wycentruj widok płótna na skillu ${skill.skillKey}`}
                            aria-label={`Wycentruj widok na skillu ${skill.skillKey}`}
                            className="rounded-[2px] p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-inset)] hover:text-[var(--accent-skill)] cursor-pointer"
                          >
                            <Crosshair className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDownloadSingleSkill(skill)}
                            title={`Pobierz ${skill.skillKey}-SKILL.md`}
                            aria-label={`Pobierz ${skill.skillKey}-SKILL.md`}
                            className="rounded-[2px] p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-inset)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : markdownFiles.length === 0 ? (
              <div className="px-3 py-4 text-center font-mono text-xs text-[var(--text-muted)]">
                Brak kart agentów na płótnie.
              </div>
            ) : (
              <div className="space-y-1">
                {markdownFiles.map((file) => {
                  const isActive =
                    selectedFile.kind === 'agent_md' &&
                    selectedFile.nodeId === file.nodeId;
                  const accentColor =
                    file.mode === 'subagent'
                      ? 'var(--accent-subagent)'
                      : 'var(--accent-agent)';
                  const customHex = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(
                    file.color
                  )
                    ? file.color
                    : null;
                  return (
                    <div
                      key={file.nodeId}
                      className={`flex items-stretch justify-between gap-2 overflow-hidden rounded-[2px] border pr-2.5 transition-colors ${
                        customHex ? 'pl-0' : 'pl-2.5'
                      } ${isActive ? '' : 'border-transparent hover:bg-[var(--surface-hover)]'}`}
                      style={
                        isActive
                          ? {
                              borderColor: customHex ?? accentColor,
                              backgroundColor: 'var(--accent-agent-soft)',
                            }
                          : undefined
                      }
                    >
                      <div className="flex min-w-0 flex-1 items-stretch gap-2">
                        {customHex && (
                          <span
                            aria-hidden="true"
                            className="w-[4px] shrink-0 self-stretch"
                            style={{ backgroundColor: customHex }}
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => handleSelectAgentFromList(file.nodeId)}
                          className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left cursor-pointer"
                        >
                          <FileCode2
                            className="h-3.5 w-3.5 shrink-0"
                            style={{ color: accentColor }}
                          />
                          <span className="truncate font-mono text-xs font-medium text-[var(--text-primary)]">
                            {file.relativePath}
                          </span>
                          <span
                            className="shrink-0 font-mono text-[10px] uppercase"
                            style={{ color: accentColor }}
                          >
                            {file.mode}
                          </span>
                        </button>
                      </div>

                      <div className="flex items-center gap-0.5 py-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('markdown');
                            onFocusNode(file.nodeId);
                          }}
                          title={`Wycentruj widok płótna na karcie ${file.agentKey}`}
                          aria-label={`Wycentruj widok na karcie ${file.agentKey}`}
                          className="rounded-[2px] p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-inset)] hover:text-[var(--accent-primary)] cursor-pointer"
                        >
                          <Crosshair className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDownloadSingleMd(file)}
                          title={`Pobierz ${file.agentKey}.md`}
                          aria-label={`Pobierz ${file.agentKey}.md`}
                          className="rounded-[2px] p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-inset)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Podgląd definicji wybranego pliku (.md agenta albo SKILL.md) */}
          <div className="flex flex-1 flex-col overflow-hidden rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)]">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-3 py-1.5 font-mono text-[11px] font-medium text-[var(--text-secondary)]">
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate">{previewTitle}</span>
                {isReadOnlyLockedFile && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-1.5 py-0.5 text-[10px] font-normal text-[var(--text-muted)]">
                    <Lock className="h-2.5 w-2.5" />
                    <span>tylko do odczytu</span>
                  </span>
                )}
              </div>

              {canEditSkillMd && selectedSkillId ? (
                <div className="flex items-center gap-1 shrink-0">
                  <div className="inline-flex items-center rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] p-0.5 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setMdViewMode('preview')}
                      className={`rounded-[1px] px-1.5 py-0.5 transition-colors cursor-pointer ${
                        mdViewMode === 'preview'
                          ? 'font-semibold'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                      style={
                        mdViewMode === 'preview'
                          ? {
                              backgroundColor: 'var(--accent-skill-soft)',
                              color: 'var(--accent-skill)',
                            }
                          : undefined
                      }
                    >
                      Podgląd SKILL.md
                    </button>
                    <button
                      type="button"
                      onClick={() => setMdViewMode('edit_prompt')}
                      className={`rounded-[1px] px-1.5 py-0.5 transition-colors cursor-pointer ${
                        mdViewMode === 'edit_prompt'
                          ? 'font-semibold'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                      style={
                        mdViewMode === 'edit_prompt'
                          ? {
                              backgroundColor: 'var(--accent-skill-soft)',
                              color: 'var(--accent-skill)',
                            }
                          : undefined
                      }
                    >
                      Edytuj treść
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenSkillModal(selectedSkillId)}
                    title="Otwórz edytor skilla w dużym oknie modalnym"
                    aria-label="Otwórz edytor skilla w dużym oknie modalnym"
                    className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] p-1 text-[var(--text-muted)] transition-colors hover:border-[var(--accent-skill)] hover:text-[var(--accent-skill)] cursor-pointer"
                  >
                    <Maximize2 className="h-3 w-3" />
                  </button>
                </div>
              ) : canEditAgentMd && selectedNodeId ? (
                <div className="flex items-center gap-1 shrink-0">
                  <div className="inline-flex items-center rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] p-0.5 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setMdViewMode('preview')}
                      className={`rounded-[1px] px-1.5 py-0.5 transition-colors cursor-pointer ${
                        mdViewMode === 'preview'
                          ? 'bg-[var(--accent-agent-soft)] text-[var(--accent-primary)] font-semibold'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      Podgląd .md
                    </button>
                    <button
                      type="button"
                      onClick={() => setMdViewMode('edit_prompt')}
                      className={`rounded-[1px] px-1.5 py-0.5 transition-colors cursor-pointer ${
                        mdViewMode === 'edit_prompt'
                          ? 'bg-[var(--accent-agent-soft)] text-[var(--accent-primary)] font-semibold'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      Edytuj prompt
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenPromptModal(selectedNodeId)}
                    title="Otwórz edytor promptu w dużym oknie modalnym"
                    aria-label="Otwórz edytor promptu w dużym oknie modalnym"
                    className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] p-1 text-[var(--text-muted)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
                  >
                    <Maximize2 className="h-3 w-3" />
                  </button>
                </div>
              ) : null}
            </div>

            {canEditSkillMd &&
            mdViewMode === 'edit_prompt' &&
            selectedSkillId &&
            selectedSkillContent !== null ? (
              <div className="flex flex-1 flex-col overflow-hidden">
                <textarea
                  value={selectedSkillContent}
                  onChange={(e) => onChangeSkillContent(selectedSkillId, e.target.value)}
                  placeholder="Wpisz treść instrukcji Markdown pliku SKILL.md..."
                  aria-label="Edytor treści SKILL.md w panelu bocznym"
                  className="flex-1 w-full resize-none bg-transparent p-3 font-mono text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                />
                <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-3 py-1 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                  <span>Synchronizacja na żywo z kartą skilla i SKILL.md</span>
                  <span>{selectedSkillContent.length} zn.</span>
                </div>
              </div>
            ) : canEditAgentMd &&
              mdViewMode === 'edit_prompt' &&
              selectedNodeId &&
              selectedNodePrompt !== null ? (
              <div className="flex flex-1 flex-col overflow-hidden">
                <textarea
                  value={selectedNodePrompt}
                  onChange={(e) => onChangeNodePrompt(selectedNodeId, e.target.value)}
                  placeholder="Wpisz lub zmień instrukcję systemową promptu Markdown dla wybranego agenta..."
                  aria-label="Edytor promptu w panelu bocznym"
                  className="flex-1 w-full resize-none bg-transparent p-3 font-mono text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                />
                <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-3 py-1 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                  <span>Synchronizacja na żywo z kartą i plikiem .md</span>
                  <span>{selectedNodePrompt.length} zn.</span>
                </div>
              </div>
            ) : (
              <pre
                className="flex-1 overflow-auto p-3 text-xs leading-relaxed text-[var(--text-secondary)] tabular-nums"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                <code>{previewContent}</code>
              </pre>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-3 overflow-hidden p-4">
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
            <button
              type="button"
              onClick={() => {
                setJsonMode('base');
                setPasteError(null);
              }}
              className={`rounded-[2px] border px-2.5 py-1 transition-colors cursor-pointer whitespace-nowrap ${
                jsonMode === 'base'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-agent-soft)] text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Bazowy (.zip)
            </button>
            <button
              type="button"
              onClick={() => {
                setJsonMode('with_agents');
                setPasteError(null);
              }}
              className={`rounded-[2px] border px-2.5 py-1 transition-colors cursor-pointer whitespace-nowrap ${
                jsonMode === 'with_agents'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-agent-soft)] text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Z agentami (tylko .json)
            </button>
            <button
              type="button"
              onClick={() => setJsonMode('paste')}
              className={`rounded-[2px] border px-2.5 py-1 transition-colors cursor-pointer whitespace-nowrap ${
                jsonMode === 'paste'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-agent-soft)] text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Wklej JSON
            </button>
          </div>

          {jsonMode === 'base' && (
            <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
              W paczce <span className="font-mono text-[var(--text-primary)]">.opencode (.zip)</span> plik{' '}
              <span className="font-mono text-[var(--text-primary)]">opencode.json</span> nie powiela definicji agentów — wszyscy agenci są zapisywani w osobnych plikach{' '}
              <span className="font-mono text-[var(--text-primary)]">agents/*.md</span>.
            </div>
          )}

          {jsonMode === 'with_agents' && (
            <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
              Podgląd wariantu jednoplikowego. Użyj przycisku <span className="font-mono text-[var(--text-primary)]">.json</span> poniżej, aby pobrać wyłącznie ten plik (bez plików <span className="font-mono text-[var(--text-primary)]">.md</span>).
            </div>
          )}

          {jsonMode !== 'paste' ? (
            <pre
              className="flex-1 overflow-auto rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3.5 text-xs leading-relaxed text-[var(--text-secondary)] tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              <code>{activeJsonPreview}</code>
            </pre>
          ) : (
            <div className="flex flex-1 flex-col gap-3">
              <textarea
                value={pasteInput}
                onChange={(e) => {
                  setPasteInput(e.target.value);
                  if (pasteError) setPasteError(null);
                }}
                placeholder='{ "$schema": "https://opencode.ai/config.json", "agent": { ... } }'
                className="flex-1 w-full resize-none rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3 font-mono text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              {pasteError && (
                <div className="rounded-[2px] border border-[var(--status-deny)] bg-[var(--surface-inset)] px-3 py-2 text-xs text-[var(--status-deny)]">
                  {pasteError}
                </div>
              )}
              <button
                type="button"
                onClick={handleApplyPaste}
                disabled={!pasteInput.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-[2px] px-4 py-2 font-mono text-xs font-semibold transition-opacity disabled:opacity-40 cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary-fg)',
                }}
              >
                <FileCode2 className="h-4 w-4" />
                <span>Załaduj na płótno</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Stopka eksportu */}
      <div className="space-y-2 border-t border-[var(--border-subtle)] px-5 py-3.5">
        {confirmJsonExport && (
          <div className="rounded-[2px] border border-[var(--status-ask)] bg-[var(--surface-inset)] p-3 text-xs leading-relaxed text-[var(--text-primary)]">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-ask)]" />
              <div className="space-y-2">
                <p className="font-semibold">
                  Pobierasz konfigurację agentów w postaci pliku opencode.json
                </p>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Ten eksport zapisuje wyłącznie pojedynczy plik <span className="font-mono text-[var(--text-primary)]">opencode.json</span> z agentami w środku — bez plików <span className="font-mono text-[var(--text-primary)]">.md</span>, aby nie powielać konfiguracji.
                </p>
                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      onExportJsonFile();
                      setConfirmJsonExport(false);
                    }}
                    className="rounded-[2px] px-3 py-1.5 font-mono text-[11px] font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-primary-fg)',
                    }}
                  >
                    Pobierz tylko opencode.json
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmJsonExport(false)}
                    className="rounded-[2px] border border-[var(--border-subtle)] px-3 py-1.5 font-mono text-[11px] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
                  >
                    Anuluj
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setConfirmJsonExport(false);
              onExportZip();
            }}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[2px] px-3 py-2 font-mono text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-fg)',
            }}
          >
            <PackageOpen className="h-3.5 w-3.5" />
            <span>Pobierz środowisko .opencode (.zip)</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmJsonExport((prev) => !prev)}
            title="Pobierz wyłącznie pojedynczy plik opencode.json z zapisaną konfiguracją agentów"
            className={`inline-flex items-center justify-center gap-1.5 rounded-[2px] border px-3 py-2 font-mono text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              confirmJsonExport
                ? 'border-[var(--status-ask)] bg-[var(--surface-elevated)] text-[var(--text-primary)]'
                : 'border-[var(--border-strong)] bg-[var(--surface-inset)] text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
            }`}
          >
            <Download className="h-3.5 w-3.5" />
            <span>.json</span>
          </button>
        </div>

        {supportsDirectoryPicker() && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSaveToDiskFolder}
              title="Zapisz strukturę .opencode (pliki .md + bazowy opencode.json + opencode-forge) bezpośrednio do folderu na dysku"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-transparent px-3 py-1.5 font-mono text-xs text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer whitespace-nowrap"
            >
              <FolderOutput className="h-3.5 w-3.5" />
              <span>Zapisz do folderu</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
