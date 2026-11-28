import express, { type Request, type Response } from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

interface GithubTreeItem {
  path: string;
  type: 'blob' | 'tree';
  size?: number;
}

interface GithubTreeResponse {
  tree?: GithubTreeItem[];
  truncated?: boolean;
}

interface RemoteMarkdownInput {
  relativePath: string;
  content: string;
}

interface RemotePresetPayload {
  id: string;
  name: string;
  summary: string;
  source: 'github';
  sourceLabel: string;
  teamName: string;
  tags: string[];
  agentFiles: RemoteMarkdownInput[];
  skillFiles: RemoteMarkdownInput[];
  opencodeJsonRaw: string | null;
  forgeConfigRaw: string | null;
}

interface CacheEntry {
  expiresAt: number;
  payload: {
    ok: true;
    repo: string;
    ref: string;
    presets: RemotePresetPayload[];
  };
}

const PORT = Number(process.env.PORT) || 3000;
const REPO_PATTERN = /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/;
const REF_PATTERN = /^[a-zA-Z0-9_.\-/]{1,80}$/;
const SUBDIR_PATTERN = /^[a-zA-Z0-9_.\-/]{0,120}$/;
const MAX_FETCH_FILES = 40;
const MAX_FILE_BYTES = 256 * 1024;
const CACHE_TTL_MS = 5 * 60 * 1000;

const githubPresetCache = new Map<string, CacheEntry>();

function isSafeSegment(value: string): boolean {
  return !value.includes('..') && !value.includes('\\') && !value.includes('\0');
}

