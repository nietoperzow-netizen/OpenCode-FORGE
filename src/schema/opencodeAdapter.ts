import type {
  AgentMode,
  AgentZone,
  CustomField,
  CustomFieldType,
  DelegationFlowEdge,
  GeneratedMarkdownFile,
  GeneratedSkillFile,
  OpenCodeAgentData,
  OpenCodeFlowNode,
  OpenCodeSkillFlowNode,
  PermissionEffect,
  PermissionRule,
} from '../types/schema';
import {
  UNKNOWN_AVATAR_ID,
  matchContextualAvatarId,
  type AvatarStyleFilter,
} from '../data/avatarLibrary';

/**
 * Poziomy podział płótna jako całości:
 * Y < 0 -> Górna strefa: AGENCI (mode: primary / all)
 * Y >= 0 -> Dolna strefa: SUBAGENCI (mode: subagent)
 */
export const HORIZONTAL_SPLIT_Y = 0;

export const OPENCODE_EMPTY_DIRS = [
  'commands',
  'skills',
  'tools',
  'plugins',
  'modes',
] as const;

export const OPENCODE_STATIC_EMPTY_DIRS = [
  'commands',
  'tools',
  'plugins',
  'modes',
] as const;

export const OPENCODE_PACKAGE_JSON_STRING = JSON.stringify(
  {
    name: 'opencode-environment',
    private: true,
    description: 'Środowisko OpenCode wygenerowane w Kuźni OpenCode',
    dependencies: {},
  },
  null,
  2
);

export const OPENCODE_BASE_JSON_STRING = JSON.stringify(
  {
    $schema: 'https://opencode.ai/config.json',
  },
  null,
  2
);

export const NATIVE_OPENCODE_ACTIONS: Array<{
  action: string;
  label: string;
}> = [
  { action: 'read', label: 'read' },
  { action: 'edit', label: 'edit' },
  { action: 'write', label: 'write' },
  { action: 'shell', label: 'shell' },
  { action: 'webfetch', label: 'webfetch' },
  { action: 'grep', label: 'grep' },
  { action: 'glob', label: 'glob' },
  { action: 'list', label: 'list' },
  { action: 'skill', label: 'skill' },
  { action: 'todowrite', label: 'todowrite' },
];

export const MODEL_PRESETS: string[] = [
  'anthropic/claude-sonnet-5-5#high',
  'anthropic/claude-opus-4-5',
  'openai/gpt-5',
  'google/gemini-2.5-pro',
];

export const TEMPERATURE_PRESETS: number[] = [0.0, 0.2, 0.5, 0.7, 1.0];

export const EFFECT_META: Record<
  PermissionEffect,
  { label: string; description: string }
> = {
  allow: {
    label: 'allow',
    description: 'Zezwól automatycznie bez pytania',
  },
  ask: {
    label: 'ask',
    description: 'Wymagaj potwierdzenia użytkownika',
  },
  deny: {
    label: 'deny',
    description: 'Zablokuj całkowicie wywołanie',
  },
};

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function sanitizeSlug(raw: string, fallback = 'agent'): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9_-]/g, '');
  return cleaned || fallback;
}

export function sanitizeTeamPath(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\\/g, '/')
    .split('/')
    .map((part) => part.replace(/[^a-z0-9_-]/g, ''))
    .filter(Boolean)
    .join('/');
}

export function resolveAgentRef(agentKey: string, teamName: string): string {
  const cleanKey = sanitizeSlug(agentKey, 'agent');
  const cleanTeam = sanitizeTeamPath(teamName);
  return cleanTeam ? `${cleanTeam}/${cleanKey}` : cleanKey;
}

export function resolveZoneFromY(y: number, cardHeight = 420): AgentZone {
  const centerY = y + cardHeight / 2;
  return centerY < HORIZONTAL_SPLIT_Y ? 'agent' : 'subagent';
}

export function getZoneFromMode(mode: AgentMode): AgentZone {
  return mode === 'subagent' ? 'subagent' : 'agent';
}

export function createStarterAgentNode(): OpenCodeFlowNode {
  return {
    id: 'node_starter_coder',
    type: 'opencodeAgent',
    position: { x: -198, y: -840 },
    data: {
      agentKey: 'coder',
      avatarId: 'agent_tactician',
      mode: 'primary',
      description: 'Primary coding specialist agent coordinating reviews and tasks',
      model: 'anthropic/claude-sonnet-5-5#high',
      temperature: 0.2,
      top_p: null,
      steps: 30,
      color: '',
      hidden: false,
      disable: false,
      prompt:
        'You are the primary coding agent. Delegate focused code reviews and read-only checks to specialized subagents when appropriate.',
      skills: ['code-review'],
      permissions: [
        { id: 'perm_edit', action: 'edit', resource: '*', effect: 'allow' },
        { id: 'perm_shell', action: 'shell', resource: '*', effect: 'ask' },
      ],
      customFields: [],
    },
  };
}

