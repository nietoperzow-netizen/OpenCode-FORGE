import { useState } from 'react';
import type { NodeProps } from '@xyflow/react';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  FileJson,
  GripHorizontal,
  Info,
  Palette,
  Plus,
  Power,
  Trash2,
  X,
} from 'lucide-react';
import { useCanvasActions } from '../context/CanvasActionsContext';
import { CONFIG_HINTS, PERMISSION_HINTS } from '../data/opencodeHints';
import { MODEL_PRESETS, createId, sanitizeSlug } from '../schema/opencodeAdapter';
import {
  BUILT_IN_WEBSEARCH_PROVIDERS,
  DEFAULT_OPENCODE_SCHEMA_URL,
  GLOBAL_PERMISSION_ACTIONS,
  GLOBAL_SAFETY_PERMISSION_ACTIONS,
  GLOBAL_TOOL_PERMISSION_ACTIONS,
  normalizeCustomWebsearchProviders,
} from '../schema/opencodeConfigSchema';
import type {
  OpenCodeAutoupdateMode,
  OpenCodeConfigFlowNode,
  OpenCodeFormatterEntry,
  OpenCodeFormatterMode,
  OpenCodeMcpEntry,
  OpenCodePolicyEntry,
  OpenCodeProviderEntry,
  OpenCodeReferenceEntry,
  OpenCodeShareMode,
  PermissionEffect,
} from '../types/schema';
import { HintTooltip } from './HintTooltip';

const CONFIG_COLOR_SWATCHES: Array<{ hex: string; label: string }> = [
  { hex: '#FFB000', label: 'Bursztyn Konfigu' },
  { hex: '#00FF41', label: 'Zielony Fosfor' },
  { hex: '#00E5FF', label: 'Cyber Cyjan' },
  { hex: '#38BDF8', label: 'Błękit Sygnałowy' },
  { hex: '#8B5CF6', label: 'Fiolet Sieciowy' },
  { hex: '#FF2A85', label: 'Laser Magenta' },
  { hex: '#2CEAA3', label: 'Miętowy HUD' },
  { hex: '#E2E8F0', label: 'Jasna Stal' },
];

function parseValidHexColor(raw: string): string | null {
  const trimmed = raw.trim();
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed) ? trimmed : null;
}

const NEXT_EFFECT: Record<PermissionEffect | 'none', PermissionEffect | 'none'> = {
  none: 'allow',
  allow: 'ask',
  ask: 'deny',
  deny: 'none',
};

const EFFECT_STYLES: Record<PermissionEffect, { text: string; bg: string }> = {
  allow: { text: 'var(--status-allow)', bg: 'var(--status-allow-bg)' },
  ask: { text: 'var(--status-ask)', bg: 'var(--status-ask-bg)' },
  deny: { text: 'var(--status-deny)', bg: 'var(--status-deny-bg)' },
};

