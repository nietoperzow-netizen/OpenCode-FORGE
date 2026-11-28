import { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FileCode2,
  FileJson,
  FileText,
  Folder,
  FolderOpen,
  Layers,
  RefreshCw,
  X,
} from 'lucide-react';
import type { MarkdownFileInput } from '../schema/opencodeAdapter';
import type { WorkspaceFileNode } from '../types/schema';
import {
  buildTreeFromFileList,
  collectAgentMarkdownFiles,
  findForgeConfigJsonNode,
  findOpenCodeConfigJsonNode,
  pickFolderViaSystemDialog,
  readWorkspaceFileText,
  supportsDirectoryPicker,
  type FolderScanResult,
} from '../utils/folderReader';

interface FolderExplorerDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeAgentKey?: string | null;
  onSelectAgentKeyFromDisk?: (agentKey: string) => void;
  onLoadJsonFromDisk: (
    rawText: string,
    fileName: string,
    rawForgeConfig?: string | null
  ) => { ok: true; notice?: string } | { ok: false; error: string };
  onLoadMarkdownTeamFromDisk: (
    files: MarkdownFileInput[],
    sourceLabel: string,
    rawForgeConfig?: string | null
  ) => { ok: true; notice?: string } | { ok: false; error: string };
}

export function FolderExplorerDrawer({
  isOpen,
  onClose,
  activeAgentKey,
  onSelectAgentKeyFromDisk,
  onLoadJsonFromDisk,
  onLoadMarkdownTeamFromDisk,
}: FolderExplorerDrawerProps) {
  const [scanResult, setScanResult] = useState<FolderScanResult | null>(null);
  const [expandedDirs, setExpandedDirs] = useState<Set<string>>(new Set());
  const [selectedFilePath, setSelectedFilePath] = useState<string | null>(null);
  const [importMenuOpen, setImportMenuOpen] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [rawFilePreview, setRawFilePreview] = useState<{
    name: string;
    content: string;
    statusMessage?: string;
    isError?: boolean;
  } | null>(null);
  const [isScanning, setIsScanning] = useState(false);

  const dirInputRef = useRef<HTMLInputElement | null>(null);
  const jsonFileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const collectInitialExpanded = (nodes: WorkspaceFileNode[]): Set<string> => {
    const next = new Set<string>();
    const visit = (list: WorkspaceFileNode[]) => {
      for (const node of list) {
        if (node.kind === 'directory') {
          next.add(node.id);
          if (node.children) visit(node.children);
        }
      }
    };
    visit(nodes);
    return next;
  };

  const readForgeConfigFromTree = async (
    nodes: WorkspaceFileNode[]
  ): Promise<string | null> => {
    const forgeNode = findForgeConfigJsonNode(nodes);
    if (!forgeNode) return null;
    try {
      return await readWorkspaceFileText(forgeNode);
    } catch {
      return null;
    }
  };

  const applyScannedWorkspace = async (result: FolderScanResult) => {
    setScanResult(result);
    setExpandedDirs(collectInitialExpanded(result.tree));
    setSelectedFilePath(null);

    const rawForgeConfig = await readForgeConfigFromTree(result.tree);

    // Jeśli wskazany folder zawiera agentów w `agents/` lub plik `opencode.json`, automatycznie załaduj na płótno
    const agentMdNodes = collectAgentMarkdownFiles(result.tree, result.rootName);
    if (agentMdNodes.length > 0) {
      const inputs: MarkdownFileInput[] = await Promise.all(
        agentMdNodes.map(async (node) => ({
          relativePath: node.path,
          content: await readWorkspaceFileText(node),
        }))
      );
      const res = onLoadMarkdownTeamFromDisk(inputs, result.rootName, rawForgeConfig);
      setRawFilePreview({
        name: result.rootName,
        content: '',
        statusMessage: res.ok
          ? res.notice
            ? `Odczytano środowisko ${result.rootName} (${inputs.length} kart z agents/). ${res.notice}`
            : `Odczytano środowisko ${result.rootName} i załadowano ${inputs.length} kart z agents/ na płótno.`
          : res.error,
        isError: !res.ok,
      });
      return;
    }

    const configNode = findOpenCodeConfigJsonNode(result.tree);
    if (configNode) {
      const text = await readWorkspaceFileText(configNode);
      const res = onLoadJsonFromDisk(text, configNode.name, rawForgeConfig);
      setRawFilePreview({
        name: configNode.name,
        content: text,
        statusMessage: res.ok
          ? res.notice
            ? `Odczytano ${configNode.name}. ${res.notice}`
            : `Odczytano ${configNode.name} i odtworzono karty na płótnie.`
          : res.error,
        isError: !res.ok,
      });
    }
  };

  const handlePickFolder = async () => {
    setImportMenuOpen(false);
    setRawFilePreview(null);
    if (supportsDirectoryPicker()) {
      try {
        setIsScanning(true);
        const result = await pickFolderViaSystemDialog();
        await applyScannedWorkspace(result);
        setIsScanning(false);
        return;
      } catch (err) {
        setIsScanning(false);
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }
    dirInputRef.current?.click();
  };

  const handlePickJsonFile = () => {
    setImportMenuOpen(false);
    jsonFileInputRef.current?.click();
  };

  const processSingleJsonFile = async (file: File) => {
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.json') && !lower.endsWith('.jsonc')) {
      setRawFilePreview({
        name: file.name,
        content: '',
        statusMessage:
          'W trybie pojedynczego pliku obsługiwane są wyłącznie pliki .json lub .jsonc (np. opencode.json).',
        isError: true,
      });
      return;
    }

    try {
      const text = await file.text();
      const res = onLoadJsonFromDisk(text, file.name);
      setSelectedFilePath(file.name);
      setScanResult({
        rootName: file.name,
        tree: [
          {
            id: `file_${file.name}`,
            name: file.name,
            path: file.name,
            kind: 'file',
            ext: 'json',
            file,
          },
        ],
        jsonCount: 1,
        mdCount: 0,
        agentMdCount: 0,
        totalFiles: 1,
      });
      setRawFilePreview({
        name: file.name,
        content: text,
        statusMessage: res.ok
          ? `Wczytano plik ${file.name} i odtworzono konfigurację agentów na płótnie.`
          : res.error,
        isError: !res.ok,
      });
    } catch {
      setRawFilePreview({
        name: file.name,
        content: '',
        statusMessage: 'Nie udało się odczytać wybranego pliku .json.',
        isError: true,
      });
    }
  };

  const handleSingleJsonInputChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processSingleJsonFile(file);
    e.target.value = '';
  };

  const handleFallbackDirectoryChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const result = buildTreeFromFileList(files);
    setRawFilePreview(null);
    await applyScannedWorkspace(result);
    e.target.value = '';
  };

  const handleDropOnDrawer = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer.files;
    if (!files || files.length === 0) return;

    if (files.length === 1) {
      await processSingleJsonFile(files[0]);
    } else {
      const jsonCandidate = Array.from(files).find(
        (f) =>
          f.name.toLowerCase() === 'opencode.json' ||
          f.name.toLowerCase() === 'opencode.jsonc' ||
          f.name.toLowerCase().endsWith('.json') ||
          f.name.toLowerCase().endsWith('.jsonc')
      );
      if (jsonCandidate) {
        await processSingleJsonFile(jsonCandidate);
      } else {
        setRawFilePreview({
          name: 'Upuszczone pliki',
          content: '',
          statusMessage:
            'Upuszczając pojedynczy plik wybierz opencode.json (.jsonc). Aby wczytać całe środowisko .opencode, użyj przycisku importu folderu.',
          isError: true,
        });
      }
    }
  };

  const toggleDir = (dirId: string) => {
    setExpandedDirs((prev) => {
      const next = new Set(prev);
      if (next.has(dirId)) {
        next.delete(dirId);
      } else {
        next.add(dirId);
      }
      return next;
    });
  };

  const handleLoadAgentsFromScannedTree = async () => {
    if (!scanResult) return;
    const agentMdNodes = collectAgentMarkdownFiles(
      scanResult.tree,
      scanResult.rootName
    );
    if (agentMdNodes.length === 0) return;

    try {
      const inputs: MarkdownFileInput[] = await Promise.all(
        agentMdNodes.map(async (node) => ({
          relativePath: node.path,
          content: await readWorkspaceFileText(node),
        }))
      );
      const rawForgeConfig = await readForgeConfigFromTree(scanResult.tree);
      const res = onLoadMarkdownTeamFromDisk(inputs, scanResult.rootName, rawForgeConfig);
      setRawFilePreview({
        name: `${scanResult.rootName} (${inputs.length} agentów)`,
        content: '',
        statusMessage: res.ok
          ? res.notice
            ? `Załadowano ${inputs.length} plików z agents/. ${res.notice}`
            : `Załadowano ${inputs.length} plików z agents/ na płótno.`
          : res.error,
        isError: !res.ok,
      });
    } catch {
      setRawFilePreview({
        name: scanResult.rootName,
        content: '',
        statusMessage: 'Błąd odczytu plików .md z katalogu agents/.',
        isError: true,
      });
    }
  };

  const handleSelectFile = async (node: WorkspaceFileNode) => {
    setSelectedFilePath(node.path);

    if (node.ext === 'md' && onSelectAgentKeyFromDisk) {
      const isAgentFile =
        node.path.toLowerCase().includes('agents/') ||
        scanResult?.rootName.toLowerCase() === 'agents';
      if (isAgentFile) {
        const keyFromFile = node.name.replace(/\.md$/i, '');
        onSelectAgentKeyFromDisk(keyFromFile);
      }
    }

    try {
      const text = await readWorkspaceFileText(node);
      if (node.ext === 'json') {
        const isConfigFile =
          node.name.toLowerCase() === 'opencode.json' ||
          node.name.toLowerCase() === 'opencode.jsonc';
        if (isConfigFile) {
          const rawForgeConfig = scanResult
            ? await readForgeConfigFromTree(scanResult.tree)
            : undefined;
          const loadAttempt = onLoadJsonFromDisk(text, node.name, rawForgeConfig);
          setRawFilePreview({
            name: node.name,
            content: text,
            statusMessage: loadAttempt.ok
              ? loadAttempt.notice
                ? `Wczytano konfigurację z ${node.name}. ${loadAttempt.notice}`
                : `Wczytano konfigurację z ${node.name}.`
              : `${loadAttempt.error} Poniżej podgląd pliku.`,
            isError: !loadAttempt.ok,
          });
        } else {
          setRawFilePreview({
            name: node.path,
            content: text,
            statusMessage: 'Podgląd pliku JSON ze środowiska .opencode.',
            isError: false,
          });
        }
      } else if (node.ext === 'md') {
        setRawFilePreview({
          name: node.path,
          content: text,
          statusMessage:
            node.path.toLowerCase().includes('agents/') ||
            scanResult?.rootName.toLowerCase() === 'agents'
              ? `Podgląd pliku ${node.name} z dysku (zsynchronizowano zaznaczenie z kartą na płótnie).`
              : 'Podgląd pliku Markdown spoza katalogu agents/.',
          isError: false,
        });
      } else {
        setRawFilePreview({
          name: node.path,
          content: text,
          statusMessage: 'Podgląd pliku z folderu .opencode.',
          isError: false,
        });
      }
    } catch {
      setRawFilePreview({
        name: node.name,
        content: '',
        statusMessage: 'Nie udało się odczytać zawartości pliku.',
        isError: true,
      });
    }
  };

  const renderTree = (nodes: WorkspaceFileNode[], depth = 0) => {
    return nodes.map((node) => {
      if (node.kind === 'directory') {
        const isExpanded = expandedDirs.has(node.id);
        const isEmpty = !node.children || node.children.length === 0;
        return (
          <div key={node.id}>
            <button
              type="button"
              onClick={() => toggleDir(node.id)}
              style={{ paddingLeft: `${10 + depth * 14}px` }}
              className="flex w-full items-center justify-between gap-1.5 rounded-[2px] py-1.5 pr-2 text-left font-mono text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <span className="flex min-w-0 items-center gap-1.5">
                {isExpanded ? (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                )}
                {isExpanded ? (
                  <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[var(--accent-agent)]" />
                ) : (
                  <Folder className="h-3.5 w-3.5 shrink-0 text-[var(--accent-agent)]" />
                )}
                <span className="truncate">{node.name}/</span>
              </span>
              {isEmpty && (
                <span className="text-[10px] text-[var(--text-muted)] shrink-0">
                  pusty
                </span>
              )}
            </button>
            {isExpanded && node.children && node.children.length > 0 && (
              <div>{renderTree(node.children, depth + 1)}</div>
            )}
          </div>
        );
      }

      const isAgentMd =
        node.ext === 'md' &&
        (node.path.toLowerCase().includes('agents/') ||
          scanResult?.rootName.toLowerCase() === 'agents');
      const matchesCanvasAgent =
        Boolean(activeAgentKey) &&
        isAgentMd &&
        node.name.replace(/\.md$/i, '').toLowerCase() ===
          activeAgentKey!.toLowerCase();
      const isSelected = selectedFilePath === node.path || matchesCanvasAgent;

      return (
        <button
          key={node.id}
          type="button"
          onClick={() => handleSelectFile(node)}
          style={{ paddingLeft: `${26 + depth * 14}px` }}
          className={`flex w-full items-center justify-between gap-2 rounded-[2px] border py-1.5 pr-2 text-left font-mono text-xs transition-colors cursor-pointer ${
            isSelected
              ? 'border-[var(--border-strong)] bg-[var(--accent-agent-soft)] text-[var(--text-primary)] font-semibold'
              : 'border-transparent text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
          }`}
        >
          <span className="flex min-w-0 items-center gap-2">
            {node.ext === 'json' ? (
              <FileJson className="h-3.5 w-3.5 shrink-0 text-[var(--accent-agent)]" />
            ) : node.ext === 'md' ? (
              <FileCode2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent-subagent)]" />
            ) : (
              <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
            )}
            <span className="truncate text-[11px]">{node.name}</span>
          </span>
          {matchesCanvasAgent && (
            <span className="shrink-0 text-[10px] text-[var(--accent-primary)]">
              aktywny
            </span>
          )}
        </button>
      );
    });
  };

  return (
    <aside
      aria-label="Eksplorator importu .opencode"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDropOnDrawer}
      className={`fixed left-0 top-14 bottom-0 z-25 flex w-full max-w-[380px] flex-col border-r bg-[var(--surface-primary)] shadow-2xl transition-colors ${
        isDragOver
          ? 'border-[var(--accent-primary)]'
          : 'border-[var(--border-subtle)]'
      }`}
    >
      <input
        ref={dirInputRef}
        type="file"
        webkitdirectory=""
        multiple
        onChange={handleFallbackDirectoryChange}
        className="hidden"
      />
      <input
        ref={jsonFileInputRef}
        type="file"
        accept=".json,.jsonc,application/json"
        onChange={handleSingleJsonInputChange}
        className="hidden"
      />

      <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3">
        <div className="min-w-0">
          <h2
            className="text-base font-bold uppercase tracking-wider text-[var(--text-primary)]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Import .opencode
          </h2>
          <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
            {scanResult
              ? `${scanResult.rootName} · ${scanResult.agentMdCount} w agents/ · ${scanResult.totalFiles} plików`
              : 'Folder .opencode lub plik opencode.json (.jsonc)'}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Zamknij panel importu"
          className="rounded-[2px] p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="relative space-y-2 border-b border-[var(--border-subtle)] px-4 py-3">
        {/* Jeden spójny przycisk otwierający wybór folderu .opencode lub pliku .json */}
        <button
          type="button"
          onClick={() => setImportMenuOpen((prev) => !prev)}
          disabled={isScanning}
          className="inline-flex w-full items-center justify-between gap-2 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-inset)] px-3.5 py-2 font-mono text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
        >
          <span className="inline-flex items-center gap-2 truncate">
            <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${isScanning ? 'animate-spin' : ''}`} />
            <span className="truncate">
              {scanResult
                ? 'Wczytaj inny folder .opencode lub plik .json'
                : 'Wczytaj folder .opencode lub plik .json'}
            </span>
          </span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
        </button>

        {importMenuOpen && (
          <div className="rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-1.5 shadow-xl space-y-1 font-mono text-xs">
            <button
              type="button"
              onClick={handlePickFolder}
              className="flex w-full items-center gap-2 rounded-[2px] px-2.5 py-2 text-left text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[var(--accent-agent)]" />
              <div>
                <div className="font-semibold">Wskaż folder .opencode</div>
                <div className="text-[10px] text-[var(--text-muted)]">
                  Pełne drzewo i karty z agents/*.md
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={handlePickJsonFile}
              className="flex w-full items-center gap-2 rounded-[2px] px-2.5 py-2 text-left text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              <FileJson className="h-3.5 w-3.5 shrink-0 text-[var(--accent-subagent)]" />
              <div>
                <div className="font-semibold">Wskaż plik opencode.json (.jsonc)</div>
                <div className="text-[10px] text-[var(--text-muted)]">
                  Wyłącznie format .json / .jsonc z agentami
                </div>
              </div>
            </button>
          </div>
        )}

        {scanResult && scanResult.agentMdCount > 0 && (
          <button
            type="button"
            onClick={handleLoadAgentsFromScannedTree}
            className="inline-flex w-full items-center justify-center gap-2 rounded-[2px] px-3.5 py-2 font-mono text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-fg)',
            }}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Przeładuj folder agents/ na płótno ({scanResult.agentMdCount})</span>
          </button>
        )}
      </div>

      <div className="flex-1 overflow-auto p-3">
        <div className="mb-3 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
          <span className="font-semibold text-[var(--text-primary)]">
            Obraz zasobu z dysku:
          </span>{' '}
          ten podgląd pokazuje zawartość wczytaną z dysku i{' '}
          <span className="text-[var(--text-primary)]">
            nie odzwierciedla zmian zmodyfikowanych na płótnie
          </span>
          . Bieżącą strukturę po edycji zobaczysz w panelu{' '}
          <span className="font-mono text-[var(--text-primary)]">
            Środowisko .opencode → Zobacz drzewo środowiska
          </span>
          .
        </div>

        {!scanResult ? (
          <div className="rounded-[2px] border border-dashed border-[var(--border-subtle)] bg-[var(--surface-inset)] p-5 text-center">
            <FolderOpen className="mx-auto h-7 w-7 text-[var(--accent-agent)] opacity-85" />
            <div className="mt-3 font-mono text-xs font-semibold uppercase text-[var(--text-primary)]">
              Wczytaj .opencode lub opencode.json
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              Wybierz z dysku cały katalog <span className="font-mono text-[var(--text-primary)]">.opencode</span> (odczyt drzewa i agentów z <span className="font-mono text-[var(--text-primary)]">agents/</span>) <strong>albo</strong> wczytaj pojedynczy plik <span className="font-mono text-[var(--text-primary)]">opencode.json</span> / <span className="font-mono text-[var(--text-primary)]">.jsonc</span> zawierający konfigurację agentów.
            </p>
            <p className="mt-2 font-mono text-[10px] text-[var(--text-muted)]">
              Pojedynczy import plikowy przyjmuje wyłącznie format .json / .jsonc (możesz też upuścić plik tutaj).
            </p>
          </div>
        ) : scanResult.tree.length === 0 ? (
          <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-4 text-center font-mono text-xs text-[var(--text-muted)]">
            Wskazany folder jest pusty.
          </div>
        ) : (
          <div className="space-y-0.5">{renderTree(scanResult.tree)}</div>
        )}

        {rawFilePreview && (
          <div className="mt-4 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-mono text-[11px] font-semibold text-[var(--text-primary)]">
                {rawFilePreview.name}
              </span>
              <button
                type="button"
                onClick={() => setRawFilePreview(null)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Zamknij podgląd"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            {rawFilePreview.statusMessage && (
              <p
                className="mt-1.5 text-[11px] leading-relaxed"
                style={{
                  color: rawFilePreview.isError
                    ? 'var(--status-ask)'
                    : 'var(--status-allow)',
                }}
              >
                {rawFilePreview.statusMessage}
              </p>
            )}
            {rawFilePreview.content && (
              <pre
                className="mt-2 max-h-52 overflow-auto rounded-[2px] border border-[var(--border-subtle)] bg-[var(--canvas-bg)] p-2.5 text-[11px] text-[var(--text-secondary)]"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                <code>{rawFilePreview.content}</code>
              </pre>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
