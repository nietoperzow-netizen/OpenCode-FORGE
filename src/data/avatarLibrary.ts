import type { AgentZone } from '../types/schema';

export type AvatarCategory =
  | 'cyberpunk-command'
  | 'cyberpunk-netrunner'
  | 'cyberpunk-recon'
  | 'cyberpunk-droid';

export type AvatarStyleId = 'cyberpunk' | 'office';
export type AvatarStyleFilter = 'all' | AvatarStyleId;

export const UNKNOWN_AVATAR_ID = '__unknown__';

export interface AvatarDefinition {
  id: string;
  label: string;
  style: AvatarStyleId;
  roleSlug: string;
  roleGroup: AgentZone;
  category: AvatarCategory;
  tags: string[];
  roleKeywords: string[];
  src: string;
}

export interface AvatarStyleOption {
  id: AvatarStyleFilter;
  label: string;
  description: string;
  count: number;
  previews: [string, string];
}

export const UNKNOWN_AVATAR_DEF: AvatarDefinition = {
  id: UNKNOWN_AVATAR_ID,
  label: 'Oczekuje na nazwę i opis (?)',
  style: 'cyberpunk',
  roleSlug: 'unknown',
  roleGroup: 'agent',
  category: 'cyberpunk-command',
  tags: ['monochrome', 'pixel-art', 'unknown', 'placeholder'],
  roleKeywords: [],
  src: '/api/avatars/system-unknown',
};

/**
 * Biblioteka czarno-białych avatarów pixel art (10 portretów bazowych w podfolderach avatar/<kategoria>/).
 * Wszystkie portrety bazowe posiadają pełne czarne tło (#000000) bez zewnętrznych ramek.
 */
