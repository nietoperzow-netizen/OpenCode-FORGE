import type {
  OpenCodeAutoupdateMode,
  OpenCodeConfigCardData,
  OpenCodeConfigFlowNode,
  OpenCodeFormatterEntry,
  OpenCodeFormatterMode,
  OpenCodeMcpEntry,
  OpenCodePolicyEntry,
  OpenCodeProviderEntry,
  OpenCodeReferenceEntry,
  OpenCodeShareMode,
  PermissionEffect,
  PermissionRule,
} from '../types/schema';
import { createId, sanitizeSlug } from './opencodeAdapter';

export const DEFAULT_OPENCODE_SCHEMA_URL = 'https://opencode.ai/config.json';

export const GLOBAL_TOOL_PERMISSION_ACTIONS = [
  'read',
  'edit',
  'write',
  'bash',
  'webfetch',
  'websearch',
  'grep',
  'glob',
  'list',
  'lsp',
  'skill',
  'todowrite',
] as const;

export const GLOBAL_SAFETY_PERMISSION_ACTIONS = [
  'external_directory',
  'doom_loop',
] as const;

export const GLOBAL_PERMISSION_ACTIONS = [
  ...GLOBAL_TOOL_PERMISSION_ACTIONS,
  ...GLOBAL_SAFETY_PERMISSION_ACTIONS,
] as const;

export const BUILT_IN_WEBSEARCH_PROVIDERS = [
  { id: 'exa', label: 'exa (Exa · EXA_API_KEY)' },
  { id: 'tavily', label: 'tavily (Tavily · TAVILY_API_KEY)' },
  { id: 'firecrawl', label: 'firecrawl (Firecrawl · FIRECRAWL_API_KEY)' },
  { id: 'parallel', label: 'parallel (Parallel · PARALLEL_API_KEY)' },
  { id: 'tinyfish', label: 'tinyfish (TinyFish · TINYFISH_API_KEY)' },
  { id: 'claude-agent', label: 'claude-agent (Claude Agent)' },
  { id: 'random', label: 'random (auto + failover)' },
] as const;

const BUILT_IN_WEBSEARCH_ID_SET = new Set<string>(
  BUILT_IN_WEBSEARCH_PROVIDERS.map((p) => p.id)
);

export function normalizeCustomWebsearchProviders(
  rawList: unknown,
  activeProvider?: string
): string[] {
  const result: string[] = [];
  const pushIfCustom = (val: unknown) => {
    if (typeof val !== 'string') return;
    const clean = val.trim();
    if (
      !clean ||
      clean === 'false' ||
      BUILT_IN_WEBSEARCH_ID_SET.has(clean) ||
      result.includes(clean)
    ) {
      return;
    }
    result.push(clean);
  };
  if (Array.isArray(rawList)) {
    for (const item of rawList) pushIfCustom(item);
  }
  if (activeProvider) {
    pushIfCustom(activeProvider);
  }
  return result;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidEffect(val: unknown): val is PermissionEffect {
  return val === 'allow' || val === 'ask' || val === 'deny';
}

function parsePositiveIntOrNull(val: unknown): number | null {
  return typeof val === 'number' && Number.isFinite(val) && val > 0
    ? Math.round(val)
    : null;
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
    policies: [],
    references: [],
    compactionAuto: null,
    compactionKeepTokens: null,
    compactionBuffer: null,
    formatterMode: 'inherit',
    formatters: [],
    websearchProvider: '',
    websearchProviders: [],
    snapshotEnabled: null,
    watcherIgnore: [],
    extraExperimental: undefined,
    extraTopLevel: undefined,
    ...overrides,
  };
}

