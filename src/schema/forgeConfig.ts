import {
  isUnknownAvatarId,
  type AvatarStyleFilter,
} from '../data/avatarLibrary';
import {
  normalizeLocalePreference,
} from '../i18n';
import type { LocalePreference } from '../i18n/types';
import {
  buildAgentTeamSlugMap,
  createId,
  createNewTeamZoneNode,
  resolveAgentRef,
  sanitizeSlug,
  sanitizeTeamPath,
} from './opencodeAdapter';
import {
  normalizeTeamZoneColorId,
  normalizeTeamZonePatternId,
  type ThemeId,
} from '../theme/palettes';
import type {
  DelegationFlowEdge,
  OpenCodeConfigCardData,
  OpenCodeConfigFlowNode,
  OpenCodeFlowNode,
  OpenCodeSkillFlowNode,
  OpenCodeTeamZoneFlowNode,
  PermissionEffect,
  TeamZonePatternId,
  WorkspaceMode,
} from '../types/schema';
import { createDefaultConfigCardData } from './opencodeConfigSchema';

export interface ForgeNodePosition {
  x: number;
  y: number;
}

export interface ForgeCanvasNote {
  id: string;
  title: string;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
}

export interface ForgeCardGroup {
  id: string;
  label: string;
  description?: string;
  nodeIds: string[];
  color?: string;
  pattern?: TeamZonePatternId;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}

export interface ForgeGroupEdge {
  id: string;
  source: string;
  targetGroupId: string;
  targetHandle?: string;
  effect: PermissionEffect;
}

export interface PersistedForgeConfigCard {
  id: string;
  position: ForgeNodePosition;
  data: OpenCodeConfigCardData;
}

export interface ForgeConfigFile {
  $schema: './forge-config.schema.json';
  version: '1.0.0';
  editor: {
    theme: ThemeId;
    avatarStyle: AvatarStyleFilter;
    workspaceMode: WorkspaceMode;
    snapEnabled: boolean;
    snapGap: number;
    teamName: string;
    locale?: LocalePreference;
  };
  layout: {
    agents: Record<string, ForgeNodePosition>;
    skills: Record<string, ForgeNodePosition>;
    config?: Record<string, ForgeNodePosition>;
  };
  configCards?: PersistedForgeConfigCard[];
  agentAvatars?: Record<string, string>;
  annotations: {
    notes: ForgeCanvasNote[];
    groups: ForgeCardGroup[];
    groupEdges?: ForgeGroupEdge[];
  };
}

export const FORGE_CONFIG_DIR = 'opencode-forge';

export const FORGE_CONFIG_SCHEMA_OBJ = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://opencode-forge.local/schemas/forge-config.schema.json',
  title: 'OPENCODE FORGE Workspace Config',
  description:
    'Configuration schema for OPENCODE FORGE visual editor stored in .opencode/opencode-forge/forge-config.json (ignored by OpenCode engine).',
  type: 'object',
  additionalProperties: false,
  required: ['$schema', 'version', 'editor', 'layout', 'annotations'],
  properties: {
    $schema: {
      type: 'string',
      description: 'Relative path to the JSON Schema.',
    },
    version: {
      type: 'string',
      const: '1.0.0',
    },
    editor: {
      type: 'object',
      additionalProperties: false,
      required: [
        'theme',
        'avatarStyle',
        'workspaceMode',
        'snapEnabled',
        'snapGap',
        'teamName',
      ],
      properties: {
        theme: {
          type: 'string',
          enum: ['phosphor', 'amber', 'light'],
        },
        avatarStyle: {
          type: 'string',
          enum: ['all', 'cyberpunk', 'office'],
        },
        workspaceMode: {
          type: 'string',
          enum: ['agents', 'skills', 'config'],
        },
        snapEnabled: {
          type: 'boolean',
        },
        snapGap: {
          type: 'number',
          minimum: 0,
        },
        teamName: {
          type: 'string',
        },
        locale: {
          type: 'string',
          description: 'Optional editor UI locale preference (auto, pl, en, ...).',
        },
      },
    },
    layout: {
      type: 'object',
      additionalProperties: false,
      required: ['agents', 'skills'],
      properties: {
        agents: {
          type: 'object',
          additionalProperties: {
            $ref: '#/$defs/point2d',
          },
        },
        skills: {
          type: 'object',
          additionalProperties: {
            $ref: '#/$defs/point2d',
          },
        },
        config: {
          type: 'object',
          description: 'Optional coordinates for opencode.json configuration cards.',
          additionalProperties: {
            $ref: '#/$defs/point2d',
          },
        },
      },
    },
    configCards: {
      type: 'array',
      description:
        'Saved opencode.json configuration cards (both enabled and disabled) stored outside .opencode/opencode.json.',
      items: {
        type: 'object',
        required: ['id', 'position', 'data'],
        properties: {
          id: { type: 'string' },
          position: { $ref: '#/$defs/point2d' },
          data: { type: 'object' },
        },
      },
    },
    agentAvatars: {
      type: 'object',
      description: 'Optional custom or easter-egg avatar ID overrides keyed by agent reference.',
      additionalProperties: {
        type: 'string',
      },
    },
    annotations: {
      type: 'object',
      additionalProperties: false,
      required: ['notes', 'groups'],
      properties: {
        notes: {
          type: 'array',
          description: 'Canvas text notes (planned).',
          items: {
            type: 'object',
            required: ['id', 'title', 'text', 'x', 'y', 'width', 'height'],
            properties: {
              id: { type: 'string' },
              title: { type: 'string' },
              text: { type: 'string' },
              x: { type: 'number' },
              y: { type: 'number' },
              width: { type: 'number' },
              height: { type: 'number' },
              color: { type: 'string' },
            },
          },
        },
        groups: {
          type: 'array',
          description: 'Spatial team zones on the Agents canvas.',
          items: {
            type: 'object',
            required: ['id', 'label', 'nodeIds'],
            properties: {
              id: { type: 'string' },
              label: { type: 'string' },
              description: { type: 'string' },
              nodeIds: {
                type: 'array',
                items: { type: 'string' },
              },
              color: { type: 'string' },
              pattern: {
                type: 'string',
                enum: ['dots', 'stripes', 'grid'],
              },
              x: { type: 'number' },
              y: { type: 'number' },
              width: { type: 'number' },
              height: { type: 'number' },
            },
          },
        },
        groupEdges: {
          type: 'array',
          description: 'Delegation edges connecting supervisors to team zones.',
          items: {
            type: 'object',
            required: ['id', 'source', 'targetGroupId', 'effect'],
            properties: {
              id: { type: 'string' },
              source: { type: 'string' },
              targetGroupId: { type: 'string' },
              targetHandle: { type: 'string' },
              effect: {
                type: 'string',
                enum: ['allow', 'ask', 'deny'],
              },
            },
          },
        },
      },
    },
  },
  $defs: {
    point2d: {
      type: 'object',
      additionalProperties: false,
      required: ['x', 'y'],
      properties: {
        x: { type: 'number' },
        y: { type: 'number' },
      },
    },
  },
} as const;

