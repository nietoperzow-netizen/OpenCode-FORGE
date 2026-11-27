import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type EdgeTypes,
  type NodeTypes,
  type OnNodeDrag,
} from '@xyflow/react';
import { DependencyEdge } from './components/DependencyEdge';
import {
  EnvironmentTreePanel,
  type SelectedEnvironmentFile,
} from './components/EnvironmentTreePanel';
import { FolderExplorerDrawer } from './components/FolderExplorerDrawer';
import { HelpManualModal } from './components/HelpManualModal';
import { JsonDrawer } from './components/JsonDrawer';
import { PromptEditorModal } from './components/PromptEditorModal';
import { RpgCardNode } from './components/RpgCardNode';
import { TopToolbar } from './components/TopToolbar';
import { ZoneBackdrop } from './components/ZoneBackdrop';
import { CanvasActionsProvider } from './context/CanvasActionsContext';
import type { AvatarStyleFilter } from './data/avatarLibrary';
import {
  OPENCODE_BASE_JSON_STRING,
  OPENCODE_EMPTY_DIRS,
  OPENCODE_PACKAGE_JSON_STRING,
  createId,
  createNewAgentNode,
  createStarterAgentNode,
  parseMarkdownTeamFiles,
  parseOpenCodeJson,
  resolveZoneFromY,
  sanitizeTeamPath,
  serializeAgentsToMarkdownFiles,
  serializeToOpenCodeJson,
  type MarkdownFileInput,
} from './schema/opencodeAdapter';
import type { ThemeId } from './theme/palettes';
import type {
  AgentZone,
  DelegationFlowEdge,
  OpenCodeAgentData,
  OpenCodeFlowNode,
  PermissionEffect,
} from './types/schema';
import { writeTeamFilesToPickedDirectory } from './utils/folderReader';

const WORKSPACE_STORAGE_KEY = 'kuznia_opencode_workspace_v2';
const THEME_STORAGE_KEY = 'kuznia_opencode_theme_v2';
const AVATAR_STYLE_STORAGE_KEY = 'kuznia_opencode_avatar_style_v1';

const nodeTypes: NodeTypes = {
  opencodeAgent: RpgCardNode,
};

const edgeTypes: EdgeTypes = {
  delegation: DependencyEdge,
};

interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'error';
}

interface PersistedWorkspace {
  teamName: string;
  nodes: OpenCodeFlowNode[];
  edges: DelegationFlowEdge[];
}