export function createStarterSubagentNode(): OpenCodeFlowNode {
  return {
    id: 'node_starter_reviewer',
    type: 'opencodeAgent',
    position: { x: -198, y: 120 },
    data: {
      agentKey: 'reviewer',
      avatarId: 'subagent_analyst',
      mode: 'subagent',
      description:
        'Read-only code reviewer inspecting diffs, types, and security edge cases',
      model: 'anthropic/claude-sonnet-5-5#high',
      temperature: 0.1,
      top_p: null,
      steps: 20,
      color: '',
      hidden: false,
      disable: false,
      prompt:
        'You are a read-only code review subagent. Inspect diffs, check TypeScript types, and report issues without modifying project files.',
      skills: ['code-review'],
      permissions: [
        { id: 'perm_rev_read', action: 'read', resource: '*', effect: 'allow' },
        { id: 'perm_rev_grep', action: 'grep', resource: '*', effect: 'allow' },
        { id: 'perm_rev_glob', action: 'glob', resource: '*', effect: 'allow' },
        { id: 'perm_rev_edit', action: 'edit', resource: '*', effect: 'deny' },
        { id: 'perm_rev_write', action: 'write', resource: '*', effect: 'deny' },
        { id: 'perm_rev_shell', action: 'shell', resource: '*', effect: 'deny' },
      ],
      customFields: [],
    },
  };
}

export function createStarterDelegationEdge(): DelegationFlowEdge {
  return {
    id: 'edge_starter_coder_to_reviewer',
    source: 'node_starter_coder',
    target: 'node_starter_reviewer',
    type: 'delegation',
    data: { effect: 'allow' },
  };
}

export function createStarterSkillNodes(): OpenCodeSkillFlowNode[] {
  return [
    {
      id: 'skill_starter_code_review',
      type: 'opencodeSkill',
      position: { x: -426, y: -264 },
      data: {
        skillKey: 'code-review',
        description:
          'Sprawdza diffy, regresje bezpieczeństwa, edge-case’y oraz jakość typów przed mergem.',
        triggers: ['review', 'pr-check', 'audit'],
        color: '',
        content: [
          '# Code Review Checklist',
          '',
          '1. Sprawdź zmiany w logice biznesowej oraz obsługę błędów.',
          '2. Zweryfikuj zgodność typów TypeScript i potencjalne wycieki danych.',
          '3. Wskaż konkretne linie i zaproponuj zwięzłe poprawki.',
        ].join('\n'),
      },
    },
    {
      id: 'skill_starter_git_release',
      type: 'opencodeSkill',
      position: { x: 30, y: -264 },
      data: {
        skillKey: 'git-release',
        description:
          'Przygotowuje opis wydania (changelog), weryfikuje tagi wersji oraz checklistę przed publikacją.',
        triggers: ['release', 'changelog', 'tag'],
        color: '',
        content: [
          '# Git Release Workflow',
          '',
          '1. Zbierz commity od ostatniego taga wersji.',
          '2. Pogrupuj zmiany na funkcje, poprawki i zmiany krytyczne.',
          '3. Potwierdź zielony build przed utworzeniem taga.',
        ].join('\n'),
      },
    },
  ];
}

export function createNewSkillNode(
  existingSkills: OpenCodeSkillFlowNode[]
): OpenCodeSkillFlowNode {
  const index = existingSkills.length;
  const col = index % 3;
  const row = Math.floor(index / 3);

  return {
    id: createId('skill'),
    type: 'opencodeSkill',
    position: {
      x: -456 + col * 456,
      y: -288 + row * 576,
    },
    data: {
      skillKey: `skill-${index + 1}`,
      description: '',
      triggers: [],
      color: '',
      content: [
        '# Instrukcja skilla',
        '',
        'Opisz procedurę krok po kroku, którą OpenCode załaduje po dopasowaniu tego skilla.',
      ].join('\n'),
    },
  };
}

export function createNewAgentNode(
  zone: AgentZone,
  existingNodes: OpenCodeFlowNode[]
): OpenCodeFlowNode {
  const sameZoneNodes = existingNodes.filter(
    (n) => getZoneFromMode(n.data.mode) === zone
  );
  const index = sameZoneNodes.length;
  const col = index % 3;
  const row = Math.floor(index / 3);

  const posX = -456 + col * 456;
  const posY =
    zone === 'agent' ? -840 - row * 864 : 96 + row * 864;

  const data: OpenCodeAgentData =
    zone === 'agent'
      ? {
          agentKey: '',
          avatarId: UNKNOWN_AVATAR_ID,
          mode: 'primary',
          description: '',
          model: 'anthropic/claude-sonnet-5-5#high',
          temperature: 0.2,
          top_p: null,
          steps: 25,
          color: '',
          hidden: false,
          disable: false,
          prompt:
            'Analyze the task and coordinate specialized subagents using clean delegation rules.',
          skills: [],
          permissions: [
            { id: createId('perm'), action: 'read', resource: '*', effect: 'allow' },
            { id: createId('perm'), action: 'edit', resource: '*', effect: 'ask' },
          ],
          customFields: [],
        }
      : {
          agentKey: '',
          avatarId: UNKNOWN_AVATAR_ID,
          mode: 'subagent',
          description: '',
          model: 'anthropic/claude-sonnet-5-5#high',
          temperature: 0.1,
          top_p: null,
          steps: 15,
          color: '',
          hidden: false,
          disable: false,
          prompt:
            'Inspect code changes carefully for bugs, edge cases, and regressions. Do not modify files.',
          skills: [],
          permissions: [
            { id: createId('perm'), action: 'edit', resource: '*', effect: 'deny' },
            { id: createId('perm'), action: 'shell', resource: '*', effect: 'deny' },
          ],
          customFields: [],
        };

  return {
    id: createId('node'),
    type: 'opencodeAgent',
    position: { x: posX, y: posY },
    data,
  };
}