export const FORGE_CONFIG_SCHEMA_STRING = JSON.stringify(
  FORGE_CONFIG_SCHEMA_OBJ,
  null,
  2
);

export const FORGE_README_STRING = `# .opencode/opencode-forge/

Ten katalog przechowuje metadane wizualnego edytora **OPENCODE FORGE** i **nie wpływa na działanie narzędzia OpenCode**.

## Dlaczego ten folder jest bezpieczny?
Silnik OpenCode skanuje wyłącznie plik główny \`opencode.json\` / \`opencode.jsonc\` oraz rozpoznane katalogi konwencji (\`agents/\`, \`commands/\`, \`modes/\`, \`plugins/\`, \`skills/\`, \`tools/\`, \`themes/\`).
Dodatkowy podkatalog \`opencode-forge/\` jest podczas uruchamiania OpenCode całkowicie pomijany.

## Zawartość katalogu
- \`forge-config.json\` — zapisane ustawienia renderowania edytora (motyw, seria avatarów, aktywna przestrzeń, tryb przyciągania Snap, preferowany język interfejsu, współrzędne kart na płótnie, włączone i wyłączone karty konfiguracji \`opencode.json\` oraz miejsce na notatki i nazwane grupy).
- \`forge-config.schema.json\` — schemat JSON Schema definiujący poprawną strukturę pliku \`forge-config.json\`.
- \`forge-readme.md\` — ten plik informacyjny.

## Ważne: zakaz ręcznej edycji
**Plików w katalogu \`opencode-forge/\` nie wolno edytować ręcznie.**
Wszystkie pliki w tym folderze są generowane i zarządzane automatycznie przez aplikację **OPENCODE FORGE** oraz są w interfejsie zablokowane do odczytu — ręczna modyfikacja może spowodować niezgodność ze schematem lub utratę układu płótna przy ponownym eksporcie.
`;

