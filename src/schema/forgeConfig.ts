import {
  isHiddenEasterEggAvatarId,
  type AvatarStyleFilter,
} from '../data/avatarLibrary';
import {
  normalizeLocalePreference,
} from '../i18n';
import type { LocalePreference } from '../i18n/types';
import { resolveAgentRef, sanitizeSlug, sanitizeTeamPath } from './opencodeAdapter';
import type { ThemeId } from '../theme/palettes';
import type {
  OpenCodeConfigCardData,
  OpenCodeConfigFlowNode,
  OpenCodeFlowNode,
  OpenCodeSkillFlowNode,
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
  nodeIds: string[];
  color?: string;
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
          description: 'Named card groups on canvas (planned).',
          items: {
            type: 'object',
            required: ['id', 'label', 'nodeIds'],
            properties: {
              id: { type: 'string' },
              label: { type: 'string' },
              nodeIds: {
                type: 'array',
                items: { type: 'string' },
              },
              color: { type: 'string' },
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
  teamName: string;
  locale?: LocalePreference;
  agentNodes: OpenCodeFlowNode[];
  skillNodes: OpenCodeSkillFlowNode[];
  configNodes?: OpenCodeConfigFlowNode[];
}): string {
  const agentsLayout: Record<string, ForgeNodePosition> = {};
  for (const node of params.agentNodes) {
    const key = resolveAgentRef(node.data.agentKey, params.teamName);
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
    if (isHiddenEasterEggAvatarId(node.data.avatarId) && node.data.avatarId) {
      const key = resolveAgentRef(node.data.agentKey, params.teamName);
      agentAvatars[key] = node.data.avatarId;
    }
  }

  const config: ForgeConfigFile = {
    $schema: './forge-config.schema.json',
    version: '1.0.0',
    editor: {
      theme: params.theme,
      avatarStyle: params.avatarStyle,
      workspaceMode: params.workspaceMode,
      snapEnabled: params.snapEnabled,
      snapGap: params.snapGap,
      teamName: params.teamName,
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
      groups: [],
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
        .map((p, idx) => ({
          id: typeof p.id === 'string' && p.id ? p.id : `${raw.id}_perm_${idx}`,
          action: typeof p.action === 'string' ? p.action : '',
          resource: typeof p.resource === 'string' && p.resource ? p.resource : '*',
          effect: (p.effect === 'allow' || p.effect === 'ask' || p.effect === 'deny'
            ? p.effect
            : 'allow') as 'allow' | 'ask' | 'deny',
        }))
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
    compactionAuto: typeof d.compactionAuto === 'boolean' ? d.compactionAuto : null,
    watcherIgnore: sanitizeStringList(d.watcherIgnore),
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
 * Nakłada odczytane z `forge-config.json` współrzędne na wczytane karty agentów,
 * zachowując domyślny auto-layout dla kart nieobecnych w pliku konfiguracyjnym.
 */
export function applyResilientAgentLayout(
  nodes: OpenCodeFlowNode[],
  agentsLayout: Record<string, ForgeNodePosition>,
  teamName: string,
  agentAvatars?: Record<string, string>
): { nodes: OpenCodeFlowNode[]; matchedCount: number } {
  const entries = Object.entries(agentsLayout);
  const avatarEntries = Object.entries(agentAvatars ?? {});
  if (entries.length === 0 && avatarEntries.length === 0) {
    return { nodes, matchedCount: 0 };
  }

  const lowerLookup = new Map<string, ForgeNodePosition>();
  for (const [k, pos] of entries) {
    lowerLookup.set(k.toLowerCase(), pos);
  }

  const lowerAvatarLookup = new Map<string, string>();
  for (const [k, avatarId] of avatarEntries) {
    lowerAvatarLookup.set(k.toLowerCase(), avatarId);
  }

  let matchedCount = 0;
  const nextNodes = nodes.map((node) => {
    const fullRef = resolveAgentRef(node.data.agentKey, teamName).toLowerCase();
    const rawKey = sanitizeSlug(node.data.agentKey, '').toLowerCase();
    const pos =
      agentsLayout[fullRef] ??
      lowerLookup.get(fullRef) ??
      (rawKey ? lowerLookup.get(rawKey) : undefined) ??
      agentsLayout[node.id];

    const customAvatarId =
      (agentAvatars ? agentAvatars[fullRef] : undefined) ??
      lowerAvatarLookup.get(fullRef) ??
      (rawKey ? lowerAvatarLookup.get(rawKey) : undefined) ??
      (agentAvatars ? agentAvatars[node.id] : undefined);

    if (!pos && !customAvatarId) return node;
    if (pos) matchedCount += 1;
    return {
      ...node,
      ...(pos ? { position: { x: pos.x, y: pos.y } } : {}),
      ...(customAvatarId
        ? {
            data: {
              ...node.data,
              avatarId: customAvatarId,
            },
          }
        : {}),
    };
  });

  return { nodes: nextNodes, matchedCount };
}