/**
 * Serializacja do czystego formatu `opencode.json` (bez współrzędnych płótna).
 * Połączenia między Agentem a Subagentem trafiają do `permission.task`.
 */
export function serializeToOpenCodeJson(
  nodes: OpenCodeFlowNode[],
  edges: DelegationFlowEdge[],
  teamName: string,
  baseConfigObj?: Record<string, unknown>
): Record<string, unknown> {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const agentBlock: Record<string, Record<string, unknown>> = {};

  for (const node of nodes) {
    const { data } = node;
    const fullRef = resolveAgentRef(data.agentKey, teamName);
    const entry: Record<string, unknown> = {};

    if (data.description.trim()) {
      entry.description = data.description.trim();
    }
    entry.mode = data.mode;

    if (data.model.trim()) {
      entry.model = data.model.trim();
    }
    if (data.temperature !== null) {
      entry.temperature = data.temperature;
    }
    if (data.top_p !== null) {
      entry.top_p = data.top_p;
    }
    if (data.steps !== null) {
      entry.steps = data.steps;
    }
    if (data.color.trim()) {
      entry.color = data.color.trim();
    }
    if (data.hidden) {
      entry.hidden = true;
    }
    if (data.disable) {
      entry.disable = true;
    }
    if (data.prompt.trim()) {
      entry.prompt = data.prompt.trim();
    }

    // Budowa sekcji permission (natywne narzędzia + reguły + delegowanie task)
    const permissionObj: Record<string, unknown> = {};

    for (const rule of data.permissions) {
      const action = rule.action.trim();
      const resource = rule.resource.trim() || '*';
      if (!action) continue;

      if (resource === '*') {
        permissionObj[action] = rule.effect;
      } else {
        const existing = permissionObj[action];
        if (typeof existing === 'object' && existing !== null && !Array.isArray(existing)) {
          (existing as Record<string, string>)[resource] = rule.effect;
        } else {
          const map: Record<string, string> = {};
          if (typeof existing === 'string') {
            map['*'] = existing;
          }
          map[resource] = rule.effect;
          permissionObj[action] = map;
        }
      }
    }

    // Przypisane skille projektu zapisujemy w `permission.skill`
    if (Array.isArray(data.skills) && data.skills.length > 0) {
      const existingSkillPerm = permissionObj.skill;
      const skillMap: Record<string, string> =
        typeof existingSkillPerm === 'object' &&
        existingSkillPerm !== null &&
        !Array.isArray(existingSkillPerm)
          ? { ...(existingSkillPerm as Record<string, string>) }
          : typeof existingSkillPerm === 'string'
            ? { '*': existingSkillPerm }
            : {};

      for (const skillKey of data.skills) {
        const cleanSkill = sanitizeSlug(skillKey, '');
        if (!cleanSkill) continue;
        if (!(cleanSkill in skillMap)) {
          skillMap[cleanSkill] = 'allow';
        }
      }

      if (Object.keys(skillMap).length > 0) {
        permissionObj.skill = skillMap;
      }
    }

    const outgoingEdges = edges.filter((e) => e.source === node.id);
    if (outgoingEdges.length > 0) {
      const taskMap: Record<string, PermissionEffect> =
        typeof permissionObj.task === 'object' && permissionObj.task !== null
          ? { ...(permissionObj.task as Record<string, PermissionEffect>) }
          : {};

      for (const edge of outgoingEdges) {
        const targetNode = nodeMap.get(edge.target);
        if (!targetNode) continue;
        const targetRef = resolveAgentRef(targetNode.data.agentKey, teamName);
        taskMap[targetRef] = edge.data?.effect ?? 'allow';
      }

      if (Object.keys(taskMap).length > 0) {
        permissionObj.task = taskMap;
      }
    }

    if (Object.keys(permissionObj).length > 0) {
      entry.permission = permissionObj;
    }

    for (const field of data.customFields) {
      const key = field.key.trim();
      if (!key) continue;
      entry[key] = field.value;
    }

    agentBlock[fullRef] = entry;
  }

  const baseCopy: Record<string, unknown> = {};
  if (baseConfigObj && typeof baseConfigObj === 'object') {
    for (const [k, v] of Object.entries(baseConfigObj)) {
      if (k === 'agent' || k === 'agents') continue;
      baseCopy[k] = v;
    }
  }

  return {
    $schema:
      typeof baseCopy.$schema === 'string' && baseCopy.$schema.trim()
        ? baseCopy.$schema
        : 'https://opencode.ai/config.json',
    ...baseCopy,
    agent: agentBlock,
  };
}