export const AVATAR_LIBRARY: AvatarDefinition[] = [
  // Seria: CYBERPUNK (6 portretów)
  {
    id: 'agent_tactician',
    label: 'Taktyk HUD',
    style: 'cyberpunk',
    roleSlug: 'tactician',
    roleGroup: 'agent',
    category: 'cyberpunk-command',
    tags: ['monochrome', 'pixel-art', 'cyberpunk', 'visor', 'commander'],
    roleKeywords: [
      'tactician',
      'taktyk',
      'commander',
      'dowodca',
      'lead',
      'lider',
      'strategy',
      'strateg',
      'plan',
      'planner',
      'coord',
      'koordynator',
      'ops',
      'devops',
      'deploy',
      'release',
    ],
    src: '/api/avatars/file/public/cyberpunk/avatar_cyberpunk_tactician_01.jpg',
  },
  {
    id: 'agent_netrunner',
    label: 'Netrunner',
    style: 'cyberpunk',
    roleSlug: 'netrunner',
    roleGroup: 'agent',
    category: 'cyberpunk-netrunner',
    tags: ['monochrome', 'pixel-art', 'cyberpunk', 'neural', 'hacker'],
    roleKeywords: [
      'netrunner',
      'coder',
      'dev',
      'developer',
      'programista',
      'hacker',
      'backend',
      'frontend',
      'fullstack',
      'api',
      'code',
      'kod',
      'engineer',
      'inzynier',
      'debug',
      'script',
      'cli',
      'build',
    ],
    src: '/api/avatars/file/public/cyberpunk/avatar_cyberpunk_netrunner_02.jpg',
  },
  {
    id: 'agent_architect',
    label: 'Cyber-Architekt',
    style: 'cyberpunk',
    roleSlug: 'architect',
    roleGroup: 'agent',
    category: 'cyberpunk-command',
    tags: ['monochrome', 'pixel-art', 'cyberpunk', 'mask', 'hood'],
    roleKeywords: [
      'architect',
      'architekt',
      'system',
      'schema',
      'design',
      'projekt',
      'orchestr',
      'orkiestr',
      'primary',
      'glowny',
      'core',
      'structure',
      'architektura',
    ],
    src: '/api/avatars/file/public/cyberpunk/avatar_cyberpunk_architect_03.jpg',
  },
  {
    id: 'subagent_scout',
    label: 'Zwiadowca Optyczny',
    style: 'cyberpunk',
    roleSlug: 'scout',
    roleGroup: 'subagent',
    category: 'cyberpunk-recon',
    tags: ['monochrome', 'pixel-art', 'cyberpunk', 'optics', 'recon'],
    roleKeywords: [
      'scout',
      'zwiad',
      'zwiadowca',
      'search',
      'szukaj',
      'explore',
      'eksplor',
      'recon',
      'research',
      'badacz',
      'web',
      'docs',
      'grep',
      'glob',
      'find',
      'znajdz',
    ],
    src: '/api/avatars/file/public/cyberpunk/avatar_cyberpunk_scout_04.jpg',
  },
  {
    id: 'subagent_sentinel',
    label: 'Jednostka Wartownicza',
    style: 'cyberpunk',
    roleSlug: 'sentinel',
    roleGroup: 'subagent',
    category: 'cyberpunk-droid',
    tags: ['monochrome', 'pixel-art', 'cyberpunk', 'droid', 'helmet'],
    roleKeywords: [
      'sentinel',
      'guard',
      'straznik',
      'security',
      'bezpieczen',
      'test',
      'qa',
      'validator',
      'walidator',
      'lint',
      'verify',
      'weryfik',
      'audit',
      'audyt',
      'check',
      'e2e',
    ],
    src: '/api/avatars/file/public/cyberpunk/avatar_cyberpunk_sentinel_05.jpg',
  },
  {
    id: 'subagent_analyst',
    label: 'Analityk Danych',
    style: 'cyberpunk',
    roleSlug: 'analyst',
    roleGroup: 'subagent',
    category: 'cyberpunk-recon',
    tags: ['monochrome', 'pixel-art', 'cyberpunk', 'monocle', 'analyst'],
    roleKeywords: [
      'analyst',
      'analityk',
      'review',
      'reviewer',
      'recenz',
      'data',
      'dane',
      'metrics',
      'metryk',
      'log',
      'inspect',
      'inspekc',
      'diff',
      'sql',
      'db',
      'database',
      'baza',
    ],
    src: '/api/avatars/file/public/cyberpunk/avatar_cyberpunk_analyst_06.jpg',
  },

  // Seria: THE OFFICE (4 portrety)
  {
    id: 'agent_office_boss',
    label: 'Kierownik Oddziału',
    style: 'office',
    roleSlug: 'boss',
    roleGroup: 'agent',
    category: 'cyberpunk-command',
    tags: ['monochrome', 'pixel-art', 'office', 'manager', 'mug'],
    roleKeywords: [
      'boss',
      'szef',
      'manager',
      'kierownik',
      'director',
      'dyrektor',
      'lead',
      'lider',
      'orchestr',
      'orkiestr',
      'architect',
      'architekt',
      'primary',
      'glowny',
      'coord',
      'koordynator',
      'plan',
      'coder',
    ],
    src: '/api/avatars/file/public/office/avatar_office_boss_01.jpg',
  },
  {
    id: 'agent_office_comms',
    label: 'Koordynator Łączności',
    style: 'office',
    roleSlug: 'comms',
    roleGroup: 'agent',
    category: 'cyberpunk-command',
    tags: ['monochrome', 'pixel-art', 'office', 'comms', 'headset'],
    roleKeywords: [
      'comms',
      'lacznosc',
      'komunikac',
      'reception',
      'recepcja',
      'support',
      'wsparcie',
      'ui',
      'ux',
      'frontend',
      'design',
      'docs',
      'dokumentac',
      'writer',
      'pisarz',
      'copy',
      'help',
      'pomoc',
      'chat',
    ],
    src: '/api/avatars/file/public/office/avatar_office_comms_02.jpg',
  },
  {
    id: 'subagent_office_enforcer',
    label: 'Asystent Kierownika',
    style: 'office',
    roleSlug: 'enforcer',
    roleGroup: 'subagent',
    category: 'cyberpunk-recon',
    tags: ['monochrome', 'pixel-art', 'office', 'enforcer', 'glasses'],
    roleKeywords: [
      'enforcer',
      'asystent',
      'assistant',
      'security',
      'bezpieczen',
      'audit',
      'audyt',
      'strict',
      'guard',
      'straznik',
      'qa',
      'test',
      'validator',
      'walidator',
      'compliance',
      'policy',
      'regu',
      'deny',
    ],
    src: '/api/avatars/file/public/office/avatar_office_enforcer_03.jpg',
  },
  {
    id: 'subagent_office_prankster',
    label: 'Analityk Terenowy',
    style: 'office',
    roleSlug: 'prankster',
    roleGroup: 'subagent',
    category: 'cyberpunk-netrunner',
    tags: ['monochrome', 'pixel-art', 'office', 'analyst', 'smirk'],
    roleKeywords: [
      'prankster',
      'analyst',
      'analityk',
      'scout',
      'zwiad',
      'review',
      'reviewer',
      'recenz',
      'research',
      'badacz',
      'refactor',
      'refaktor',
      'debug',
      'backend',
      'api',
      'explore',
      'data',
      'dane',
    ],
    src: '/api/avatars/file/public/office/avatar_office_prankster_04.jpg',
  },
];

