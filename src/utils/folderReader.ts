import {
  FORGE_CONFIG_DIR,
  FORGE_CONFIG_SCHEMA_STRING,
  FORGE_README_STRING,
} from '../schema/forgeConfig';
import {
  OPENCODE_EMPTY_DIRS,
  OPENCODE_PACKAGE_JSON_STRING,
} from '../schema/opencodeAdapter';
import type {
  GeneratedMarkdownFile,
  GeneratedSkillFile,
  WorkspaceFileNode,
} from '../types/schema';

export interface FolderScanResult {
  rootName: string;
  tree: WorkspaceFileNode[];
  jsonCount: number;
  mdCount: number;
  agentMdCount: number;
  totalFiles: number;
}

function classifyExt(name: string): WorkspaceFileNode['ext'] {
  const lower = name.toLowerCase();
  if (lower.endsWith('.json') || lower.endsWith('.jsonc')) return 'json';
  if (lower.endsWith('.md')) return 'md';
  return 'other';
}

function isPreviewableCodeFile(name: string): boolean {
  const lower = name.toLowerCase();
  return (
    lower.endsWith('.json') ||
    lower.endsWith('.jsonc') ||
    lower.endsWith('.md') ||
    lower.endsWith('.ts') ||
    lower.endsWith('.js')
  );
}

function isAgentMarkdownPath(relativePath: string, rootName: string): boolean {
  const norm = relativePath.replace(/\\/g, '/').toLowerCase();
  if (!norm.endsWith('.md')) return false;
  if (norm.includes('/agents/') || norm.startsWith('agents/')) return true;
  // Jeśli użytkownik wskazał bezpośrednio folder "agents" lub podfolder drużyny bez SKILL.md
  if (rootName.toLowerCase() === 'agents') return true;
  // Jeśli w ścieżce nie ma wyraźnych katalogów nie-agentowych (skills, commands, modes)
  if (
    !norm.includes('skills/') &&
    !norm.includes('commands/') &&
    !norm.includes('tools/') &&
    !norm.includes('plugins/') &&
    !norm.includes('modes/') &&
    !norm.includes('opencode-forge/') &&
    !norm.endsWith('readme.md') &&
    !norm.endsWith('skill.md')
  ) {
    return true;
  }
  return false;
}

function sortTreeNodes(nodes: WorkspaceFileNode[]): WorkspaceFileNode[] {
  return [...nodes]
    .sort((a, b) => {
      if (a.kind !== b.kind) {
        return a.kind === 'directory' ? -1 : 1;
      }
      return a.name.localeCompare(b.name, 'pl');
    })
    .map((node) =>
      node.children ? { ...node, children: sortTreeNodes(node.children) } : node
    );
}

const IGNORED_DIRS = new Set(['node_modules', '.git', 'dist', '.next', '.cache']);

async function walkDirectoryHandle(
  dirHandle: FileSystemDirectoryHandle,
  basePath: string,
  rootName: string,
  counters: { jsonCount: number; mdCount: number; agentMdCount: number; totalFiles: number }
): Promise<WorkspaceFileNode[]> {
  const entries: WorkspaceFileNode[] = [];

  for await (const [name, handle] of (
    dirHandle as unknown as AsyncIterable<[string, FileSystemHandle]>
  )) {
    if (handle.kind === 'directory' && IGNORED_DIRS.has(name)) {
      continue;
    }

    const relativePath = basePath ? `${basePath}/${name}` : name;

    if (handle.kind === 'directory') {
      const children = await walkDirectoryHandle(
        handle as FileSystemDirectoryHandle,
        relativePath,
        rootName,
        counters
      );
      entries.push({
        id: `dir_${relativePath}`,
        name,
        path: relativePath,
        kind: 'directory',
        ext: 'other',
        children,
      });
    } else {
      const ext = classifyExt(name);
      counters.totalFiles += 1;
      if (ext === 'json') counters.jsonCount += 1;
      if (ext === 'md') {
        counters.mdCount += 1;
        if (isAgentMarkdownPath(relativePath, rootName)) {
          counters.agentMdCount += 1;
        }
      }

      entries.push({
        id: `file_${relativePath}`,
        name,
        path: relativePath,
        kind: 'file',
        ext: isPreviewableCodeFile(name) ? ext : 'other',
        fileHandle: handle as FileSystemFileHandle,
      });
    }
  }

  return entries;
}

export function supportsDirectoryPicker(): boolean {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window;
}