function formatYamlScalar(value: string | number | boolean): string {
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  const trimmed = value;
  if (
    trimmed === '' ||
    trimmed === '*' ||
    /[:{}[\],&*#?|<>=!%@`'"\\]/.test(trimmed) ||
    /^\s|\s$/.test(trimmed) ||
    trimmed === 'true' ||
    trimmed === 'false' ||
    trimmed === 'null' ||
    /^-?\d+(\.\d+)?$/.test(trimmed)
  ) {
    // Uwaga: identyfikator modelu typu anthropic/claude-sonnet-5-5#high jest czytelny bez cudzysłowów jeśli bez spacji,
    // ale bezpieczne cytowanie jest w pełni poprawne w YAML; dla '*' i spacji zawsze cytujemy.
    if (trimmed.includes('#') && !trimmed.includes(' ') && !trimmed.includes(':')) {
      return trimmed;
    }
    return JSON.stringify(trimmed);
  }
  return trimmed;
}

/**
 * Serializacja każdej karty do pliku `.md` zgodnego z `.opencode/agents/[team]/<name>.md`
 */
export function serializeAgentsToMarkdownFiles(
  nodes: OpenCodeFlowNode[],
  edges: DelegationFlowEdge[],
  teamName: string
): GeneratedMarkdownFile[] {
  const cleanTeam = sanitizeTeamPath(teamName);
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  return nodes.map((node) => {
    const { data } = node;
    const cleanKey = sanitizeSlug(data.agentKey, 'agent');
    const fullRef = cleanTeam ? `${cleanTeam}/${cleanKey}` : cleanKey;
    const relativePath = cleanTeam ? `${cleanTeam}/${cleanKey}.md` : `${cleanKey}.md`;
    const archivePath = `.opencode/agents/${relativePath}`;

    const lines: string[] = ['---'];
    if (data.description.trim()) {
      lines.push(`description: ${formatYamlScalar(data.description.trim())}`);
    }
    lines.push(`mode: ${data.mode}`);
    if (data.model.trim()) {
      lines.push(`model: ${formatYamlScalar(data.model.trim())}`);
    }
    if (data.temperature !== null) {
      lines.push(`temperature: ${data.temperature}`);
    }
    if (data.top_p !== null) {
      lines.push(`top_p: ${data.top_p}`);
    }
    if (data.steps !== null) {
      lines.push(`steps: ${data.steps}`);
    }
    if (data.color.trim()) {
      lines.push(`color: ${formatYamlScalar(data.color.trim())}`);
    }
    if (data.hidden) {
      lines.push(`hidden: true`);
    }
    if (data.disable) {
      lines.push(`disable: true`);
    }

    for (const field of data.customFields) {
      const k = field.key.trim();
      if (!k) continue;
      lines.push(`${k}: ${formatYamlScalar(field.value)}`);
    }

    // Połączenie reguł uprawnień karty, przypisanych skilli oraz wychodzących krawędzi delegowania subagentów
    const combinedPermissions: Array<{
      action: string;
      resource: string;
      effect: PermissionEffect;
    }> = data.permissions
      .filter((r) => r.action.trim())
      .map((r) => ({
        action: r.action.trim(),
        resource: r.resource.trim() || '*',
        effect: r.effect,
      }));

    if (Array.isArray(data.skills)) {
      for (const skillKey of data.skills) {
        const cleanSkill = sanitizeSlug(skillKey, '');
        if (!cleanSkill) continue;
        const alreadyPresent = combinedPermissions.some(
          (p) => p.action === 'skill' && p.resource === cleanSkill
        );
        if (!alreadyPresent) {
          combinedPermissions.push({
            action: 'skill',
            resource: cleanSkill,
            effect: 'allow',
          });
        }
      }
    }

    const outgoingEdges = edges.filter((e) => e.source === node.id);
    for (const edge of outgoingEdges) {
      const targetNode = nodeMap.get(edge.target);
      if (!targetNode) continue;
      const targetRef = resolveAgentRef(targetNode.data.agentKey, teamName);
      combinedPermissions.push({
        action: 'subagent',
        resource: targetRef,
        effect: edge.data?.effect ?? 'allow',
      });
    }

    if (combinedPermissions.length > 0) {
      lines.push('permissions:');
      for (const perm of combinedPermissions) {
        lines.push(`  - action: ${formatYamlScalar(perm.action)}`);
        lines.push(`    resource: ${JSON.stringify(perm.resource)}`);
        lines.push(`    effect: ${perm.effect}`);
      }
    }

    lines.push('---');
    if (data.prompt.trim()) {
      lines.push('');
      lines.push(data.prompt.trim());
    }
    lines.push('');

    return {
      nodeId: node.id,
      agentKey: cleanKey,
      fullRef,
      relativePath,
      archivePath,
      mode: data.mode,
      color: data.color.trim(),
      content: lines.join('\n'),
    };
  });
}

/**
 * Serializacja kart skilli do plików `.opencode/skills/<skillKey>/SKILL.md`
 * zgodnie ze standardem OpenCode (frontmatter YAML + treść Markdown).
 */
export function serializeSkillsToMarkdownFiles(
  skillNodes: OpenCodeSkillFlowNode[]
): GeneratedSkillFile[] {
  return skillNodes.map((node) => {
    const { data } = node;
    const cleanKey = sanitizeSlug(data.skillKey, 'skill');
    const relativePath = `${cleanKey}/SKILL.md`;
    const archivePath = `.opencode/skills/${relativePath}`;

    const cleanTriggers = data.triggers
      .map((t) => t.trim())
      .filter(Boolean);

    const lines: string[] = ['---', `name: ${formatYamlScalar(cleanKey)}`];
    if (data.description.trim()) {
      lines.push(`description: ${formatYamlScalar(data.description.trim())}`);
    }
    if (cleanTriggers.length > 0) {
      lines.push('triggers:');
      for (const trigger of cleanTriggers) {
        lines.push(`  - ${formatYamlScalar(trigger)}`);
      }
    }
    lines.push('---');

    if (data.content.trim()) {
      lines.push('');
      lines.push(data.content.trim());
    }
    lines.push('');

    return {
      nodeId: node.id,
      skillKey: cleanKey,
      relativePath,
      archivePath,
      color: data.color.trim(),
      description: data.description.trim(),
      triggers: cleanTriggers,
      content: lines.join('\n'),
    };
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidEffect(val: unknown): val is PermissionEffect {
  return val === 'allow' || val === 'ask' || val === 'deny';
}

function autoLayoutNodes(nodes: OpenCodeFlowNode[]): OpenCodeFlowNode[] {
  let agentIdx = 0;
  let subIdx = 0;
  return nodes.map((node) => {
    const isSub = node.data.mode === 'subagent';
    if (isSub) {
      const col = subIdx % 3;
      const row = Math.floor(subIdx / 3);
      subIdx += 1;
      return {
        ...node,
        position: { x: -456 + col * 456, y: 96 + row * 864 },
      };
    }
    const col = agentIdx % 3;
    const row = Math.floor(agentIdx / 3);
    agentIdx += 1;
    return {
      ...node,
      position: { x: -456 + col * 456, y: -840 - row * 864 },
    };
  });
}

export interface ParsedTeamResult {
  ok: true;
  nodes: OpenCodeFlowNode[];
  edges: DelegationFlowEdge[];
  teamName?: string;
}

export interface ParsedTeamError {
  ok: false;
  error: string;
}

function stripJsonComments(input: string): string {
  let out = '';
  let inString = false;
  let escaped = false;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const next = input[i + 1];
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
      while (i < input.length && input[i] !== '\n') i += 1;
      out += '\n';
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < input.length && !(input[i] === '*' && input[i + 1] === '/')) {
        i += 1;
      }
      i += 1;
      continue;
    }
    out += ch;
  }
  return out.replace(/,\s*([}\]])/g, '$1');
}

