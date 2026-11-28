import type {
  OpenCodeAutoupdateMode,
  OpenCodeConfigCardData,
  OpenCodeConfigFlowNode,
  OpenCodeMcpEntry,
  OpenCodeProviderEntry,
  OpenCodeShareMode,
  PermissionEffect,
  PermissionRule,
} from '../types/schema';
import { createId, sanitizeSlug } from './opencodeAdapter';

export const DEFAULT_OPENCODE_SCHEMA_URL = 'https://opencode.ai/config.json';

export const GLOBAL_PERMISSION_ACTIONS = [
  'read',
  'edit',
  'write',
  'bash',
  'webfetch',
  'grep',
  'glob',
  'list',
] as const;

export const OPENCODE_TUI_THEMES = [
  'opencode',
  'catppuccin',
  'dracula',
  'gruvbox',
  'nord',
  'tokyonight',
  'monokai',
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidEffect(val: unknown): val is PermissionEffect {
  return val === 'allow' || val === 'ask' || val === 'deny';
}

export function createDefaultConfigCardData(
  overrides?: Partial<OpenCodeConfigCardData>
): OpenCodeConfigCardData {
  return {
    label: 'Profil główny',
    enabled: true,
    color: '',
    schemaUrl: DEFAULT_OPENCODE_SCHEMA_URL,
    model: '',
    smallModel: '',
    defaultAgent: '',
    theme: '',
    share: '',
    autoupdate: 'inherit',
    instructions: [],
    plugins: [],
    permissions: [],
    mcpServers: [],
    providers: [],
    compactionAuto: null,
    watcherIgnore: [],
    extraTopLevel: undefined,
    ...overrides,
  };
}

export function createNewConfigCardNode(
  existingNodes: OpenCodeConfigFlowNode[],
  seed?: Partial<OpenCodeConfigCardData>
): OpenCodeConfigFlowNode {
  const index = existingNodes.length;
  const col = index % 2;
  const row = Math.floor(index / 2);

  return {
    id: createId('cfg'),
    type: 'opencodeConfig',
    position: {
      x: -240 + col * 504,
      y: -280 + row * 560,
    },
    data: createDefaultConfigCardData({
      label: index === 0 ? 'Profil główny' : `Wariant #${index + 1}`,
      enabled: index === 0 ? true : false,
      ...seed,
    }),
  };
}

export function stripJsonComments(raw: string): string {
  let out = '';
  let inString = false;
  let escaped = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    const next = raw[i + 1];

    if (inLineComment) {
      if (ch === '\n') {
        inLineComment = false;
        out += ch;
      }
      continue;
    }

    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i += 1;
      }
      continue;
    }

    if (inString) {
      out += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      out += ch;
      continue;
    }

    if (ch === '/' && next === '/') {
      inLineComment = true;
      i += 1;
      continue;
    }

    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i += 1;
      continue;
    }

    out += ch;
  }

  return out.replace(/,\s*([}\]])/g, '$1');
}

