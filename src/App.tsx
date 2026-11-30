import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  NodeChangeset,
  ReactFlow,
  ReactFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type EdgeTypes,
  type NodeChange,
  type NodeTypes,
  type OnNodeDrag,
  type OnNodesChange,
} from '@xyflow/react';
import { AlignmentGuides } from './components/AlignmentGuides';
import { CanvasHintsBar } from './components/CanvasHintsBar';
import { DependencyEdge } from './components/DependencyEdge';
import {
  EnvironmentTreePanel,
  type SelectedEnvironmentFile,
} from './components/EnvironmentTreePanel';
import { FolderExplorerDrawer } from './components/FolderExplorerDrawer';
import { HelpManualModal } from './components/HelpManualModal';
import { JsonDrawer } from './components/JsonDrawer';
import { OpencodeConfigCardNode } from './components/OpencodeConfigCardNode';
import { OpencodeJsonBackdrop } from './components/OpencodeJsonBackdrop';
import { OptionsDrawer } from './components/OptionsDrawer';
import { PromptEditorModal } from './components/PromptEditorModal';
import { RpgCardNode } from './components/RpgCardNode';
import { SkillCardNode } from './components/SkillCardNode';
import { SkillEditorModal } from './components/SkillEditorModal';
import { SkillsBackdrop } from './components/SkillsBackdrop';
import { TeamZoneNode } from './components/TeamZoneNode';
import { TopToolbar } from './components/TopToolbar';
import { ZoneBackdrop } from './components/ZoneBackdrop';
import {
  CanvasActionsProvider,
  type ProjectSkillOption,
} from './context/CanvasActionsContext';
import {
  fetchServerAvatars,
  isHiddenEasterEggAvatarId,
  type AvatarStyleFilter,
} from './data/avatarLibrary';
import type { EnvironmentPreset } from './data/presetEnvironments';
import { I18nProvider, useI18n } from './i18n';
import {
  FORGE_CONFIG_DIR,
  FORGE_CONFIG_SCHEMA_STRING,
  FORGE_README_STRING,
  applyResilientAgentLayout,
  createBoundingTeamZoneForNodes,
  parseForgeConfigResilient,
  serializeForgeConfigJson,
  type ForgeConfigLoadStatus,
} from './schema/forgeConfig';
import {
  OPENCODE_PACKAGE_JSON_STRING,
  OPENCODE_STATIC_EMPTY_DIRS,
  buildAgentTeamSlugMap,
  createId,
  createNewAgentNode,
  createNewSkillNode,
  createNewTeamZoneNode,
  createStarterAgentNode,
  createStarterDelegationEdge,
  createStarterSkillNodes,
  createStarterSubagentNode,
  createStarterTeamZoneNode,
  generateUniqueTeamSlug,
  normalizePermissionRules,
  parseMarkdownTeamFiles,
  parseOpenCodeJson,
  parseSkillMarkdownFiles,
  resolveAgentRef,
  resolveZoneFromY,
  sanitizeSlug,
  sanitizeTeamPath,
  serializeAgentsToMarkdownFiles,
  serializeSkillsToMarkdownFiles,
  serializeToOpenCodeJson,
  type MarkdownFileInput,
} from './schema/opencodeAdapter';
import {
  composeOpenCodeConfigObject,
  createNewConfigCardNode,
  extractGlobalBaseObject,
  hasCustomOpenCodeGlobalSettings,
  normalizeConfigCardData,
  parseOpenCodeConfigObjectSafe,
  parseRawOpenCodeGlobalFields,
} from './schema/opencodeConfigSchema';
import { getTeamZoneColorTokens, type ThemeId } from './theme/palettes';
import type {
  AgentMode,
  AgentZone,
  DelegationFlowEdge,
  OpenCodeAgentData,
  OpenCodeConfigCardData,
  OpenCodeConfigFlowNode,
  OpenCodeFlowNode,
  OpenCodeSkillData,
  OpenCodeSkillFlowNode,
  OpenCodeTeamZoneData,
  OpenCodeTeamZoneFlowNode,
  PermissionEffect,
  WorkspaceMode,
} from './types/schema';
import { writeTeamFilesToPickedDirectory } from './utils/folderReader';
import { computeEdgeRoutingMap } from './utils/edgeRouting';
import {
  SNAP_CARD_GAP,
  SNAP_GRID_SIZE,
  computeSnapAndGuides,
  type AlignmentGuide,
} from './utils/snapAlignment';

const WORKSPACE_STORAGE_KEY = 'kuznia_opencode_workspace_v2';
const THEME_STORAGE_KEY = 'kuznia_opencode_theme_v2';
const AVATAR_STYLE_STORAGE_KEY = 'kuznia_opencode_avatar_style_v1';
const SNAP_STORAGE_KEY = 'kuznia_opencode_snap_v1';

type CanvasNode =
  | OpenCodeFlowNode
  | OpenCodeTeamZoneFlowNode
  | OpenCodeSkillFlowNode
  | OpenCodeConfigFlowNode;

const nodeTypes: NodeTypes = {
  opencodeAgent: RpgCardNode,
  opencodeTeamZone: TeamZoneNode,
  opencodeSkill: SkillCardNode,
  opencodeConfig: OpencodeConfigCardNode,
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
  teamName?: string;
  teamZones?: OpenCodeTeamZoneFlowNode[];
  nodes: OpenCodeFlowNode[];
  edges: DelegationFlowEdge[];
  skills: OpenCodeSkillFlowNode[];
  configNodes?: OpenCodeConfigFlowNode[];
  importedBaseConfigObj?: Record<string, unknown> | null;
}

const DEFAULT_AGENT_WIDTH = 396;
const DEFAULT_AGENT_HEIGHT = 440;

function reconcileAgentTeamMembership(
  agentNodes: OpenCodeFlowNode[],
  zones: OpenCodeTeamZoneFlowNode[]
): OpenCodeFlowNode[] {
  let changed = false;
  const nextNodes = agentNodes.map((node) => {
    const nw = node.measured?.width ?? DEFAULT_AGENT_WIDTH;
    const nh = node.measured?.height ?? DEFAULT_AGENT_HEIGHT;
    const cx = node.position.x + nw / 2;
    const cy = node.position.y + nh / 2;

    let matchedZoneId: string | undefined;
    let smallestArea = Infinity;

    for (const zone of zones) {
      const zw = zone.measured?.width ?? zone.width ?? zone.data.width;
      const zh = zone.measured?.height ?? zone.height ?? zone.data.height;
      const inside =
        cx >= zone.position.x &&
        cx <= zone.position.x + zw &&
        cy >= zone.position.y &&
        cy <= zone.position.y + zh;
      if (inside) {
        const area = zw * zh;
        if (area <= smallestArea) {
          smallestArea = area;
          matchedZoneId = zone.id;
        }
      }
    }

    const currentTeamId = node.data.teamId;
    if (currentTeamId === matchedZoneId) return node;
    changed = true;
    const nextData: OpenCodeAgentData = { ...node.data };
    if (matchedZoneId) {
      nextData.teamId = matchedZoneId;
    } else {
      delete nextData.teamId;
    }
    return {
      ...node,
      data: nextData,
    };
  });

  return changed ? nextNodes : agentNodes;
}