export async function pickFolderViaSystemDialog(): Promise<FolderScanResult> {
  const picker = (
    window as unknown as {
      showDirectoryPicker: (options?: {
        mode?: 'read' | 'readwrite';
      }) => Promise<FileSystemDirectoryHandle>;
    }
  ).showDirectoryPicker;

  const rootHandle = await picker({ mode: 'read' });
  const counters = { jsonCount: 0, mdCount: 0, agentMdCount: 0, totalFiles: 0 };
  const rawTree = await walkDirectoryHandle(rootHandle, '', rootHandle.name, counters);

  return {
    rootName: rootHandle.name,
    tree: sortTreeNodes(rawTree),
    jsonCount: counters.jsonCount,
    mdCount: counters.mdCount,
    agentMdCount: counters.agentMdCount,
    totalFiles: counters.totalFiles,
  };
}

export function buildTreeFromFileList(fileList: FileList): FolderScanResult {
  const rootMap = new Map<string, WorkspaceFileNode>();
  const topNodes: WorkspaceFileNode[] = [];
  let rootName = 'Wybrany folder';
  let jsonCount = 0;
  let mdCount = 0;
  let agentMdCount = 0;
  let totalFiles = 0;

  const files = Array.from(fileList);
  if (files.length > 0 && files[0].webkitRelativePath) {
    rootName = files[0].webkitRelativePath.split('/')[0] || rootName;
  }

  for (const file of files) {
    const rel = file.webkitRelativePath || file.name;
    const parts = rel.split('/').filter(Boolean);
    const trimmedParts = parts.length > 1 ? parts.slice(1) : parts;

    if (trimmedParts.some((segment) => IGNORED_DIRS.has(segment))) {
      continue;
    }

    let currentList = topNodes;
    let currentPath = '';

    for (let i = 0; i < trimmedParts.length; i += 1) {
      const segment = trimmedParts[i];
      const isLast = i === trimmedParts.length - 1;
      currentPath = currentPath ? `${currentPath}/${segment}` : segment;

      if (isLast) {
        const ext = classifyExt(segment);
        totalFiles += 1;
        if (ext === 'json') jsonCount += 1;
        if (ext === 'md') {
          mdCount += 1;
          if (isAgentMarkdownPath(currentPath, rootName)) {
            agentMdCount += 1;
          }
        }

        currentList.push({
          id: `file_${currentPath}`,
          name: segment,
          path: currentPath,
          kind: 'file',
          ext: isPreviewableCodeFile(segment) ? ext : 'other',
          file,
        });
      } else {
        let dirNode = rootMap.get(currentPath);
        if (!dirNode) {
          dirNode = {
            id: `dir_${currentPath}`,
            name: segment,
            path: currentPath,
            kind: 'directory',
            ext: 'other',
            children: [],
          };
          rootMap.set(currentPath, dirNode);
          currentList.push(dirNode);
        }
        currentList = dirNode.children!;
      }
    }
  }

  return {
    rootName,
    tree: sortTreeNodes(topNodes),
    jsonCount,
    mdCount,
    agentMdCount,
    totalFiles,
  };
}

export async function readWorkspaceFileText(node: WorkspaceFileNode): Promise<string> {
  if (node.file) {
    return node.file.text();
  }
  if (node.fileHandle) {
    const file = await node.fileHandle.getFile();
    return file.text();
  }
  throw new Error('Brak uchwytu do odczytu pliku.');
}

export function collectAgentMarkdownFiles(
  nodes: WorkspaceFileNode[],
  rootName: string
): WorkspaceFileNode[] {
  const collected: WorkspaceFileNode[] = [];
  for (const node of nodes) {
    if (node.kind === 'file' && node.ext === 'md') {
      if (isAgentMarkdownPath(node.path, rootName)) {
        collected.push(node);
      }
    } else if (node.kind === 'directory' && node.children) {
      collected.push(...collectAgentMarkdownFiles(node.children, rootName));
    }
  }
  return collected;
}

export function findOpenCodeConfigJsonNode(
  nodes: WorkspaceFileNode[]
): WorkspaceFileNode | null {
  for (const node of nodes) {
    if (
      node.kind === 'file' &&
      (node.name.toLowerCase() === 'opencode.json' ||
        node.name.toLowerCase() === 'opencode.jsonc')
    ) {
      return node;
    }
  }
  for (const node of nodes) {
    if (node.kind === 'directory' && node.children) {
      const found = findOpenCodeConfigJsonNode(node.children);
      if (found) return found;
    }
  }
  return null;
}

