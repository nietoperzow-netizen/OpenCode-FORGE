import { useCallback, useEffect, useMemo, useState } from 'react';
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
  parseForgeConfigResilient,
  serializeForgeConfigJson,
  type ForgeConfigLoadStatus,
} from './schema/forgeConfig';
import {
  OPENCODE_PACKAGE_JSON_STRING,
  OPENCODE_STATIC_EMPTY_DIRS,
  createId,
  createNewAgentNode,
  createNewSkillNode,
  createStarterAgentNode,
  createStarterDelegationEdge,
  createStarterSkillNodes,
  createStarterSubagentNode,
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
  parseOpenCodeConfigObjectSafe,
  parseRawOpenCodeGlobalFields,
} from './schema/opencodeConfigSchema';
import type { ThemeId } from './theme/palettes';
import type {
  AgentZone,
  DelegationFlowEdge,
  OpenCodeAgentData,
  OpenCodeConfigCardData,
  OpenCodeConfigFlowNode,
  OpenCodeFlowNode,
  OpenCodeSkillData,
  OpenCodeSkillFlowNode,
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

type CanvasNode = OpenCodeFlowNode | OpenCodeSkillFlowNode | OpenCodeConfigFlowNode;

const nodeTypes: NodeTypes = {
  opencodeAgent: RpgCardNode,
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
  teamName: string;
  nodes: OpenCodeFlowNode[];
  edges: DelegationFlowEdge[];
  skills: OpenCodeSkillFlowNode[];
  configNodes?: OpenCodeConfigFlowNode[];
  importedBaseConfigObj?: Record<string, unknown> | null;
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
          return {
            teamName: typeof parsed.teamName === 'string' ? parsed.teamName : 'team',
            nodes: parsed.nodes,
            edges: Array.isArray(parsed.edges) ? parsed.edges : [],
            skills: parsedSkills,
            configNodes: Array.isArray(parsed.configNodes) ? parsed.configNodes : [],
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
      teamName: 'team',
      nodes: [createStarterAgentNode(), createStarterSubagentNode()],
      edges: [createStarterDelegationEdge()],
      skills: createStarterSkillNodes(),
      configNodes: [],
      importedBaseConfigObj: null,
    };
  }, []);

  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('agents');
  const [teamName, setTeamName] = useState<string>(initialWorkspace.teamName);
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

  // Zapis stanu sesji (wraz ze współrzędnymi i wyłączonymi kartami config) w localStorage przeglądarki
  useEffect(() => {
    try {
      const payload: PersistedWorkspace = {
        teamName,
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
  }, [teamName, nodes, edges, skillNodes, configNodes, importedBaseConfigObj]);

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
    () => serializeToOpenCodeJson(nodes, edges, teamName, baseOpenCodeJsonObj),
    [nodes, edges, teamName, baseOpenCodeJsonObj]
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
        teamName,
        locale: localePreference,
        agentNodes: nodes,
        skillNodes,
        configNodes,
      }),
    [
      activeTheme,
      activeAvatarStyle,
      workspaceMode,
      snapEnabled,
      teamName,
      localePreference,
      nodes,
      skillNodes,
      configNodes,
    ]
  );

  const availableAgentRefs = useMemo(
    () =>
      Array.from(
        new Set(nodes.map((n) => resolveAgentRef(n.data.agentKey, teamName)))
      ),
    [nodes, teamName]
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

  const activeCanvasNodes: CanvasNode[] = useMemo(
    () =>
      workspaceMode === 'skills'
        ? skillNodes
        : workspaceMode === 'config'
          ? configNodes
          : nodes,
    [workspaceMode, skillNodes, configNodes, nodes]
  );
  const activeCanvasEdges = workspaceMode === 'agents' ? edges : [];

  const handleNodeDrag = useCallback<OnNodeDrag<CanvasNode>>(
    (_event, draggedNode) => {
      if (!snapEnabled) {
        if (alignmentGuides.length > 0) {
          setAlignmentGuides([]);
        }
        return;
      }

      const { position, guides } = computeSnapAndGuides(
        draggedNode,
        activeCanvasNodes,
        snapEnabled
      );
      setAlignmentGuides(guides);

      if (
        position.x !== draggedNode.position.x ||
        position.y !== draggedNode.position.y
      ) {
        if (draggedNode.type === 'opencodeConfig') {
          setConfigNodes((cfgs) =>
            cfgs.map((c) => (c.id === draggedNode.id ? { ...c, position } : c))
          );
        } else if (draggedNode.type === 'opencodeSkill') {
          setSkillNodes((sks) =>
            sks.map((s) => (s.id === draggedNode.id ? { ...s, position } : s))
          );
        } else {
          setNodes((nds) =>
            nds.map((n) => (n.id === draggedNode.id ? { ...n, position } : n))
          );
        }
      }
    },
    [
      snapEnabled,
      alignmentGuides.length,
      activeCanvasNodes,
      setConfigNodes,
      setNodes,
      setSkillNodes,
    ]
  );

  // Przeciągnięcie karty przez poziomą linię podziału Y = 0 automatycznie zmienia mode (primary <-> subagent)
  const handleNodeDragStop = useCallback<OnNodeDrag<CanvasNode>>(
    (_event, draggedNode) => {
      setAlignmentGuides([]);
      if (
        draggedNode.type === 'opencodeSkill' ||
        draggedNode.type === 'opencodeConfig'
      ) {
        return;
      }

      const agentNode = draggedNode as OpenCodeFlowNode;
      const nextZone = resolveZoneFromY(agentNode.position.y, 420);
      const currentZone: AgentZone =
        agentNode.data.mode === 'subagent' ? 'subagent' : 'agent';

      if (currentZone !== nextZone) {
        const nextMode = nextZone === 'subagent' ? 'subagent' : 'primary';
        setNodes((nds) =>
          nds.map((node) =>
            node.id === agentNode.id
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
          `Karta „${agentNode.data.agentKey || 'nowy agent'}” zmieniła strefę na ${
            nextZone === 'agent' ? 'Agenci (mode: primary)' : 'Subagenci (mode: subagent)'
          }.`,
          'info'
        );
      }
    },
    [setNodes, showToast]
  );

  const applyParsedForgeConfig = useCallback(
    (
      rawForgeConfig: string,
      importedNodes: OpenCodeFlowNode[],
      effectiveTeamName: string
    ): {
      nodes: OpenCodeFlowNode[];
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
        effectiveTeamName,
        data.agentAvatars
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

      const nextTeamName =
        result.teamName !== undefined
          ? sanitizeTeamPath(result.teamName)
          : preParsedCfg?.data.teamName !== undefined
            ? preParsedCfg.data.teamName
            : teamName;
      if (result.teamName !== undefined || preParsedCfg?.data.teamName !== undefined) {
        setTeamName(nextTeamName);
      }

      let finalNodes = result.nodes;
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
            nextTeamName
          );
          finalNodes = applied.nodes;
          notice = applied.suffixNotice;
          toastTone = applied.status === 'ok' ? 'success' : 'info';
        }
      }

      const parsedRawObj = parseOpenCodeConfigObjectSafe(rawText);
      if (parsedRawObj) {
        setImportedBaseConfigObj(extractGlobalBaseObject(parsedRawObj));
      }

      setNodes(finalNodes);
      setEdges(result.edges);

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
      teamName,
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

      const nextTeamName =
        result.teamName !== undefined
          ? sanitizeTeamPath(result.teamName)
          : preParsedCfg?.data.teamName !== undefined
            ? preParsedCfg.data.teamName
            : teamName;
      if (result.teamName !== undefined || preParsedCfg?.data.teamName !== undefined) {
        setTeamName(nextTeamName);
      }

      let finalNodes = result.nodes;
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
            nextTeamName
          );
          finalNodes = applied.nodes;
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

      setNodes(finalNodes);
      setEdges(result.edges);

      requestAnimationFrame(() => {
        fitView({ padding: 0.25, duration: 260 });
      });

      showToast(toastMessage, toastTone);
      return { ok: true, notice };
    },
    [
      activeAvatarStyle,
      teamName,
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
        const starterAgent = createStarterAgentNode();
        const starterSubagent = createStarterSubagentNode();
        setTeamName('team');
        setNodes([starterAgent, starterSubagent]);
        setEdges([createStarterDelegationEdge()]);
        setSkillNodes(createStarterSkillNodes());
        setSelectedEnvFile({ kind: 'agent_md', nodeId: starterAgent.id });
        showToast(t('project.resetStarter'), 'success');
      } else {
        setTeamName('');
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
    [setNodes, setEdges, setSkillNodes, setConfigNodes, fitView, showToast, t]
  );

  const handleApplyPreset = useCallback(
    (preset: EnvironmentPreset) => {
      const parsedForge = preset.forgeConfigRaw
        ? parseForgeConfigResilient(preset.forgeConfigRaw)
        : null;
      const avatarStyle = parsedForge?.data.avatarStyle ?? activeAvatarStyle;

      let nextNodes: OpenCodeFlowNode[] = [];
      let nextEdges: DelegationFlowEdge[] = [];
      let nextTeam = sanitizeTeamPath(preset.teamName);

      if (preset.agentFiles.length > 0) {
        const parsedTeam = parseMarkdownTeamFiles(preset.agentFiles, avatarStyle);
        if (parsedTeam.ok) {
          nextNodes = parsedTeam.nodes;
          nextEdges = parsedTeam.edges;
          if (parsedTeam.teamName !== undefined && parsedTeam.teamName !== '') {
            nextTeam = sanitizeTeamPath(parsedTeam.teamName);
          }
        }
      } else if (preset.opencodeJsonRaw) {
        const parsedJson = parseOpenCodeJson(preset.opencodeJsonRaw, avatarStyle);
        if (parsedJson.ok) {
          nextNodes = parsedJson.nodes;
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
          nextTeam,
          parsedForge.data.agentAvatars
        );
        nextNodes = layoutRes.nodes;
      }

      setAlignmentGuides([]);
      setWorkspaceMode('agents');
      setTeamName(nextTeam);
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
      const cleanTeam = sanitizeTeamPath(teamName);
      link.download = cleanTeam
        ? `opencode-${cleanTeam.replace(/\//g, '-')}.zip`
        : 'opencode-env.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast(
        `Spakowano środowisko .opencode (${markdownFiles.length} agentów .md, ${skillFiles.length} SKILL.md, opencode-forge/).`,
        'success'
      );
    } catch {
      showToast('Nie udało się wygenerować paczki ZIP.', 'error');
    }
  }, [baseJsonString, markdownFiles, skillFiles, forgeConfigString, teamName, showToast]);

  const handleSaveToDiskFolder = useCallback(async () => {
    try {
      const folderName = await writeTeamFilesToPickedDirectory(
        markdownFiles,
        baseJsonString,
        skillFiles,
        forgeConfigString
      );
      showToast(
        `Zapisano środowisko ${folderName} (${markdownFiles.length} agentów .md, ${skillFiles.length} SKILL.md, opencode-forge/).`,
        'success'
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      showToast(
        'Bezpośredni zapis do folderu jest zablokowany w tym widoku — użyj eksportu ZIP.',
        'error'
      );
    }
  }, [baseJsonString, markdownFiles, skillFiles, forgeConfigString, showToast]);

  const handleActiveNodesChange = useCallback<OnNodesChange<CanvasNode>>(
    (changes) => {
      if (workspaceMode === 'skills') {
        (onSkillNodesChange as OnNodesChange<CanvasNode>)(changes);
      } else if (workspaceMode === 'config') {
        (onConfigNodesChange as OnNodesChange<CanvasNode>)(changes);
      } else {
        (onNodesChange as OnNodesChange<CanvasNode>)(changes);
      }
    },
    [workspaceMode, onNodesChange, onSkillNodesChange, onConfigNodesChange]
  );

  const edgeRoutes = useMemo(
    () => computeEdgeRoutingMap(nodes, edges),
    [nodes, edges]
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
      teamName.trim().toLowerCase() === 'heroes' ||
      nodes.some((n) => isHiddenEasterEggAvatarId(n.data.avatarId)),
    [teamName, nodes]
  );

  useEffect(() => {
    void fetchServerAvatars(easterEggAvatarsUnlocked).catch(() => {
      // Cichy prefetch rejestru avatarów z serwera przy starcie lub odblokowaniu easter egga
    });
  }, [easterEggAvatarsUnlocked]);

  const contextValue = useMemo(
    () => ({
      teamName,
      activeAvatarStyle,
      easterEggAvatarsUnlocked,
      availableSkills,
      availableAgentRefs,
      edgeRoutes,
      updateCardData,
      duplicateCard,
      deleteCard,
      addCardToZone,
      toggleAgentSkill,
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
      teamName,
      activeAvatarStyle,
      easterEggAvatarsUnlocked,
      availableSkills,
      availableAgentRefs,
      edgeRoutes,
      updateCardData,
      duplicateCard,
      deleteCard,
      addCardToZone,
      toggleAgentSkill,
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
          teamName={teamName}
          onChangeTeamName={setTeamName}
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
              nodes.length > 0 || skillNodes.length > 0 || configNodes.length > 0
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
            teamName={teamName}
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
