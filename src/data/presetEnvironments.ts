import type { MarkdownFileInput } from '../schema/opencodeAdapter';

export interface PresetMetadata {
  id: string;
  name: string;
  summary: string;
  teamName?: string;
  tags?: string[];
}

export interface EnvironmentPreset {
  id: string;
  name: string;
  summary: string;
  source: 'local' | 'github';
  sourceLabel: string;
  teamName: string;
  tags: string[];
  agentFiles: MarkdownFileInput[];
  skillFiles: MarkdownFileInput[];
  opencodeJsonRaw: string | null;
  forgeConfigRaw: string | null;
}

export interface GithubPresetsApiResponse {
  ok: true;
  repo: string;
  ref: string;
  presets: EnvironmentPreset[];
}

const rawPresetModules = import.meta.glob('/src/presets/**/*', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

interface RawPresetBucket {
  id: string;
  metaRaw: string | null;
  opencodeJsonRaw: string | null;
  forgeConfigRaw: string | null;
  agentFiles: MarkdownFileInput[];
  skillFiles: MarkdownFileInput[];
}

function buildLocalPresets(): EnvironmentPreset[] {
  const buckets = new Map<string, RawPresetBucket>();

  for (const [fullPath, content] of Object.entries(rawPresetModules)) {
    const normalized = fullPath.replace(/\\/g, '/');
    const prefix = '/src/presets/';
    if (!normalized.startsWith(prefix)) continue;

    const rest = normalized.slice(prefix.length);
    const slashIdx = rest.indexOf('/');
    if (slashIdx <= 0) continue;

    const presetId = rest.slice(0, slashIdx);
    const relPath = rest.slice(slashIdx + 1);

    let bucket = buckets.get(presetId);
    if (!bucket) {
      bucket = {
        id: presetId,
        metaRaw: null,
        opencodeJsonRaw: null,
        forgeConfigRaw: null,
        agentFiles: [],
        skillFiles: [],
      };
      buckets.set(presetId, bucket);
    }

    const lowerRel = relPath.toLowerCase();
    if (lowerRel === 'preset.json') {
      bucket.metaRaw = content;
    } else if (lowerRel === 'opencode.json' || lowerRel === 'opencode.jsonc') {
      bucket.opencodeJsonRaw = content;
    } else if (lowerRel === 'opencode-forge/forge-config.json') {
      bucket.forgeConfigRaw = content;
    } else if (lowerRel.startsWith('agents/') && lowerRel.endsWith('.md')) {
      bucket.agentFiles.push({
        relativePath: `.opencode/${relPath}`,
        content,
      });
    } else if (lowerRel.startsWith('skills/') && lowerRel.endsWith('.md')) {
      bucket.skillFiles.push({
        relativePath: relPath,
        content,
      });
    }
  }

  const list: EnvironmentPreset[] = [];
  for (const bucket of buckets.values()) {
    let parsedMeta: Partial<PresetMetadata> = {};
    if (bucket.metaRaw) {
      try {
        parsedMeta = JSON.parse(bucket.metaRaw) as Partial<PresetMetadata>;
      } catch {
        parsedMeta = {};
      }
    }

    list.push({
      id: parsedMeta.id || bucket.id,
      name: parsedMeta.name || bucket.id,
      summary:
        parsedMeta.summary ||
        `Predefiniowane środowisko .opencode (${bucket.agentFiles.length} agentów).`,
      source: 'local',
      sourceLabel: `src/presets/${bucket.id}`,
      teamName: typeof parsedMeta.teamName === 'string' ? parsedMeta.teamName : '',
      tags: Array.isArray(parsedMeta.tags)
        ? parsedMeta.tags.filter((t): t is string => typeof t === 'string')
        : [],
      agentFiles: bucket.agentFiles.sort((a, b) =>
        a.relativePath.localeCompare(b.relativePath)
      ),
      skillFiles: bucket.skillFiles.sort((a, b) =>
        a.relativePath.localeCompare(b.relativePath)
      ),
      opencodeJsonRaw: bucket.opencodeJsonRaw,
      forgeConfigRaw: bucket.forgeConfigRaw,
    });
  }

  return list.sort((a, b) => a.name.localeCompare(b.name, 'pl'));
}

export const LOCAL_ENVIRONMENT_PRESETS: EnvironmentPreset[] = buildLocalPresets();

export async function fetchGithubPresets(params: {
  repo: string;
  ref?: string;
  subdir?: string;
}): Promise<GithubPresetsApiResponse> {
  const url = new URL('/api/github-presets', window.location.origin);
  url.searchParams.set('repo', params.repo.trim());
  if (params.ref?.trim()) {
    url.searchParams.set('ref', params.ref.trim());
  }
  if (params.subdir?.trim()) {
    url.searchParams.set('subdir', params.subdir.trim());
  }

  const res = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  });
  const body = (await res.json().catch(() => null)) as
    | GithubPresetsApiResponse
    | { error?: string }
    | null;

  if (!res.ok) {
    const errMsg =
      body && 'error' in body && typeof body.error === 'string'
        ? body.error
        : `Nie udało się pobrać szablonów z GitHub (HTTP ${res.status}).`;
    throw new Error(errMsg);
  }

  if (!body || !('presets' in body) || !Array.isArray(body.presets)) {
    throw new Error('Nieprawidłowa odpowiedź serwera podczas pobierania z GitHub.');
  }

  return body;
}