export function parseOpenCodeJson(
  rawText: string,
  avatarStyle: AvatarStyleFilter = 'all'
): ParsedTeamResult | ParsedTeamError {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stripJsonComments(rawText));
  } catch {
    return {
      ok: false,
      error: 'Nieprawidłowa składnia JSON/JSONC. Sprawdź przecinki, cudzysłowy i nawiasy.',
    };
  }

  if (!isRecord(parsed) || !isRecord(parsed.agent)) {
    return {
      ok: false,
      error:
        'Plik JSON nie zawiera sekcji "agent" zgodnej ze standardem opencode.json.',
    };
  }

  const agentEntries = Object.entries(parsed.agent).filter(([, v]) => isRecord(v));
  if (agentEntries.length === 0) {
    return {
      ok: false,
      error: 'Sekcja "agent" w pliku opencode.json jest pusta.',
    };
  }

  // Wykrycie wspólnego prefiksu drużyny (np. "team/reviewer")
  const prefixes = new Set<string>();
  for (const [fullKey] of agentEntries) {
    if (fullKey.includes('/')) {
      const parts = fullKey.split('/');
      parts.pop();
      prefixes.add(parts.join('/'));
    }
  }
  const detectedTeam = prefixes.size === 1 ? Array.from(prefixes)[0] : '';

  const nodes: OpenCodeFlowNode[] = [];
  const pendingDelegations: Array<{
    sourceId: string;
    targetRef: string;
    effect: PermissionEffect;
  }> = [];

  const knownKeys = new Set([
    'description',
    'mode',
    'model',
    'temperature',
    'top_p',
    'steps',
    'maxSteps',
    'color',
    'hidden',
    'disable',
    'prompt',
    'permission',
    'permissions',
    'tools',
  ]);

  for (const [fullKey, rawAgent] of agentEntries) {
    const obj = rawAgent as Record<string, unknown>;
    const agentKey = fullKey.includes('/')
      ? fullKey.split('/').pop() || fullKey
      : fullKey;
    const nodeId = createId('node');

    const mode: AgentMode =
      obj.mode === 'subagent' || obj.mode === 'all' || obj.mode === 'primary'
        ? obj.mode
        : 'primary';

    const permissions: PermissionRule[] = [];

    // Obsługa `permission` (obiekt V1/V2)
    if (isRecord(obj.permission)) {
      for (const [action, val] of Object.entries(obj.permission)) {
        if (action === 'task') {
          if (isRecord(val)) {
            for (const [targetRef, eff] of Object.entries(val)) {
              if (isValidEffect(eff)) {
                pendingDelegations.push({
                  sourceId: nodeId,
                  targetRef,
                  effect: eff,
                });
              }
            }
          } else if (isValidEffect(val)) {
            permissions.push({
              id: createId('perm'),
              action: 'task',
              resource: '*',
              effect: val,
            });
          }
          continue;
        }

        if (isValidEffect(val)) {
          permissions.push({
            id: createId('perm'),
            action,
            resource: '*',
            effect: val,
          });
        } else if (isRecord(val)) {
          for (const [res, eff] of Object.entries(val)) {
            if (isValidEffect(eff)) {
              permissions.push({
                id: createId('perm'),
                action,
                resource: res,
                effect: eff,
              });
            }
          }
        }
      }
    }

    // Obsługa tablicy `permissions` (OpenCode V2)
    if (Array.isArray(obj.permissions)) {
      for (const item of obj.permissions) {
        if (!isRecord(item)) continue;
        const action = typeof item.action === 'string' ? item.action : '';
        const resource = typeof item.resource === 'string' ? item.resource : '*';
        const effect = isValidEffect(item.effect) ? item.effect : 'allow';
        if (!action) continue;

        if ((action === 'subagent' || action === 'task') && resource !== '*') {
          pendingDelegations.push({
            sourceId: nodeId,
            targetRef: resource,
            effect,
          });
        } else {
          permissions.push({
            id: createId('perm'),
            action,
            resource,
            effect,
          });
        }
      }
    }

    // Obsługa starszej mapy `tools`
    if (isRecord(obj.tools)) {
      for (const [toolName, enabled] of Object.entries(obj.tools)) {
        if (typeof enabled === 'boolean') {
          permissions.push({
            id: createId('perm'),
            action: toolName,
            resource: '*',
            effect: enabled ? 'allow' : 'deny',
          });
        }
      }
    }

    const customFields: CustomField[] = [];
    for (const [k, v] of Object.entries(obj)) {
      if (knownKeys.has(k)) continue;
      const type: CustomFieldType =
        typeof v === 'number' ? 'number' : typeof v === 'boolean' ? 'boolean' : 'string';
      customFields.push({
        id: createId('fld'),
        key: k,
        type,
        value:
          type === 'number'
            ? Number(v)
            : type === 'boolean'
              ? Boolean(v)
              : typeof v === 'string'
                ? v
                : JSON.stringify(v),
      });
    }

    const stepsVal =
      typeof obj.steps === 'number'
        ? obj.steps
        : typeof obj.maxSteps === 'number'
          ? obj.maxSteps
          : null;

    const cleanSlug = sanitizeSlug(agentKey);
    const descriptionText = typeof obj.description === 'string' ? obj.description : '';
    const extractedSkills: string[] = [];
    const filteredPermissions: PermissionRule[] = [];

    for (const perm of permissions) {
      if (perm.action === 'skill' && perm.resource !== '*' && perm.effect === 'allow') {
        const cleanSkill = sanitizeSlug(perm.resource, '');
        if (cleanSkill && !extractedSkills.includes(cleanSkill)) {
          extractedSkills.push(cleanSkill);
          continue;
        }
      }
      filteredPermissions.push(perm);
    }

    nodes.push({
      id: nodeId,
      type: 'opencodeAgent',
      position: { x: 0, y: 0 },
      data: {
        agentKey: cleanSlug,
        avatarId: matchContextualAvatarId({
          name: cleanSlug,
          description: descriptionText,
          role: getZoneFromMode(mode),
          style: avatarStyle,
        }),
        mode,
        description: descriptionText,
        model: typeof obj.model === 'string' ? obj.model : '',
        temperature: typeof obj.temperature === 'number' ? obj.temperature : null,
        top_p: typeof obj.top_p === 'number' ? obj.top_p : null,
        steps: stepsVal,
        color: typeof obj.color === 'string' ? obj.color : '',
        hidden: Boolean(obj.hidden),
        disable: Boolean(obj.disable),
        prompt: typeof obj.prompt === 'string' ? obj.prompt : '',
        skills: extractedSkills,
        permissions: filteredPermissions,
        customFields,
      },
    });
  }

  const refToNodeId = new Map<string, string>();
  for (const node of nodes) {
    const ref = resolveAgentRef(node.data.agentKey, detectedTeam);
    refToNodeId.set(ref, node.id);
    refToNodeId.set(node.data.agentKey, node.id);
  }

  const edges: DelegationFlowEdge[] = [];
  for (const del of pendingDelegations) {
    const targetId = refToNodeId.get(del.targetRef);
    if (!targetId || targetId === del.sourceId) continue;
    edges.push({
      id: createId('edge'),
      source: del.sourceId,
      target: targetId,
      type: 'delegation',
      data: { effect: del.effect },
    });
  }

  return {
    ok: true,
    nodes: autoLayoutNodes(nodes),
    edges,
    teamName: detectedTeam,
  };
}