export function parseOpenCodeConfigObjectSafe(
  rawText: string
): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(stripJsonComments(rawText));
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function parseRawOpenCodeGlobalFields(
  rawObj: Record<string, unknown>
): Partial<OpenCodeConfigCardData> {
  const schemaUrl =
    typeof rawObj.$schema === 'string' && rawObj.$schema.trim()
      ? rawObj.$schema.trim()
      : DEFAULT_OPENCODE_SCHEMA_URL;
  const model = typeof rawObj.model === 'string' ? rawObj.model.trim() : '';
  const smallModel =
    typeof rawObj.small_model === 'string' ? rawObj.small_model.trim() : '';
  const defaultAgent =
    typeof rawObj.default_agent === 'string' ? rawObj.default_agent.trim() : '';
  const theme = typeof rawObj.theme === 'string' ? rawObj.theme.trim() : '';

  const share: OpenCodeShareMode =
    rawObj.share === 'manual' ||
    rawObj.share === 'auto' ||
    rawObj.share === 'disabled'
      ? rawObj.share
      : '';

  let autoupdate: OpenCodeAutoupdateMode = 'inherit';
  if (rawObj.autoupdate === true || rawObj.autoupdate === 'auto') {
    autoupdate = 'true';
  } else if (rawObj.autoupdate === false) {
    autoupdate = 'false';
  } else if (rawObj.autoupdate === 'notify') {
    autoupdate = 'notify';
  }

  const instructions = Array.isArray(rawObj.instructions)
    ? rawObj.instructions
        .filter((item): item is string => typeof item === 'string' && Boolean(item.trim()))
        .map((s) => s.trim())
    : [];

  const plugins = Array.isArray(rawObj.plugin)
    ? rawObj.plugin
        .filter((item): item is string => typeof item === 'string' && Boolean(item.trim()))
        .map((s) => s.trim())
    : [];

  const permissions: PermissionRule[] = [];
  if (isRecord(rawObj.permission)) {
    for (const [action, val] of Object.entries(rawObj.permission)) {
      if (isValidEffect(val)) {
        permissions.push({
          id: createId('perm'),
          action,
          resource: '*',
          effect: val,
        });
      } else if (isRecord(val)) {
        for (const [resource, eff] of Object.entries(val)) {
          if (isValidEffect(eff)) {
            permissions.push({
              id: createId('perm'),
              action,
              resource,
              effect: eff,
            });
          }
        }
      }
    }
  }
  if (Array.isArray(rawObj.permissions)) {
    for (const item of rawObj.permissions) {
      if (!isRecord(item)) continue;
      const action = typeof item.action === 'string' ? item.action.trim() : '';
      const resource =
        typeof item.resource === 'string' && item.resource.trim()
          ? item.resource.trim()
          : '*';
      if (action && isValidEffect(item.effect)) {
        permissions.push({
          id: createId('perm'),
          action,
          resource,
          effect: item.effect,
        });
      }
    }
  }

  const mcpServers: OpenCodeMcpEntry[] = [];
  if (isRecord(rawObj.mcp)) {
    for (const [key, val] of Object.entries(rawObj.mcp)) {
      if (!isRecord(val)) continue;
      const type = val.type === 'remote' ? 'remote' : 'local';
      const command = Array.isArray(val.command)
        ? val.command.filter((c): c is string => typeof c === 'string').join(' ')
        : typeof val.command === 'string'
          ? val.command
          : '';
      const url = typeof val.url === 'string' ? val.url : '';
      const enabled = typeof val.enabled === 'boolean' ? val.enabled : true;
      const timeout =
        typeof val.timeout === 'number' && Number.isFinite(val.timeout)
          ? val.timeout
          : null;
      mcpServers.push({
        id: createId('mcp'),
        key,
        type,
        command,
        url,
        enabled,
        timeout,
      });
    }
  }

  const providers: OpenCodeProviderEntry[] = [];
  const rawProviderMap = isRecord(rawObj.provider)
    ? rawObj.provider
    : isRecord(rawObj.providers)
      ? rawObj.providers
      : null;

  if (rawProviderMap) {
    for (const [providerKey, val] of Object.entries(rawProviderMap)) {
      if (!isRecord(val)) continue;
      const name = typeof val.name === 'string' ? val.name : '';
      const options = isRecord(val.options)
        ? val.options
        : isRecord(val.settings)
          ? val.settings
          : null;
      const baseURL =
        options && typeof options.baseURL === 'string' ? options.baseURL : '';
      const envVar =
        Array.isArray(val.env) && typeof val.env[0] === 'string' ? val.env[0] : '';
      const models = isRecord(val.models) ? Object.keys(val.models) : [];

      providers.push({
        id: createId('prv'),
        providerKey,
        name,
        baseURL,
        envVar,
        models,
      });
    }
  }

  const compactionAuto =
    isRecord(rawObj.compaction) && typeof rawObj.compaction.auto === 'boolean'
      ? rawObj.compaction.auto
      : null;

  const watcherIgnore =
    isRecord(rawObj.watcher) && Array.isArray(rawObj.watcher.ignore)
      ? rawObj.watcher.ignore
          .filter((item): item is string => typeof item === 'string' && Boolean(item.trim()))
          .map((s) => s.trim())
      : [];

  const knownKeys = new Set([
    '$schema',
    'model',
    'small_model',
    'default_agent',
    'theme',
    'share',
    'autoupdate',
    'instructions',
    'plugin',
    'permission',
    'permissions',
    'mcp',
    'provider',
    'providers',
    'compaction',
    'watcher',
    'agent',
    'agents',
  ]);

  const extraTopLevel: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rawObj)) {
    if (!knownKeys.has(k)) {
      extraTopLevel[k] = v;
    }
  }

  return {
    schemaUrl,
    model,
    smallModel,
    defaultAgent,
    theme,
    share,
    autoupdate,
    instructions,
    plugins,
    permissions,
    mcpServers,
    providers,
    compactionAuto,
    watcherIgnore,
    extraTopLevel: Object.keys(extraTopLevel).length > 0 ? extraTopLevel : undefined,
  };
}