export function findForgeConfigJsonNode(
  nodes: WorkspaceFileNode[]
): WorkspaceFileNode | null {
  let fallback: WorkspaceFileNode | null = null;
  const visit = (list: WorkspaceFileNode[]): WorkspaceFileNode | null => {
    for (const node of list) {
      if (node.kind === 'file' && node.name.toLowerCase() === 'forge-config.json') {
        const normPath = node.path.replace(/\\/g, '/').toLowerCase();
        if (normPath.includes(`${FORGE_CONFIG_DIR}/`)) {
          return node;
        }
        if (!fallback) fallback = node;
      } else if (node.kind === 'directory' && node.children) {
        const nested = visit(node.children);
        if (nested) return nested;
      }
    }
    return null;
  };
  return visit(nodes) ?? fallback;
}

/**
 * Zapisuje kompletną strukturę środowiska `.opencode/` do wybranego folderu na dysku
 * (tworząc opencode.json, package.json, agents/[team]/<name>.md, skills/<name>/SKILL.md,
 * opencode-forge/* oraz puste katalogi).
 */
export async function writeTeamFilesToPickedDirectory(
  markdownFiles: GeneratedMarkdownFile[],
  openCodeJsonString: string,
  skillFiles: GeneratedSkillFile[] = [],
  forgeConfigString?: string,
  emptyTeamDirs: string[] = []
): Promise<string> {
  if (!supportsDirectoryPicker()) {
    throw new Error('Przeglądarka nie obsługuje bezpośredniego zapisu do folderu.');
  }
  const picker = (
    window as unknown as {
      showDirectoryPicker: (options?: {
        mode?: 'read' | 'readwrite';
      }) => Promise<FileSystemDirectoryHandle>;
    }
  ).showDirectoryPicker;

  const pickedDir = await picker({ mode: 'readwrite' });
  const envRoot =
    pickedDir.name === '.opencode'
      ? pickedDir
      : await pickedDir.getDirectoryHandle('.opencode', { create: true });

  const jsonHandle = await envRoot.getFileHandle('opencode.json', { create: true });
  const jsonWritable = await jsonHandle.createWritable();
  await jsonWritable.write(openCodeJsonString);
  await jsonWritable.close();

  const pkgHandle = await envRoot.getFileHandle('package.json', { create: true });
  const pkgWritable = await pkgHandle.createWritable();
  await pkgWritable.write(OPENCODE_PACKAGE_JSON_STRING);
  await pkgWritable.close();

  const agentsRoot = await envRoot.getDirectoryHandle('agents', { create: true });
  for (const teamSlug of emptyTeamDirs) {
    const parts = teamSlug.split('/').filter(Boolean);
    let targetDir = agentsRoot;
    for (const dirSegment of parts) {
      targetDir = await targetDir.getDirectoryHandle(dirSegment, { create: true });
    }
  }
  for (const mdFile of markdownFiles) {
    const parts = mdFile.relativePath.split('/').filter(Boolean);
    const fileName = parts.pop()!;
    let targetDir = agentsRoot;
    for (const dirSegment of parts) {
      targetDir = await targetDir.getDirectoryHandle(dirSegment, { create: true });
    }
    const fileHandle = await targetDir.getFileHandle(fileName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(mdFile.content);
    await writable.close();
  }

  const skillsRoot = await envRoot.getDirectoryHandle('skills', { create: true });
  for (const skillFile of skillFiles) {
    const parts = skillFile.relativePath.split('/').filter(Boolean);
    const fileName = parts.pop()!;
    let targetDir = skillsRoot;
    for (const dirSegment of parts) {
      targetDir = await targetDir.getDirectoryHandle(dirSegment, { create: true });
    }
    const fileHandle = await targetDir.getFileHandle(fileName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(skillFile.content);
    await writable.close();
  }

  const forgeRoot = await envRoot.getDirectoryHandle(FORGE_CONFIG_DIR, { create: true });
  if (forgeConfigString) {
    const cfgHandle = await forgeRoot.getFileHandle('forge-config.json', { create: true });
    const cfgWritable = await cfgHandle.createWritable();
    await cfgWritable.write(forgeConfigString);
    await cfgWritable.close();
  }
  const schemaHandle = await forgeRoot.getFileHandle('forge-config.schema.json', {
    create: true,
  });
  const schemaWritable = await schemaHandle.createWritable();
  await schemaWritable.write(FORGE_CONFIG_SCHEMA_STRING);
  await schemaWritable.close();

  const readmeHandle = await forgeRoot.getFileHandle('forge-readme.md', { create: true });
  const readmeWritable = await readmeHandle.createWritable();
  await readmeWritable.write(FORGE_README_STRING);
  await readmeWritable.close();

  for (const emptyDir of OPENCODE_EMPTY_DIRS) {
    if (emptyDir === 'skills') continue;
    await envRoot.getDirectoryHandle(emptyDir, { create: true });
  }

  return pickedDir.name === '.opencode' ? '.opencode' : `${pickedDir.name}/.opencode`;
}