function unquoteYaml(raw: string): string {
  const s = raw.trim();
  if (
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'"))
  ) {
    return s.slice(1, -1);
  }
  return s;
}

function parseYamlPrimitive(raw: string): string | number | boolean {
  const trimmed = raw.trim();
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
  return unquoteYaml(trimmed);
}

export interface MarkdownFileInput {
  relativePath: string;
  content: string;
}

/**
 * Parser pojedynczych lub wielu plików `.md` drużyny (`.opencode/agents/[team]/<name>.md`).
 */
export function parseMarkdownTeamFiles(
  files: MarkdownFileInput[],
  avatarStyle: AvatarStyleFilter = 'all'
): ParsedTeamResult | ParsedTeamError {
  if (files.length === 0) {
    return { ok: false, error: 'Brak plików .md do wczytania.' };
  }

  const nodes: OpenCodeFlowNode[] = [];
  const pendingDelegations: Array<{
    sourceId: string;
    targetRef: string;
    effect: PermissionEffect;
  }> = [];
  const teamDirs = new Set<string>();

  for (const file of files) {
    const normalizedPath = file.relativePath.replace(/\\/g, '/');
    const cleanPath = normalizedPath.replace(/^.*?\.opencode\/agents\//, '');
    const parts = cleanPath.split('/').filter(Boolean);
    const fileName = parts.pop() || 'agent.md';
    const agentKey = sanitizeSlug(fileName.replace(/\.md$/i, ''), 'agent');

    if (parts.length > 0) {
      teamDirs.add(parts.join('/'));
    }

    const match = file.content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    const yamlBlock = match ? match[1] : '';
    const body = match ? match[2].trim() : file.content.trim();

    const data: OpenCodeAgentData = {
      agentKey,
      avatarId: UNKNOWN_AVATAR_ID,
      mode: 'primary',
      description: '',
      model: '',
      temperature: null,
      top_p: null,
      steps: null,
      color: '',
      hidden: false,
      disable: false,
      prompt: body,
      skills: [],
      permissions: [],
      customFields: [],
    };

    const nodeId = createId('node');
    const lines = yamlBlock.split(/\r?\n/);
    let inPermissions = false;
    let currentPerm: Partial<{ action: string; resource: string; effect: PermissionEffect }> | null =
      null;

    const flushCurrentPerm = () => {
      if (!currentPerm || !currentPerm.action) return;
      const action = currentPerm.action.trim();
      const resource = (currentPerm.resource ?? '*').trim() || '*';
      const effect = isValidEffect(currentPerm.effect) ? currentPerm.effect : 'allow';

      if ((action === 'subagent' || action === 'task') && resource !== '*') {
        pendingDelegations.push({
          sourceId: nodeId,
          targetRef: resource,
          effect,
        });
      } else if (action === 'skill' && resource !== '*' && effect === 'allow') {
        const cleanSkill = sanitizeSlug(resource, '');
        if (cleanSkill) {
          const nextSkills = data.skills ?? [];
          if (!nextSkills.includes(cleanSkill)) {
            data.skills = [...nextSkills, cleanSkill];
          }
        }
      } else {
        data.permissions.push({
          id: createId('perm'),
          action,
          resource,
          effect,
        });
      }
      currentPerm = null;
    };

    for (const rawLine of lines) {
      if (!rawLine.trim() || rawLine.trim().startsWith('#')) continue;

      if (/^permissions:\s*$/.test(rawLine)) {
        inPermissions = true;
        continue;
      }

      if (inPermissions) {
        const listStart = rawLine.match(/^\s*-\s+([a-zA-Z0-9_-]+):\s*(.*)$/);
        if (listStart) {
          flushCurrentPerm();
          currentPerm = {};
          const [, k, v] = listStart;
          if (k === 'action') currentPerm.action = unquoteYaml(v);
          if (k === 'resource') currentPerm.resource = unquoteYaml(v);
          if (k === 'effect') {
            const eff = unquoteYaml(v);
            if (isValidEffect(eff)) currentPerm.effect = eff;
          }
          continue;
        }

        const nestedProp = rawLine.match(/^\s{2,}([a-zA-Z0-9_-]+):\s*(.*)$/);
        if (nestedProp && currentPerm) {
          const [, k, v] = nestedProp;
          if (k === 'action') currentPerm.action = unquoteYaml(v);
          if (k === 'resource') currentPerm.resource = unquoteYaml(v);
          if (k === 'effect') {
            const eff = unquoteYaml(v);
            if (isValidEffect(eff)) currentPerm.effect = eff;
          }
          continue;
        }

        flushCurrentPerm();
        inPermissions = false;
      }

      const kvMatch = rawLine.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
      if (!kvMatch) continue;
      const [, key, rawVal] = kvMatch;
      const val = parseYamlPrimitive(rawVal);

      switch (key) {
        case 'description':
          data.description = String(val);
          break;
        case 'mode':
          if (val === 'primary' || val === 'subagent' || val === 'all') {
            data.mode = val;
          }
          break;
        case 'model':
          data.model = String(val);
          break;
        case 'temperature':
          if (typeof val === 'number') data.temperature = val;
          break;
        case 'top_p':
          if (typeof val === 'number') data.top_p = val;
          break;
        case 'steps':
        case 'maxSteps':
          if (typeof val === 'number') data.steps = val;
          break;
        case 'color':
          data.color = String(val);
          break;
        case 'hidden':
          data.hidden = Boolean(val);
          break;
        case 'disable':
          data.disable = Boolean(val);
          break;
        default: {
          const fieldType: CustomFieldType =
            typeof val === 'number'
              ? 'number'
              : typeof val === 'boolean'
                ? 'boolean'
                : 'string';
          data.customFields.push({
            id: createId('fld'),
            key,
            type: fieldType,
            value: val,
          });
          break;
        }
      }
    }
    flushCurrentPerm();
    data.avatarId = matchContextualAvatarId({
      name: data.agentKey,
      description: data.description,
      role: getZoneFromMode(data.mode),
      style: avatarStyle,
    });

    nodes.push({
      id: nodeId,
      type: 'opencodeAgent',
      position: { x: 0, y: 0 },
      data,
    });
  }

  const detectedTeam = teamDirs.size === 1 ? Array.from(teamDirs)[0] : '';
  const refToNodeId = new Map<string, string>();
  for (const node of nodes) {
    refToNodeId.set(resolveAgentRef(node.data.agentKey, detectedTeam), node.id);
    refToNodeId.set(node.data.agentKey, node.id);
  }

  const edges: DelegationFlowEdge[] = [];
  for (const del of pendingDelegations) {
    const targetId = refToNodeId.get(del.targetRef);
    if (!targetId || targetId === del.sourceId) continue;
    edges.push({
      id: createId('edge'),
      source: del.sourceId,
      target: targetId,
      type: 'delegation',
      data: { effect: del.effect },
    });
  }

  return {
    ok: true,
    nodes: autoLayoutNodes(nodes),
    edges,
    teamName: detectedTeam,
  };
}

/**
 * Parser plików `.opencode/skills/<skillKey>/SKILL.md` (frontmatter YAML + treść Markdown).
 */
export function parseSkillMarkdownFiles(
  files: MarkdownFileInput[]
): OpenCodeSkillFlowNode[] {
  const skills: OpenCodeSkillFlowNode[] = [];
  const seen = new Set<string>();

  files.forEach((file, index) => {
    const normalizedPath = file.relativePath.replace(/\\/g, '/');
    const cleanPath = normalizedPath.replace(/^.*?skills\//i, '');
    const parts = cleanPath.split('/').filter(Boolean);
    const dirSlug = parts.length >= 2 ? parts[parts.length - 2] : `skill-${index + 1}`;

    const match = file.content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    const yamlBlock = match ? match[1] : '';
    const body = match ? match[2].trim() : file.content.trim();

    let skillKey = sanitizeSlug(dirSlug, `skill-${index + 1}`);
    let description = '';
    const triggers: string[] = [];

    const lines = yamlBlock.split(/\r?\n/);
    let inTriggers = false;

    for (const rawLine of lines) {
      if (!rawLine.trim() || rawLine.trim().startsWith('#')) continue;

      if (/^triggers:\s*$/.test(rawLine)) {
        inTriggers = true;
        continue;
      }

      if (inTriggers) {
        const listMatch = rawLine.match(/^\s*-\s+(.*)$/);
        if (listMatch) {
          const item = unquoteYaml(listMatch[1]).trim();
          if (item && !triggers.includes(item)) {
            triggers.push(item);
          }
          continue;
        }
        inTriggers = false;
      }

      const kvMatch = rawLine.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
      if (!kvMatch) continue;
      const [, key, rawVal] = kvMatch;
      const val = unquoteYaml(rawVal).trim();
      if (key === 'name' && val) {
        skillKey = sanitizeSlug(val, skillKey);
      } else if (key === 'description') {
        description = val;
      }
    }

    if (seen.has(skillKey)) {
      skillKey = sanitizeSlug(`${skillKey}-${index + 1}`, `skill-${index + 1}`);
    }
    seen.add(skillKey);

    const col = skills.length % 3;
    const row = Math.floor(skills.length / 3);

    skills.push({
      id: createId('skill'),
      type: 'opencodeSkill',
      position: {
        x: -456 + col * 456,
        y: -288 + row * 576,
      },
      data: {
        skillKey,
        description,
        triggers,
        color: '',
        content: body,
      },
    });
  });

  return skills;
}