export function serializeForgeConfigJson(params: {
  theme: ThemeId;
  avatarStyle: AvatarStyleFilter;
  workspaceMode: WorkspaceMode;
  snapEnabled: boolean;
  snapGap: number;
  teamZones?: OpenCodeTeamZoneFlowNode[];
  teamName?: string;
  locale?: LocalePreference;
  agentNodes: OpenCodeFlowNode[];
  edges?: DelegationFlowEdge[];
  skillNodes: OpenCodeSkillFlowNode[];
  configNodes?: OpenCodeConfigFlowNode[];
}): string {
  const teamZones = params.teamZones ?? [];
  const teamSlugMap = buildAgentTeamSlugMap(params.agentNodes, teamZones);
  const zoneIds = new Set(teamZones.map((z) => z.id));

  const getEffectiveTeamSlug = (node: OpenCodeFlowNode): string =>
    teamZones.length > 0
      ? teamSlugMap.get(node.id) ?? ''
      : sanitizeTeamPath(params.teamName ?? '');

  const agentsLayout: Record<string, ForgeNodePosition> = {};
  const nodeRefById = new Map<string, string>();
  for (const node of params.agentNodes) {
    const key = resolveAgentRef(node.data.agentKey, getEffectiveTeamSlug(node));
    nodeRefById.set(node.id, key);
    agentsLayout[key] = {
      x: Math.round(node.position.x),
      y: Math.round(node.position.y),
    };
  }

  const skillsLayout: Record<string, ForgeNodePosition> = {};
  for (const skill of params.skillNodes) {
    const key = sanitizeSlug(skill.data.skillKey, skill.id);
    skillsLayout[key] = {
      x: Math.round(skill.position.x),
      y: Math.round(skill.position.y),
    };
  }

  const configLayout: Record<string, ForgeNodePosition> = {};
  const persistedConfigCards: PersistedForgeConfigCard[] = [];
  for (const card of params.configNodes ?? []) {
    const roundedPos = {
      x: Math.round(card.position.x),
      y: Math.round(card.position.y),
    };
    configLayout[card.id] = roundedPos;
    persistedConfigCards.push({
      id: card.id,
      position: roundedPos,
      data: card.data,
    });
  }

  const agentAvatars: Record<string, string> = {};
  for (const node of params.agentNodes) {
    if (!isUnknownAvatarId(node.data.avatarId) && node.data.avatarId) {
      const key = resolveAgentRef(node.data.agentKey, getEffectiveTeamSlug(node));
      agentAvatars[key] = node.data.avatarId;
    }
  }

  const persistedGroups: ForgeCardGroup[] = teamZones.map((zone) => {
    const memberRefs = params.agentNodes
      .filter((n) => n.data.teamId === zone.id)
      .map((n) => nodeRefById.get(n.id) ?? n.id);
    const width = Math.round(zone.measured?.width ?? zone.width ?? zone.data.width);
    const height = Math.round(zone.measured?.height ?? zone.height ?? zone.data.height);
    return {
      id: zone.id,
      label: sanitizeTeamPath(zone.data.teamSlug) || 'team',
      ...(zone.data.description.trim()
        ? { description: zone.data.description.trim() }
        : {}),
      nodeIds: memberRefs,
      color: zone.data.colorId,
      pattern: normalizeTeamZonePatternId(zone.data.patternId),
      x: Math.round(zone.position.x),
      y: Math.round(zone.position.y),
      width,
      height,
    };
  });

  const persistedGroupEdges: ForgeGroupEdge[] = (params.edges ?? [])
    .filter((edge) => zoneIds.has(edge.target))
    .map((edge) => ({
      id: edge.id,
      source: nodeRefById.get(edge.source) ?? edge.source,
      targetGroupId: edge.target,
      ...(edge.targetHandle ? { targetHandle: edge.targetHandle } : {}),
      effect: edge.data?.effect ?? 'allow',
    }));

  const legacySummaryTeam =
    teamZones.length === 1
      ? sanitizeTeamPath(teamZones[0].data.teamSlug)
      : sanitizeTeamPath(params.teamName ?? '');

  const config: ForgeConfigFile = {
    $schema: './forge-config.schema.json',
    version: '1.0.0',
    editor: {
      theme: params.theme,
      avatarStyle: params.avatarStyle,
      workspaceMode: params.workspaceMode,
      snapEnabled: params.snapEnabled,
      snapGap: params.snapGap,
      teamName: legacySummaryTeam,
      locale: params.locale ?? 'auto',
    },
    layout: {
      agents: agentsLayout,
      skills: skillsLayout,
      ...(Object.keys(configLayout).length > 0 ? { config: configLayout } : {}),
    },
    ...(persistedConfigCards.length > 0
      ? { configCards: persistedConfigCards }
      : {}),
    ...(Object.keys(agentAvatars).length > 0 ? { agentAvatars } : {}),
    annotations: {
      notes: [],
      groups: persistedGroups,
      ...(persistedGroupEdges.length > 0 ? { groupEdges: persistedGroupEdges } : {}),
    },
  };

  return JSON.stringify(config, null, 2);
}

export type ForgeConfigLoadStatus =
  | 'ok'
  | 'partial'
  | 'missing'
  | 'invalid_json'
  | 'empty_or_unrecognized';

export interface ParsedForgeConfigData {
  version?: string;
  theme?: ThemeId;
  avatarStyle?: AvatarStyleFilter;
  workspaceMode?: WorkspaceMode;
  snapEnabled?: boolean;
  teamName?: string;
  locale?: LocalePreference;
  agentsLayout: Record<string, ForgeNodePosition>;
  skillsLayout: Record<string, ForgeNodePosition>;
  configLayout: Record<string, ForgeNodePosition>;
  configCards: OpenCodeConfigFlowNode[];
  agentAvatars: Record<string, string>;
  groups: ForgeCardGroup[];
  groupEdges: ForgeGroupEdge[];
}

export interface ParsedForgeConfigResult {
  status: ForgeConfigLoadStatus;
  data: ParsedForgeConfigData;
  appliedCount: number;
  ignoredCount: number;
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function parsePositionRecord(raw: unknown): {
  positions: Record<string, ForgeNodePosition>;
  validCount: number;
  invalidCount: number;
} {
  const positions: Record<string, ForgeNodePosition> = {};
  let validCount = 0;
  let invalidCount = 0;

  if (!isRecord(raw)) {
    return { positions, validCount, invalidCount };
  }

  for (const [key, val] of Object.entries(raw)) {
    if (
      isRecord(val) &&
      typeof val.x === 'number' &&
      Number.isFinite(val.x) &&
      typeof val.y === 'number' &&
      Number.isFinite(val.y)
    ) {
      positions[key] = { x: Math.round(val.x), y: Math.round(val.y) };
      validCount += 1;
    } else {
      invalidCount += 1;
    }
  }

  return { positions, validCount, invalidCount };
}

function sanitizeStringList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is string => typeof item === 'string' && Boolean(item.trim()))
    .map((item) => item.trim());
}