export function normalizeConfigCardData(
  raw?: Partial<OpenCodeConfigCardData> | null
): OpenCodeConfigCardData {
  const base = createDefaultConfigCardData();
  if (!raw) return base;

  const formatterMode: OpenCodeFormatterMode =
    raw.formatterMode === 'disabled' || raw.formatterMode === 'custom'
      ? raw.formatterMode
      : 'inherit';

  return {
    ...base,
    ...raw,
    instructions: Array.isArray(raw.instructions) ? raw.instructions : [],
    plugins: Array.isArray(raw.plugins) ? raw.plugins : [],
    permissions: Array.isArray(raw.permissions) ? raw.permissions : [],
    mcpServers: Array.isArray(raw.mcpServers) ? raw.mcpServers : [],
    providers: Array.isArray(raw.providers) ? raw.providers : [],
    policies: Array.isArray(raw.policies) ? raw.policies : [],
    references: Array.isArray(raw.references) ? raw.references : [],
    compactionKeepTokens: parsePositiveIntOrNull(raw.compactionKeepTokens),
    compactionBuffer: parsePositiveIntOrNull(raw.compactionBuffer),
    formatterMode,
    formatters: Array.isArray(raw.formatters) ? raw.formatters : [],
    websearchProvider: typeof raw.websearchProvider === 'string' ? raw.websearchProvider : '',
    websearchProviders: normalizeCustomWebsearchProviders(
      raw.websearchProviders,
      typeof raw.websearchProvider === 'string' ? raw.websearchProvider : ''
    ),
    snapshotEnabled: typeof raw.snapshotEnabled === 'boolean' ? raw.snapshotEnabled : null,
    watcherIgnore: Array.isArray(raw.watcherIgnore) ? raw.watcherIgnore : [],
    extraExperimental: isRecord(raw.extraExperimental) ? raw.extraExperimental : undefined,
    extraTopLevel: isRecord(raw.extraTopLevel) ? raw.extraTopLevel : undefined,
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
      y: -360 + row * 816,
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

  const normalizeAction = (act: string): string =>
    act.trim().toLowerCase() === 'shell' ? 'bash' : act.trim();

  const permissions: PermissionRule[] = [];
  if (isRecord(rawObj.permission)) {
    for (const [rawAction, val] of Object.entries(rawObj.permission)) {
      const action = normalizeAction(rawAction);
      if (!action) continue;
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
      const action =
        typeof item.action === 'string' ? normalizeAction(item.action) : '';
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
      const npm = typeof val.npm === 'string' ? val.npm : '';
      const options = isRecord(val.options)
        ? val.options
        : isRecord(val.settings)
          ? val.settings
          : null;
      const baseURL =
        typeof val.baseURL === 'string'
          ? val.baseURL
          : options && typeof options.baseURL === 'string'
            ? options.baseURL
            : '';
      const envVar =
        Array.isArray(val.env) && typeof val.env[0] === 'string' ? val.env[0] : '';
      const models = isRecord(val.models) ? Object.keys(val.models) : [];

      providers.push({
        id: createId('prv'),
        providerKey,
        name,
        ...(npm ? { npm } : {}),
        baseURL,
        envVar,
        models,
      });
    }
  }

  const policies: OpenCodePolicyEntry[] = [];
  let extraExperimental: Record<string, unknown> | undefined;
  if (isRecord(rawObj.experimental)) {
    const restExp: Record<string, unknown> = {};
    for (const [expKey, expVal] of Object.entries(rawObj.experimental)) {
      if (expKey === 'policies' && Array.isArray(expVal)) {
        for (const item of expVal) {
          if (!isRecord(item)) continue;
          const effect = item.effect === 'allow' || item.effect === 'deny' ? item.effect : null;
          const action = typeof item.action === 'string' && item.action.trim()
            ? item.action.trim()
            : 'provider.use';
          const resource = typeof item.resource === 'string' ? item.resource.trim() : '';
          if (effect && resource) {
            policies.push({
              id: createId('pol'),
              effect,
              action,
              resource,
            });
          }
        }
      } else {
        restExp[expKey] = expVal;
      }
    }
    if (Object.keys(restExp).length > 0) {
      extraExperimental = restExp;
    }
  }

  const references: OpenCodeReferenceEntry[] = [];
  if (isRecord(rawObj.references)) {
    for (const [alias, val] of Object.entries(rawObj.references)) {
      if (typeof val === 'string' && val.trim()) {
        const trimmed = val.trim();
        const isLocal =
          trimmed.startsWith('.') || trimmed.startsWith('/') || trimmed.startsWith('~');
        references.push({
          id: createId('ref'),
          alias,
          sourceType: isLocal ? 'path' : 'repository',
          target: trimmed,
          branch: '',
          description: '',
        });
      } else if (isRecord(val)) {
        const hasPath = typeof val.path === 'string' && val.path.trim().length > 0;
        const hasRepo =
          typeof val.repository === 'string' && val.repository.trim().length > 0;
        if (!hasPath && !hasRepo) continue;
        references.push({
          id: createId('ref'),
          alias,
          sourceType: hasPath ? 'path' : 'repository',
          target: hasPath
            ? (val.path as string).trim()
            : (val.repository as string).trim(),
          branch: typeof val.branch === 'string' ? val.branch.trim() : '',
          description: typeof val.description === 'string' ? val.description.trim() : '',
        });
      }
    }
  }

  const compactionObj = isRecord(rawObj.compaction) ? rawObj.compaction : null;
  const compactionAuto =
    compactionObj && typeof compactionObj.auto === 'boolean'
      ? compactionObj.auto
      : null;
  const compactionKeepTokens =
    compactionObj && isRecord(compactionObj.keep)
      ? parsePositiveIntOrNull(compactionObj.keep.tokens)
      : null;
  const compactionBuffer = compactionObj
    ? parsePositiveIntOrNull(compactionObj.buffer)
    : null;

  let formatterMode: OpenCodeFormatterMode = 'inherit';
  const formatters: OpenCodeFormatterEntry[] = [];
  if (rawObj.formatter === false) {
    formatterMode = 'disabled';
  } else if (isRecord(rawObj.formatter)) {
    formatterMode = 'custom';
    for (const [key, val] of Object.entries(rawObj.formatter)) {
      if (!isRecord(val)) continue;
      const command = Array.isArray(val.command)
        ? val.command.filter((c): c is string => typeof c === 'string').join(' ')
        : typeof val.command === 'string'
          ? val.command
          : '';
      const extensions = Array.isArray(val.extensions)
        ? val.extensions
            .filter((e): e is string => typeof e === 'string' && Boolean(e.trim()))
            .map((e) => e.trim())
        : [];
      const disabled = typeof val.disabled === 'boolean' ? val.disabled : false;
      formatters.push({
        id: createId('fmt'),
        key,
        command,
        extensions,
        disabled,
      });
    }
  }

  const websearchProvider =
    rawObj.websearch === false
      ? 'false'
      : isRecord(rawObj.websearch) && typeof rawObj.websearch.provider === 'string'
        ? rawObj.websearch.provider.trim()
        : '';
  const websearchProviders = normalizeCustomWebsearchProviders([], websearchProvider);

  const snapshotEnabled =
    typeof rawObj.snapshot === 'boolean' ? rawObj.snapshot : null;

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
    'share',
    'autoupdate',
    'instructions',
    'plugin',
    'permission',
    'permissions',
    'mcp',
    'provider',
    'providers',
    'experimental',
    'references',
    'compaction',
    'formatter',
    'websearch',
    'snapshot',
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
    theme: '',
    share,
    autoupdate,
    instructions,
    plugins,
    permissions,
    mcpServers,
    providers,
    policies,
    references,
    compactionAuto,
    compactionKeepTokens,
    compactionBuffer,
    formatterMode,
    formatters,
    websearchProvider,
    websearchProviders,
    snapshotEnabled,
    watcherIgnore,
    extraExperimental,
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
  let share: OpenCodeShareMode = '';
  let autoupdate: OpenCodeAutoupdateMode = 'inherit';
  let compactionAuto: boolean | null = null;
  let compactionKeepTokens: number | null = null;
  let compactionBuffer: number | null = null;
  let formatterMode: OpenCodeFormatterMode = 'inherit';
  let websearchProvider = '';
  let snapshotEnabled: boolean | null = null;

  const instructions: string[] = [];
  const plugins: string[] = [];
  const watcherIgnore: string[] = [];
  const permissionOut: Record<string, PermissionEffect | Record<string, PermissionEffect>> = {};
  const mcpOut: Record<string, Record<string, unknown>> = {};
  const providerOut: Record<string, Record<string, unknown>> = {};
  const policiesOut: Array<{ effect: 'allow' | 'deny'; action: string; resource: string }> = [];
  const referencesOut: Record<string, Record<string, unknown>> = {};
  const formatterOut: Record<string, Record<string, unknown>> = {};
  const experimentalMerged: Record<string, unknown> = {};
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
    const d = normalizeConfigCardData(node.data);
    if (d.extraTopLevel && isRecord(d.extraTopLevel)) {
      for (const [k, v] of Object.entries(d.extraTopLevel)) {
        extraMerged[k] = v;
      }
    }
    if (d.extraExperimental && isRecord(d.extraExperimental)) {
      for (const [k, v] of Object.entries(d.extraExperimental)) {
        if (k !== 'policies') {
          experimentalMerged[k] = v;
        }
      }
    }
    if (d.schemaUrl.trim()) schemaUrl = d.schemaUrl.trim();
    if (d.model.trim()) model = d.model.trim();
    if (d.smallModel.trim()) smallModel = d.smallModel.trim();
    if (d.defaultAgent.trim()) defaultAgent = d.defaultAgent.trim();
    if (d.share) share = d.share;
    if (d.autoupdate !== 'inherit') autoupdate = d.autoupdate;
    if (d.compactionAuto !== null) compactionAuto = d.compactionAuto;
    if (d.compactionKeepTokens !== null) compactionKeepTokens = d.compactionKeepTokens;
    if (d.compactionBuffer !== null) compactionBuffer = d.compactionBuffer;
    if (d.formatterMode !== 'inherit') formatterMode = d.formatterMode;
    if (d.websearchProvider.trim()) websearchProvider = d.websearchProvider.trim();
    if (d.snapshotEnabled !== null) snapshotEnabled = d.snapshotEnabled;

    pushUnique(instructions, d.instructions);
    pushUnique(plugins, d.plugins);
    pushUnique(watcherIgnore, d.watcherIgnore);

    for (const perm of d.permissions) {
      const rawAction = perm.action.trim();
      const action = rawAction.toLowerCase() === 'shell' ? 'bash' : rawAction;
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
      if (prov.npm && prov.npm.trim()) entry.npm = prov.npm.trim();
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

    for (const pol of d.policies) {
      const action = pol.action.trim() || 'provider.use';
      const resource = pol.resource.trim();
      if (!resource) continue;
      const exists = policiesOut.some(
        (p) => p.effect === pol.effect && p.action === action && p.resource === resource
      );
      if (!exists) {
        policiesOut.push({
          effect: pol.effect,
          action,
          resource,
        });
      }
    }

    for (const ref of d.references) {
      const alias = sanitizeSlug(ref.alias, '');
      const target = ref.target.trim();
      if (!alias || !target) continue;
      const entry: Record<string, unknown> =
        ref.sourceType === 'path'
          ? { path: target }
          : { repository: target };
      if (ref.sourceType === 'repository' && ref.branch.trim()) {
        entry.branch = ref.branch.trim();
      }
      if (ref.description.trim()) {
        entry.description = ref.description.trim();
      }
      referencesOut[alias] = entry;
    }

    if (d.formatterMode === 'custom') {
      for (const fmt of d.formatters) {
        const key = sanitizeSlug(fmt.key, '');
        if (!key) continue;
        const entry: Record<string, unknown> = {};
        const cmdParts = fmt.command.trim().split(/\s+/).filter(Boolean);
        if (cmdParts.length > 0) entry.command = cmdParts;
        const exts = fmt.extensions.map((e) => e.trim()).filter(Boolean);
        if (exts.length > 0) entry.extensions = exts;
        if (fmt.disabled) entry.disabled = true;
        formatterOut[key] = entry;
      }
    }
  }

  const out: Record<string, unknown> = {
    $schema: schemaUrl,
    ...extraMerged,
  };

  if (model) out.model = model;
  if (smallModel) out.small_model = smallModel;
  if (defaultAgent) out.default_agent = defaultAgent;
  if (share) out.share = share;
  if (autoupdate === 'true') out.autoupdate = true;
  else if (autoupdate === 'false') out.autoupdate = false;
  else if (autoupdate === 'notify') out.autoupdate = 'notify';

  if (instructions.length > 0) out.instructions = instructions;
  if (plugins.length > 0) out.plugin = plugins;

  if (
    compactionAuto !== null ||
    compactionKeepTokens !== null ||
    compactionBuffer !== null
  ) {
    const compactionObj: Record<string, unknown> = {};
    if (compactionAuto !== null) compactionObj.auto = compactionAuto;
    if (compactionKeepTokens !== null) {
      compactionObj.keep = { tokens: compactionKeepTokens };
    }
    if (compactionBuffer !== null) compactionObj.buffer = compactionBuffer;
    out.compaction = compactionObj;
  }

  if (formatterMode === 'disabled') {
    out.formatter = false;
  } else if (formatterMode === 'custom' && Object.keys(formatterOut).length > 0) {
    out.formatter = formatterOut;
  }

  if (websearchProvider === 'false') {
    out.websearch = false;
  } else if (websearchProvider) {
    out.websearch = { provider: websearchProvider };
  }
  if (snapshotEnabled !== null) {
    out.snapshot = snapshotEnabled;
  }

  if (watcherIgnore.length > 0) {
    out.watcher = { ignore: watcherIgnore };
  }
  if (Object.keys(referencesOut).length > 0) {
    out.references = referencesOut;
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
  if (policiesOut.length > 0) {
    experimentalMerged.policies = policiesOut;
  }
  if (Object.keys(experimentalMerged).length > 0) {
    out.experimental = experimentalMerged;
  }

  return out;
}