function encodeRepoPath(repoPath: string): string {
  return repoPath
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

async function fetchGithubRawText(
  owner: string,
  repoName: string,
  ref: string,
  filePath: string
): Promise<string | null> {
  const safeOwner = encodeURIComponent(owner);
  const safeRepo = encodeURIComponent(repoName);
  const safeRef = encodeURIComponent(ref);
  const safeFile = encodeRepoPath(filePath);
  const url = `https://raw.githubusercontent.com/${safeOwner}/${safeRepo}/${safeRef}/${safeFile}`;

  const res = await fetch(url, {
    headers: {
      'User-Agent': 'opencode-forge-presets-loader',
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return null;

  const text = await res.text();
  if (Buffer.byteLength(text, 'utf8') > MAX_FILE_BYTES) {
    return null;
  }
  return text;
}

function isRelevantEnvFile(relPath: string): boolean {
  const lower = relPath.toLowerCase();
  return (
    lower === 'preset.json' ||
    lower === 'opencode.json' ||
    lower === 'opencode.jsonc' ||
    lower === 'opencode-forge/forge-config.json' ||
    (lower.startsWith('agents/') && lower.endsWith('.md')) ||
    (lower.startsWith('skills/') && lower.endsWith('.md'))
  );
}

interface PresetBucket {
  id: string;
  basePrefix: string;
  paths: Array<{ fullPath: string; relPath: string }>;
}

function groupTreeIntoPresets(
  items: GithubTreeItem[],
  subdir: string
): PresetBucket[] {
  const cleanSubdir = subdir.replace(/^\/+|\/+$/g, '');
  const blobs = items.filter((item) => {
    if (item.type !== 'blob') return false;
    if (typeof item.size === 'number' && item.size > MAX_FILE_BYTES) return false;
    if (!cleanSubdir) return true;
    return item.path === cleanSubdir || item.path.startsWith(`${cleanSubdir}/`);
  });

  // Wykrycie katalogów zawierających `.opencode/` lub `preset.json` albo pojedynczego root `.opencode/`
  const candidateRoots = new Set<string>();
  for (const blob of blobs) {
    const p = blob.path;
    const opencodeIdx = p.indexOf('/.opencode/');
    if (opencodeIdx >= 0) {
      candidateRoots.add(p.slice(0, opencodeIdx + '/.opencode'.length));
      continue;
    }
    if (p.startsWith('.opencode/')) {
      candidateRoots.add('.opencode');
      continue;
    }
    if (p.endsWith('/preset.json')) {
      candidateRoots.add(p.slice(0, p.length - '/preset.json'.length));
      continue;
    }
    if (p === 'preset.json') {
      candidateRoots.add('');
    }
  }

  if (candidateRoots.size === 0) {
    // Fallback: traktuj wybrany subdir (lub root repo) jako pojedynczy szablon
    candidateRoots.add(cleanSubdir);
  }

  const buckets: PresetBucket[] = [];
  for (const rootPrefix of Array.from(candidateRoots).sort()) {
    const matchedPaths: Array<{ fullPath: string; relPath: string }> = [];
    for (const blob of blobs) {
      let rel = '';
      if (!rootPrefix) {
        rel = blob.path;
      } else if (blob.path.startsWith(`${rootPrefix}/`)) {
        rel = blob.path.slice(rootPrefix.length + 1);
      } else {
        continue;
      }
      if (isRelevantEnvFile(rel)) {
        matchedPaths.push({ fullPath: blob.path, relPath: rel });
      }
    }

    if (matchedPaths.length > 0) {
      const cleanId =
        rootPrefix === '' || rootPrefix === '.opencode'
          ? 'github-root'
          : rootPrefix.split('/').filter((s) => s !== '.opencode').pop() || 'github-preset';
      buckets.push({
        id: cleanId,
        basePrefix: rootPrefix,
        paths: matchedPaths,
      });
    }
  }

  return buckets;
}

async function createServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.disable('x-powered-by');

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/github-presets', async (req: Request, res: Response) => {
    const repoRaw = typeof req.query.repo === 'string' ? req.query.repo.trim() : '';
    const refRaw = typeof req.query.ref === 'string' ? req.query.ref.trim() : 'main';
    const subdirRaw =
      typeof req.query.subdir === 'string' ? req.query.subdir.trim().replace(/^\/+|\/+$/g, '') : '';

    if (!REPO_PATTERN.test(repoRaw) || !isSafeSegment(repoRaw)) {
      res.status(400).json({
        error: 'Podaj poprawny identyfikator repozytorium GitHub w formacie owner/repo.',
      });
      return;
    }

    const cleanRef = refRaw || 'main';
    if (!REF_PATTERN.test(cleanRef) || !isSafeSegment(cleanRef)) {
      res.status(400).json({
        error: 'Nieprawidłowa nazwa gałęzi lub taga GitHub.',
      });
      return;
    }

    if (!SUBDIR_PATTERN.test(subdirRaw) || !isSafeSegment(subdirRaw)) {
      res.status(400).json({
        error: 'Nieprawidłowa ścieżka podkatalogu w repozytorium.',
      });
      return;
    }

    const cacheKey = `${repoRaw}|${cleanRef}|${subdirRaw}`;
    const cached = githubPresetCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(cached.payload);
      return;
    }

    const [owner, repoName] = repoRaw.split('/');
    const treeUrl = `https://api.github.com/repos/${encodeURIComponent(
      owner
    )}/${encodeURIComponent(repoName)}/git/trees/${encodeURIComponent(cleanRef)}?recursive=1`;

    try {
      const treeRes = await fetch(treeUrl, {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'opencode-forge-presets-loader',
        },
        signal: AbortSignal.timeout(8000),
      });

      if (!treeRes.ok) {
        const msg =
          treeRes.status === 404
            ? `Nie znaleziono repozytorium ${repoRaw} lub gałęzi "${cleanRef}".`
            : treeRes.status === 403
              ? 'Przekroczono limit zapytań GitHub API. Spróbuj ponownie za chwilę lub użyj szablonów lokalnych.'
              : `GitHub API zwrócił błąd (HTTP ${treeRes.status}).`;
        res.status(treeRes.status === 404 ? 404 : 502).json({ error: msg });
        return;
      }

      const treeData = (await treeRes.json()) as GithubTreeResponse;
      const items = Array.isArray(treeData.tree) ? treeData.tree : [];
      const buckets = groupTreeIntoPresets(items, subdirRaw);

      if (buckets.length === 0) {
        res.status(404).json({
          error:
            'W podanym repozytorium / podkatalogu nie znaleziono środowiska .opencode (agents/*.md ani opencode.json).',
        });
        return;
      }

      let fetchedFilesCount = 0;
      const presets: RemotePresetPayload[] = [];

      for (const bucket of buckets) {
        let metaRaw: string | null = null;
        let opencodeJsonRaw: string | null = null;
        let forgeConfigRaw: string | null = null;
        const agentFiles: RemoteMarkdownInput[] = [];
        const skillFiles: RemoteMarkdownInput[] = [];

        for (const fileRef of bucket.paths) {
          if (fetchedFilesCount >= MAX_FETCH_FILES) break;
          fetchedFilesCount += 1;
          const content = await fetchGithubRawText(
            owner,
            repoName,
            cleanRef,
            fileRef.fullPath
          );
          if (content === null) continue;

          const lowerRel = fileRef.relPath.toLowerCase();
          if (lowerRel === 'preset.json') {
            metaRaw = content;
          } else if (lowerRel === 'opencode.json' || lowerRel === 'opencode.jsonc') {
            opencodeJsonRaw = content;
          } else if (lowerRel === 'opencode-forge/forge-config.json') {
            forgeConfigRaw = content;
          } else if (lowerRel.startsWith('agents/') && lowerRel.endsWith('.md')) {
            agentFiles.push({
              relativePath: `.opencode/${fileRef.relPath}`,
              content,
            });
          } else if (lowerRel.startsWith('skills/') && lowerRel.endsWith('.md')) {
            skillFiles.push({
              relativePath: fileRef.relPath,
              content,
            });
          }
        }

        if (agentFiles.length === 0 && !opencodeJsonRaw && skillFiles.length === 0) {
          continue;
        }

        let parsedMeta: {
          id?: string;
          name?: string;
          summary?: string;
          teamName?: string;
          tags?: unknown;
        } = {};
        if (metaRaw) {
          try {
            parsedMeta = JSON.parse(metaRaw);
          } catch {
            parsedMeta = {};
          }
        }

        presets.push({
          id: parsedMeta.id || bucket.id,
          name: parsedMeta.name || bucket.id,
          summary:
            parsedMeta.summary ||
            `Środowisko z ${repoRaw}${bucket.basePrefix ? `/${bucket.basePrefix}` : ''}.`,
          source: 'github',
          sourceLabel: `github:${repoRaw}@${cleanRef}${bucket.basePrefix ? `/${bucket.basePrefix}` : ''}`,
          teamName: typeof parsedMeta.teamName === 'string' ? parsedMeta.teamName : '',
          tags: Array.isArray(parsedMeta.tags)
            ? parsedMeta.tags.filter((t): t is string => typeof t === 'string')
            : ['github'],
          agentFiles,
          skillFiles,
          opencodeJsonRaw,
          forgeConfigRaw,
        });
      }

      if (presets.length === 0) {
        res.status(404).json({
          error: 'Nie udało się wczytać żadnych plików szablonu z tego repozytorium.',
        });
        return;
      }

      const payload = {
        ok: true as const,
        repo: repoRaw,
        ref: cleanRef,
        presets,
      };
      githubPresetCache.set(cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        payload,
      });
      res.json(payload);
    } catch {
      res.status(504).json({
        error: 'Przekroczono czas połączenia z GitHub lub brak dostępu do sieci.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: {
          server: httpServer,
        },
        hmr: process.env.DISABLE_HMR !== 'true' ? { server: httpServer } : false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`OPENCODE FORGE listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