export function OpencodeConfigCardNode({
  id,
  data,
  selected,
}: NodeProps<OpenCodeConfigFlowNode>) {
  const {
    availableAgentRefs,
    updateConfigCardData,
    toggleConfigCardEnabled,
    duplicateConfigCard,
    deleteConfigCard,
  } = useCanvasActions();

  const [showColorPalette, setShowColorPalette] = useState(false);
  const [openMcp, setOpenMcp] = useState(true);
  const [openProviders, setOpenProviders] = useState(true);
  const [openPermissions, setOpenPermissions] = useState(true);
  const [openPolicies, setOpenPolicies] = useState(false);
  const [openReferences, setOpenReferences] = useState(false);
  const [openSession, setOpenSession] = useState(false);
  const [openContext, setOpenContext] = useState(false);
  const [openOverrides, setOpenOverrides] = useState(false);

  const [instructionDraft, setInstructionDraft] = useState('');
  const [pluginDraft, setPluginDraft] = useState('');
  const [watcherDraft, setWatcherDraft] = useState('');
  const [permActionDraft, setPermActionDraft] = useState('bash');
  const [permResourceDraft, setPermResourceDraft] = useState('');
  const [permEffectDraft, setPermEffectDraft] = useState<PermissionEffect>('ask');
  const [addingWebsearch, setAddingWebsearch] = useState(false);
  const [websearchDraft, setWebsearchDraft] = useState('');

  const customHex = parseValidHexColor(data.color);
  const accentColor = data.enabled
    ? customHex ?? 'var(--accent-config)'
    : 'var(--text-muted)';
  const baseBorderColor = selected ? accentColor : 'var(--border-subtle)';

  const addListValue = (
    field: 'instructions' | 'plugins' | 'watcherIgnore',
    value: string,
    clear: () => void
  ) => {
    const clean = value.trim();
    if (!clean) return;
    updateConfigCardData(id, (prev) => {
      if (prev[field].includes(clean)) return prev;
      return { ...prev, [field]: [...prev[field], clean] };
    });
    clear();
  };

  const removeListValue = (
    field: 'instructions' | 'plugins' | 'watcherIgnore',
    index: number
  ) => {
    updateConfigCardData(id, (prev) => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index),
    }));
  };

  const getGlobalPermEffect = (action: string): PermissionEffect | 'none' => {
    const found = data.permissions.find(
      (p) => p.action === action && (p.resource === '*' || p.resource === '')
    );
    return found ? found.effect : 'none';
  };

  const cycleGlobalPerm = (action: string) => {
    const curr = getGlobalPermEffect(action);
    const next = NEXT_EFFECT[curr];
    updateConfigCardData(id, (prev) => {
      const rest = prev.permissions.filter(
        (p) => !(p.action === action && (p.resource === '*' || p.resource === ''))
      );
      if (next === 'none') {
        return { ...prev, permissions: rest };
      }
      return {
        ...prev,
        permissions: [
          ...rest,
          { id: createId('perm'), action, resource: '*', effect: next },
        ],
      };
    });
  };

  const customResourcePermissions = data.permissions.filter(
    (p) =>
      !GLOBAL_PERMISSION_ACTIONS.includes(
        p.action as (typeof GLOBAL_PERMISSION_ACTIONS)[number]
      ) ||
      (p.resource !== '*' && p.resource !== '')
  );

  const handleAddCustomPermission = () => {
    const rawAct = permActionDraft.trim();
    const cleanAction = rawAct.toLowerCase() === 'shell' ? 'bash' : rawAct;
    const cleanResource = permResourceDraft.trim() || '*';
    if (!cleanAction) return;
    updateConfigCardData(id, (prev) => ({
      ...prev,
      permissions: [
        ...prev.permissions,
        {
          id: createId('perm'),
          action: cleanAction,
          resource: cleanResource,
          effect: permEffectDraft,
        },
      ],
    }));
    setPermResourceDraft('');
  };

  const handleAddMcp = () => {
    const nextIdx = data.mcpServers.length + 1;
    const newEntry: OpenCodeMcpEntry = {
      id: createId('mcp'),
      key: `mcp-${nextIdx}`,
      type: 'remote',
      command: '',
      url: 'https://mcp.example.com/mcp',
      enabled: true,
      timeout: 5000,
    };
    updateConfigCardData(id, (prev) => ({
      ...prev,
      mcpServers: [...prev.mcpServers, newEntry],
    }));
    setOpenMcp(true);
  };

  const updateMcpEntry = (
    mcpId: string,
    patch: Partial<OpenCodeMcpEntry>
  ) => {
    updateConfigCardData(id, (prev) => ({
      ...prev,
      mcpServers: prev.mcpServers.map((m) => (m.id === mcpId ? { ...m, ...patch } : m)),
    }));
  };

  const handleAddProvider = () => {
    const nextIdx = data.providers.length + 1;
    const newProvider: OpenCodeProviderEntry = {
      id: createId('prv'),
      providerKey: `custom-${nextIdx}`,
      name: `Custom Provider ${nextIdx}`,
      npm: '',
      baseURL: 'https://api.openai.com/v1',
      envVar: 'OPENAI_API_KEY',
      models: [],
    };
    updateConfigCardData(id, (prev) => ({
      ...prev,
      providers: [...prev.providers, newProvider],
    }));
    setOpenProviders(true);
  };

  const updateProviderEntry = (
    prvId: string,
    patch: Partial<OpenCodeProviderEntry>
  ) => {
    updateConfigCardData(id, (prev) => ({
      ...prev,
      providers: prev.providers.map((p) => (p.id === prvId ? { ...p, ...patch } : p)),
    }));
  };

  const policies = data.policies ?? [];
  const references = data.references ?? [];
  const formatters = data.formatters ?? [];
  const formatterMode = data.formatterMode ?? 'inherit';
  const websearchProvider = data.websearchProvider ?? '';
  const customWebsearchProviders = normalizeCustomWebsearchProviders(
    data.websearchProviders,
    websearchProvider
  );
  const snapshotEnabled = data.snapshotEnabled ?? null;

  const handleAddCustomWebsearch = () => {
    const clean = websearchDraft.trim();
    if (!clean) return;
    const isBuiltIn = BUILT_IN_WEBSEARCH_PROVIDERS.some((p) => p.id === clean);
    updateConfigCardData(id, (prev) => {
      const nextCustom =
        isBuiltIn || clean === 'false'
          ? normalizeCustomWebsearchProviders(
              prev.websearchProviders,
              prev.websearchProvider
            )
          : normalizeCustomWebsearchProviders(
              [...(prev.websearchProviders ?? []), clean],
              clean
            );
      return {
        ...prev,
        websearchProvider: clean,
        websearchProviders: nextCustom,
      };
    });
    setWebsearchDraft('');
    setAddingWebsearch(false);
  };

  const handleRemoveCustomWebsearch = (target: string) => {
    updateConfigCardData(id, (prev) => ({
      ...prev,
      websearchProviders: (prev.websearchProviders ?? []).filter(
        (p) => p !== target
      ),
      websearchProvider:
        prev.websearchProvider === target ? '' : prev.websearchProvider,
    }));
  };

  const handleAddPolicy = (
    seed?: Partial<Pick<OpenCodePolicyEntry, 'effect' | 'action' | 'resource'>>
  ) => {
    updateConfigCardData(id, (prev) => ({
      ...prev,
      policies: [
        ...(prev.policies ?? []),
        {
          id: createId('pol'),
          effect: seed?.effect ?? 'deny',
          action: seed?.action ?? 'provider.use',
          resource: seed?.resource ?? 'openai',
        },
      ],
    }));
    setOpenPolicies(true);
  };

  const applyExclusiveProviderPolicyPreset = (allowedProvider: string) => {
    updateConfigCardData(id, (prev) => {
      const rest = (prev.policies ?? []).filter(
        (p) => p.action !== 'provider.use'
      );
      return {
        ...prev,
        policies: [
          ...rest,
          { id: createId('pol'), effect: 'deny', action: 'provider.use', resource: '*' },
          {
            id: createId('pol'),
            effect: 'allow',
            action: 'provider.use',
            resource: allowedProvider,
          },
        ],
      };
    });
    setOpenPolicies(true);
  };

  const applyDenyProviderPolicyPreset = (blockedProvider: string) => {
    updateConfigCardData(id, (prev) => {
      const current = prev.policies ?? [];
      const exists = current.some(
        (p) =>
          p.effect === 'deny' &&
          p.action === 'provider.use' &&
          p.resource === blockedProvider
      );
      if (exists) return prev;
      return {
        ...prev,
        policies: [
          ...current,
          {
            id: createId('pol'),
            effect: 'deny',
            action: 'provider.use',
            resource: blockedProvider,
          },
        ],
      };
    });
    setOpenPolicies(true);
  };

  const updatePolicyEntry = (
    polId: string,
    patch: Partial<OpenCodePolicyEntry>
  ) => {
    updateConfigCardData(id, (prev) => ({
      ...prev,
      policies: (prev.policies ?? []).map((p) =>
        p.id === polId ? { ...p, ...patch } : p
      ),
    }));
  };

  const handleAddReference = () => {
    const nextIdx = references.length + 1;
    updateConfigCardData(id, (prev) => ({
      ...prev,
      references: [
        ...(prev.references ?? []),
        {
          id: createId('ref'),
          alias: `spec-${nextIdx}`,
          sourceType: 'path',
          target: '../docs',
          branch: '',
          description: '',
        },
      ],
    }));
    setOpenReferences(true);
  };

  const updateReferenceEntry = (
    refId: string,
    patch: Partial<OpenCodeReferenceEntry>
  ) => {
    updateConfigCardData(id, (prev) => ({
      ...prev,
      references: (prev.references ?? []).map((r) =>
        r.id === refId ? { ...r, ...patch } : r
      ),
    }));
  };

  const handleAddFormatter = () => {
    const nextIdx = formatters.length + 1;
    updateConfigCardData(id, (prev) => ({
      ...prev,
      formatterMode: 'custom',
      formatters: [
        ...(prev.formatters ?? []),
        {
          id: createId('fmt'),
          key: nextIdx === 1 ? 'prettier' : `formatter-${nextIdx}`,
          command: 'npx prettier --write $FILE',
          extensions: ['.ts', '.tsx', '.js', '.json'],
          disabled: false,
        },
      ],
    }));
    setOpenSession(true);
  };

  const updateFormatterEntry = (
    fmtId: string,
    patch: Partial<OpenCodeFormatterEntry>
  ) => {
    updateConfigCardData(id, (prev) => ({
      ...prev,
      formatters: (prev.formatters ?? []).map((f) =>
        f.id === fmtId ? { ...f, ...patch } : f
      ),
    }));
  };

  const sessionCount =
    (data.compactionAuto !== null ? 1 : 0) +
    (data.compactionKeepTokens !== null ? 1 : 0) +
    (data.compactionBuffer !== null ? 1 : 0) +
    (formatterMode === 'disabled'
      ? 1
      : formatterMode === 'custom'
        ? formatters.length
        : 0) +
    (websearchProvider.trim() ? 1 : 0) +
    (snapshotEnabled !== null ? 1 : 0);

  const contextCount =
    data.instructions.length +
    data.plugins.length +
    data.watcherIgnore.length;

  const overridesCount = [
    data.model.trim(),
    data.smallModel.trim(),
    data.defaultAgent.trim(),
    data.share,
    data.autoupdate !== 'inherit' ? data.autoupdate : '',
    data.schemaUrl.trim() && data.schemaUrl.trim() !== DEFAULT_OPENCODE_SCHEMA_URL
      ? data.schemaUrl.trim()
      : '',
  ].filter(Boolean).length;

  return (
    <article
      className={`relative w-[444px] rounded-[2px] bg-[var(--surface-primary)] text-[var(--text-primary)] transition-[transform,box-shadow,opacity] duration-150 ${
        data.enabled ? 'opacity-100' : 'opacity-72'
      }`}
      style={{
        borderStyle: 'solid',
        borderRightWidth: '1px',
        borderBottomWidth: '1px',
        borderLeftWidth: '1px',
        borderTopWidth: data.enabled && customHex ? '3px' : '1px',
        borderRightColor: baseBorderColor,
        borderBottomColor: baseBorderColor,
        borderLeftColor: baseBorderColor,
        borderTopColor: data.enabled && customHex ? customHex : baseBorderColor,
        transform: selected ? 'translate(-2px, -2px)' : 'translate(0, 0)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      {/* Narożne znaczniki HUD */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-[1px] -top-[1px] h-2.5 w-2.5 border-l-2 border-t-2"
        style={{ borderColor: accentColor }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-[1px] -top-[1px] h-2.5 w-2.5 border-r-2 border-t-2"
        style={{ borderColor: accentColor }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[1px] -left-[1px] h-2.5 w-2.5 border-b-2 border-l-2"
        style={{ borderColor: accentColor }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[1px] -right-[1px] h-2.5 w-2.5 border-b-2 border-r-2"
        style={{ borderColor: accentColor }}
      />

      {/* Nagłówek karty */}
      <header className="border-b border-[var(--border-subtle)] px-4 pt-3 pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 font-mono text-[11px] leading-tight">
              <GripHorizontal className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] cursor-move" />
              <FileJson className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} />
              <span className="font-semibold uppercase shrink-0" style={{ color: accentColor }}>
                OPENCODE.JSON
              </span>
              <span aria-hidden="true" className="text-[var(--text-muted)]">
                ·
              </span>
              <span
                className="truncate text-[10px] uppercase"
                style={{
                  color: data.enabled ? 'var(--status-allow)' : 'var(--text-muted)',
                }}
              >
                {data.enabled ? 'WŁĄCZONA' : 'WYŁĄCZONA · TYLKO FORGE'}
              </span>
            </div>

            <input
              type="text"
              value={data.label}
              onChange={(e) =>
                updateConfigCardData(id, (prev) => ({
                  ...prev,
                  label: e.target.value,
                }))
              }
              onBlur={() =>
                updateConfigCardData(id, (prev) => ({
                  ...prev,
                  label: prev.label.trim() || 'Wariant opencode.json',
                }))
              }
              placeholder="Nazwa wariantu konfiguracji"
              aria-label="Nazwa karty konfiguracji opencode.json"
              className="nodrag mt-1.5 w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-1 text-sm font-bold tracking-wider text-[var(--text-primary)] focus:border-[var(--accent-config)] focus:outline-none"
              style={{ fontFamily: 'var(--font-display)' }}
            />
          </div>

          <div className="nodrag flex items-center gap-1 shrink-0">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => toggleConfigCardEnabled(id)}
                title={
                  data.enabled
                    ? 'Wyłącz kartę — jej ustawienia zostaną w opencode-forge/, ale nie trafią do opencode.json'
                    : 'Włącz kartę — dołącz ustawienia do wynikowego opencode.json'
                }
                aria-pressed={data.enabled}
                className="inline-flex items-center gap-1 rounded-[2px] border px-2 py-1 font-mono text-[10px] font-semibold transition-colors cursor-pointer"
                style={
                  data.enabled
                    ? {
                        borderColor: 'var(--status-allow)',
                        backgroundColor: 'var(--status-allow-bg)',
                        color: 'var(--status-allow)',
                      }
                    : {
                        borderColor: 'var(--border-strong)',
                        backgroundColor: 'var(--surface-inset)',
                        color: 'var(--text-muted)',
                      }
                }
              >
                <Power className="h-3 w-3" />
                <span>{data.enabled ? 'ON' : 'OFF'}</span>
              </button>
              <HintTooltip hint={CONFIG_HINTS.cardEnabled} />
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowColorPalette((prev) => !prev)}
                title="Kolor akcentu karty"
                aria-label="Kolor akcentu karty"
                className="rounded-[2px] p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <Palette
                  className="h-3.5 w-3.5"
                  style={customHex ? { color: customHex } : undefined}
                />
              </button>

              {showColorPalette && (
                <div className="absolute right-0 top-full z-40 mt-1.5 w-48 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-2 shadow-2xl">
                  <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
                    <span>Akcent karty</span>
                    {data.color && (
                      <button
                        type="button"
                        onClick={() => {
                          updateConfigCardData(id, (prev) => ({ ...prev, color: '' }));
                          setShowColorPalette(false);
                        }}
                        className="hover:text-[var(--status-deny)] cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {CONFIG_COLOR_SWATCHES.map((swatch) => (
                      <button
                        key={swatch.hex}
                        type="button"
                        title={swatch.label}
                        onClick={() => {
                          updateConfigCardData(id, (prev) => ({
                            ...prev,
                            color: swatch.hex,
                          }));
                          setShowColorPalette(false);
                        }}
                        className="h-5 w-full rounded-[2px] border border-[var(--border-strong)] cursor-pointer"
                        style={{ backgroundColor: swatch.hex }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => duplicateConfigCard(id)}
              title="Duplikuj kartę jako alternatywny wariant"
              aria-label="Duplikuj kartę"
              className="rounded-[2px] p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => deleteConfigCard(id)}
              title="Usuń kartę konfiguracji"
              aria-label="Usuń kartę konfiguracji"
              className="rounded-[2px] p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--status-deny)] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {!data.enabled && (
          <p className="mt-2 font-mono text-[10px] leading-snug text-[var(--text-muted)]">
            Karta wyłączona — pomijana podczas eksportu `.opencode/opencode.json`. Jej dane pozostają zapisane w `opencode-forge/forge-config.json`.
          </p>
        )}
      </header>

      {/* Sekcja 1: Serwery MCP (priorytet projektu) */}
      <section className="border-b border-[var(--border-subtle)] px-4 py-2.5 space-y-2">
        <div className="nodrag flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOpenMcp((prev) => !prev)}
              className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {openMcp ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              <span>Serwery MCP ({data.mcpServers.length})</span>
            </button>
            <HintTooltip hint={CONFIG_HINTS.mcpSection} />
          </div>

          <button
            type="button"
            onClick={handleAddMcp}
            className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-inset)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-config)] hover:text-[var(--accent-config)] cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            <span>MCP</span>
          </button>
        </div>

        {openMcp && (
          <div className="nodrag space-y-2 font-mono text-[11px]">
            {data.mcpServers.length === 0 ? (
              <div className="text-[10px] text-[var(--text-muted)]">
                Brak skonfigurowanych serwerów MCP.
              </div>
            ) : (
              data.mcpServers.map((mcp) => (
                <div
                  key={mcp.id}
                  className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-2 space-y-1.5"
                >
                  <div className="flex items-center gap-1.5">
                    <HintTooltip hint={CONFIG_HINTS.mcpKey} />
                    <input
                      type="text"
                      value={mcp.key}
                      onChange={(e) =>
                        updateMcpEntry(mcp.id, {
                          key: sanitizeSlug(e.target.value, ''),
                        })
                      }
                      placeholder="nazwa-mcp"
                      className="min-w-0 flex-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-primary)] focus:outline-none"
                    />
                    <HintTooltip hint={CONFIG_HINTS.mcpType} />
                    <select
                      value={mcp.type}
                      onChange={(e) =>
                        updateMcpEntry(mcp.id, {
                          type: e.target.value === 'local' ? 'local' : 'remote',
                        })
                      }
                      className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-1.5 py-0.5 text-[10px] text-[var(--text-primary)] focus:outline-none"
                    >
                      <option value="remote">remote</option>
                      <option value="local">local</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => updateMcpEntry(mcp.id, { enabled: !mcp.enabled })}
                      className="rounded-[2px] border px-1.5 py-0.5 text-[10px] cursor-pointer"
                      style={
                        mcp.enabled
                          ? {
                              borderColor: 'var(--status-allow)',
                              color: 'var(--status-allow)',
                            }
                          : {
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-muted)',
                            }
                      }
                    >
                      {mcp.enabled ? 'on' : 'off'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateConfigCardData(id, (prev) => ({
                          ...prev,
                          mcpServers: prev.mcpServers.filter((m) => m.id !== mcp.id),
                        }))
                      }
                      aria-label="Usuń serwer MCP"
                      className="text-[var(--text-muted)] hover:text-[var(--status-deny)] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <HintTooltip hint={CONFIG_HINTS.mcpEndpoint} />
                    {mcp.type === 'remote' ? (
                      <input
                        type="text"
                        value={mcp.url}
                        onChange={(e) => updateMcpEntry(mcp.id, { url: e.target.value })}
                        placeholder="https://mcp.example.com/mcp"
                        className="min-w-0 flex-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)] focus:text-[var(--text-primary)] focus:outline-none"
                      />
                    ) : (
                      <input
                        type="text"
                        value={mcp.command}
                        onChange={(e) =>
                          updateMcpEntry(mcp.id, { command: e.target.value })
                        }
                        placeholder="npx -y @modelcontextprotocol/server-..."
                        className="min-w-0 flex-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)] focus:text-[var(--text-primary)] focus:outline-none"
                      />
                    )}
                    <HintTooltip hint={CONFIG_HINTS.mcpTimeout} />
                    <input
                      type="number"
                      value={mcp.timeout ?? ''}
                      onChange={(e) =>
                        updateMcpEntry(mcp.id, {
                          timeout: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      placeholder="ms"
                      title="Timeout (ms)"
                      className="w-16 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-1.5 py-0.5 text-[10px] text-[var(--text-primary)] tabular-nums focus:outline-none"
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </section>

      {/* Sekcja 2: Dostawcy modeli (provider) */}
      <section className="border-b border-[var(--border-subtle)] px-4 py-2.5 space-y-2">
        <div className="nodrag flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOpenProviders((prev) => !prev)}
              className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {openProviders ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              <span>Dostawcy modeli (provider · {data.providers.length})</span>
            </button>
            <HintTooltip hint={CONFIG_HINTS.providerSection} />
          </div>

          <button
            type="button"
            onClick={handleAddProvider}
            className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-inset)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-config)] hover:text-[var(--accent-config)] cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            <span>Provider</span>
          </button>
        </div>

        {openProviders && (
          <div className="nodrag space-y-2 font-mono text-[11px]">
            {data.providers.length === 0 ? (
              <div className="text-[10px] text-[var(--text-muted)]">
                Brak własnych nadpisań dostawców modeli.
              </div>
            ) : (
              data.providers.map((prv) => (
                <div
                  key={prv.id}
                  className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-2 space-y-1.5"
                >
                  <div className="flex items-center gap-1.5">
                    <HintTooltip hint={CONFIG_HINTS.providerKey} />
                    <input
                      type="text"
                      value={prv.providerKey}
                      onChange={(e) =>
                        updateProviderEntry(prv.id, {
                          providerKey: sanitizeSlug(e.target.value, ''),
                        })
                      }
                      placeholder="provider-id"
                      className="w-24 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-primary)] focus:outline-none"
                    />
                    <HintTooltip hint={CONFIG_HINTS.providerName} />
                    <input
                      type="text"
                      value={prv.name}
                      onChange={(e) =>
                        updateProviderEntry(prv.id, { name: e.target.value })
                      }
                      placeholder="Nazwa wyświetlana"
                      className="min-w-0 flex-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-2 py-0.5 text-[10px] text-[var(--text-primary)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateConfigCardData(id, (prev) => ({
                          ...prev,
                          providers: prev.providers.filter((p) => p.id !== prv.id),
                        }))
                      }
                      aria-label="Usuń dostawcę"
                      className="text-[var(--text-muted)] hover:text-[var(--status-deny)] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="flex items-center gap-1">
                      <HintTooltip hint={CONFIG_HINTS.providerBaseUrl} />
                      <input
                        type="text"
                        value={prv.baseURL}
                        onChange={(e) =>
                          updateProviderEntry(prv.id, { baseURL: e.target.value })
                        }
                        placeholder="baseURL (https://...)"
                        className="min-w-0 flex-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)] focus:text-[var(--text-primary)] focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      <HintTooltip hint={CONFIG_HINTS.providerEnv} />
                      <input
                        type="text"
                        value={prv.envVar}
                        onChange={(e) =>
                          updateProviderEntry(prv.id, { envVar: e.target.value })
                        }
                        placeholder="ENV_VAR_KEY"
                        className="min-w-0 flex-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)] focus:text-[var(--text-primary)] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <HintTooltip hint={CONFIG_HINTS.providerNpm} />
                    <input
                      type="text"
                      value={prv.npm ?? ''}
                      onChange={(e) =>
                        updateProviderEntry(prv.id, { npm: e.target.value })
                      }
                      placeholder="npm SDK (opcjonalnie, np. @ai-sdk/openai-compatible)"
                      className="min-w-0 flex-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)] focus:text-[var(--text-primary)] focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-1">
                    <HintTooltip hint={CONFIG_HINTS.providerModels} />
                    <input
                      type="text"
                      value={prv.models.join(', ')}
                      onChange={(e) =>
                        updateProviderEntry(prv.id, {
                          models: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="Modele po przecinku (np. gpt-5, gpt-5-mini)"
                      className="min-w-0 flex-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)] focus:text-[var(--text-primary)] focus:outline-none"
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </section>

      {/* Sekcja 3: Domyślne uprawnienia (permission) */}
      <section className="border-b border-[var(--border-subtle)] px-4 py-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOpenPermissions((prev) => !prev)}
              className="nodrag inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {openPermissions ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              <span>Uprawnienia globalne (permission)</span>
            </button>
            <HintTooltip hint={CONFIG_HINTS.permissionsSection} />
          </div>
          <span className="font-mono text-[10px] font-normal text-[var(--text-muted)] tabular-nums">
            {data.permissions.length}
          </span>
        </div>

        {openPermissions && (
          <div className="nodrag space-y-2 pt-1 font-mono text-[11px]">
            <div className="grid grid-cols-3 gap-1">
              {GLOBAL_TOOL_PERMISSION_ACTIONS.map((action) => {
                const eff = getGlobalPermEffect(action);
                const effStyle = eff === 'none' ? null : EFFECT_STYLES[eff];
                const permHint = PERMISSION_HINTS[action];
                return (
                  <button
                    key={action}
                    type="button"
                    onClick={() => cycleGlobalPerm(action)}
                    className="flex items-center justify-between gap-1 rounded-[2px] border px-1.5 py-1 text-[10px] transition-colors cursor-pointer"
                    style={
                      effStyle
                        ? {
                            borderColor: effStyle.text,
                            backgroundColor: effStyle.bg,
                            color: effStyle.text,
                          }
                        : {
                            borderColor: 'var(--border-subtle)',
                            backgroundColor: 'var(--surface-inset)',
                            color: 'var(--text-muted)',
                          }
                    }
                  >
                    <span className="inline-flex min-w-0 items-center gap-1">
                      <span className="truncate">{action}</span>
                      {permHint && (
                        <HintTooltip
                          asSpan
                          hint={permHint}
                          iconClassName="h-2.5 w-2.5"
                        />
                      )}
                    </span>
                    <span className="shrink-0 font-bold">
                      {eff === 'none' ? '—' : eff}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-1">
              {GLOBAL_SAFETY_PERMISSION_ACTIONS.map((action) => {
                const eff = getGlobalPermEffect(action);
                const effStyle = eff === 'none' ? null : EFFECT_STYLES[eff];
                const permHint = PERMISSION_HINTS[action];
                return (
                  <button
                    key={action}
                    type="button"
                    onClick={() => cycleGlobalPerm(action)}
                    className="flex items-center justify-between gap-1 rounded-[2px] border px-2 py-1 text-[10px] transition-colors cursor-pointer"
                    style={
                      effStyle
                        ? {
                            borderColor: effStyle.text,
                            backgroundColor: effStyle.bg,
                            color: effStyle.text,
                          }
                        : {
                            borderColor: 'var(--border-subtle)',
                            backgroundColor: 'var(--surface-inset)',
                            color: 'var(--text-muted)',
                          }
                    }
                  >
                    <span className="inline-flex min-w-0 items-center gap-1">
                      <span className="truncate">{action}</span>
                      {permHint && (
                        <HintTooltip
                          asSpan
                          hint={permHint}
                          iconClassName="h-2.5 w-2.5"
                        />
                      )}
                    </span>
                    <span className="shrink-0 font-bold">
                      {eff === 'none' ? '—' : eff}
                    </span>
                  </button>
                );
              })}
            </div>

            {customResourcePermissions.length > 0 && (
              <div className="space-y-1">
                {customResourcePermissions.map((rule) => (
                  <div
                    key={rule.id}
                    className="flex items-center justify-between gap-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-1 text-[10px]"
                  >
                    <span className="truncate text-[var(--text-primary)]">
                      {rule.action}[{rule.resource}] →{' '}
                      <strong style={{ color: EFFECT_STYLES[rule.effect].text }}>
                        {rule.effect}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateConfigCardData(id, (prev) => ({
                          ...prev,
                          permissions: prev.permissions.filter((p) => p.id !== rule.id),
                        }))
                      }
                      aria-label="Usuń regułę uprawnienia"
                      className="text-[var(--text-muted)] hover:text-[var(--status-deny)] cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center gap-1">
              <input
                type="text"
                value={permActionDraft}
                onChange={(e) => setPermActionDraft(e.target.value)}
                placeholder="action (np. bash)"
                className="w-20 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-1.5 py-1 text-[10px] text-[var(--text-primary)] focus:outline-none"
              />
              <input
                type="text"
                value={permResourceDraft}
                onChange={(e) => setPermResourceDraft(e.target.value)}
                placeholder="pattern (np. git status *)"
                className="min-w-0 flex-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-1.5 py-1 text-[10px] text-[var(--text-primary)] focus:outline-none"
              />
              <select
                value={permEffectDraft}
                onChange={(e) =>
                  setPermEffectDraft(e.target.value as PermissionEffect)
                }
                className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-1 py-1 text-[10px] text-[var(--text-primary)] focus:outline-none"
              >
                <option value="allow">allow</option>
                <option value="ask">ask</option>
                <option value="deny">deny</option>
              </select>
              <button
                type="button"
                onClick={handleAddCustomPermission}
                className="rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-inset)] px-2 py-1 text-[10px] text-[var(--text-primary)] hover:border-[var(--accent-config)] cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Sekcja 4: Polityki dostawców LLM (experimental.policies) */}
      <section className="border-b border-[var(--border-subtle)] px-4 py-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOpenPolicies((prev) => !prev)}
              className="nodrag inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {openPolicies ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              <span>Polityki dostawców LLM (policies)</span>
            </button>
            <HintTooltip hint={CONFIG_HINTS.policiesSection} />
          </div>
          <div className="nodrag flex items-center gap-2">
            <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
              {policies.length}
            </span>
            <button
              type="button"
              onClick={() => handleAddPolicy()}
              className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-inset)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-config)] hover:text-[var(--accent-config)] cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              <span>Polityka</span>
            </button>
          </div>
        </div>

        {openPolicies && (
          <div className="nodrag space-y-2 pt-1 font-mono text-[11px]">
            <div className="space-y-1">
              <div className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                <span>Szybkie presety blokad LLM (Spec-to-Code)</span>
                <HintTooltip hint={CONFIG_HINTS.policyPreset} />
              </div>
              <div className="flex flex-wrap gap-1">
                {[
                  {
                    label: 'Tylko Anthropic',
                    onClick: () => applyExclusiveProviderPolicyPreset('anthropic'),
                  },
                  {
                    label: 'Tylko OpenAI',
                    onClick: () => applyExclusiveProviderPolicyPreset('openai'),
                  },
                  {
                    label: 'Tylko Google',
                    onClick: () => applyExclusiveProviderPolicyPreset('google'),
                  },
                  {
                    label: 'Tylko Ollama',
                    onClick: () => applyExclusiveProviderPolicyPreset('ollama'),
                  },
                  {
                    label: 'Blokuj OpenAI',
                    onClick: () => applyDenyProviderPolicyPreset('openai'),
                  },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={preset.onClick}
                    className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)] hover:border-[var(--accent-config)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    + {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {policies.length === 0 ? (
              <div className="text-[10px] text-[var(--text-muted)]">
                Brak aktywnych reguł — wszystkie skonfigurowane modele są dostępne.
              </div>
            ) : (
              <div className="space-y-1.5">
                {policies.map((pol) => (
                  <div
                    key={pol.id}
                    className="flex items-center gap-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-1.5 py-1 text-[10px]"
                  >
                    <HintTooltip hint={CONFIG_HINTS.policyRule} />
                    <select
                      value={pol.effect}
                      onChange={(e) =>
                        updatePolicyEntry(pol.id, {
                          effect: e.target.value as 'allow' | 'deny',
                        })
                      }
                      className="rounded-[2px] bg-[var(--surface-primary)] px-1 py-0.5 font-semibold uppercase focus:outline-none cursor-pointer"
                      style={{
                        color:
                          pol.effect === 'allow'
                            ? 'var(--status-allow)'
                            : 'var(--status-deny)',
                      }}
                    >
                      <option value="allow">allow</option>
                      <option value="deny">deny</option>
                    </select>
                    <input
                      type="text"
                      value={pol.action}
                      onChange={(e) =>
                        updatePolicyEntry(pol.id, { action: e.target.value })
                      }
                      placeholder="provider.use"
                      className="w-24 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={pol.resource}
                      onChange={(e) =>
                        updatePolicyEntry(pol.id, { resource: e.target.value })
                      }
                      placeholder="np. openai lub *"
                      className="min-w-0 flex-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-1.5 py-0.5 text-[10px] text-[var(--text-primary)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateConfigCardData(id, (prev) => ({
                          ...prev,
                          policies: (prev.policies ?? []).filter((p) => p.id !== pol.id),
                        }))
                      }
                      aria-label="Usuń regułę polityki"
                      className="text-[var(--text-muted)] hover:text-[var(--status-deny)] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Sekcja 5: Referencje wiedzy (references) */}
      <section className="border-b border-[var(--border-subtle)] px-4 py-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOpenReferences((prev) => !prev)}
              className="nodrag inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {openReferences ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              <span>Referencje wiedzy (references)</span>
            </button>
            <HintTooltip hint={CONFIG_HINTS.referencesSection} />
          </div>
          <div className="nodrag flex items-center gap-2">
            <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
              {references.length}
            </span>
            <button
              type="button"
              onClick={handleAddReference}
              className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-inset)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-config)] hover:text-[var(--accent-config)] cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              <span>Referencja</span>
            </button>
          </div>
        </div>

        {openReferences && (
          <div className="nodrag space-y-2 pt-1 font-mono text-[11px]">
            {references.length === 0 ? (
              <div className="text-[10px] text-[var(--text-muted)]">
                Brak podpiętych zewnętrznych katalogów lub repozytoriów referencyjnych.
              </div>
            ) : (
              references.map((ref) => (
                <div
                  key={ref.id}
                  className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-2 space-y-1.5"
                >
                  <div className="flex items-center gap-1.5">
                    <HintTooltip hint={CONFIG_HINTS.referenceAlias} />
                    <input
                      type="text"
                      value={ref.alias}
                      onChange={(e) =>
                        updateReferenceEntry(ref.id, {
                          alias: sanitizeSlug(e.target.value, ''),
                        })
                      }
                      placeholder="alias (np. docs)"
                      className="w-28 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-primary)] focus:outline-none"
                    />
                    <div className="inline-flex rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] p-0.5 text-[10px]">
                      {(['path', 'repository'] as const).map((st) => {
                        const active = ref.sourceType === st;
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() =>
                              updateReferenceEntry(ref.id, { sourceType: st })
                            }
                            className="rounded-[1px] px-1.5 py-0.5 cursor-pointer"
                            style={{
                              backgroundColor: active
                                ? 'var(--accent-config-soft)'
                                : 'transparent',
                              color: active
                                ? 'var(--accent-config)'
                                : 'var(--text-muted)',
                            }}
                          >
                            {st === 'path' ? 'path' : 'repo'}
                          </button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateConfigCardData(id, (prev) => ({
                          ...prev,
                          references: (prev.references ?? []).filter(
                            (r) => r.id !== ref.id
                          ),
                        }))
                      }
                      aria-label="Usuń referencję"
                      className="ml-auto text-[var(--text-muted)] hover:text-[var(--status-deny)] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <HintTooltip hint={CONFIG_HINTS.referenceTarget} />
                    <input
                      type="text"
                      value={ref.target}
                      onChange={(e) =>
                        updateReferenceEntry(ref.id, { target: e.target.value })
                      }
                      placeholder={
                        ref.sourceType === 'path'
                          ? '../product-docs lub ~/shared'
                          : 'owner/repo lub URL Git'
                      }
                      className="min-w-0 flex-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-2 py-0.5 text-[10px] text-[var(--text-primary)] focus:outline-none"
                    />
                    {ref.sourceType === 'repository' && (
                      <>
                        <HintTooltip hint={CONFIG_HINTS.referenceBranch} />
                        <input
                          type="text"
                          value={ref.branch}
                          onChange={(e) =>
                            updateReferenceEntry(ref.id, { branch: e.target.value })
                          }
                          placeholder="branch"
                          className="w-20 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)] focus:outline-none"
                        />
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <HintTooltip hint={CONFIG_HINTS.referenceDescription} />
                    <input
                      type="text"
                      value={ref.description}
                      onChange={(e) =>
                        updateReferenceEntry(ref.id, { description: e.target.value })
                      }
                      placeholder="description: kiedy agenci mają korzystać z tej referencji"
                      className="min-w-0 flex-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)] focus:outline-none"
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </section>

      {/* Sekcja 6: Kompakcja v2, formatery, websearch i snapshot */}
      <section className="border-b border-[var(--border-subtle)] px-4 py-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOpenSession((prev) => !prev)}
              className="nodrag inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {openSession ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              <span>Kompakcja · formatery · sieć</span>
            </button>
            <HintTooltip hint={CONFIG_HINTS.sessionSection} />
          </div>
          <span className="font-mono text-[10px] font-normal text-[var(--text-muted)] tabular-nums">
            {sessionCount}
          </span>
        </div>

        {openSession && (
          <div className="nodrag space-y-2.5 pt-1 font-mono text-[11px]">
            <div className="grid grid-cols-3 gap-1.5">
              <label className="block space-y-0.5">
                <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                  <span>compaction.auto</span>
                  <HintTooltip hint={CONFIG_HINTS.compactionAuto} />
                </span>
                <select
                  value={
                    data.compactionAuto === null
                      ? 'inherit'
                      : data.compactionAuto
                        ? 'true'
                        : 'false'
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    updateConfigCardData(id, (prev) => ({
                      ...prev,
                      compactionAuto: val === 'inherit' ? null : val === 'true',
                    }));
                  }}
                  className="w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-1.5 py-1 text-[10px] text-[var(--text-primary)] focus:border-[var(--accent-config)] focus:outline-none"
                >
                  <option value="inherit">(domyślnie)</option>
                  <option value="true">true</option>
                  <option value="false">false</option>
                </select>
              </label>

              <label className="block space-y-0.5">
                <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                  <span>keep.tokens</span>
                  <HintTooltip hint={CONFIG_HINTS.compactionKeepTokens} />
                </span>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={data.compactionKeepTokens ?? ''}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    updateConfigCardData(id, (prev) => ({
                      ...prev,
                      compactionKeepTokens:
                        e.target.value && Number.isFinite(num) && num > 0
                          ? Math.round(num)
                          : null,
                    }));
                  }}
                  placeholder="15000"
                  className="w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-1 text-[10px] text-[var(--text-primary)] tabular-nums focus:border-[var(--accent-config)] focus:outline-none"
                />
              </label>

              <label className="block space-y-0.5">
                <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                  <span>buffer</span>
                  <HintTooltip hint={CONFIG_HINTS.compactionBuffer} />
                </span>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={data.compactionBuffer ?? ''}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    updateConfigCardData(id, (prev) => ({
                      ...prev,
                      compactionBuffer:
                        e.target.value && Number.isFinite(num) && num > 0
                          ? Math.round(num)
                          : null,
                    }));
                  }}
                  placeholder="20000"
                  className="w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-1 text-[10px] text-[var(--text-primary)] tabular-nums focus:border-[var(--accent-config)] focus:outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <div className="space-y-0.5">
                <div className="flex items-center justify-between gap-1">
                  <label
                    htmlFor={`cfg_websearch_select_${id}`}
                    className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]"
                  >
                    <span>websearch.provider</span>
                    <HintTooltip hint={CONFIG_HINTS.websearchProvider} />
                  </label>
                  <button
                    type="button"
                    onClick={() => setAddingWebsearch((prev) => !prev)}
                    title="Dodaj własną wyszukiwarkę (np. brave, searxng, perplexity)"
                    className="inline-flex items-center gap-0.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-1.5 py-0.5 text-[9px] text-[var(--text-secondary)] hover:border-[var(--accent-config)] hover:text-[var(--accent-config)] cursor-pointer"
                  >
                    <Plus className="h-2.5 w-2.5" />
                    <span>Dodaj</span>
                  </button>
                </div>
                <select
                  id={`cfg_websearch_select_${id}`}
                  value={websearchProvider}
                  onChange={(e) =>
                    updateConfigCardData(id, (prev) => ({
                      ...prev,
                      websearchProvider: e.target.value,
                    }))
                  }
                  className="w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-1.5 py-1 text-[10px] text-[var(--text-primary)] focus:border-[var(--accent-config)] focus:outline-none"
                >
                  <option value="">(domyślnie / nie zapisuj)</option>
                  {BUILT_IN_WEBSEARCH_PROVIDERS.map((prov) => (
                    <option key={prov.id} value={prov.id}>
                      {prov.label}
                    </option>
                  ))}
                  {customWebsearchProviders.length > 0 && (
                    <optgroup label="Własne wyszukiwarki">
                      {customWebsearchProviders.map((provId) => (
                        <option key={provId} value={provId}>
                          {provId} (własna)
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <option value="false">false (wyłącz websearch)</option>
                </select>
              </div>

              <label className="block space-y-0.5">
                <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                  <span>snapshot</span>
                  <HintTooltip hint={CONFIG_HINTS.snapshotEnabled} />
                </span>
                <select
                  value={
                    snapshotEnabled === null
                      ? 'inherit'
                      : snapshotEnabled
                        ? 'true'
                        : 'false'
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    updateConfigCardData(id, (prev) => ({
                      ...prev,
                      snapshotEnabled: val === 'inherit' ? null : val === 'true',
                    }));
                  }}
                  className="w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-1.5 py-1 text-[10px] text-[var(--text-primary)] focus:border-[var(--accent-config)] focus:outline-none"
                >
                  <option value="inherit">(domyślnie)</option>
                  <option value="true">true (włączone)</option>
                  <option value="false">false (wyłączone)</option>
                </select>
              </label>
            </div>

            {(addingWebsearch || customWebsearchProviders.length > 0) && (
              <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-2 space-y-1.5">
                {addingWebsearch && (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={websearchDraft}
                      onChange={(e) => setWebsearchDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomWebsearch();
                        } else if (e.key === 'Escape') {
                          setAddingWebsearch(false);
                          setWebsearchDraft('');
                        }
                      }}
                      placeholder="ID wyszukiwarki (np. brave, searxng, perplexity)"
                      className="min-w-0 flex-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-2 py-0.5 text-[10px] text-[var(--text-primary)] focus:border-[var(--accent-config)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomWebsearch}
                      className="rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-primary)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-config)] hover:text-[var(--accent-config)] cursor-pointer"
                    >
                      Dodaj
                    </button>
                  </div>
                )}

                {customWebsearchProviders.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="text-[9px] uppercase tracking-wider text-[var(--text-muted)] mr-0.5">
                      Własne:
                    </span>
                    {customWebsearchProviders.map((provId) => {
                      const active = websearchProvider === provId;
                      return (
                        <span
                          key={provId}
                          className="inline-flex items-center gap-1 rounded-[2px] border px-1.5 py-0.5 text-[10px]"
                          style={{
                            borderColor: active
                              ? 'var(--accent-config)'
                              : 'var(--border-subtle)',
                            backgroundColor: active
                              ? 'var(--accent-config-soft)'
                              : 'var(--surface-primary)',
                            color: active
                              ? 'var(--accent-config)'
                              : 'var(--text-secondary)',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              updateConfigCardData(id, (prev) => ({
                                ...prev,
                                websearchProvider: provId,
                              }))
                            }
                            className="cursor-pointer hover:underline"
                          >
                            {provId}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveCustomWebsearch(provId)}
                            aria-label={`Usuń wyszukiwarkę ${provId}`}
                            className="text-[var(--text-muted)] hover:text-[var(--status-deny)] cursor-pointer"
                          >
                            <X className="h-2.5 w-2.5" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                  <span>formatter</span>
                  <HintTooltip hint={CONFIG_HINTS.formatterMode} />
                </span>
                <button
                  type="button"
                  onClick={handleAddFormatter}
                  className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-inset)] px-1.5 py-0.5 text-[10px] text-[var(--text-primary)] hover:border-[var(--accent-config)] hover:text-[var(--accent-config)] cursor-pointer"
                >
                  <Plus className="h-2.5 w-2.5" />
                  <span>Formater</span>
                </button>
              </div>

              <select
                value={formatterMode}
                onChange={(e) =>
                  updateConfigCardData(id, (prev) => ({
                    ...prev,
                    formatterMode: e.target.value as OpenCodeFormatterMode,
                  }))
                }
                className="w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-1 text-[10px] text-[var(--text-primary)] focus:border-[var(--accent-config)] focus:outline-none"
              >
                <option value="inherit">(domyślne OpenCode / nie zapisuj)</option>
                <option value="disabled">false (wyłącz wszystkie formatery)</option>
                <option value="custom">własne / nadpisania formaterów</option>
              </select>

              {formatterMode === 'custom' && formatters.length > 0 && (
                <div className="space-y-1.5">
                  {formatters.map((fmt) => (
                    <div
                      key={fmt.id}
                      className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-2 space-y-1"
                    >
                      <div className="flex items-center gap-1.5">
                        <HintTooltip hint={CONFIG_HINTS.formatterEntry} />
                        <input
                          type="text"
                          value={fmt.key}
                          onChange={(e) =>
                            updateFormatterEntry(fmt.id, {
                              key: sanitizeSlug(e.target.value, ''),
                            })
                          }
                          placeholder="prettier"
                          className="w-28 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-primary)] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateFormatterEntry(fmt.id, { disabled: !fmt.disabled })
                          }
                          className="rounded-[2px] border px-1.5 py-0.5 text-[10px] cursor-pointer"
                          style={{
                            borderColor: fmt.disabled
                              ? 'var(--status-deny)'
                              : 'var(--status-allow)',
                            color: fmt.disabled
                              ? 'var(--status-deny)'
                              : 'var(--status-allow)',
                          }}
                        >
                          {fmt.disabled ? 'disabled' : 'active'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateConfigCardData(id, (prev) => ({
                              ...prev,
                              formatters: (prev.formatters ?? []).filter(
                                (f) => f.id !== fmt.id
                              ),
                            }))
                          }
                          aria-label="Usuń formater"
                          className="ml-auto text-[var(--text-muted)] hover:text-[var(--status-deny)] cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={fmt.command}
                        onChange={(e) =>
                          updateFormatterEntry(fmt.id, { command: e.target.value })
                        }
                        placeholder="komenda np. npx prettier --write $FILE"
                        className="w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-2 py-0.5 text-[10px] text-[var(--text-primary)] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={fmt.extensions.join(', ')}
                        onChange={(e) =>
                          updateFormatterEntry(fmt.id, {
                            extensions: e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        }
                        placeholder="rozszerzenia po przecinku: .ts, .tsx, .json"
                        className="w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Sekcja 7: Kontekst i obserwacja projektu (instructions, plugin, watcher) */}
      <section className="border-b border-[var(--border-subtle)] px-4 py-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOpenContext((prev) => !prev)}
              className="nodrag inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {openContext ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              <span>Kontekst · plugin · watcher</span>
            </button>
            <HintTooltip hint={CONFIG_HINTS.contextSection} />
          </div>
          <span className="font-mono text-[10px] font-normal text-[var(--text-muted)] tabular-nums">
            {contextCount}
          </span>
        </div>

        {openContext && (
          <div className="nodrag space-y-2.5 pt-1 font-mono text-[11px]">
            {(
              [
                {
                  field: 'instructions' as const,
                  label: 'instructions[]',
                  hint: CONFIG_HINTS.instructions,
                  placeholder: 'np. AGENTS.md, CONTRIBUTING.md, docs/*.md',
                  draft: instructionDraft,
                  setDraft: setInstructionDraft,
                },
                {
                  field: 'plugins' as const,
                  label: 'plugin[]',
                  hint: CONFIG_HINTS.plugins,
                  placeholder: 'np. @org/opencode-plugin',
                  draft: pluginDraft,
                  setDraft: setPluginDraft,
                },
                {
                  field: 'watcherIgnore' as const,
                  label: 'watcher.ignore[]',
                  hint: CONFIG_HINTS.watcherIgnore,
                  placeholder: 'np. node_modules/**, dist/**',
                  draft: watcherDraft,
                  setDraft: setWatcherDraft,
                },
              ] as const
            ).map((grp) => (
              <div key={grp.field} className="space-y-1">
                <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                  <span>{grp.label}</span>
                  <HintTooltip hint={grp.hint} />
                </span>
                {data[grp.field].length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {data[grp.field].map((item, idx) => (
                      <span
                        key={`${item}_${idx}`}
                        className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-inset)] px-1.5 py-0.5 text-[10px] text-[var(--text-primary)]"
                      >
                        <span>{item}</span>
                        <button
                          type="button"
                          onClick={() => removeListValue(grp.field, idx)}
                          aria-label={`Usuń ${item}`}
                          className="text-[var(--text-muted)] hover:text-[var(--status-deny)] cursor-pointer"
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={grp.draft}
                    onChange={(e) => grp.setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addListValue(grp.field, grp.draft, () => grp.setDraft(''));
                      }
                    }}
                    placeholder={grp.placeholder}
                    className="min-w-0 flex-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-1 text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-config)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addListValue(grp.field, grp.draft, () => grp.setDraft(''))
                    }
                    disabled={!grp.draft.trim()}
                    className="rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-inset)] px-2 py-1 text-[10px] text-[var(--text-primary)] hover:border-[var(--accent-config)] disabled:opacity-40 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Sekcja 5: Opcjonalne nadpisania globalne (zwinięte domyślnie) */}
      <section className="px-4 py-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOpenOverrides((prev) => !prev)}
              className="nodrag inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {openOverrides ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              <span>Opcjonalne nadpisania globalne</span>
            </button>
            <HintTooltip hint={CONFIG_HINTS.overridesSection} />
          </div>
          <span className="font-mono text-[10px] font-normal text-[var(--text-muted)] tabular-nums">
            {overridesCount}
          </span>
        </div>

        {openOverrides && (
          <div className="nodrag space-y-2 pt-1 font-mono text-xs">
            <div className="flex items-start gap-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-1.5 text-[10px] leading-relaxed text-[var(--text-muted)]">
              <Info className="mt-0.5 h-3 w-3 shrink-0 text-[var(--accent-config)]" />
              <span>
                OpenCode zwykle przechowuje model sesji i preferencje CLI lokalnie. Wypełniaj te pola tylko wtedy, gdy projekt ma sztywno nadpisywać ustawienia użytkownika.
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-0.5">
                <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                  <span>model (główny)</span>
                  <HintTooltip hint={CONFIG_HINTS.model} />
                </span>
                <input
                  type="text"
                  list={`cfg_models_${id}`}
                  value={data.model}
                  onChange={(e) =>
                    updateConfigCardData(id, (prev) => ({
                      ...prev,
                      model: e.target.value,
                    }))
                  }
                  placeholder="(z lokalnego TUI)"
                  className="w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-1 text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-config)] focus:outline-none"
                />
                <datalist id={`cfg_models_${id}`}>
                  {MODEL_PRESETS.map((m) => (
                    <option key={m} value={m} />
                  ))}
                </datalist>
              </label>

              <label className="block space-y-0.5">
                <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                  <span>small_model</span>
                  <HintTooltip hint={CONFIG_HINTS.smallModel} />
                </span>
                <input
                  type="text"
                  value={data.smallModel}
                  onChange={(e) =>
                    updateConfigCardData(id, (prev) => ({
                      ...prev,
                      smallModel: e.target.value,
                    }))
                  }
                  placeholder="np. claude-haiku-4-5"
                  className="w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-1 text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-config)] focus:outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="block space-y-0.5">
                <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                  <span>default_agent</span>
                  <HintTooltip hint={CONFIG_HINTS.defaultAgent} />
                </span>
                <input
                  type="text"
                  list={`cfg_agents_${id}`}
                  value={data.defaultAgent}
                  onChange={(e) =>
                    updateConfigCardData(id, (prev) => ({
                      ...prev,
                      defaultAgent: e.target.value,
                    }))
                  }
                  placeholder="np. coder"
                  className="w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-1 text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-config)] focus:outline-none"
                />
                <datalist id={`cfg_agents_${id}`}>
                  {availableAgentRefs.map((ref) => (
                    <option key={ref} value={ref} />
                  ))}
                </datalist>
              </label>

              <label className="block space-y-0.5">
                <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                  <span>share</span>
                  <HintTooltip hint={CONFIG_HINTS.share} />
                </span>
                <select
                  value={data.share}
                  onChange={(e) =>
                    updateConfigCardData(id, (prev) => ({
                      ...prev,
                      share: e.target.value as OpenCodeShareMode,
                    }))
                  }
                  className="w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-1.5 py-1 text-[11px] text-[var(--text-primary)] focus:border-[var(--accent-config)] focus:outline-none"
                >
                  <option value="">(brak)</option>
                  <option value="manual">manual</option>
                  <option value="auto">auto</option>
                  <option value="disabled">disabled</option>
                </select>
              </label>

              <label className="block space-y-0.5">
                <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                  <span>autoupdate</span>
                  <HintTooltip hint={CONFIG_HINTS.autoupdate} />
                </span>
                <select
                  value={data.autoupdate}
                  onChange={(e) =>
                    updateConfigCardData(id, (prev) => ({
                      ...prev,
                      autoupdate: e.target.value as OpenCodeAutoupdateMode,
                    }))
                  }
                  className="w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-1.5 py-1 text-[11px] text-[var(--text-primary)] focus:border-[var(--accent-config)] focus:outline-none"
                >
                  <option value="inherit">(brak)</option>
                  <option value="true">true</option>
                  <option value="false">false</option>
                  <option value="notify">notify</option>
                </select>
              </label>
            </div>

            <label className="block space-y-0.5">
              <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                <span>$schema</span>
                <HintTooltip hint={CONFIG_HINTS.schemaUrl} />
              </span>
              <input
                type="text"
                value={data.schemaUrl}
                onChange={(e) =>
                  updateConfigCardData(id, (prev) => ({
                    ...prev,
                    schemaUrl: e.target.value,
                  }))
                }
                placeholder={DEFAULT_OPENCODE_SCHEMA_URL}
                className="w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-1 text-[11px] text-[var(--text-secondary)] focus:border-[var(--accent-config)] focus:text-[var(--text-primary)] focus:outline-none"
              />
            </label>
          </div>
        )}
      </section>
    </article>
  );
}