export function extractGlobalBaseObject(
  rawObj: Record<string, unknown>
): Record<string, unknown> {
  const out: Record<string, unknown> = {
    $schema:
      typeof rawObj.$schema === 'string' && rawObj.$schema.trim()
        ? rawObj.$schema.trim()
        : DEFAULT_OPENCODE_SCHEMA_URL,
  };
  for (const [k, v] of Object.entries(rawObj)) {
    if (k === '$schema' || k === 'agent' || k === 'agents') continue;
    out[k] = v;
  }
  return out;
}

export function hasCustomOpenCodeGlobalSettings(
  rawObj: Record<string, unknown> | null | undefined
): boolean {
  if (!rawObj) return false;
  return Object.keys(rawObj).some(
    (k) => k !== '$schema' && k !== 'agent' && k !== 'agents'
  );
}

/**
 * Deterministycznie składa wszystkie WŁĄCZONE karty konfiguracji `opencode.json`
 * w jeden wynikowy obiekt zgodny ze schematem https://opencode.ai/config.json.
 * Karty wyłączone (enabled === false) są pomijane, zachowując swoje dane na płótnie i w opencode-forge.
 */
export function composeOpenCodeConfigObject(
  configNodes: OpenCodeConfigFlowNode[],
  fallbackBaseObj?: Record<string, unknown> | null
): Record<string, unknown> {
  if (configNodes.length === 0) {
    if (fallbackBaseObj && isRecord(fallbackBaseObj)) {
      return extractGlobalBaseObject(fallbackBaseObj);
    }
    return {
      $schema: DEFAULT_OPENCODE_SCHEMA_URL,
    };
  }

  const enabledCards = configNodes.filter((n) => n.data.enabled);
  if (enabledCards.length === 0) {
    return {
      $schema: DEFAULT_OPENCODE_SCHEMA_URL,
    };
  }

  let schemaUrl = DEFAULT_OPENCODE_SCHEMA_URL;
  let model = '';
  let smallModel = '';
  let defaultAgent = '';
  let theme = '';
  let share: OpenCodeShareMode = '';
  let autoupdate: OpenCodeAutoupdateMode = 'inherit';
  let compactionAuto: boolean | null = null;

  const instructions: string[] = [];
  const plugins: string[] = [];
  const watcherIgnore: string[] = [];
  const permissionOut: Record<string, PermissionEffect | Record<string, PermissionEffect>> = {};
  const mcpOut: Record<string, Record<string, unknown>> = {};
  const providerOut: Record<string, Record<string, unknown>> = {};
  const extraMerged: Record<string, unknown> = {};

  const pushUnique = (target: string[], items: string[]) => {
    for (const raw of items) {
      const clean = raw.trim();
      if (clean && !target.includes(clean)) {
        target.push(clean);
      }
    }
  };

  for (const node of enabledCards) {
    const d = node.data;
    if (d.extraTopLevel && isRecord(d.extraTopLevel)) {
      for (const [k, v] of Object.entries(d.extraTopLevel)) {
        extraMerged[k] = v;
      }
    }
    if (d.schemaUrl.trim()) schemaUrl = d.schemaUrl.trim();
    if (d.model.trim()) model = d.model.trim();
    if (d.smallModel.trim()) smallModel = d.smallModel.trim();
    if (d.defaultAgent.trim()) defaultAgent = d.defaultAgent.trim();
    if (d.theme.trim()) theme = d.theme.trim();
    if (d.share) share = d.share;
    if (d.autoupdate !== 'inherit') autoupdate = d.autoupdate;
    if (d.compactionAuto !== null) compactionAuto = d.compactionAuto;

    pushUnique(instructions, d.instructions);
    pushUnique(plugins, d.plugins);
    pushUnique(watcherIgnore, d.watcherIgnore);

    for (const perm of d.permissions) {
      const action = perm.action.trim();
      if (!action) continue;
      const resource = perm.resource.trim() || '*';
      if (resource === '*') {
        permissionOut[action] = perm.effect;
      } else {
        const existing = permissionOut[action];
        const nested: Record<string, PermissionEffect> = isRecord(existing)
          ? { ...(existing as Record<string, PermissionEffect>) }
          : {};
        nested[resource] = perm.effect;
        permissionOut[action] = nested;
      }
    }

    for (const mcp of d.mcpServers) {
      const key = sanitizeSlug(mcp.key, '');
      if (!key) continue;
      if (mcp.type === 'remote') {
        const entry: Record<string, unknown> = {
          type: 'remote',
          url: mcp.url.trim(),
          enabled: mcp.enabled,
        };
        if (mcp.timeout !== null && mcp.timeout > 0) {
          entry.timeout = mcp.timeout;
        }
        mcpOut[key] = entry;
      } else {
        const cmdParts = mcp.command
          .trim()
          .split(/\s+/)
          .filter(Boolean);
        const entry: Record<string, unknown> = {
          type: 'local',
          command: cmdParts.length > 0 ? cmdParts : ['npx'],
          enabled: mcp.enabled,
        };
        if (mcp.timeout !== null && mcp.timeout > 0) {
          entry.timeout = mcp.timeout;
        }
        mcpOut[key] = entry;
      }
    }

    for (const prov of d.providers) {
      const key = sanitizeSlug(prov.providerKey, '');
      if (!key) continue;
      const entry: Record<string, unknown> = {};
      if (prov.name.trim()) entry.name = prov.name.trim();
      if (prov.envVar.trim()) entry.env = [prov.envVar.trim()];
      if (prov.baseURL.trim()) {
        entry.options = { baseURL: prov.baseURL.trim() };
      }
      if (prov.models.length > 0) {
        const modelsMap: Record<string, { name: string }> = {};
        for (const m of prov.models) {
          const cleanModel = m.trim();
          if (cleanModel) {
            modelsMap[cleanModel] = { name: cleanModel };
          }
        }
        if (Object.keys(modelsMap).length > 0) {
          entry.models = modelsMap;
        }
      }
      providerOut[key] = entry;
    }
  }

  const out: Record<string, unknown> = {
    $schema: schemaUrl,
    ...extraMerged,
  };

  if (model) out.model = model;
  if (smallModel) out.small_model = smallModel;
  if (defaultAgent) out.default_agent = defaultAgent;
  if (theme) out.theme = theme;
  if (share) out.share = share;
  if (autoupdate === 'true') out.autoupdate = true;
  else if (autoupdate === 'false') out.autoupdate = false;
  else if (autoupdate === 'notify') out.autoupdate = 'notify';

  if (instructions.length > 0) out.instructions = instructions;
  if (plugins.length > 0) out.plugin = plugins;
  if (compactionAuto !== null) {
    out.compaction = { auto: compactionAuto };
  }
  if (watcherIgnore.length > 0) {
    out.watcher = { ignore: watcherIgnore };
  }
  if (Object.keys(permissionOut).length > 0) {
    out.permission = permissionOut;
  }
  if (Object.keys(mcpOut).length > 0) {
    out.mcp = mcpOut;
  }
  if (Object.keys(providerOut).length > 0) {
    out.provider = providerOut;
  }

  return out;
}