function StudioWorkspace() {
  const { fitView, setCenter } = useReactFlow<CanvasNode, DelegationFlowEdge>();
  const { localePreference, setLocalePreference, t } = useI18n();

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
        const parsedSkills = Array.isArray(parsed.skills)
          ? parsed.skills
          : createStarterSkillNodes();
        if (Array.isArray(parsed.nodes)) {
          let loadedNodes: OpenCodeFlowNode[] = parsed.nodes.map((n) => ({
            ...n,
            zIndex: 10,
            data: {
              ...n.data,
              permissions: normalizePermissionRules(n.data?.permissions ?? []),
            },
          }));
          let loadedZones: OpenCodeTeamZoneFlowNode[] = [];

          if (Array.isArray(parsed.teamZones)) {
            loadedZones = parsed.teamZones.map((z) => {
              const w = z.width ?? z.data?.width ?? 528;
              const h = z.height ?? z.data?.height ?? 1008;
              return {
                ...z,
                type: 'opencodeTeamZone',
                zIndex: -1,
                dragHandle: '.team-zone-drag-handle',
                width: w,
                height: h,
                style: { width: w, height: h },
              };
            });
          } else if (
            typeof parsed.teamName === 'string' &&
            sanitizeTeamPath(parsed.teamName)
          ) {
            const legacyZone = createBoundingTeamZoneForNodes(
              loadedNodes,
              parsed.teamName
            );
            loadedZones = [legacyZone];
            loadedNodes = loadedNodes.map((n) => ({
              ...n,
              data: { ...n.data, teamId: legacyZone.id },
            }));
          }

          return {
            teamZones: loadedZones,
            nodes: loadedNodes,
            edges: Array.isArray(parsed.edges) ? parsed.edges : [],
            skills: parsedSkills,
            configNodes: Array.isArray(parsed.configNodes)
              ? parsed.configNodes.map((c: OpenCodeConfigFlowNode) => ({
                  ...c,
                  data: normalizeConfigCardData(c.data),
                }))
              : [],
            importedBaseConfigObj:
              parsed.importedBaseConfigObj &&
              typeof parsed.importedBaseConfigObj === 'object'
                ? parsed.importedBaseConfigObj
                : null,
          };
        }
      }
    } catch {
      // fallback to starter state
    }
    return {
      teamZones: [createStarterTeamZoneNode()],
      nodes: [createStarterAgentNode(), createStarterSubagentNode()],
      edges: [createStarterDelegationEdge()],
      skills: createStarterSkillNodes(),
      configNodes: [],
      importedBaseConfigObj: null,
    };
  }, []);

  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('agents');
  const [teamZones, setTeamZones, onTeamZonesChange] =
    useNodesState<OpenCodeTeamZoneFlowNode>(initialWorkspace.teamZones ?? []);
  const [nodes, setNodes, onNodesChange] = useNodesState<OpenCodeFlowNode>(
    initialWorkspace.nodes
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState<DelegationFlowEdge>(
    initialWorkspace.edges
  );
  const [skillNodes, setSkillNodes, onSkillNodesChange] =
    useNodesState<OpenCodeSkillFlowNode>(initialWorkspace.skills);
  const [configNodes, setConfigNodes, onConfigNodesChange] =
    useNodesState<OpenCodeConfigFlowNode>(initialWorkspace.configNodes ?? []);
  const [importedBaseConfigObj, setImportedBaseConfigObj] = useState<
    Record<string, unknown> | null
  >(initialWorkspace.importedBaseConfigObj ?? null);

  const dragSnapshotRef = useRef<{
    zoneId: string;
    startZonePos: { x: number; y: number };
    members: Array<{ id: string; startPos: { x: number; y: number } }>;
  } | null>(null);

  const [snapEnabled, setSnapEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(SNAP_STORAGE_KEY);
      if (saved === 'false') return false;
      if (saved === 'true') return true;
    } catch {
      // ignore storage read error
    }
    return true;
  });

  const [alignmentGuides, setAlignmentGuides] = useState<AlignmentGuide[]>([]);

  const [isOutputDrawerOpen, setIsOutputDrawerOpen] = useState(false);
  const [isTreePanelOpen, setIsTreePanelOpen] = useState(false);
  const [selectedEnvFile, setSelectedEnvFile] = useState<SelectedEnvironmentFile>(() =>
    initialWorkspace.nodes[0]
      ? { kind: 'agent_md', nodeId: initialWorkspace.nodes[0].id }
      : { kind: 'opencode_json' }
  );
  const [envSelectionSeq, setEnvSelectionSeq] = useState(0);
  const [isFolderDrawerOpen, setIsFolderDrawerOpen] = useState(false);
  const [isOptionsDrawerOpen, setIsOptionsDrawerOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [promptModalNodeId, setPromptModalNodeId] = useState<string | null>(null);
  const [skillModalNodeId, setSkillModalNodeId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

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

  useEffect(() => {
    try {
      localStorage.setItem(SNAP_STORAGE_KEY, String(snapEnabled));
    } catch {
      // ignore
    }
  }, [snapEnabled]);

  // Zapis stanu sesji (wraz ze współrzędnymi, obszarami zespołów i wyłączonymi kartami config) w localStorage przeglądarki
  useEffect(() => {
    try {
      const payload: PersistedWorkspace = {
        teamZones,
        nodes,
        edges,
        skills: skillNodes,
        configNodes,
        importedBaseConfigObj,
      };
      localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota error
    }
  }, [teamZones, nodes, edges, skillNodes, configNodes, importedBaseConfigObj]);

  // Bazowy opencode.json środowiska (bez powielania agentów z agents/*.md)
  const baseOpenCodeJsonObj = useMemo(
    () => composeOpenCodeConfigObject(configNodes, importedBaseConfigObj),
    [configNodes, importedBaseConfigObj]
  );

  const baseJsonString = useMemo(
    () => JSON.stringify(baseOpenCodeJsonObj, null, 2),
    [baseOpenCodeJsonObj]
  );

  // Opcjonalny jednoplikowy opencode.json (ustawienia środowiska + definicje agentów)
  const openCodeJsonObj = useMemo(
    () => serializeToOpenCodeJson(nodes, edges, teamZones, baseOpenCodeJsonObj),
    [nodes, edges, teamZones, baseOpenCodeJsonObj]
  );

  const jsonString = useMemo(
    () => JSON.stringify(openCodeJsonObj, null, 2),
    [openCodeJsonObj]
  );

  // Pliki .md drużyn (.opencode/agents/[team]/<name>.md)
  const markdownFiles = useMemo(
    () => serializeAgentsToMarkdownFiles(nodes, edges, teamZones),
    [nodes, edges, teamZones]
  );

  // Pliki SKILL.md (.opencode/skills/<name>/SKILL.md)
  const skillFiles = useMemo(
    () => serializeSkillsToMarkdownFiles(skillNodes),
    [skillNodes]
  );

  // Konfiguracja własna edytora (.opencode/opencode-forge/forge-config.json)
  const forgeConfigString = useMemo(
    () =>
      serializeForgeConfigJson({
        theme: activeTheme,
        avatarStyle: activeAvatarStyle,
        workspaceMode,
        snapEnabled,
        snapGap: SNAP_CARD_GAP,
        teamZones,
        locale: localePreference,
        agentNodes: nodes,
        edges,
        skillNodes,
        configNodes,
      }),
    [
      activeTheme,
      activeAvatarStyle,
      workspaceMode,
      snapEnabled,
      teamZones,
      localePreference,
      nodes,
      edges,
      skillNodes,
      configNodes,
    ]
  );

  const teamSlugByNodeId = useMemo(() => {
    const slugMap = buildAgentTeamSlugMap(nodes, teamZones);
    const rec: Record<string, string> = {};
    slugMap.forEach((slug, nodeId) => {
      rec[nodeId] = slug;
    });
    return rec;
  }, [nodes, teamZones]);

  const memberCountByZoneId = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const zone of teamZones) {
      counts[zone.id] = 0;
    }
    for (const node of nodes) {
      if (node.data.teamId && node.data.teamId in counts) {
        counts[node.data.teamId] += 1;
      }
    }
    return counts;
  }, [nodes, teamZones]);

  const availableAgentRefs = useMemo(
    () =>
      Array.from(
        new Set(
          nodes.map((n) =>
            resolveAgentRef(n.data.agentKey, teamSlugByNodeId[n.id] ?? '')
          )
        )
      ),
    [nodes, teamSlugByNodeId]
  );

  const availableSkills = useMemo<ProjectSkillOption[]>(() => {
    const seen = new Set<string>();
    const list: ProjectSkillOption[] = [];
    for (const s of skillNodes) {
      const cleanKey = sanitizeSlug(s.data.skillKey, 'skill');
      if (seen.has(cleanKey)) continue;
      seen.add(cleanKey);
      list.push({
        nodeId: s.id,
        skillKey: cleanKey,
        description: s.data.description,
        color: s.data.color,
      });
    }
    return list;
  }, [skillNodes]);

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
    if (workspaceMode !== 'agents' || selectedEnvFile.kind !== 'agent_md') return null;
    return nodes.find((n) => n.id === selectedEnvFile.nodeId) ?? null;
  }, [workspaceMode, selectedEnvFile, nodes]);

  const selectedSkillNode = useMemo(() => {
    if (workspaceMode !== 'skills' || selectedEnvFile.kind !== 'skill_md') return null;
    return skillNodes.find((s) => s.id === selectedEnvFile.skillId) ?? null;
  }, [workspaceMode, selectedEnvFile, skillNodes]);

  const promptModalNode = useMemo(
    () => (promptModalNodeId ? nodes.find((n) => n.id === promptModalNodeId) ?? null : null),
    [nodes, promptModalNodeId]
  );

  const skillModalNode = useMemo(
    () =>
      skillModalNodeId ? skillNodes.find((s) => s.id === skillModalNodeId) ?? null : null,
    [skillNodes, skillModalNodeId]
  );

  const handleChangeWorkspaceMode = useCallback(
    (nextMode: WorkspaceMode) => {
      if (nextMode === workspaceMode) return;
      setAlignmentGuides([]);
      setWorkspaceMode(nextMode);

      const isForgeOrPackage =
        selectedEnvFile.kind === 'package_json' ||
        selectedEnvFile.kind === 'forge_config' ||
        selectedEnvFile.kind === 'forge_schema' ||
        selectedEnvFile.kind === 'forge_readme';

      if (nextMode === 'config') {
        if (!isForgeOrPackage) {
          setSelectedEnvFile({ kind: 'opencode_json' });
        }
        if (configNodes.length > 0) {
          requestAnimationFrame(() => {
            fitView({ padding: 0.3, duration: 240 });
          });
        }
        return;
      }

      if (nextMode === 'skills') {
        if (!isForgeOrPackage) {
          setSelectedEnvFile(
            skillNodes[0]
              ? { kind: 'skill_md', skillId: skillNodes[0].id }
              : { kind: 'opencode_json' }
          );
        }
      } else {
        if (!isForgeOrPackage) {
          setSelectedEnvFile(
            nodes[0]
              ? { kind: 'agent_md', nodeId: nodes[0].id }
              : { kind: 'opencode_json' }
          );
        }
      }

      requestAnimationFrame(() => {
        fitView({ padding: 0.3, duration: 240 });
      });
    },
    [workspaceMode, selectedEnvFile.kind, skillNodes, nodes, configNodes.length, fitView]
  );

  const handleSelectEnvFile = useCallback(
    (file: SelectedEnvironmentFile) => {
      setSelectedEnvFile(file);
      setEnvSelectionSeq((seq) => seq + 1);

      if (file.kind === 'agent_md') {
        const switchingWorkspace = workspaceMode !== 'agents';
        if (switchingWorkspace) {
          setAlignmentGuides([]);
          setWorkspaceMode('agents');
        }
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
        if (switchingWorkspace) {
          requestAnimationFrame(() => {
            fitView({ padding: 0.3, duration: 240 });
          });
        }
      } else if (file.kind === 'skill_md') {
        const switchingWorkspace = workspaceMode !== 'skills';
        if (switchingWorkspace) {
          setAlignmentGuides([]);
          setWorkspaceMode('skills');
        }
        setSkillNodes((sks) =>
          sks.map((s) =>
            s.id === file.skillId
              ? s.selected
                ? s
                : { ...s, selected: true }
              : s.selected
                ? { ...s, selected: false }
                : s
          )
        );
        if (switchingWorkspace) {
          requestAnimationFrame(() => {
            fitView({ padding: 0.3, duration: 240 });
          });
        }
      } else if (file.kind === 'opencode_json') {
        if (workspaceMode !== 'config') {
          setAlignmentGuides([]);
          setWorkspaceMode('config');
        }
      }
    },
    [workspaceMode, setNodes, setSkillNodes, fitView]
  );

  const handleFocusNode = useCallback(
    (nodeId: string) => {
      if (workspaceMode === 'config') {
        const targetCfg = configNodes.find((c) => c.id === nodeId);
        setSelectedEnvFile({ kind: 'opencode_json' });
        setConfigNodes((cfgs) =>
          cfgs.map((c) =>
            c.id === nodeId
              ? c.selected
                ? c
                : { ...c, selected: true }
              : c.selected
                ? { ...c, selected: false }
                : c
          )
        );
        if (targetCfg) {
          setCenter(targetCfg.position.x + 220, targetCfg.position.y + 210, {
            zoom: 0.9,
            duration: 280,
          });
        }
        return;
      }

      if (workspaceMode === 'skills') {
        const targetSkill = skillNodes.find((s) => s.id === nodeId);
        setSelectedEnvFile({ kind: 'skill_md', skillId: nodeId });
        setSkillNodes((sks) =>
          sks.map((s) =>
            s.id === nodeId
              ? s.selected
                ? s
                : { ...s, selected: true }
              : s.selected
                ? { ...s, selected: false }
                : s
          )
        );
        if (targetSkill) {
          setCenter(targetSkill.position.x + 198, targetSkill.position.y + 180, {
            zoom: 0.9,
            duration: 280,
          });
        }
        return;
      }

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
    [
      workspaceMode,
      configNodes,
      nodes,
      skillNodes,
      setConfigNodes,
      setNodes,
      setSkillNodes,
      setCenter,
    ]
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
    ({ nodes: selectedNodes }: { nodes: CanvasNode[] }) => {
      if (selectedNodes.length === 1) {
        const chosen = selectedNodes[0];
        if (chosen.type === 'opencodeTeamZone') {
          return;
        }
        if (chosen.type === 'opencodeConfig') {
          setSelectedEnvFile((prev) =>
            prev.kind === 'opencode_json' ? prev : { kind: 'opencode_json' }
          );
        } else if (chosen.type === 'opencodeSkill') {
          setSelectedEnvFile((prev) =>
            prev.kind === 'skill_md' && prev.skillId === chosen.id
              ? prev
              : { kind: 'skill_md', skillId: chosen.id }
          );
        } else {
          setSelectedEnvFile((prev) =>
            prev.kind === 'agent_md' && prev.nodeId === chosen.id
              ? prev
              : { kind: 'agent_md', nodeId: chosen.id }
          );
        }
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

  const toggleAgentSkill = useCallback(
    (cardId: string, skillKey: string) => {
      const cleanSkill = sanitizeSlug(skillKey, '');
      if (!cleanSkill) return;
      setNodes((nds) =>
        nds.map((node) => {
          if (node.id !== cardId) return node;
          const current = node.data.skills ?? [];
          const exists = current.includes(cleanSkill);
          const nextSkills = exists
            ? current.filter((k) => k !== cleanSkill)
            : [...current, cleanSkill];
          return {
            ...node,
            data: {
              ...node.data,
              skills: nextSkills,
            },
          };
        })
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
            skills: [...(source.data.skills ?? [])],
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
        const created = createNewAgentNode(zone, nds);
        const reconciled = reconcileAgentTeamMembership([...nds, created], teamZones);
        const nextCreated = reconciled[reconciled.length - 1] ?? created;
        requestAnimationFrame(() => {
          setCenter(nextCreated.position.x + 196, nextCreated.position.y + 220, {
            zoom: 0.85,
            duration: 260,
          });
        });
        return [
          ...reconciled.slice(0, -1).map((n) => ({ ...n, selected: false })),
          { ...nextCreated, selected: true },
        ];
      });
    },
    [teamZones, setNodes, setCenter]
  );

  const addTeamZone = useCallback(() => {
    setWorkspaceMode('agents');
    const nextX =
      teamZones.length === 0
        ? -264
        : Math.ceil(
            Math.max(
              ...teamZones.map(
                (z) => z.position.x + (z.measured?.width ?? z.width ?? z.data.width)
              )
            ) / SNAP_GRID_SIZE
          ) *
            SNAP_GRID_SIZE +
          72;
    const newZone = createNewTeamZoneNode(teamZones, { x: nextX, y: -504 });
    const nextZones = [
      ...teamZones.map((z) => ({ ...z, selected: false })),
      { ...newZone, selected: true },
    ];
    setTeamZones(nextZones);
    setNodes((nds) => reconcileAgentTeamMembership(nds, nextZones));
    requestAnimationFrame(() => {
      setCenter(
        newZone.position.x + newZone.data.width / 2,
        newZone.position.y + newZone.data.height / 2,
        { zoom: 0.68, duration: 280 }
      );
    });
    showToast(
      `Dodano obszar zespołu „${newZone.data.teamSlug}” (.opencode/agents/${newZone.data.teamSlug}/).`,
      'success'
    );
  }, [teamZones, setTeamZones, setNodes, setCenter, showToast]);

  const updateTeamZoneData = useCallback(
    (zoneId: string, updater: (prev: OpenCodeTeamZoneData) => OpenCodeTeamZoneData) => {
      setTeamZones((zones) =>
        zones.map((z) => (z.id === zoneId ? { ...z, data: updater(z.data) } : z))
      );
    },
    [setTeamZones]
  );

  const commitTeamZoneSlug = useCallback(
    (zoneId: string, rawSlug: string) => {
      setTeamZones((zones) => {
        const others = zones.filter((z) => z.id !== zoneId);
        const cleaned = sanitizeTeamPath(rawSlug) || 'team';
        const uniqueSlug = generateUniqueTeamSlug(others, cleaned);
        return zones.map((z) =>
          z.id === zoneId ? { ...z, data: { ...z.data, teamSlug: uniqueSlug } } : z
        );
      });
    },
    [setTeamZones]
  );

  const resizeTeamZone = useCallback(
    (
      zoneId: string,
      rect: { x: number; y: number; width: number; height: number }
    ) => {
      const snapVal = (v: number) =>
        snapEnabled ? Math.round(v / SNAP_GRID_SIZE) * SNAP_GRID_SIZE : Math.round(v);
      const nextX = snapVal(rect.x);
      const nextY = snapVal(rect.y);
      const nextW = Math.max(444, snapVal(rect.width));
      const nextH = Math.max(420, snapVal(rect.height));

      const nextZones = teamZones.map((z) =>
        z.id === zoneId
          ? {
              ...z,
              position: { x: nextX, y: nextY },
              width: nextW,
              height: nextH,
              style: { width: nextW, height: nextH },
              data: { ...z.data, width: nextW, height: nextH },
            }
          : z
      );
      setTeamZones(nextZones);
      setNodes((nds) => reconcileAgentTeamMembership(nds, nextZones));
    },
    [snapEnabled, teamZones, setTeamZones, setNodes]
  );

  const deleteTeamZone = useCallback(
    (zoneId: string) => {
      setTeamZones((zones) => zones.filter((z) => z.id !== zoneId));
      setNodes((nds) =>
        nds.map((n) => {
          if (n.data.teamId !== zoneId) return n;
          const nextData = { ...n.data };
          delete nextData.teamId;
          return { ...n, data: nextData };
        })
      );
      setEdges((eds) => eds.filter((e) => e.source !== zoneId && e.target !== zoneId));
    },
    [setTeamZones, setNodes, setEdges]
  );

  const updateSkillData = useCallback(
    (skillId: string, updater: (prev: OpenCodeSkillData) => OpenCodeSkillData) => {
      let renamedFrom: string | null = null;
      let renamedTo: string | null = null;

      setSkillNodes((sks) =>
        sks.map((node) => {
          if (node.id !== skillId) return node;
          const nextData = updater(node.data);
          const oldSlug = sanitizeSlug(node.data.skillKey, '');
          const newSlug = sanitizeSlug(nextData.skillKey, '');
          if (oldSlug && newSlug && oldSlug !== newSlug) {
            renamedFrom = oldSlug;
            renamedTo = newSlug;
          }
          return { ...node, data: nextData };
        })
      );

      if (renamedFrom && renamedTo) {
        const fromKey = renamedFrom;
        const toKey = renamedTo;
        setNodes((nds) =>
          nds.map((agent) => {
            const current = agent.data.skills ?? [];
            if (!current.includes(fromKey)) return agent;
            const mapped = Array.from(
              new Set(current.map((k) => (k === fromKey ? toKey : k)))
            );
            return { ...agent, data: { ...agent.data, skills: mapped } };
          })
        );
      }
    },
    [setSkillNodes, setNodes]
  );

  const duplicateSkill = useCallback(
    (skillId: string) => {
      setSkillNodes((sks) => {
        const source = sks.find((s) => s.id === skillId);
        if (!source) return sks;
        const copy: OpenCodeSkillFlowNode = {
          ...source,
          id: createId('skill'),
          selected: true,
          position: {
            x: source.position.x + 40,
            y: source.position.y + 40,
          },
          data: {
            ...source.data,
            skillKey: `${source.data.skillKey}-copy`,
            triggers: [...source.data.triggers],
          },
        };
        setSelectedEnvFile({ kind: 'skill_md', skillId: copy.id });
        return [...sks.map((s) => ({ ...s, selected: false })), copy];
      });
    },
    [setSkillNodes]
  );

  const deleteSkill = useCallback(
    (skillId: string) => {
      setSkillNodes((sks) => {
        const target = sks.find((s) => s.id === skillId);
        const remaining = sks.filter((s) => s.id !== skillId);
        if (target) {
          const deletedSlug = sanitizeSlug(target.data.skillKey, 'skill');
          const stillUsedElsewhere = remaining.some(
            (s) => sanitizeSlug(s.data.skillKey, 'skill') === deletedSlug
          );
          if (!stillUsedElsewhere) {
            setNodes((nds) =>
              nds.map((agent) => {
                const current = agent.data.skills ?? [];
                if (!current.includes(deletedSlug)) return agent;
                return {
                  ...agent,
                  data: {
                    ...agent.data,
                    skills: current.filter((k) => k !== deletedSlug),
                  },
                };
              })
            );
          }
        }
        return remaining;
      });
    },
    [setSkillNodes, setNodes]
  );

  const addSkillCard = useCallback(() => {
    setSkillNodes((sks) => {
      const nextSkill = createNewSkillNode(sks);
      setSelectedEnvFile({ kind: 'skill_md', skillId: nextSkill.id });
      requestAnimationFrame(() => {
        setCenter(nextSkill.position.x + 196, nextSkill.position.y + 190, {
          zoom: 0.85,
          duration: 260,
        });
      });
      return [
        ...sks.map((s) => ({ ...s, selected: false })),
        { ...nextSkill, selected: true },
      ];
    });
  }, [setSkillNodes, setCenter]);

  const createConfigCard = useCallback(() => {
    setConfigNodes((cfgs) => {
      const seed =
        cfgs.length === 0 && hasCustomOpenCodeGlobalSettings(importedBaseConfigObj)
          ? parseRawOpenCodeGlobalFields(importedBaseConfigObj!)
          : undefined;
      const nextCfg = createNewConfigCardNode(cfgs, seed);
      requestAnimationFrame(() => {
        setCenter(nextCfg.position.x + 220, nextCfg.position.y + 210, {
          zoom: 0.85,
          duration: 260,
        });
      });
      return [
        ...cfgs.map((c) => ({ ...c, selected: false })),
        { ...nextCfg, selected: true },
      ];
    });
  }, [importedBaseConfigObj, setConfigNodes, setCenter]);

  const updateConfigCardData = useCallback(
    (
      cardId: string,
      updater: (prev: OpenCodeConfigCardData) => OpenCodeConfigCardData
    ) => {
      setConfigNodes((cfgs) =>
        cfgs.map((cfg) =>
          cfg.id === cardId ? { ...cfg, data: updater(cfg.data) } : cfg
        )
      );
    },
    [setConfigNodes]
  );

  const toggleConfigCardEnabled = useCallback(
    (cardId: string) => {
      setConfigNodes((cfgs) =>
        cfgs.map((cfg) =>
          cfg.id === cardId
            ? { ...cfg, data: { ...cfg.data, enabled: !cfg.data.enabled } }
            : cfg
        )
      );
    },
    [setConfigNodes]
  );

  const duplicateConfigCard = useCallback(
    (cardId: string) => {
      setConfigNodes((cfgs) => {
        const source = cfgs.find((c) => c.id === cardId);
        if (!source) return cfgs;
        const copy: OpenCodeConfigFlowNode = {
          ...source,
          id: createId('cfg'),
          selected: true,
          position: {
            x: source.position.x + 48,
            y: source.position.y + 48,
          },
          data: {
            ...source.data,
            label: `${source.data.label} (wariant)`,
            enabled: false,
            instructions: [...source.data.instructions],
            plugins: [...source.data.plugins],
            watcherIgnore: [...source.data.watcherIgnore],
            permissions: source.data.permissions.map((p) => ({
              ...p,
              id: createId('perm'),
            })),
            mcpServers: source.data.mcpServers.map((m) => ({
              ...m,
              id: createId('mcp'),
            })),
            providers: source.data.providers.map((p) => ({
              ...p,
              id: createId('prv'),
              models: [...p.models],
            })),
          },
        };
        return [...cfgs.map((c) => ({ ...c, selected: false })), copy];
      });
    },
    [setConfigNodes]
  );

  const deleteConfigCard = useCallback(
    (cardId: string) => {
      setConfigNodes((cfgs) => cfgs.filter((c) => c.id !== cardId));
    },
    [setConfigNodes]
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
      if (teamZones.some((z) => z.id === connection.source)) return;

      setEdges((eds) => {
        if (
          eds.some(
            (e) => e.source === connection.source && e.target === connection.target
          )
        ) {
          return eds;
        }
        return addEdge(
          {
            ...connection,
            id: createId('edge'),
            type: 'delegation',
            data: { effect: 'allow' },
          },
          eds
        );
      });
    },
    [teamZones, setEdges]
  );

  const activeCanvasNodes: CanvasNode[] = useMemo(() => {
    const withLayerZ = <T extends CanvasNode>(item: T, targetZ: number): T =>
      item.zIndex === targetZ ? item : { ...item, zIndex: targetZ };

    if (workspaceMode === 'skills') {
      return skillNodes.map((s) => withLayerZ(s, s.selected ? 20 : 10));
    }
    if (workspaceMode === 'config') {
      return configNodes.map((c) => withLayerZ(c, c.selected ? 20 : 10));
    }
    return [
      ...teamZones.map((z) => withLayerZ(z, z.selected ? 0 : -1)),
      ...nodes.map((n) => withLayerZ(n, n.selected ? 20 : 10)),
    ];
  }, [workspaceMode, skillNodes, configNodes, teamZones, nodes]);
  const activeCanvasEdges = workspaceMode === 'agents' ? edges : [];

  const handleNodeDragStart = useCallback<OnNodeDrag<CanvasNode>>(
    (_event, draggedNode) => {
      if (draggedNode.type === 'opencodeTeamZone') {
        const members = nodes
          .filter((n) => n.data.teamId === draggedNode.id)
          .map((n) => ({
            id: n.id,
            startPos: { x: n.position.x, y: n.position.y },
          }));
        dragSnapshotRef.current = {
          zoneId: draggedNode.id,
          startZonePos: { x: draggedNode.position.x, y: draggedNode.position.y },
          members,
        };
      } else {
        dragSnapshotRef.current = null;
      }
    },
    [nodes]
  );

  const handleNodeDrag = useCallback<OnNodeDrag<CanvasNode>>(
    (_event, draggedNode) => {
      let targetPos = draggedNode.position;

      if (snapEnabled) {
        const { position, guides } = computeSnapAndGuides(
          draggedNode,
          activeCanvasNodes,
          snapEnabled
        );
        targetPos = position;
        setAlignmentGuides(guides);
      } else if (alignmentGuides.length > 0) {
        setAlignmentGuides([]);
      }

      const snapMoved =
        targetPos.x !== draggedNode.position.x ||
        targetPos.y !== draggedNode.position.y;

      if (draggedNode.type === 'opencodeTeamZone') {
        if (snapMoved) {
          setTeamZones((zones) =>
            zones.map((z) =>
              z.id === draggedNode.id ? { ...z, position: targetPos } : z
            )
          );
        }
        const snapshot = dragSnapshotRef.current;
        if (snapshot && snapshot.zoneId === draggedNode.id && snapshot.members.length > 0) {
          const dx = targetPos.x - snapshot.startZonePos.x;
          const dy = targetPos.y - snapshot.startZonePos.y;
          const memberStartMap = new Map(
            snapshot.members.map((m) => [m.id, m.startPos])
          );
          setNodes((nds) =>
            nds.map((n) => {
              const startPos = memberStartMap.get(n.id);
              if (!startPos) return n;
              return {
                ...n,
                position: {
                  x: startPos.x + dx,
                  y: startPos.y + dy,
                },
              };
            })
          );
        }
        return;
      }

      if (snapMoved) {
        if (draggedNode.type === 'opencodeConfig') {
          setConfigNodes((cfgs) =>
            cfgs.map((c) => (c.id === draggedNode.id ? { ...c, position: targetPos } : c))
          );
        } else if (draggedNode.type === 'opencodeSkill') {
          setSkillNodes((sks) =>
            sks.map((s) => (s.id === draggedNode.id ? { ...s, position: targetPos } : s))
          );
        } else {
          setNodes((nds) =>
            nds.map((n) => (n.id === draggedNode.id ? { ...n, position: targetPos } : n))
          );
        }
      }
    },
    [
      snapEnabled,
      alignmentGuides.length,
      activeCanvasNodes,
      setTeamZones,
      setConfigNodes,
      setNodes,
      setSkillNodes,
    ]
  );

  // Przeciągnięcie karty przez Y = 0 zmienia mode (primary <-> subagent), a położenie w obszarze zespołu przypisuje folder
  const handleNodeDragStop = useCallback<OnNodeDrag<CanvasNode>>(
    (_event, draggedNode) => {
      const snapshot = dragSnapshotRef.current;
      dragSnapshotRef.current = null;
      setAlignmentGuides([]);

      if (
        draggedNode.type === 'opencodeSkill' ||
        draggedNode.type === 'opencodeConfig'
      ) {
        return;
      }

      if (draggedNode.type === 'opencodeTeamZone') {
        const finalZonePos = snapEnabled
          ? {
              x: Math.round(draggedNode.position.x / SNAP_GRID_SIZE) * SNAP_GRID_SIZE,
              y: Math.round(draggedNode.position.y / SNAP_GRID_SIZE) * SNAP_GRID_SIZE,
            }
          : draggedNode.position;

        const nextZones = teamZones.map((z) =>
          z.id === draggedNode.id ? { ...z, position: finalZonePos } : z
        );
        setTeamZones(nextZones);

        if (snapshot && snapshot.zoneId === draggedNode.id) {
          const dx = finalZonePos.x - snapshot.startZonePos.x;
          const dy = finalZonePos.y - snapshot.startZonePos.y;
          const memberStartMap = new Map(
            snapshot.members.map((m) => [m.id, m.startPos])
          );
          setNodes((nds) => {
            const movedNodes = nds.map((n) => {
              const startPos = memberStartMap.get(n.id);
              if (!startPos) return n;
              return {
                ...n,
                position: { x: startPos.x + dx, y: startPos.y + dy },
              };
            });
            return reconcileAgentTeamMembership(movedNodes, nextZones);
          });
        }
        return;
      }

      const agentNode = draggedNode as OpenCodeFlowNode;
      const nextZone = resolveZoneFromY(agentNode.position.y, 420);
      const currentZone: AgentZone =
        agentNode.data.mode === 'subagent' ? 'subagent' : 'agent';
      const modeChanged = currentZone !== nextZone;
      const nextMode: AgentMode = nextZone === 'subagent' ? 'subagent' : 'primary';

      setNodes((nds) => {
        const updated = nds.map((node) => {
          if (node.id !== agentNode.id) return node;
          const pos = snapEnabled
            ? {
                x: Math.round(agentNode.position.x / SNAP_GRID_SIZE) * SNAP_GRID_SIZE,
                y: Math.round(agentNode.position.y / SNAP_GRID_SIZE) * SNAP_GRID_SIZE,
              }
            : agentNode.position;
          return {
            ...node,
            position: pos,
            data: modeChanged
              ? { ...node.data, mode: nextMode }
              : node.data,
          };
        });
        return reconcileAgentTeamMembership(updated, teamZones);
      });

      if (modeChanged) {
        showToast(
          `Karta „${agentNode.data.agentKey || 'nowy agent'}” zmieniła strefę na ${
            nextZone === 'agent' ? 'Agenci (mode: primary)' : 'Subagenci (mode: subagent)'
          }.`,
          'info'
        );
      }
    },
    [snapEnabled, teamZones, setTeamZones, setNodes, showToast]
  );

  const applyParsedForgeConfig = useCallback(
    (
      rawForgeConfig: string,
      importedNodes: OpenCodeFlowNode[],
      importedZones: OpenCodeTeamZoneFlowNode[],
      importedEdges: DelegationFlowEdge[],
      legacyTeamNameHint?: string
    ): {
      nodes: OpenCodeFlowNode[];
      teamZones: OpenCodeTeamZoneFlowNode[];
      edges: DelegationFlowEdge[];
      status: ForgeConfigLoadStatus;
      suffixNotice: string;
    } => {
      const parsedCfg = parseForgeConfigResilient(rawForgeConfig);
      const { data, status } = parsedCfg;

      if (data.theme) setActiveTheme(data.theme);
      if (data.avatarStyle) setActiveAvatarStyle(data.avatarStyle);
      if (typeof data.snapEnabled === 'boolean') setSnapEnabled(data.snapEnabled);
      if (data.locale) setLocalePreference(data.locale);
      if (data.workspaceMode) setWorkspaceMode(data.workspaceMode);

      if (Object.keys(data.skillsLayout).length > 0) {
        setSkillNodes((prevSkills) =>
          prevSkills.map((skill) => {
            const slug = sanitizeSlug(skill.data.skillKey, skill.id);
            const pos = data.skillsLayout[slug] ?? data.skillsLayout[skill.id];
            return pos ? { ...skill, position: { x: pos.x, y: pos.y } } : skill;
          })
        );
      }

      if (data.configCards.length > 0) {
        setConfigNodes(data.configCards);
      }

      const layoutApplied = applyResilientAgentLayout(
        importedNodes,
        data.agentsLayout,
        importedZones,
        data.agentAvatars,
        data.groups,
        data.groupEdges,
        legacyTeamNameHint || data.teamName,
        importedEdges
      );

      const suffixMap: Record<ForgeConfigLoadStatus, string> = {
        ok: t('import.forgeConfig.suffix.ok'),
        partial: t('import.forgeConfig.suffix.partial'),
        missing: t('import.forgeConfig.suffix.missing'),
        invalid_json: t('import.forgeConfig.suffix.invalid'),
        empty_or_unrecognized: t('import.forgeConfig.suffix.empty'),
      };

      return {
        nodes: layoutApplied.nodes,
        teamZones: layoutApplied.teamZones,
        edges: layoutApplied.edges,
        status,
        suffixNotice: suffixMap[status],
      };
    },
    [setLocalePreference, setSkillNodes, setConfigNodes, t]
  );

  const handleLoadJsonString = useCallback(
    (
      rawText: string,
      sourceLabel?: string,
      rawForgeConfig?: string | null
    ): { ok: true; notice?: string } | { ok: false; error: string } => {
      const preParsedCfg =
        typeof rawForgeConfig === 'string'
          ? parseForgeConfigResilient(rawForgeConfig)
          : null;
      const avatarStyleForImport =
        preParsedCfg?.data.avatarStyle ?? activeAvatarStyle;

      const result = parseOpenCodeJson(rawText, avatarStyleForImport);
      if (!result.ok) {
        showToast(result.error, 'error');
        return { ok: false, error: result.error };
      }

      let finalNodes = result.nodes;
      let finalZones = result.teamZones;
      let finalEdges = result.edges;
      let notice: string | undefined;
      let toastTone: ToastMessage['tone'] = 'success';

      if (rawForgeConfig !== undefined) {
        if (rawForgeConfig === null) {
          notice = t('import.forgeConfig.suffix.missing');
          toastTone = 'info';
        } else {
          const applied = applyParsedForgeConfig(
            rawForgeConfig,
            result.nodes,
            result.teamZones,
            result.edges,
            result.teamName
          );
          finalNodes = applied.nodes;
          finalZones = applied.teamZones;
          finalEdges = applied.edges;
          notice = applied.suffixNotice;
          toastTone = applied.status === 'ok' ? 'success' : 'info';
        }
      }

      const parsedRawObj = parseOpenCodeConfigObjectSafe(rawText);
      if (parsedRawObj) {
        setImportedBaseConfigObj(extractGlobalBaseObject(parsedRawObj));
      }

      setTeamZones(finalZones);
      setNodes(finalNodes);
      setEdges(finalEdges);

      requestAnimationFrame(() => {
        fitView({ padding: 0.25, duration: 260 });
      });

      const baseMsg = sourceLabel
        ? t('import.loadedJson', { source: sourceLabel, count: finalNodes.length })
        : t('import.loadedJsonInline', { count: finalNodes.length });

      showToast(notice ? `${baseMsg} ${notice}` : baseMsg, toastTone);
      return { ok: true, notice };
    },
    [
      activeAvatarStyle,
      setTeamZones,
      setNodes,
      setEdges,
      fitView,
      showToast,
      applyParsedForgeConfig,
      t,
    ]
  );

  const handleLoadMarkdownTeam = useCallback(
    (
      files: MarkdownFileInput[],
      sourceLabel: string,
      rawForgeConfig?: string | null
    ): { ok: true; notice?: string } | { ok: false; error: string } => {
      const preParsedCfg =
        typeof rawForgeConfig === 'string'
          ? parseForgeConfigResilient(rawForgeConfig)
          : null;
      const avatarStyleForImport =
        preParsedCfg?.data.avatarStyle ?? activeAvatarStyle;

      const result = parseMarkdownTeamFiles(files, avatarStyleForImport);
      if (!result.ok) {
        showToast(result.error, 'error');
        return { ok: false, error: result.error };
      }

      let finalNodes = result.nodes;
      let finalZones = result.teamZones;
      let finalEdges = result.edges;
      let notice: string | undefined;
      let toastMessage = t('import.loadedTeam', {
        source: sourceLabel,
        agents: result.nodes.length,
        edges: result.edges.length,
      });
      let toastTone: ToastMessage['tone'] = 'success';

      if (rawForgeConfig !== undefined) {
        if (rawForgeConfig === null) {
          notice = t('import.forgeConfig.suffix.missing');
          toastMessage = t('import.forgeConfig.missing', {
            source: sourceLabel,
            agents: result.nodes.length,
          });
          toastTone = 'info';
        } else {
          const applied = applyParsedForgeConfig(
            rawForgeConfig,
            result.nodes,
            result.teamZones,
            result.edges,
            result.teamName
          );
          finalNodes = applied.nodes;
          finalZones = applied.teamZones;
          finalEdges = applied.edges;
          notice = applied.suffixNotice;
          if (applied.status === 'ok') {
            toastMessage = t('import.forgeConfig.ok', {
              source: sourceLabel,
              agents: finalNodes.length,
            });
            toastTone = 'success';
          } else if (applied.status === 'partial') {
            toastMessage = t('import.forgeConfig.partial', {
              source: sourceLabel,
              agents: finalNodes.length,
            });
            toastTone = 'info';
          } else if (applied.status === 'invalid_json') {
            toastMessage = t('import.forgeConfig.invalid', {
              source: sourceLabel,
              agents: finalNodes.length,
            });
            toastTone = 'info';
          } else if (applied.status === 'empty_or_unrecognized') {
            toastMessage = t('import.forgeConfig.empty', {
              source: sourceLabel,
              agents: finalNodes.length,
            });
            toastTone = 'info';
          }
        }
      }

      setTeamZones(finalZones);
      setNodes(finalNodes);
      setEdges(finalEdges);

      requestAnimationFrame(() => {
        fitView({ padding: 0.25, duration: 260 });
      });

      showToast(toastMessage, toastTone);
      return { ok: true, notice };
    },
    [
      activeAvatarStyle,
      setTeamZones,
      setNodes,
      setEdges,
      fitView,
      showToast,
      applyParsedForgeConfig,
      t,
    ]
  );

  const handleCreateNewProject = useCallback(
    (mode: 'starter' | 'blank') => {
      setAlignmentGuides([]);
      setWorkspaceMode('agents');
      setImportedBaseConfigObj(null);
      setConfigNodes([]);

      if (mode === 'starter') {
        const starterZone = createStarterTeamZoneNode();
        const starterAgent = createStarterAgentNode();
        const starterSubagent = createStarterSubagentNode();
        setTeamZones([starterZone]);
        setNodes([starterAgent, starterSubagent]);
        setEdges([createStarterDelegationEdge()]);
        setSkillNodes(createStarterSkillNodes());
        setSelectedEnvFile({ kind: 'agent_md', nodeId: starterAgent.id });
        showToast(t('project.resetStarter'), 'success');
      } else {
        setTeamZones([]);
        setNodes([]);
        setEdges([]);
        setSkillNodes([]);
        setSelectedEnvFile({ kind: 'opencode_json' });
        showToast(t('project.resetBlank'), 'info');
      }

      requestAnimationFrame(() => {
        fitView({ padding: 0.3, duration: 260 });
      });
    },
    [setTeamZones, setNodes, setEdges, setSkillNodes, setConfigNodes, fitView, showToast, t]
  );

  const handleApplyPreset = useCallback(
    (preset: EnvironmentPreset) => {
      const parsedForge = preset.forgeConfigRaw
        ? parseForgeConfigResilient(preset.forgeConfigRaw)
        : null;
      const avatarStyle = parsedForge?.data.avatarStyle ?? activeAvatarStyle;

      let nextNodes: OpenCodeFlowNode[] = [];
      let nextZones: OpenCodeTeamZoneFlowNode[] = [];
      let nextEdges: DelegationFlowEdge[] = [];
      let nextTeam = sanitizeTeamPath(preset.teamName);

      if (preset.agentFiles.length > 0) {
        const parsedTeam = parseMarkdownTeamFiles(preset.agentFiles, avatarStyle);
        if (parsedTeam.ok) {
          nextNodes = parsedTeam.nodes;
          nextZones = parsedTeam.teamZones;
          nextEdges = parsedTeam.edges;
          if (parsedTeam.teamName !== undefined && parsedTeam.teamName !== '') {
            nextTeam = sanitizeTeamPath(parsedTeam.teamName);
          }
        }
      } else if (preset.opencodeJsonRaw) {
        const parsedJson = parseOpenCodeJson(preset.opencodeJsonRaw, avatarStyle);
        if (parsedJson.ok) {
          nextNodes = parsedJson.nodes;
          nextZones = parsedJson.teamZones;
          nextEdges = parsedJson.edges;
          if (parsedJson.teamName !== undefined) {
            nextTeam = sanitizeTeamPath(parsedJson.teamName);
          }
        }
      }

      let nextSkills =
        preset.skillFiles.length > 0
          ? parseSkillMarkdownFiles(preset.skillFiles)
          : [];

      if (parsedForge && Object.keys(parsedForge.data.skillsLayout).length > 0) {
        nextSkills = nextSkills.map((skill) => {
          const slug = sanitizeSlug(skill.data.skillKey, skill.id);
          const pos =
            parsedForge.data.skillsLayout[slug] ??
            parsedForge.data.skillsLayout[skill.id];
          return pos ? { ...skill, position: { x: pos.x, y: pos.y } } : skill;
        });
      }

      const rawBaseObj = preset.opencodeJsonRaw
        ? parseOpenCodeConfigObjectSafe(preset.opencodeJsonRaw)
        : null;
      const extractedBase = rawBaseObj ? extractGlobalBaseObject(rawBaseObj) : null;

      let nextConfigCards: OpenCodeConfigFlowNode[] = [];
      if (parsedForge && parsedForge.data.configCards.length > 0) {
        nextConfigCards = parsedForge.data.configCards;
      } else if (extractedBase && hasCustomOpenCodeGlobalSettings(extractedBase)) {
        nextConfigCards = [
          createNewConfigCardNode([], {
            label: `${preset.name} (baza)`,
            enabled: true,
            ...parseRawOpenCodeGlobalFields(extractedBase),
          }),
        ];
      }

      if (parsedForge && nextNodes.length > 0) {
        const layoutRes = applyResilientAgentLayout(
          nextNodes,
          parsedForge.data.agentsLayout,
          nextZones,
          parsedForge.data.agentAvatars,
          parsedForge.data.groups,
          parsedForge.data.groupEdges,
          nextTeam || parsedForge.data.teamName,
          nextEdges
        );
        nextNodes = layoutRes.nodes;
        nextZones = layoutRes.teamZones;
        nextEdges = layoutRes.edges;
      } else if (nextZones.length === 0 && nextTeam) {
        const migratedZone = createBoundingTeamZoneForNodes(nextNodes, nextTeam);
        nextZones = [migratedZone];
        nextNodes = nextNodes.map((n) => ({
          ...n,
          data: { ...n.data, teamId: migratedZone.id },
        }));
      }

      setAlignmentGuides([]);
      setWorkspaceMode('agents');
      setTeamZones(nextZones);
      setNodes(nextNodes);
      setEdges(nextEdges);
      setSkillNodes(nextSkills);
      setImportedBaseConfigObj(extractedBase);
      setConfigNodes(nextConfigCards);
      setSelectedEnvFile(
        nextNodes[0]
          ? { kind: 'agent_md', nodeId: nextNodes[0].id }
          : { kind: 'opencode_json' }
      );

      requestAnimationFrame(() => {
        fitView({ padding: 0.25, duration: 260 });
      });

      showToast(
        t('preset.applied', {
          name: preset.name,
          agents: nextNodes.length,
          skills: nextSkills.length,
        }),
        'success'
      );
    },
    [
      activeAvatarStyle,
      setTeamZones,
      setNodes,
      setEdges,
      setSkillNodes,
      setConfigNodes,
      fitView,
      showToast,
      t,
    ]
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
      'Wyeksportowano pojedynczy plik opencode.json z konfiguracją środowiska i agentami (bez plików .md).',
      'success'
    );
  }, [jsonString, showToast]);

  const handleExportZip = useCallback(async () => {
    try {
      const zip = new JSZip();
      // Bazowy opencode.json w paczce .opencode zawiera aktywne ustawienia globalne (bez dublowania agents/*.md)
      zip.file('.opencode/opencode.json', baseJsonString);
      zip.file('.opencode/package.json', OPENCODE_PACKAGE_JSON_STRING);

      for (const mdFile of markdownFiles) {
        zip.file(mdFile.archivePath, mdFile.content);
      }

      for (const zone of teamZones) {
        const slug = sanitizeTeamPath(zone.data.teamSlug);
        if (slug) {
          zip.folder(`.opencode/agents/${slug}`);
        }
      }

      if (skillFiles.length > 0) {
        for (const skillFile of skillFiles) {
          zip.file(skillFile.archivePath, skillFile.content);
        }
      } else {
        zip.folder('.opencode/skills');
      }

      zip.file(`.opencode/${FORGE_CONFIG_DIR}/forge-config.json`, forgeConfigString);
      zip.file(
        `.opencode/${FORGE_CONFIG_DIR}/forge-config.schema.json`,
        FORGE_CONFIG_SCHEMA_STRING
      );
      zip.file(`.opencode/${FORGE_CONFIG_DIR}/forge-readme.md`, FORGE_README_STRING);

      for (const emptyDir of OPENCODE_STATIC_EMPTY_DIRS) {
        zip.folder(`.opencode/${emptyDir}`);
      }

      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const link = document.createElement('a');
      link.href = url;
      const singleSlug =
        teamZones.length === 1 ? sanitizeTeamPath(teamZones[0].data.teamSlug) : '';
      link.download = singleSlug
        ? `opencode-${singleSlug.replace(/\//g, '-')}.zip`
        : 'opencode-env.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast(
        `Spakowano środowisko .opencode (${markdownFiles.length} agentów .md, ${teamZones.length} zespołów, ${skillFiles.length} SKILL.md, opencode-forge/).`,
        'success'
      );
    } catch {
      showToast('Nie udało się wygenerować paczki ZIP.', 'error');
    }
  }, [baseJsonString, markdownFiles, teamZones, skillFiles, forgeConfigString, showToast]);

  const handleSaveToDiskFolder = useCallback(async () => {
    try {
      const emptyTeamDirs = teamZones
        .map((z) => sanitizeTeamPath(z.data.teamSlug))
        .filter(Boolean);
      const folderName = await writeTeamFilesToPickedDirectory(
        markdownFiles,
        baseJsonString,
        skillFiles,
        forgeConfigString,
        emptyTeamDirs
      );
      showToast(
        `Zapisano środowisko ${folderName} (${markdownFiles.length} agentów .md, ${teamZones.length} zespołów, ${skillFiles.length} SKILL.md, opencode-forge/).`,
        'success'
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      showToast(
        'Bezpośredni zapis do folderu jest zablokowany w tym widoku — użyj eksportu ZIP.',
        'error'
      );
    }
  }, [baseJsonString, markdownFiles, teamZones, skillFiles, forgeConfigString, showToast]);

  const handleActiveNodesChange = useCallback<OnNodesChange<CanvasNode>>(
    (changes) => {
      if (workspaceMode === 'skills') {
        (onSkillNodesChange as OnNodesChange<CanvasNode>)(changes);
      } else if (workspaceMode === 'config') {
        (onConfigNodesChange as OnNodesChange<CanvasNode>)(changes);
      } else {
        const zoneIds = new Set(teamZones.map((z) => z.id));
        const zoneChanges: NodeChange<OpenCodeTeamZoneFlowNode>[] = [];
        const agentChanges: NodeChange<OpenCodeFlowNode>[] = [];
        const removedZoneIds: string[] = [];
        const removedAgentIds: string[] = [];

        for (const change of changes) {
          const targetId = 'id' in change ? change.id : '';
          if (targetId && zoneIds.has(targetId)) {
            if (change.type === 'remove') {
              removedZoneIds.push(targetId);
            } else {
              zoneChanges.push(change as NodeChange<OpenCodeTeamZoneFlowNode>);
            }
          } else {
            if (change.type === 'remove' && targetId) {
              removedAgentIds.push(targetId);
            }
            agentChanges.push(change as NodeChange<OpenCodeFlowNode>);
          }
        }

        if (zoneChanges.length > 0) {
          onTeamZonesChange(new NodeChangeset(zoneChanges));
        }
        if (agentChanges.length > 0) {
          onNodesChange(new NodeChangeset(agentChanges));
        }
        for (const zId of removedZoneIds) {
          deleteTeamZone(zId);
        }
        if (removedAgentIds.length > 0) {
          const removedSet = new Set(removedAgentIds);
          setEdges((eds) =>
            eds.filter((e) => !removedSet.has(e.source) && !removedSet.has(e.target))
          );
        }
      }
    },
    [
      workspaceMode,
      teamZones,
      onTeamZonesChange,
      onNodesChange,
      onSkillNodesChange,
      onConfigNodesChange,
      deleteTeamZone,
      setEdges,
    ]
  );

  const edgeRoutes = useMemo(
    () => computeEdgeRoutingMap(nodes, edges, teamZones, activeTheme),
    [nodes, edges, teamZones, activeTheme]
  );

  const enabledConfigCount = useMemo(
    () => configNodes.filter((c) => c.data.enabled).length,
    [configNodes]
  );

  const configCardsSummary = useMemo(
    () =>
      configNodes.map((c) => ({
        id: c.id,
        label: c.data.label,
        enabled: c.data.enabled,
        mcpCount: c.data.mcpServers.length,
        providerCount: c.data.providers.length,
      })),
    [configNodes]
  );

  const easterEggAvatarsUnlocked = useMemo(
    () =>
      teamZones.some((z) => sanitizeTeamPath(z.data.teamSlug) === 'heroes') ||
      nodes.some((n) => isHiddenEasterEggAvatarId(n.data.avatarId)),
    [teamZones, nodes]
  );

  useEffect(() => {
    void fetchServerAvatars(easterEggAvatarsUnlocked).catch(() => {
      // Cichy prefetch rejestru avatarów z serwera przy starcie lub odblokowaniu easter egga
    });
  }, [easterEggAvatarsUnlocked]);

  const contextValue = useMemo(
    () => ({
      activeTheme,
      activeAvatarStyle,
      easterEggAvatarsUnlocked,
      availableSkills,
      availableAgentRefs,
      teamSlugByNodeId,
      memberCountByZoneId,
      edgeRoutes,
      updateCardData,
      duplicateCard,
      deleteCard,
      addCardToZone,
      toggleAgentSkill,
      updateTeamZoneData,
      commitTeamZoneSlug,
      resizeTeamZone,
      deleteTeamZone,
      updateSkillData,
      duplicateSkill,
      deleteSkill,
      addSkillCard,
      createConfigCard,
      updateConfigCardData,
      toggleConfigCardEnabled,
      duplicateConfigCard,
      deleteConfigCard,
      updateEdgeEffect,
      deleteEdge,
      openPromptModal: setPromptModalNodeId,
      openSkillModal: setSkillModalNodeId,
    }),
    [
      activeTheme,
      activeAvatarStyle,
      easterEggAvatarsUnlocked,
      availableSkills,
      availableAgentRefs,
      teamSlugByNodeId,
      memberCountByZoneId,
      edgeRoutes,
      updateCardData,
      duplicateCard,
      deleteCard,
      addCardToZone,
      toggleAgentSkill,
      updateTeamZoneData,
      commitTeamZoneSlug,
      resizeTeamZone,
      deleteTeamZone,
      updateSkillData,
      duplicateSkill,
      deleteSkill,
      addSkillCard,
      createConfigCard,
      updateConfigCardData,
      toggleConfigCardEnabled,
      duplicateConfigCard,
      deleteConfigCard,
      updateEdgeEffect,
      deleteEdge,
    ]
  );

  return (
    <CanvasActionsProvider value={contextValue}>
      <div className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--canvas-bg)] text-[var(--text-primary)]">
        <TopToolbar
          activeTheme={activeTheme}
          onChangeTheme={setActiveTheme}
          activeAvatarStyle={activeAvatarStyle}
          onChangeAvatarStyle={setActiveAvatarStyle}
          teamZoneCount={teamZones.length}
          onAddTeamZone={addTeamZone}
          workspaceMode={workspaceMode}
          onChangeWorkspaceMode={handleChangeWorkspaceMode}
          agentTotalCount={nodes.length}
          skillCount={skillNodes.length}
          snapEnabled={snapEnabled}
          onToggleSnap={() => setSnapEnabled((prev) => !prev)}
          onFitView={() => fitView({ padding: 0.25, duration: 260 })}
          onOpenHelp={() => setIsHelpOpen(true)}
          onExportZip={handleExportZip}
          isOutputDrawerOpen={isOutputDrawerOpen}
          onToggleOutputDrawer={() => setIsOutputDrawerOpen((prev) => !prev)}
          isImportDrawerOpen={isFolderDrawerOpen}
          onToggleImportDrawer={() => {
            setIsFolderDrawerOpen((prev) => {
              const next = !prev;
              if (next) setIsOptionsDrawerOpen(false);
              return next;
            });
          }}
          isOptionsDrawerOpen={isOptionsDrawerOpen}
          onToggleOptionsDrawer={() => {
            setIsOptionsDrawerOpen((prev) => {
              const next = !prev;
              if (next) setIsFolderDrawerOpen(false);
              return next;
            });
          }}
        />

        <main className="relative flex-1 overflow-hidden">
          <ReactFlow<CanvasNode, DelegationFlowEdge>
            nodes={activeCanvasNodes}
            edges={activeCanvasEdges}
            onNodesChange={handleActiveNodesChange}
            onEdgesChange={workspaceMode === 'agents' ? onEdgesChange : undefined}
            onConnect={workspaceMode === 'agents' ? onConnect : undefined}
            onNodeDragStart={handleNodeDragStart}
            onNodeDrag={handleNodeDrag}
            onNodeDragStop={handleNodeDragStop}
            onSelectionChange={handleCanvasSelectionChange}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            fitView
            fitViewOptions={{ padding: 0.35, maxZoom: 0.9 }}
            minZoom={0.2}
            maxZoom={1.8}
            snapToGrid={snapEnabled}
            snapGrid={[SNAP_GRID_SIZE, SNAP_GRID_SIZE]}
            elevateNodesOnSelect={false}
            deleteKeyCode={['Backspace', 'Delete']}
            proOptions={{ hideAttribution: true }}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={SNAP_GRID_SIZE}
              size={1.25}
              color="var(--grid-dot)"
            />

            {workspaceMode === 'skills' ? (
              <SkillsBackdrop skillCount={skillNodes.length} />
            ) : workspaceMode === 'config' ? (
              <OpencodeJsonBackdrop
                configCount={configNodes.length}
                enabledConfigCount={enabledConfigCount}
              />
            ) : (
              <ZoneBackdrop agentCount={agentCount} subagentCount={subagentCount} />
            )}

            <CanvasHintsBar workspaceMode={workspaceMode} />

            <AlignmentGuides guides={alignmentGuides} />

            <Controls position="bottom-left" showInteractive={false} />

            <MiniMap<CanvasNode>
              position="bottom-right"
              pannable
              zoomable
              nodeColor={(node) => {
                if (node.type === 'opencodeTeamZone') {
                  const zoneData = node.data as OpenCodeTeamZoneData | undefined;
                  return getTeamZoneColorTokens(zoneData?.colorId, activeTheme).accent;
                }
                if (node.type === 'opencodeConfig') {
                  return 'var(--accent-config)';
                }
                if (node.type === 'opencodeSkill') {
                  return 'var(--accent-skill)';
                }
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

          <OptionsDrawer
            isOpen={isOptionsDrawerOpen}
            onClose={() => setIsOptionsDrawerOpen(false)}
            hasExistingWork={
              nodes.length > 0 ||
              teamZones.length > 0 ||
              skillNodes.length > 0 ||
              configNodes.length > 0
            }
            onCreateNewProject={handleCreateNewProject}
            onApplyPreset={handleApplyPreset}
          />

          <FolderExplorerDrawer
            isOpen={isFolderDrawerOpen}
            onClose={() => setIsFolderDrawerOpen(false)}
            activeAgentKey={activeAgentKey}
            onSelectAgentKeyFromDisk={handleSelectAgentKeyFromDisk}
            onLoadJsonFromDisk={(raw, fileName, rawForgeConfig) =>
              handleLoadJsonString(raw, fileName, rawForgeConfig)
            }
            onLoadMarkdownTeamFromDisk={(files, label, rawForgeConfig) =>
              handleLoadMarkdownTeam(files, label, rawForgeConfig)
            }
          />

          <EnvironmentTreePanel
            isOpen={isOutputDrawerOpen && isTreePanelOpen}
            onClose={() => setIsTreePanelOpen(false)}
            teamZones={teamZones}
            workspaceMode={workspaceMode}
            markdownFiles={markdownFiles}
            skillFiles={skillFiles}
            selectedFile={selectedEnvFile}
            onSelectFile={handleSelectEnvFile}
          />

          <JsonDrawer
            isOpen={isOutputDrawerOpen}
            onClose={() => {
              setIsOutputDrawerOpen(false);
              setIsTreePanelOpen(false);
            }}
            workspaceMode={workspaceMode}
            baseJsonString={baseJsonString}
            fullJsonString={jsonString}
            forgeConfigString={forgeConfigString}
            markdownFiles={markdownFiles}
            skillFiles={skillFiles}
            agentCount={agentCount}
            subagentCount={subagentCount}
            connectionCount={edges.length}
            configCardsSummary={configCardsSummary}
            selectedFile={selectedEnvFile}
            selectedFileSeq={envSelectionSeq}
            onSelectFile={handleSelectEnvFile}
            onFocusNode={handleFocusNode}
            isTreePanelOpen={isTreePanelOpen}
            onToggleTreePanel={() => setIsTreePanelOpen((prev) => !prev)}
            onExportJsonFile={handleExportJsonFile}
            onExportZip={handleExportZip}
            onSaveToDiskFolder={handleSaveToDiskFolder}
            onLoadPastedJson={(raw) => handleLoadJsonString(raw)}
            selectedNodeId={selectedMdNode?.id ?? null}
            selectedNodePrompt={selectedMdNode?.data.prompt ?? null}
            onChangeNodePrompt={(nodeId, nextPrompt) =>
              updateCardData(nodeId, (prev) => ({ ...prev, prompt: nextPrompt }))
            }
            onOpenPromptModal={setPromptModalNodeId}
            selectedSkillId={selectedSkillNode?.id ?? null}
            selectedSkillContent={selectedSkillNode?.data.content ?? null}
            onChangeSkillContent={(skillId, nextContent) =>
              updateSkillData(skillId, (prev) => ({ ...prev, content: nextContent }))
            }
            onOpenSkillModal={setSkillModalNodeId}
          />

          <HelpManualModal
            isOpen={isHelpOpen}
            onClose={() => setIsHelpOpen(false)}
          />

          <PromptEditorModal
            node={promptModalNode}
            onClose={() => setPromptModalNodeId(null)}
          />

          <SkillEditorModal
            skill={skillModalNode}
            onClose={() => setSkillModalNodeId(null)}
          />
        </main>
      </div>
    </CanvasActionsProvider>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <ReactFlowProvider>
        <StudioWorkspace />
      </ReactFlowProvider>
    </I18nProvider>
  );
}