function parsePersistedConfigCard(raw: unknown): OpenCodeConfigFlowNode | null {
  if (!isRecord(raw) || typeof raw.id !== 'string' || !raw.id.trim()) return null;
  if (
    !isRecord(raw.position) ||
    typeof raw.position.x !== 'number' ||
    typeof raw.position.y !== 'number'
  ) {
    return null;
  }
  if (!Number.isFinite(raw.position.x) || !Number.isFinite(raw.position.y)) {
    return null;
  }
  if (!isRecord(raw.data)) return null;

  const d = raw.data;
  const base = createDefaultConfigCardData();

  const permissions = Array.isArray(d.permissions)
    ? d.permissions
        .filter((p): p is Record<string, unknown> => isRecord(p))
        .map((p, idx) => {
          const rawAct = typeof p.action === 'string' ? p.action.trim() : '';
          const action = rawAct.toLowerCase() === 'shell' ? 'bash' : rawAct;
          return {
            id: typeof p.id === 'string' && p.id ? p.id : `${raw.id}_perm_${idx}`,
            action,
            resource: typeof p.resource === 'string' && p.resource ? p.resource : '*',
            effect: (p.effect === 'allow' || p.effect === 'ask' || p.effect === 'deny'
              ? p.effect
              : 'allow') as 'allow' | 'ask' | 'deny',
          };
        })
        .filter((p) => p.action.trim().length > 0)
    : [];

  const mcpServers = Array.isArray(d.mcpServers)
    ? d.mcpServers
        .filter((m): m is Record<string, unknown> => isRecord(m))
        .map((m, idx) => ({
          id: typeof m.id === 'string' && m.id ? m.id : `${raw.id}_mcp_${idx}`,
          key: typeof m.key === 'string' ? m.key : '',
          type: (m.type === 'remote' ? 'remote' : 'local') as 'local' | 'remote',
          command: typeof m.command === 'string' ? m.command : '',
          url: typeof m.url === 'string' ? m.url : '',
          enabled: typeof m.enabled === 'boolean' ? m.enabled : true,
          timeout: typeof m.timeout === 'number' && Number.isFinite(m.timeout) ? m.timeout : null,
        }))
    : [];

  const providers = Array.isArray(d.providers)
    ? d.providers
        .filter((p): p is Record<string, unknown> => isRecord(p))
        .map((p, idx) => ({
          id: typeof p.id === 'string' && p.id ? p.id : `${raw.id}_prv_${idx}`,
          providerKey: typeof p.providerKey === 'string' ? p.providerKey : '',
          name: typeof p.name === 'string' ? p.name : '',
          ...(typeof p.npm === 'string' && p.npm.trim() ? { npm: p.npm.trim() } : {}),
          baseURL: typeof p.baseURL === 'string' ? p.baseURL : '',
          envVar: typeof p.envVar === 'string' ? p.envVar : '',
          models: sanitizeStringList(p.models),
        }))
    : [];

  const share =
    d.share === 'manual' || d.share === 'auto' || d.share === 'disabled' || d.share === ''
      ? d.share
      : base.share;

  const autoupdate =
    d.autoupdate === 'inherit' ||
    d.autoupdate === 'true' ||
    d.autoupdate === 'false' ||
    d.autoupdate === 'notify'
      ? d.autoupdate
      : base.autoupdate;

  const policies = Array.isArray(d.policies)
    ? d.policies
        .filter((p): p is Record<string, unknown> => isRecord(p))
        .map((p, idx) => ({
          id: typeof p.id === 'string' && p.id ? p.id : `${raw.id}_pol_${idx}`,
          effect: (p.effect === 'allow' || p.effect === 'deny' ? p.effect : 'deny') as
            | 'allow'
            | 'deny',
          action:
            typeof p.action === 'string' && p.action.trim()
              ? p.action.trim()
              : 'provider.use',
          resource: typeof p.resource === 'string' ? p.resource.trim() : '',
        }))
        .filter((p) => p.resource.length > 0)
    : [];

  const references = Array.isArray(d.references)
    ? d.references
        .filter((r): r is Record<string, unknown> => isRecord(r))
        .map((r, idx) => ({
          id: typeof r.id === 'string' && r.id ? r.id : `${raw.id}_ref_${idx}`,
          alias: typeof r.alias === 'string' ? r.alias : '',
          sourceType: (r.sourceType === 'path' ? 'path' : 'repository') as
            | 'path'
            | 'repository',
          target: typeof r.target === 'string' ? r.target : '',
          branch: typeof r.branch === 'string' ? r.branch : '',
          description: typeof r.description === 'string' ? r.description : '',
        }))
    : [];

  const formatters = Array.isArray(d.formatters)
    ? d.formatters
        .filter((f): f is Record<string, unknown> => isRecord(f))
        .map((f, idx) => ({
          id: typeof f.id === 'string' && f.id ? f.id : `${raw.id}_fmt_${idx}`,
          key: typeof f.key === 'string' ? f.key : '',
          command: typeof f.command === 'string' ? f.command : '',
          extensions: sanitizeStringList(f.extensions),
          disabled: typeof f.disabled === 'boolean' ? f.disabled : false,
        }))
    : [];

  const formatterMode =
    d.formatterMode === 'disabled' || d.formatterMode === 'custom'
      ? d.formatterMode
      : 'inherit';

  const compactionKeepTokens =
    typeof d.compactionKeepTokens === 'number' &&
    Number.isFinite(d.compactionKeepTokens) &&
    d.compactionKeepTokens > 0
      ? Math.round(d.compactionKeepTokens)
      : null;

  const compactionBuffer =
    typeof d.compactionBuffer === 'number' &&
    Number.isFinite(d.compactionBuffer) &&
    d.compactionBuffer > 0
      ? Math.round(d.compactionBuffer)
      : null;

  const data: OpenCodeConfigCardData = {
    label: typeof d.label === 'string' && d.label.trim() ? d.label : base.label,
    enabled: typeof d.enabled === 'boolean' ? d.enabled : true,
    color: typeof d.color === 'string' ? d.color : '',
    schemaUrl: typeof d.schemaUrl === 'string' && d.schemaUrl.trim() ? d.schemaUrl : base.schemaUrl,
    model: typeof d.model === 'string' ? d.model : '',
    smallModel: typeof d.smallModel === 'string' ? d.smallModel : '',
    defaultAgent: typeof d.defaultAgent === 'string' ? d.defaultAgent : '',
    theme: typeof d.theme === 'string' ? d.theme : '',
    share,
    autoupdate,
    instructions: sanitizeStringList(d.instructions),
    plugins: sanitizeStringList(d.plugins),
    permissions,
    mcpServers,
    providers,
    policies,
    references,
    compactionAuto: typeof d.compactionAuto === 'boolean' ? d.compactionAuto : null,
    compactionKeepTokens,
    compactionBuffer,
    formatterMode,
    formatters,
    websearchProvider: typeof d.websearchProvider === 'string' ? d.websearchProvider : '',
    websearchProviders: sanitizeStringList(d.websearchProviders),
    snapshotEnabled: typeof d.snapshotEnabled === 'boolean' ? d.snapshotEnabled : null,
    watcherIgnore: sanitizeStringList(d.watcherIgnore),
    extraExperimental: isRecord(d.extraExperimental) ? d.extraExperimental : undefined,
    extraTopLevel: isRecord(d.extraTopLevel) ? d.extraTopLevel : undefined,
  };

  return {
    id: raw.id,
    type: 'opencodeConfig',
    position: {
      x: Math.round(raw.position.x),
      y: Math.round(raw.position.y),
    },
    data,
  };
}