export const AVATAR_STYLE_OPTIONS: AvatarStyleOption[] = [
  {
    id: 'all',
    label: 'Wszystkie serie',
    description: 'Miks portretów ze wszystkich kolekcji',
    count: AVATAR_LIBRARY.length,
    previews: [
      '/api/avatars/file/public/cyberpunk/avatar_cyberpunk_tactician_01.jpg',
      '/api/avatars/file/public/office/avatar_office_boss_01.jpg',
    ],
  },
  {
    id: 'cyberpunk',
    label: 'Cyberpunk',
    description: 'Klasyczne jednostki taktyczne i hakerskie',
    count: AVATAR_LIBRARY.filter((a) => a.style === 'cyberpunk').length,
    previews: [
      '/api/avatars/file/public/cyberpunk/avatar_cyberpunk_tactician_01.jpg',
      '/api/avatars/file/public/cyberpunk/avatar_cyberpunk_netrunner_02.jpg',
    ],
  },
  {
    id: 'office',
    label: 'The Office',
    description: 'Biurowa załoga w monochromatycznym pixel arcie',
    count: AVATAR_LIBRARY.filter((a) => a.style === 'office').length,
    previews: [
      '/api/avatars/file/public/office/avatar_office_boss_01.jpg',
      '/api/avatars/file/public/office/avatar_office_enforcer_03.jpg',
    ],
  },
];

function normalizeSearchText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/g, 'l');
}

export function isUnknownAvatarId(id: string | undefined): boolean {
  return !id || id === UNKNOWN_AVATAR_ID;
}

export function getAvatarsForStyle(style: AvatarStyleFilter): AvatarDefinition[] {
  if (style === 'all') return AVATAR_LIBRARY;
  const filtered = AVATAR_LIBRARY.filter((item) => item.style === style);
  return filtered.length > 0 ? filtered : AVATAR_LIBRARY;
}

export function getAvatarsForRole(
  role: AgentZone,
  style: AvatarStyleFilter = 'all'
): AvatarDefinition[] {
  const byStyle = getAvatarsForStyle(style);
  const byRole = byStyle.filter((item) => item.roleGroup === role);
  return byRole.length > 0 ? byRole : byStyle;
}

export function pickRandomAvatarId(
  role: AgentZone,
  style: AvatarStyleFilter = 'all',
  excludeId?: string
): string {
  const pool = getAvatarsForRole(role, style);
  const candidates =
    excludeId && pool.length > 1
      ? pool.filter((item) => item.id !== excludeId)
      : pool;
  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx]?.id ?? AVATAR_LIBRARY[0].id;
}

/**
 * Kontekstowo dobiera avatar na podstawie nazwy (agentKey) i opisu (description),
 * wykorzystując schemat avatar_<styl>_<rola>_<numer>.jpg oraz słowa kluczowe roli.
 */