function StudioWorkspace() {
  const { fitView, setCenter } = useReactFlow<OpenCodeFlowNode, DelegationFlowEdge>();

  const [activeTheme, setActiveTheme] = useState<ThemeId>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'phosphor' || saved === 'amber' || saved === 'light') {
        return saved;
      }
    } catch {
      // ignore storage read error
    }
    return 'phosphor';
  });

  const [activeAvatarStyle, setActiveAvatarStyle] = useState<AvatarStyleFilter>(() => {
    try {
      const saved = localStorage.getItem(AVATAR_STYLE_STORAGE_KEY);
      if (saved === 'all' || saved === 'cyberpunk' || saved === 'office') {
        return saved;
      }
    } catch {
      // ignore storage read error
    }
    return 'all';
  });

  const initialWorkspace = useMemo<PersistedWorkspace>(() => {
    try {
      const raw = localStorage.getItem(WORKSPACE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedWorkspace>;
        if (Array.isArray(parsed.nodes) && parsed.nodes.length > 0) {
          return {
            teamName: typeof parsed.teamName === 'string' ? parsed.teamName : 'team',
            nodes: parsed.nodes,
            edges: Array.isArray(parsed.edges) ? parsed.edges : [],
          };
        }
      }
    } catch {
      // fallback to starter state
    }
    return {
      teamName: 'team',
      nodes: [createStarterAgentNode()],
      edges: [],
    };
  }, []);

  const [teamName, setTeamName] = useState<string>(initialWorkspace.teamName);
  const [nodes, setNodes, onNodesChange] = useNodesState<OpenCodeFlowNode>(
    initialWorkspace.nodes
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState<DelegationFlowEdge>(
    initialWorkspace.edges
  );

  const [isOutputDrawerOpen, setIsOutputDrawerOpen] = useState(false);
  const [isTreePanelOpen, setIsTreePanelOpen] = useState(false);
  const [selectedEnvFile, setSelectedEnvFile] = useState<SelectedEnvironmentFile>(() =>
    initialWorkspace.nodes[0]
      ? { kind: 'agent_md', nodeId: initialWorkspace.nodes[0].id }
      : { kind: 'opencode_json' }
  );
  const [isFolderDrawerOpen, setIsFolderDrawerOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [promptModalNodeId, setPromptModalNodeId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = Date.now();
    setToast({ id, text, tone });
    setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3400);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', activeTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, activeTheme);
    } catch {
      // ignore
    }
  }, [activeTheme]);

  useEffect(() => {
    try {
      localStorage.setItem(AVATAR_STYLE_STORAGE_KEY, activeAvatarStyle);
    } catch {
      // ignore
    }
  }, [activeAvatarStyle]);

  // Zapis stanu sesji (wraz ze współrzędnymi) wyłącznie w localStorage przeglądarki
  useEffect(() => {
    try {
      const payload: PersistedWorkspace = { teamName, nodes, edges };
      localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota error
    }
  }, [teamName, nodes, edges]);

  // Czysty format opencode.json (bez współrzędnych płótna)
  const openCodeJsonObj = useMemo(
    () => serializeToOpenCodeJson(nodes, edges, teamName),
    [nodes, edges, teamName]
  );

  const jsonString = useMemo(
    () => JSON.stringify(openCodeJsonObj, null, 2),
    [openCodeJsonObj]
  );

  // Pliki .md drużyny (.opencode/agents/[team]/<name>.md)
  const markdownFiles = useMemo(
    () => serializeAgentsToMarkdownFiles(nodes, edges, teamName),
    [nodes, edges, teamName]
  );

  const agentCount = useMemo(
    () => nodes.filter((n) => n.data.mode !== 'subagent').length,
    [nodes]
  );
  const subagentCount = useMemo(
    () => nodes.filter((n) => n.data.mode === 'subagent').length,
    [nodes]
  );

  const activeAgentKey = useMemo(() => {
    if (selectedEnvFile.kind === 'agent_md') {
      const matched = nodes.find((n) => n.id === selectedEnvFile.nodeId);
      if (matched) return matched.data.agentKey;
    }
    const selectedCanvasNode = nodes.find((n) => n.selected);
    return selectedCanvasNode?.data.agentKey ?? null;
  }, [selectedEnvFile, nodes]);

  const selectedMdNode = useMemo(() => {
    if (selectedEnvFile.kind !== 'agent_md') return null;
    return nodes.find((n) => n.id === selectedEnvFile.nodeId) ?? nodes[0] ?? null;
  }, [selectedEnvFile, nodes]);

  const promptModalNode = useMemo(
    () => (promptModalNodeId ? nodes.find((n) => n.id === promptModalNodeId) ?? null : null),
    [nodes, promptModalNodeId]
  );

  const handleSelectEnvFile = useCallback(
    (file: SelectedEnvironmentFile) => {
      setSelectedEnvFile(file);
      if (file.kind === 'agent_md') {
        setNodes((nds) =>
          nds.map((n) =>
            n.id === file.nodeId
              ? n.selected
                ? n
                : { ...n, selected: true }
              : n.selected
                ? { ...n, selected: false }
                : n
          )
        );
      }
    },
    [setNodes]
  );

  const handleFocusNode = useCallback(
    (nodeId: string) => {
      const targetNode = nodes.find((n) => n.id === nodeId);
      setSelectedEnvFile({ kind: 'agent_md', nodeId });
      setNodes((nds) =>
        nds.map((n) =>
          n.id === nodeId
            ? n.selected
              ? n
              : { ...n, selected: true }
            : n.selected
              ? { ...n, selected: false }
              : n
        )
      );
      if (targetNode) {
        setCenter(targetNode.position.x + 198, targetNode.position.y + 210, {
          zoom: 0.9,
          duration: 280,
        });
      }
    },
    [nodes, setNodes, setCenter]
  );

  const handleSelectAgentKeyFromDisk = useCallback(
    (agentKey: string) => {
      const match = nodes.find(
        (n) => n.data.agentKey.toLowerCase() === agentKey.toLowerCase()
      );
      if (match) {
        handleSelectEnvFile({ kind: 'agent_md', nodeId: match.id });
      }
    },
    [nodes, handleSelectEnvFile]
  );

  const handleCanvasSelectionChange = useCallback(
    ({ nodes: selectedNodes }: { nodes: OpenCodeFlowNode[] }) => {
      if (selectedNodes.length === 1) {
        const chosenId = selectedNodes[0].id;
        setSelectedEnvFile((prev) =>
          prev.kind === 'agent_md' && prev.nodeId === chosenId
            ? prev
            : { kind: 'agent_md', nodeId: chosenId }
        );
      }
    },
    []
  );

  const updateCardData = useCallback(
    (cardId: string, updater: (prev: OpenCodeAgentData) => OpenCodeAgentData) => {
      setNodes((nds) =>
        nds.map((node) =>
          node.id === cardId ? { ...node, data: updater(node.data) } : node
        )
      );
    },
    [setNodes]
  );

  const duplicateCard = useCallback(
    (cardId: string) => {
      setNodes((nds) => {
        const source = nds.find((n) => n.id === cardId);
        if (!source) return nds;
        const copy: OpenCodeFlowNode = {
          ...source,
          id: createId('node'),
          selected: true,
          position: {
            x: source.position.x + 40,
            y: source.position.y + 40,
          },
          data: {
            ...source.data,
            agentKey: `${source.data.agentKey}-copy`,
            permissions: source.data.permissions.map((p) => ({
              ...p,
              id: createId('perm'),
            })),
            customFields: source.data.customFields.map((f) => ({
              ...f,
              id: createId('fld'),
            })),
          },
        };
        return [...nds.map((n) => ({ ...n, selected: false })), copy];
      });
    },
    [setNodes]
  );

  const deleteCard = useCallback(
    (cardId: string) => {
      setNodes((nds) => nds.filter((n) => n.id !== cardId));
      setEdges((eds) => eds.filter((e) => e.source !== cardId && e.target !== cardId));
    },
    [setNodes, setEdges]
  );

  const addCardToZone = useCallback(
    (zone: AgentZone) => {
      setNodes((nds) => {
        const nextNode = createNewAgentNode(zone, nds);
        requestAnimationFrame(() => {
          setCenter(nextNode.position.x + 196, nextNode.position.y + 220, {
            zoom: 0.85,
            duration: 260,
          });
        });
        return [
          ...nds.map((n) => ({ ...n, selected: false })),
          { ...nextNode, selected: true },
        ];
      });
    },
    [setNodes, setCenter]
  );

  const updateEdgeEffect = useCallback(
    (edgeId: string, effect: PermissionEffect) => {
      setEdges((eds) =>
        eds.map((edge) =>
          edge.id === edgeId ? { ...edge, data: { ...edge.data, effect } } : edge
        )
      );
    },
    [setEdges]
  );

  const deleteEdge = useCallback(
    (edgeId: string) => {
      setEdges((eds) => eds.filter((e) => e.id !== edgeId));
    },
    [setEdges]
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;
      if (connection.source === connection.target) return;

      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            id: createId('edge'),
            type: 'delegation',
            data: { effect: 'allow' },
          },
          eds
        )
      );
    },
    [setEdges]
  );

  // Przeciągnięcie karty przez poziomą linię podziału Y = 0 automatycznie zmienia mode (primary <-> subagent)
  const handleNodeDragStop = useCallback<OnNodeDrag<OpenCodeFlowNode>>(
    (_event, draggedNode) => {
      const nextZone = resolveZoneFromY(draggedNode.position.y, 420);
      const currentZone: AgentZone =
        draggedNode.data.mode === 'subagent' ? 'subagent' : 'agent';

      if (currentZone !== nextZone) {
        const nextMode = nextZone === 'subagent' ? 'subagent' : 'primary';
        setNodes((nds) =>
          nds.map((node) =>
            node.id === draggedNode.id
              ? {
                  ...node,
                  data: {
                    ...node.data,
                    mode: nextMode,
                  },
                }
              : node
          )
        );
        showToast(
          `Karta „${draggedNode.data.agentKey || 'nowy agent'}” zmieniła strefę na ${
            nextZone === 'agent' ? 'Agenci (mode: primary)' : 'Subagenci (mode: subagent)'
          }.`,
          'info'
        );
      }
    },
    [setNodes, showToast]
  );

  const handleLoadJsonString = useCallback(
    (
      rawText: string,
      sourceLabel?: string
    ): { ok: true } | { ok: false; error: string } => {
      const result = parseOpenCodeJson(rawText, activeAvatarStyle);
      if (!result.ok) {
        showToast(result.error, 'error');
        return { ok: false, error: result.error };
      }

      setNodes(result.nodes);
      setEdges(result.edges);
      if (result.teamName !== undefined) {
        setTeamName(sanitizeTeamPath(result.teamName));
      }

      requestAnimationFrame(() => {
        fitView({ padding: 0.25, duration: 260 });
      });

      showToast(
        sourceLabel
          ? `Wczytano opencode.json z ${sourceLabel} (${result.nodes.length} kart).`
          : `Załadowano konfigurację (${result.nodes.length} kart).`,
        'success'
      );
      return { ok: true };
    },
    [setNodes, setEdges, fitView, showToast, activeAvatarStyle]
  );

  const handleLoadMarkdownTeam = useCallback(
    (
      files: MarkdownFileInput[],
      sourceLabel: string
    ): { ok: true } | { ok: false; error: string } => {
      const result = parseMarkdownTeamFiles(files, activeAvatarStyle);
      if (!result.ok) {
        showToast(result.error, 'error');
        return { ok: false, error: result.error };
      }

      setNodes(result.nodes);
      setEdges(result.edges);
      if (result.teamName !== undefined) {
        setTeamName(sanitizeTeamPath(result.teamName));
      }

      requestAnimationFrame(() => {
        fitView({ padding: 0.25, duration: 260 });
      });

      showToast(
        `Wczytano drużynę z ${sourceLabel} (${result.nodes.length} agentów, ${result.edges.length} relacji).`,
        'success'
      );
      return { ok: true };
    },
    [setNodes, setEdges, fitView, showToast, activeAvatarStyle]
  );

  const handleExportJsonFile = useCallback(() => {
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'opencode.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(
      'Wyeksportowano pojedynczy plik opencode.json z konfiguracją agentów (bez plików .md).',
      'success'
    );
  }, [jsonString, showToast]);

  const handleExportZip = useCallback(async () => {
    try {
      const zip = new JSZip();
      // Bazowy opencode.json w paczce .opencode nie dubluje agentów zapisanych w agents/*.md
      zip.file('.opencode/opencode.json', OPENCODE_BASE_JSON_STRING);
      zip.file('.opencode/package.json', OPENCODE_PACKAGE_JSON_STRING);

      for (const mdFile of markdownFiles) {
        zip.file(mdFile.archivePath, mdFile.content);
      }

      for (const emptyDir of OPENCODE_EMPTY_DIRS) {
        zip.folder(`.opencode/${emptyDir}`);
      }

      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const link = document.createElement('a');
      link.href = url;
      const cleanTeam = sanitizeTeamPath(teamName);
      link.download = cleanTeam
        ? `opencode-${cleanTeam.replace(/\//g, '-')}.zip`
        : 'opencode-env.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast(
        `Spakowano środowisko .opencode (${markdownFiles.length} plików .md w agents/, bazowy opencode.json, package.json i puste katalogi).`,
        'success'
      );
    } catch {
      showToast('Nie udało się wygenerować paczki ZIP.', 'error');
    }
  }, [markdownFiles, teamName, showToast]);

  const handleSaveToDiskFolder = useCallback(async () => {
    try {
      const folderName = await writeTeamFilesToPickedDirectory(
        markdownFiles,
        OPENCODE_BASE_JSON_STRING
      );
      showToast(
        `Zapisano środowisko ${folderName} (${markdownFiles.length} plików .md w agents/, bazowy opencode.json i foldery).`,
        'success'
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      showToast(
        'Bezpośredni zapis do folderu jest zablokowany w tym widoku — użyj eksportu ZIP.',
        'error'
      );
    }
  }, [markdownFiles, showToast]);

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
      const firstFile = files[0];
      const lower = firstFile.name.toLowerCase();
      if (!lower.endsWith('.json') && !lower.endsWith('.jsonc')) {
        showToast(
          'Import plikowy obsługuje wyłącznie pliki .json / .jsonc. Cały folder .opencode wczytasz przyciskiem Wczytaj.',
          'error'
        );
        return;
      }
      const text = await firstFile.text();
      handleLoadJsonString(text, firstFile.name);
    } catch {
      showToast('Nie udało się odczytać wybranego pliku .json.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const contextValue = useMemo(
    () => ({
      teamName,
      activeAvatarStyle,
      updateCardData,
      duplicateCard,
      deleteCard,
      addCardToZone,
      updateEdgeEffect,
      deleteEdge,
      openPromptModal: setPromptModalNodeId,
    }),
    [
      teamName,
      activeAvatarStyle,
      updateCardData,
      duplicateCard,
      deleteCard,
      addCardToZone,
      updateEdgeEffect,
      deleteEdge,
    ]
  );

  return (
    <CanvasActionsProvider value={contextValue}>
      <div className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--canvas-bg)] text-[var(--text-primary)]">
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.jsonc,application/json"
          onChange={handleFileInputChange}
          className="hidden"
        />

        <TopToolbar
          activeTheme={activeTheme}
          onChangeTheme={setActiveTheme}
          activeAvatarStyle={activeAvatarStyle}
          onChangeAvatarStyle={setActiveAvatarStyle}
          teamName={teamName}
          onChangeTeamName={setTeamName}
          onAddCard={addCardToZone}
          onFitView={() => fitView({ padding: 0.25, duration: 260 })}
          onOpenHelp={() => setIsHelpOpen(true)}
          onExportZip={handleExportZip}
          isOutputDrawerOpen={isOutputDrawerOpen}
          onToggleOutputDrawer={() => setIsOutputDrawerOpen((prev) => !prev)}
          isImportDrawerOpen={isFolderDrawerOpen}
          onToggleImportDrawer={() => setIsFolderDrawerOpen((prev) => !prev)}
        />

        <main className="relative flex-1 overflow-hidden">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeDragStop={handleNodeDragStop}
            onSelectionChange={handleCanvasSelectionChange}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            fitView
            fitViewOptions={{ padding: 0.35, maxZoom: 0.9 }}
            minZoom={0.2}
            maxZoom={1.8}
            snapToGrid
            snapGrid={[16, 16]}
            deleteKeyCode={['Backspace', 'Delete']}
            proOptions={{ hideAttribution: true }}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={24}
              size={1.25}
              color="var(--grid-dot)"
            />

            <ZoneBackdrop agentCount={agentCount} subagentCount={subagentCount} />

            <Controls position="bottom-left" showInteractive={false} />

            <MiniMap
              position="bottom-right"
              pannable
              zoomable
              nodeColor={(node) => {
                const cardData = node.data as OpenCodeAgentData | undefined;
                return cardData?.mode === 'subagent'
                  ? 'var(--accent-subagent)'
                  : 'var(--accent-agent)';
              }}
              maskColor="rgba(0, 0, 0, 0.38)"
            />
          </ReactFlow>

          {/* Subtelna warstwa skanowania CRT dla trybów Cyberpunk (wyłączona w jasnym) */}
          <div
            aria-hidden="true"
            className="cyber-scanlines pointer-events-none absolute inset-0 z-15"
          />

          {toast && (
            <div
              role="status"
              className="pointer-events-none fixed left-1/2 top-18 z-40 -translate-x-1/2 rounded-[2px] border px-4 py-2 font-mono text-xs font-medium shadow-2xl"
              style={{
                backgroundColor: 'var(--surface-elevated)',
                borderColor:
                  toast.tone === 'error'
                    ? 'var(--status-deny)'
                    : toast.tone === 'success'
                      ? 'var(--status-allow)'
                      : 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              {toast.text}
            </div>
          )}

          <FolderExplorerDrawer
            isOpen={isFolderDrawerOpen}
            onClose={() => setIsFolderDrawerOpen(false)}
            activeAgentKey={activeAgentKey}
            onSelectAgentKeyFromDisk={handleSelectAgentKeyFromDisk}
            onLoadJsonFromDisk={(raw, fileName) => handleLoadJsonString(raw, fileName)}
            onLoadMarkdownTeamFromDisk={(files, label) =>
              handleLoadMarkdownTeam(files, label)
            }
          />

          <EnvironmentTreePanel
            isOpen={isOutputDrawerOpen && isTreePanelOpen}
            onClose={() => setIsTreePanelOpen(false)}
            teamName={teamName}
            markdownFiles={markdownFiles}
            selectedFile={selectedEnvFile}
            onSelectFile={handleSelectEnvFile}
          />

          <JsonDrawer
            isOpen={isOutputDrawerOpen}
            onClose={() => {
              setIsOutputDrawerOpen(false);
              setIsTreePanelOpen(false);
            }}
            baseJsonString={OPENCODE_BASE_JSON_STRING}
            fullJsonString={jsonString}
            markdownFiles={markdownFiles}
            agentCount={agentCount}
            subagentCount={subagentCount}
            connectionCount={edges.length}
            selectedFile={selectedEnvFile}
            onSelectFile={handleSelectEnvFile}
            onFocusNode={handleFocusNode}
            isTreePanelOpen={isTreePanelOpen}
            onToggleTreePanel={() => setIsTreePanelOpen((prev) => !prev)}
            onExportJsonFile={handleExportJsonFile}
            onExportZip={handleExportZip}
            onSaveToDiskFolder={handleSaveToDiskFolder}
            onImportFile={() => fileInputRef.current?.click()}
            onLoadPastedJson={(raw) => handleLoadJsonString(raw)}
            selectedNodeId={selectedMdNode?.id ?? null}
            selectedNodePrompt={selectedMdNode?.data.prompt ?? null}
            onChangeNodePrompt={(nodeId, nextPrompt) =>
              updateCardData(nodeId, (prev) => ({ ...prev, prompt: nextPrompt }))
            }
            onOpenPromptModal={setPromptModalNodeId}
          />

          <HelpManualModal
            isOpen={isHelpOpen}
            onClose={() => setIsHelpOpen(false)}
          />

          <PromptEditorModal
            node={promptModalNode}
            teamName={teamName}
            onChangePrompt={(nodeId, nextPrompt) =>
              updateCardData(nodeId, (prev) => ({ ...prev, prompt: nextPrompt }))
            }
            onClose={() => setPromptModalNodeId(null)}
          />
        </main>
      </div>
    </CanvasActionsProvider>
  );
}

export default function App() {
  return (
    <ReactFlowProvider>
      <StudioWorkspace />
    </ReactFlowProvider>
  );
}