/**
 * Odporny parser pliku `forge-config.json` (strategia best-effort).
 * Nigdy nie rzuca wyjątku i nie blokuje importu środowiska `.opencode/`:
 * wczytuje wyłącznie poprawne, rozpoznane pola, pomijając uszkodzone lub przestarzałe wpisy.
 */
export function parseForgeConfigResilient(
  rawText: string | null | undefined
): ParsedForgeConfigResult {
  const emptyData: ParsedForgeConfigData = {
    agentsLayout: {},
    skillsLayout: {},
    configLayout: {},
    configCards: [],
    agentAvatars: {},
    groups: [],
    groupEdges: [],
  };

  if (rawText === null || rawText === undefined) {
    return { status: 'missing', data: emptyData, appliedCount: 0, ignoredCount: 0 };
  }

  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      status: 'empty_or_unrecognized',
      data: emptyData,
      appliedCount: 0,
      ignoredCount: 0,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return {
      status: 'invalid_json',
      data: emptyData,
      appliedCount: 0,
      ignoredCount: 1,
    };
  }

  if (!isRecord(parsed)) {
    return {
      status: 'empty_or_unrecognized',
      data: emptyData,
      appliedCount: 0,
      ignoredCount: 1,
    };
  }

  const data: ParsedForgeConfigData = {
    agentsLayout: {},
    skillsLayout: {},
    configLayout: {},
    configCards: [],
    agentAvatars: {},
    groups: [],
    groupEdges: [],
  };
  let appliedCount = 0;
  let ignoredCount = 0;

  if (typeof parsed.version === 'string') {
    data.version = parsed.version;
    if (parsed.version !== '1.0.0') {
      ignoredCount += 1;
    }
  } else {
    ignoredCount += 1;
  }

  if (isRecord(parsed.editor)) {
    const ed = parsed.editor;
    if (ed.theme === 'phosphor' || ed.theme === 'amber' || ed.theme === 'light') {
      data.theme = ed.theme;
      appliedCount += 1;
    } else if ('theme' in ed) {
      ignoredCount += 1;
    }

    if (
      ed.avatarStyle === 'all' ||
      ed.avatarStyle === 'cyberpunk' ||
      ed.avatarStyle === 'office'
    ) {
      data.avatarStyle = ed.avatarStyle;
      appliedCount += 1;
    } else if ('avatarStyle' in ed) {
      ignoredCount += 1;
    }

    if (
      ed.workspaceMode === 'agents' ||
      ed.workspaceMode === 'skills' ||
      ed.workspaceMode === 'config'
    ) {
      data.workspaceMode = ed.workspaceMode;
      appliedCount += 1;
    } else if ('workspaceMode' in ed) {
      ignoredCount += 1;
    }

    if (typeof ed.snapEnabled === 'boolean') {
      data.snapEnabled = ed.snapEnabled;
      appliedCount += 1;
    } else if ('snapEnabled' in ed) {
      ignoredCount += 1;
    }

    if (typeof ed.teamName === 'string') {
      data.teamName = sanitizeTeamPath(ed.teamName);
      appliedCount += 1;
    } else if ('teamName' in ed) {
      ignoredCount += 1;
    }

    if (typeof ed.locale === 'string') {
      data.locale = normalizeLocalePreference(ed.locale);
      appliedCount += 1;
    } else if ('locale' in ed) {
      ignoredCount += 1;
    }
  } else {
    ignoredCount += 1;
  }

  if (isRecord(parsed.layout)) {
    if ('agents' in parsed.layout) {
      if (isRecord(parsed.layout.agents)) {
        const res = parsePositionRecord(parsed.layout.agents);
        data.agentsLayout = res.positions;
        appliedCount += res.validCount;
        ignoredCount += res.invalidCount;
      } else {
        ignoredCount += 1;
      }
    }
    if ('skills' in parsed.layout) {
      if (isRecord(parsed.layout.skills)) {
        const res = parsePositionRecord(parsed.layout.skills);
        data.skillsLayout = res.positions;
        appliedCount += res.validCount;
        ignoredCount += res.invalidCount;
      } else {
        ignoredCount += 1;
      }
    }
    if ('config' in parsed.layout) {
      if (isRecord(parsed.layout.config)) {
        const res = parsePositionRecord(parsed.layout.config);
        data.configLayout = res.positions;
        appliedCount += res.validCount;
        ignoredCount += res.invalidCount;
      } else {
        ignoredCount += 1;
      }
    }
  } else if ('layout' in parsed) {
    ignoredCount += 1;
  } else {
    ignoredCount += 1;
  }

  if ('configCards' in parsed) {
    if (Array.isArray(parsed.configCards)) {
      for (const rawCard of parsed.configCards) {
        const parsedCard = parsePersistedConfigCard(rawCard);
        if (parsedCard) {
          const layoutPos = data.configLayout[parsedCard.id];
          data.configCards.push(
            layoutPos ? { ...parsedCard, position: layoutPos } : parsedCard
          );
          appliedCount += 1;
        } else {
          ignoredCount += 1;
        }
      }
    } else {
      ignoredCount += 1;
    }
  }

  if ('agentAvatars' in parsed) {
    if (isRecord(parsed.agentAvatars)) {
      for (const [k, v] of Object.entries(parsed.agentAvatars)) {
        if (typeof v === 'string' && v.trim()) {
          data.agentAvatars[k] = v.trim();
          appliedCount += 1;
        } else {
          ignoredCount += 1;
        }
      }
    } else {
      ignoredCount += 1;
    }
  }

  if (isRecord(parsed.annotations)) {
    const ann = parsed.annotations;
    if (Array.isArray(ann.groups)) {
      for (const rawGroup of ann.groups) {
        if (!isRecord(rawGroup) || typeof rawGroup.label !== 'string') {
          ignoredCount += 1;
          continue;
        }
        const label = sanitizeTeamPath(rawGroup.label);
        if (!label) {
          ignoredCount += 1;
          continue;
        }
        const id =
          typeof rawGroup.id === 'string' && rawGroup.id.trim()
            ? rawGroup.id.trim()
            : createId('zone');
        const nodeIds = sanitizeStringList(rawGroup.nodeIds);
        data.groups.push({
          id,
          label,
          ...(typeof rawGroup.description === 'string'
            ? { description: rawGroup.description }
            : {}),
          nodeIds,
          ...(typeof rawGroup.color === 'string' ? { color: rawGroup.color } : {}),
          ...(rawGroup.pattern === 'dots' ||
          rawGroup.pattern === 'stripes' ||
          rawGroup.pattern === 'grid'
            ? { pattern: rawGroup.pattern }
            : {}),
          ...(typeof rawGroup.x === 'number' && Number.isFinite(rawGroup.x)
            ? { x: Math.round(rawGroup.x) }
            : {}),
          ...(typeof rawGroup.y === 'number' && Number.isFinite(rawGroup.y)
            ? { y: Math.round(rawGroup.y) }
            : {}),
          ...(typeof rawGroup.width === 'number' && Number.isFinite(rawGroup.width)
            ? { width: Math.max(444, Math.round(rawGroup.width)) }
            : {}),
          ...(typeof rawGroup.height === 'number' && Number.isFinite(rawGroup.height)
            ? { height: Math.max(420, Math.round(rawGroup.height)) }
            : {}),
        });
        appliedCount += 1;
      }
    }

    if (Array.isArray(ann.groupEdges)) {
      for (const rawEdge of ann.groupEdges) {
        if (
          !isRecord(rawEdge) ||
          typeof rawEdge.source !== 'string' ||
          typeof rawEdge.targetGroupId !== 'string'
        ) {
          ignoredCount += 1;
          continue;
        }
        const eff: PermissionEffect =
          rawEdge.effect === 'allow' || rawEdge.effect === 'ask' || rawEdge.effect === 'deny'
            ? rawEdge.effect
            : 'allow';
        data.groupEdges.push({
          id:
            typeof rawEdge.id === 'string' && rawEdge.id.trim()
              ? rawEdge.id.trim()
              : createId('edge'),
          source: rawEdge.source,
          targetGroupId: rawEdge.targetGroupId,
          ...(typeof rawEdge.targetHandle === 'string'
            ? { targetHandle: rawEdge.targetHandle }
            : {}),
          effect: eff,
        });
        appliedCount += 1;
      }
    }
  }

  if (appliedCount === 0) {
    return {
      status: 'empty_or_unrecognized',
      data,
      appliedCount,
      ignoredCount,
    };
  }

  return {
    status: ignoredCount > 0 ? 'partial' : 'ok',
    data,
    appliedCount,
    ignoredCount,
  };
}

