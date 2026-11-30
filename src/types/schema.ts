import type { Edge, Node } from '@xyflow/react';

export type AgentZone = 'agent' | 'subagent';

export type AgentMode = 'primary' | 'subagent' | 'all';

export type PermissionEffect = 'allow' | 'ask' | 'deny';

export interface PermissionRule {
  id: string;
  action: string;
  resource: string;
  effect: PermissionEffect;
}

export type CustomFieldType = 'string' | 'number' | 'boolean';

export interface CustomField {
  id: string;
  key: string;
  type: CustomFieldType;
  value: string | number | boolean;
}

export type WorkspaceMode = 'agents' | 'skills' | 'config';

export type TeamZoneColorId =
  | 'phosphor'
  | 'emerald'
  | 'cyan'
  | 'amber'
  | 'rose'
  | 'slate';

export type TeamZonePatternId = 'dots' | 'stripes' | 'grid';

export interface OpenCodeAgentData extends Record<string, unknown> {
  agentKey: string;
  teamId?: string;
  avatarId?: string;
  mode: AgentMode;
  description: string;
  model: string;
  temperature: number | null;
  top_p: number | null;
  steps: number | null;
  color: string;
  hidden: boolean;
  disable: boolean;
  prompt: string;
  skills?: string[];
  permissions: PermissionRule[];
  customFields: CustomField[];
}

export type OpenCodeFlowNode = Node<OpenCodeAgentData, 'opencodeAgent'>;

export interface OpenCodeTeamZoneData extends Record<string, unknown> {
  teamSlug: string;
  description: string;
  colorId: TeamZoneColorId;
  patternId?: TeamZonePatternId;
  width: number;
  height: number;
}

export type OpenCodeTeamZoneFlowNode = Node<OpenCodeTeamZoneData, 'opencodeTeamZone'>;

export interface OpenCodeSkillData extends Record<string, unknown> {
  skillKey: string;
  description: string;
  triggers: string[];
  color: string;
  content: string;
}

export type OpenCodeSkillFlowNode = Node<OpenCodeSkillData, 'opencodeSkill'>;

export type OpenCodeShareMode = '' | 'manual' | 'auto' | 'disabled';

export type OpenCodeAutoupdateMode = 'inherit' | 'true' | 'false' | 'notify';

export type OpenCodeFormatterMode = 'inherit' | 'disabled' | 'custom';

export interface OpenCodePolicyEntry {
  id: string;
  effect: 'allow' | 'deny';
  action: string;
  resource: string;
}

export interface OpenCodeReferenceEntry {
  id: string;
  alias: string;
  sourceType: 'path' | 'repository';
  target: string;
  branch: string;
  description: string;
}

export interface OpenCodeFormatterEntry {
  id: string;
  key: string;
  command: string;
  extensions: string[];
  disabled: boolean;
}

export interface OpenCodeMcpEntry {
  id: string;
  key: string;
  type: 'local' | 'remote';
  command: string;
  url: string;
  enabled: boolean;
  timeout: number | null;
}

export interface OpenCodeProviderEntry {
  id: string;
  providerKey: string;
  name: string;
  npm?: string;
  baseURL: string;
  envVar: string;
  models: string[];
}

export interface OpenCodeConfigCardData extends Record<string, unknown> {
  label: string;
  enabled: boolean;
  color: string;
  schemaUrl: string;
  model: string;
  smallModel: string;
  defaultAgent: string;
  theme: string;
  share: OpenCodeShareMode;
  autoupdate: OpenCodeAutoupdateMode;
  instructions: string[];
  plugins: string[];
  permissions: PermissionRule[];
  mcpServers: OpenCodeMcpEntry[];
  providers: OpenCodeProviderEntry[];
  policies: OpenCodePolicyEntry[];
  references: OpenCodeReferenceEntry[];
  compactionAuto: boolean | null;
  compactionKeepTokens: number | null;
  compactionBuffer: number | null;
  formatterMode: OpenCodeFormatterMode;
  formatters: OpenCodeFormatterEntry[];
  websearchProvider: string;
  websearchProviders?: string[];
  snapshotEnabled: boolean | null;
  watcherIgnore: string[];
  extraExperimental?: Record<string, unknown>;
  extraTopLevel?: Record<string, unknown>;
}

export type OpenCodeConfigFlowNode = Node<OpenCodeConfigCardData, 'opencodeConfig'>;

export interface DelegationEdgeData extends Record<string, unknown> {
  effect: PermissionEffect;
}

export type DelegationFlowEdge = Edge<DelegationEdgeData, 'delegation'>;

export interface GeneratedMarkdownFile {
  nodeId: string;
  agentKey: string;
  fullRef: string;
  relativePath: string;
  archivePath: string;
  mode: AgentMode;
  color: string;
  content: string;
}

export interface GeneratedSkillFile {
  nodeId: string;
  skillKey: string;
  relativePath: string;
  archivePath: string;
  color: string;
  description: string;
  triggers: string[];
  content: string;
}

export interface WorkspaceFileNode {
  id: string;
  name: string;
  path: string;
  kind: 'directory' | 'file';
  ext: 'json' | 'md' | 'other';
  children?: WorkspaceFileNode[];
  file?: File;
  fileHandle?: FileSystemFileHandle;
}