export function matchContextualAvatarId({
  name,
  description,
  role,
  style = 'all',
}: {
  name: string;
  description: string;
  role: AgentZone;
  style?: AvatarStyleFilter;
}): string {
  const pool = getAvatarsForStyle(style);
  const normName = normalizeSearchText(name);
  const normDesc = normalizeSearchText(description);

  let bestTotalScore = -1;
  let maxKeywordScore = 0;
  let winners: AvatarDefinition[] = [];

  for (const candidate of pool) {
    let keywordScore = 0;
    const slug = normalizeSearchText(candidate.roleSlug);

    if (slug && normName.includes(slug)) keywordScore += 10;
    if (slug && normDesc.includes(slug)) keywordScore += 6;

    for (const kw of candidate.roleKeywords) {
      const cleanKw = normalizeSearchText(kw);
      if (!cleanKw) continue;
      if (normName.includes(cleanKw)) keywordScore += 4;
      if (normDesc.includes(cleanKw)) keywordScore += 2;
    }

    if (keywordScore > maxKeywordScore) {
      maxKeywordScore = keywordScore;
    }

    const roleBonus = candidate.roleGroup === role ? 1 : 0;
    const totalScore = keywordScore * 10 + roleBonus;

    if (totalScore > bestTotalScore) {
      bestTotalScore = totalScore;
      winners = [candidate];
    } else if (totalScore === bestTotalScore) {
      winners.push(candidate);
    }
  }

  if (maxKeywordScore > 0 && winners.length > 0) {
    const idx = Math.floor(Math.random() * winners.length);
    return winners[idx].id;
  }

  return pickRandomAvatarId(role, style);
}

export function getNextAvatarId(
  currentId: string | undefined,
  role: AgentZone
): string {
  const pool = getAvatarsForRole(role, 'all');
  if (pool.length === 0) return AVATAR_LIBRARY[0].id;
  if (isUnknownAvatarId(currentId)) {
    return pool[0].id;
  }
  const currentIdx = pool.findIndex((item) => item.id === currentId);
  const nextIdx = currentIdx >= 0 ? (currentIdx + 1) % pool.length : 0;
  return pool[nextIdx].id;
}

/**
 * Prywatne avatary typu easter egg (nie wchodzą do AVATAR_LIBRARY ani do zwykłej puli wyboru).
 */
const HIDDEN_EASTER_EGG_AVATARS: AvatarDefinition[] = [
  {
    id: 'ee_marta_formal_safety',
    label: 'Marta · Formal Safety (Szefowa)',
    style: 'office',
    roleSlug: 'formal-safety',
    roleGroup: 'agent',
    category: 'cyberpunk-command',
    tags: ['easter-egg', 'marta', 'formal-safety'],
    roleKeywords: [],
    src: '/api/avatars/file/hidden/heroes/avatar_marta_formal_safety.jpg',
  },
  {
    id: 'ee_marta_sap_erp_hero',
    label: 'Marta · SAP ERP Hero',
    style: 'office',
    roleSlug: 'sap-erp-hero',
    roleGroup: 'subagent',
    category: 'cyberpunk-netrunner',
    tags: ['easter-egg', 'marta', 'sap-erp'],
    roleKeywords: [],
    src: '/api/avatars/file/hidden/heroes/avatar_marta_sap_erp_hero.jpg',
  },
  {
    id: 'ee_marta_rat',
    label: 'Marta · Pogromczyni Szczurów',
    style: 'office',
    roleSlug: 'marta-rat',
    roleGroup: 'subagent',
    category: 'cyberpunk-recon',
    tags: ['easter-egg', 'marta', 'rat'],
    roleKeywords: [],
    src: '/api/avatars/file/hidden/heroes/avatar_marta_rat.jpg',
  },
  {
    id: 'ee_marta_moto',
    label: 'Marta · Moto Rebel',
    style: 'cyberpunk',
    roleSlug: 'marta-moto',
    roleGroup: 'subagent',
    category: 'cyberpunk-recon',
    tags: ['easter-egg', 'marta', 'moto'],
    roleKeywords: [],
    src: '/api/avatars/file/hidden/heroes/avatar_marta_moto.jpg',
  },
  {
    id: 'ee_rebel_sexy_goldblond',
    label: 'Rebel · Goldblond Special Ops',
    style: 'cyberpunk',
    roleSlug: 'rebel-goldblond',
    roleGroup: 'subagent',
    category: 'cyberpunk-netrunner',
    tags: ['easter-egg', 'marta', 'rebel'],
    roleKeywords: [],
    src: '/api/avatars/file/hidden/heroes/avatar_rebel_sexy_goldblond.png',
  },
];