/**
 * Buduje otaczający obszar zespołu wokół podanych kart (np. przy migracji starszych plików z pojedynczym teamName).
 */
export function createBoundingTeamZoneForNodes(
  nodes: OpenCodeFlowNode[],
  teamSlug: string,
  existingZones: OpenCodeTeamZoneFlowNode[] = [],
  overrides?: {
    id?: string;
    description?: string;
    colorId?: string;
    patternId?: TeamZonePatternId;
    x?: number;
    y?: number;
    width?: number;
    height?: number;
  }
): OpenCodeTeamZoneFlowNode {
  const cleanSlug = sanitizeTeamPath(teamSlug) || 'team';
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const n of nodes) {
    minX = Math.min(minX, n.position.x);
    minY = Math.min(minY, n.position.y);
    maxX = Math.max(maxX, n.position.x + 396);
    maxY = Math.max(maxY, n.position.y + 480);
  }

  const hasNodes = nodes.length > 0 && Number.isFinite(minX);
  const defaultX = hasNodes ? Math.floor((minX - 66) / 24) * 24 : -264;
  const defaultY = hasNodes ? Math.floor((minY - 96) / 24) * 24 : -504;
  const defaultWidth = hasNodes
    ? Math.max(528, Math.ceil((maxX - defaultX + 66) / 24) * 24)
    : 528;
  const defaultHeight = hasNodes
    ? Math.max(960, Math.ceil((maxY - defaultY + 72) / 24) * 24)
    : 1008;

  const baseZone = createNewTeamZoneNode(existingZones, {
    teamSlug: cleanSlug,
    description: overrides?.description ?? '',
    colorId: normalizeTeamZoneColorId(overrides?.colorId),
    patternId: normalizeTeamZonePatternId(overrides?.patternId),
    x: overrides?.x ?? defaultX,
    y: overrides?.y ?? defaultY,
    width: overrides?.width ?? defaultWidth,
    height: overrides?.height ?? defaultHeight,
  });

  if (overrides?.id) {
    return {
      ...baseZone,
      id: overrides.id,
      data: {
        ...baseZone.data,
        teamSlug: cleanSlug,
      },
    };
  }
  return {
    ...baseZone,
    data: {
      ...baseZone.data,
      teamSlug: cleanSlug,
    },
  };
}

/**
 * Nakłada odczytane z `forge-config.json` współrzędne, obszary zespołów oraz delegacje grupowe
 * na wczytane karty agentów, zachowując pełną zgodność wsteczną ze starszym `editor.teamName`.
 */
export function applyResilientAgentLayout(
  nodes: OpenCodeFlowNode[],
  agentsLayout: Record<string, ForgeNodePosition>,
  teamZones: OpenCodeTeamZoneFlowNode[],
  agentAvatars?: Record<string, string>,
  parsedGroups?: ForgeCardGroup[],
  parsedGroupEdges?: ForgeGroupEdge[],
  legacyTeamName?: string,
  existingEdges?: DelegationFlowEdge[]
): {
  nodes: OpenCodeFlowNode[];
  teamZones: OpenCodeTeamZoneFlowNode[];
  edges: DelegationFlowEdge[];
  matchedCount: number;
} {
  const layoutEntries = Object.entries(agentsLayout);
  const avatarEntries = Object.entries(agentAvatars ?? {});
  const lowerLayoutLookup = new Map<string, ForgeNodePosition>();
  for (const [k, pos] of layoutEntries) {
    lowerLayoutLookup.set(k.toLowerCase(), pos);
  }
  const lowerAvatarLookup = new Map<string, string>();
  for (const [k, avatarId] of avatarEntries) {
    lowerAvatarLookup.set(k.toLowerCase(), avatarId);
  }

  let nextZones: OpenCodeTeamZoneFlowNode[] = [...teamZones];
  const membershipByNodeId = new Map<string, string>();

  // 1. Jeśli `forge-config.json` ma jawne `annotations.groups`, przywracamy ich wymiary, opis, kolor i członkostwo
  if (parsedGroups && parsedGroups.length > 0) {
    const rebuiltZones: OpenCodeTeamZoneFlowNode[] = [];
    const existingBySlug = new Map<string, OpenCodeTeamZoneFlowNode>();
    for (const z of teamZones) {
      existingBySlug.set(sanitizeTeamPath(z.data.teamSlug), z);
    }

    for (const grp of parsedGroups) {
      const grpSlug = sanitizeTeamPath(grp.label) || 'team';
      const existing = existingBySlug.get(grpSlug);
      const memberSet = new Set(grp.nodeIds.map((id) => id.toLowerCase()));
      const memberNodes = nodes.filter((n) => {
        const rawKey = sanitizeSlug(n.data.agentKey, '').toLowerCase();
        const fullRef = `${grpSlug}/${rawKey}`;
        return (
          memberSet.has(n.id.toLowerCase()) ||
          memberSet.has(fullRef) ||
          (rawKey ? memberSet.has(rawKey) : false)
        );
      });

      const rebuilt = createBoundingTeamZoneForNodes(
        memberNodes,
        grpSlug,
        rebuiltZones,
        {
          id: grp.id,
          description: grp.description ?? '',
          colorId: grp.color ?? existing?.data.colorId,
          patternId: grp.pattern ?? existing?.data.patternId,
          x: grp.x ?? existing?.position.x,
          y: grp.y ?? existing?.position.y,
          width: grp.width ?? existing?.data.width,
          height: grp.height ?? existing?.data.height,
        }
      );
      rebuiltZones.push(rebuilt);
      for (const m of memberNodes) {
        membershipByNodeId.set(m.id, rebuilt.id);
      }
    }

    // Zachowujemy ewentualne strefy wykryte w plikach .md, których nie było w forge-config
    for (const z of teamZones) {
      const zSlug = sanitizeTeamPath(z.data.teamSlug);
      if (!rebuiltZones.some((rz) => sanitizeTeamPath(rz.data.teamSlug) === zSlug)) {
        rebuiltZones.push(z);
      }
    }
    nextZones = rebuiltZones;
  } else if (nextZones.length === 0 && legacyTeamName && sanitizeTeamPath(legacyTeamName)) {
    // 2. Migracja starszych plików z pojedynczym `editor.teamName`
    const legacySlug = sanitizeTeamPath(legacyTeamName);
    const prePositioned = nodes.map((node) => {
      const fullRef = resolveAgentRef(node.data.agentKey, legacySlug).toLowerCase();
      const rawKey = sanitizeSlug(node.data.agentKey, '').toLowerCase();
      const pos =
        agentsLayout[fullRef] ??
        lowerLayoutLookup.get(fullRef) ??
        (rawKey ? lowerLayoutLookup.get(rawKey) : undefined) ??
        agentsLayout[node.id];
      return pos ? { ...node, position: { x: pos.x, y: pos.y } } : node;
    });
    const legacyZone = createBoundingTeamZoneForNodes(prePositioned, legacySlug);
    nextZones = [legacyZone];
    for (const n of nodes) {
      membershipByNodeId.set(n.id, legacyZone.id);
    }
  }

  const zoneSlugById = new Map<string, string>();
  for (const z of nextZones) {
    zoneSlugById.set(z.id, sanitizeTeamPath(z.data.teamSlug));
  }

  let matchedCount = 0;
  const nextNodes = nodes.map((node) => {
    const resolvedTeamId = membershipByNodeId.get(node.id) ?? node.data.teamId;
    const teamSlug = resolvedTeamId ? zoneSlugById.get(resolvedTeamId) ?? '' : '';
    const fullRef = resolveAgentRef(node.data.agentKey, teamSlug).toLowerCase();
    const legacyRef = legacyTeamName
      ? resolveAgentRef(node.data.agentKey, legacyTeamName).toLowerCase()
      : '';
    const rawKey = sanitizeSlug(node.data.agentKey, '').toLowerCase();

    const pos =
      agentsLayout[fullRef] ??
      lowerLayoutLookup.get(fullRef) ??
      (legacyRef ? lowerLayoutLookup.get(legacyRef) : undefined) ??
      (rawKey ? lowerLayoutLookup.get(rawKey) : undefined) ??
      agentsLayout[node.id];

    const customAvatarId =
      (agentAvatars ? agentAvatars[fullRef] : undefined) ??
      lowerAvatarLookup.get(fullRef) ??
      (legacyRef ? lowerAvatarLookup.get(legacyRef) : undefined) ??
      (rawKey ? lowerAvatarLookup.get(rawKey) : undefined) ??
      (agentAvatars ? agentAvatars[node.id] : undefined);

    if (pos) matchedCount += 1;

    return {
      ...node,
      zIndex: 10,
      ...(pos ? { position: { x: pos.x, y: pos.y } } : {}),
      data: {
        ...node.data,
        ...(resolvedTeamId !== undefined ? { teamId: resolvedTeamId } : {}),
        ...(customAvatarId ? { avatarId: customAvatarId } : {}),
      },
    };
  });

  // Odtwarzamy krawędzie grupowe z `annotations.groupEdges`, jeśli istnieją i nie dublują już utworzonych
  const nextEdges: DelegationFlowEdge[] = [...(existingEdges ?? [])];
  if (parsedGroupEdges && parsedGroupEdges.length > 0) {
    const nodeIdByRef = new Map<string, string>();
    for (const n of nextNodes) {
      const slug = n.data.teamId ? zoneSlugById.get(n.data.teamId) ?? '' : '';
      const fullRef = resolveAgentRef(n.data.agentKey, slug).toLowerCase();
      nodeIdByRef.set(n.id.toLowerCase(), n.id);
      nodeIdByRef.set(fullRef, n.id);
      const rawKey = sanitizeSlug(n.data.agentKey, '').toLowerCase();
      if (rawKey && !nodeIdByRef.has(rawKey)) {
        nodeIdByRef.set(rawKey, n.id);
      }
    }
    const validZoneIds = new Set(nextZones.map((z) => z.id));

    for (const gEdge of parsedGroupEdges) {
      const sourceNodeId = nodeIdByRef.get(gEdge.source.toLowerCase());
      if (!sourceNodeId || !validZoneIds.has(gEdge.targetGroupId)) continue;
      const alreadyExists = nextEdges.some(
        (e) => e.source === sourceNodeId && e.target === gEdge.targetGroupId
      );
      if (alreadyExists) continue;
      nextEdges.push({
        id: gEdge.id || createId('edge'),
        source: sourceNodeId,
        target: gEdge.targetGroupId,
        targetHandle: gEdge.targetHandle || 'team-top',
        type: 'delegation',
        data: { effect: gEdge.effect },
      });
    }
  }

  return {
    nodes: nextNodes,
    teamZones: nextZones,
    edges: nextEdges,
    matchedCount,
  };
}