export interface ServerAvatarItem {
  id: string;
  label: string;
  category: string;
  categoryLabel: string;
  scope: 'public' | 'hidden';
  preserveColors: boolean;
  src: string;
}

export interface ServerAvatarCategory {
  id: string;
  label: string;
  description: string;
  scope: 'public' | 'hidden';
  count: number;
}

export interface ServerAvatarsApiResponse {
  ok: true;
  categories: ServerAvatarCategory[];
  avatars: ServerAvatarItem[];
}

const CLASSIC_MONOCHROME_IDS = new Set(AVATAR_LIBRARY.map((item) => item.id));
const serverAvatarCache = new Map<string, AvatarDefinition>();

function humanizeDynamicName(raw: string): string {
  return raw
    .replace(/^avatar_/i, '')
    .replace(/\.[^.]+$/, '')
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function reconstructDynamicServerAvatar(id: string): AvatarDefinition | null {
  const match = id.match(/^(fs|ee):([^:]+):([^:]+)$/);
  if (!match) return null;
  const [, prefix, category, filename] = match;
  if (!category || !filename || category.includes('..') || filename.includes('..')) {
    return null;
  }
  const scope = prefix === 'ee' ? 'hidden' : 'public';
  return {
    id,
    label: humanizeDynamicName(filename) || filename,
    style: category.toLowerCase() === 'office' ? 'office' : 'cyberpunk',
    roleSlug: filename,
    roleGroup: 'agent',
    category: 'cyberpunk-command',
    tags: [scope, category],
    roleKeywords: [],
    src: `/api/avatars/file/${scope}/${encodeURIComponent(category)}/${encodeURIComponent(
      filename
    )}`,
  };
}

export function registerServerAvatars(items: ServerAvatarItem[]): void {
  for (const item of items) {
    serverAvatarCache.set(item.id, {
      id: item.id,
      label: item.label,
      style: item.category.toLowerCase() === 'office' ? 'office' : 'cyberpunk',
      roleSlug: item.id,
      roleGroup: 'agent',
      category: 'cyberpunk-command',
      tags: [item.scope, item.category],
      roleKeywords: [],
      src: item.src,
    });
  }
}

export async function fetchServerAvatars(
  includeHidden: boolean
): Promise<ServerAvatarsApiResponse> {
  const url = new URL('/api/avatars', window.location.origin);
  if (includeHidden) {
    url.searchParams.set('includeHidden', '1');
  }
  const res = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Nie udało się wczytać galerii avatarów (HTTP ${res.status}).`);
  }
  const body = (await res.json()) as Partial<ServerAvatarsApiResponse> | null;
  if (!body || !Array.isArray(body.categories) || !Array.isArray(body.avatars)) {
    throw new Error('Nieprawidłowa odpowiedź serwera podczas odczytu avatarów.');
  }
  registerServerAvatars(body.avatars);
  return {
    ok: true,
    categories: body.categories,
    avatars: body.avatars,
  };
}

export function isHiddenEasterEggAvatarId(id: string | undefined): boolean {
  if (!id) return false;
  if (id.startsWith('ee:')) return true;
  return HIDDEN_EASTER_EGG_AVATARS.some((item) => item.id === id);
}

export function shouldApplyMonochromeFilter(id: string | undefined): boolean {
  if (isUnknownAvatarId(id)) return true;
  if (!id) return true;
  return CLASSIC_MONOCHROME_IDS.has(id);
}

export function getAvatarById(
  id: string | undefined,
  fallbackRole: AgentZone = 'agent'
): AvatarDefinition {
  if (isUnknownAvatarId(id)) {
    return UNKNOWN_AVATAR_DEF;
  }
  if (id) {
    const cached = serverAvatarCache.get(id);
    if (cached) return cached;
  }
  const easterEggFound = HIDDEN_EASTER_EGG_AVATARS.find((item) => item.id === id);
  if (easterEggFound) return easterEggFound;
  const found = AVATAR_LIBRARY.find((item) => item.id === id);
  if (found) return found;
  if (id) {
    const dynamic = reconstructDynamicServerAvatar(id);
    if (dynamic) return dynamic;
  }
  const pool = getAvatarsForRole(fallbackRole, 'all');
  return pool[0] ?? AVATAR_LIBRARY[0];
}
