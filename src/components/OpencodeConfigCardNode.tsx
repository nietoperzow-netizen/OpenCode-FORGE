import { useState } from 'react';
import type { NodeProps } from '@xyflow/react';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  FileJson,
  GripHorizontal,
  Palette,
  Plus,
  Power,
  Trash2,
  X,
} from 'lucide-react';
import { useCanvasActions } from '../context/CanvasActionsContext';
import { MODEL_PRESETS, createId, sanitizeSlug } from '../schema/opencodeAdapter';
import {
  DEFAULT_OPENCODE_SCHEMA_URL,
  GLOBAL_PERMISSION_ACTIONS,
  OPENCODE_TUI_THEMES,
} from '../schema/opencodeConfigSchema';
import type {
  OpenCodeAutoupdateMode,
  OpenCodeConfigFlowNode,
  OpenCodeMcpEntry,
  OpenCodeProviderEntry,
  OpenCodeShareMode,
  PermissionEffect,
} from '../types/schema';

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
  const [openGlobal, setOpenGlobal] = useState(true);
  const [openLists, setOpenLists] = useState(false);
  const [openPermissions, setOpenPermissions] = useState(true);
  const [openMcp, setOpenMcp] = useState(true);
  const [openProviders, setOpenProviders] = useState(false);

  const [instructionDraft, setInstructionDraft] = useState('');
  const [pluginDraft, setPluginDraft] = useState('');
  const [watcherDraft, setWatcherDraft] = useState('');
  const [permActionDraft, setPermActionDraft] = useState('bash');
  const [permResourceDraft, setPermResourceDraft] = useState('');
  const [permEffectDraft, setPermEffectDraft] = useState<PermissionEffect>('ask');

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
    const cleanAction = permActionDraft.trim();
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

  return (
    <article
      className={`relative w-[440px] rounded-[2px] bg-[var(--surface-primary)] text-[var(--text-primary)] transition-[transform,box-shadow,opacity] duration-150 ${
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

      {/* Sekcja 1: Ustawienia globalne */}
      <section className="border-b border-[var(--border-subtle)] px-4 py-2.5 space-y-2">
        <button
          type="button"
          onClick={() => setOpenGlobal((prev) => !prev)}
          className="nodrag flex w-full items-center justify-between font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <span className="inline-flex items-center gap-1">
            {openGlobal ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
            <span>Globalne (schema · model · TUI)</span>
          </span>
          <span className="text-[10px] font-normal text-[var(--text-muted)]">
            {data.theme || 'domyślny'}
          </span>
        </button>

        {openGlobal && (
          <div className="nodrag space-y-2 pt-1 font-mono text-xs">
            <label className="block space-y-0.5">
              <span className="text-[10px] text-[var(--text-muted)]">$schema</span>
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

            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-0.5">
                <span className="text-[10px] text-[var(--text-muted)]">model (główny)</span>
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
                  placeholder="provider/model"
                  className="w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-1 text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-config)] focus:outline-none"
                />
                <datalist id={`cfg_models_${id}`}>
                  {MODEL_PRESETS.map((m) => (
                    <option key={m} value={m} />
                  ))}
                </datalist>
              </label>

              <label className="block space-y-0.5">
                <span className="text-[10px] text-[var(--text-muted)]">small_model</span>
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

            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-0.5">
                <span className="text-[10px] text-[var(--text-muted)]">default_agent</span>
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
                <span className="text-[10px] text-[var(--text-muted)]">theme (TUI)</span>
                <select
                  value={data.theme}
                  onChange={(e) =>
                    updateConfigCardData(id, (prev) => ({
                      ...prev,
                      theme: e.target.value,
                    }))
                  }
                  className="w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-1 text-[11px] text-[var(--text-primary)] focus:border-[var(--accent-config)] focus:outline-none"
                >
                  <option value="">(domyślny)</option>
                  {OPENCODE_TUI_THEMES.map((themeName) => (
                    <option key={themeName} value={themeName}>
                      {themeName}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="block space-y-0.5">
                <span className="text-[10px] text-[var(--text-muted)]">share</span>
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
                <span className="text-[10px] text-[var(--text-muted)]">autoupdate</span>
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

              <label className="block space-y-0.5">
                <span className="text-[10px] text-[var(--text-muted)]">compaction.auto</span>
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
                  className="w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-1.5 py-1 text-[11px] text-[var(--text-primary)] focus:border-[var(--accent-config)] focus:outline-none"
                >
                  <option value="inherit">(brak)</option>
                  <option value="true">true</option>
                  <option value="false">false</option>
                </select>
              </label>
            </div>
          </div>
        )}
      </section>

      {/* Sekcja 2: Instrukcje, pluginy, watcher.ignore */}
      <section className="border-b border-[var(--border-subtle)] px-4 py-2.5 space-y-2">
        <button
          type="button"
          onClick={() => setOpenLists((prev) => !prev)}
          className="nodrag flex w-full items-center justify-between font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <span className="inline-flex items-center gap-1">
            {openLists ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
            <span>instructions · plugin · watcher</span>
          </span>
          <span className="text-[10px] font-normal text-[var(--text-muted)] tabular-nums">
            {data.instructions.length + data.plugins.length + data.watcherIgnore.length}
          </span>
        </button>

        {openLists && (
          <div className="nodrag space-y-2.5 pt-1 font-mono text-[11px]">
            {(
              [
                {
                  field: 'instructions' as const,
                  label: 'instructions[]',
                  placeholder: 'np. CONTRIBUTING.md, docs/*.md',
                  draft: instructionDraft,
                  setDraft: setInstructionDraft,
                },
                {
                  field: 'plugins' as const,
                  label: 'plugin[]',
                  placeholder: 'np. @org/opencode-plugin',
                  draft: pluginDraft,
                  setDraft: setPluginDraft,
                },
                {
                  field: 'watcherIgnore' as const,
                  label: 'watcher.ignore[]',
                  placeholder: 'np. node_modules/**, dist/**',
                  draft: watcherDraft,
                  setDraft: setWatcherDraft,
                },
              ] as const
            ).map((grp) => (
              <div key={grp.field} className="space-y-1">
                <span className="text-[10px] text-[var(--text-muted)]">{grp.label}</span>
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

      {/* Sekcja 3: Domyślne uprawnienia (permission) */}
      <section className="border-b border-[var(--border-subtle)] px-4 py-2.5 space-y-2">
        <button
          type="button"
          onClick={() => setOpenPermissions((prev) => !prev)}
          className="nodrag flex w-full items-center justify-between font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <span className="inline-flex items-center gap-1">
            {openPermissions ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
            <span>Uprawnienia globalne (permission)</span>
          </span>
          <span className="text-[10px] font-normal text-[var(--text-muted)] tabular-nums">
            {data.permissions.length}
          </span>
        </button>

        {openPermissions && (
          <div className="nodrag space-y-2 pt-1 font-mono text-[11px]">
            <div className="grid grid-cols-4 gap-1">
              {GLOBAL_PERMISSION_ACTIONS.map((action) => {
                const eff = getGlobalPermEffect(action);
                const effStyle = eff === 'none' ? null : EFFECT_STYLES[eff];
                return (
                  <button
                    key={action}
                    type="button"
                    onClick={() => cycleGlobalPerm(action)}
                    title={`Kliknij, aby przełączyć domyślne uprawnienie dla "${action}"`}
                    className="flex items-center justify-between rounded-[2px] border px-1.5 py-1 text-[10px] transition-colors cursor-pointer"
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
                    <span>{action}</span>
                    <span className="font-bold">{eff === 'none' ? '—' : eff}</span>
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
                placeholder="action"
                className="w-20 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-1.5 py-1 text-[10px] text-[var(--text-primary)] focus:outline-none"
              />
              <input
                type="text"
                value={permResourceDraft}
                onChange={(e) => setPermResourceDraft(e.target.value)}
                placeholder="pattern (np. git *)"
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

      {/* Sekcja 4: Serwery MCP */}
      <section className="border-b border-[var(--border-subtle)] px-4 py-2.5 space-y-2">
        <div className="nodrag flex items-center justify-between gap-2">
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
                      className="text-[var(--text-muted)] hover:text-[var(--status-deny)] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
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

      {/* Sekcja 5: Dostawcy modeli (provider) */}
      <section className="px-4 py-2.5 space-y-2">
        <div className="nodrag flex items-center justify-between gap-2">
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
                    <input
                      type="text"
                      value={prv.providerKey}
                      onChange={(e) =>
                        updateProviderEntry(prv.id, {
                          providerKey: sanitizeSlug(e.target.value, ''),
                        })
                      }
                      placeholder="provider-id"
                      className="w-28 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-primary)] focus:outline-none"
                    />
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
                      className="text-[var(--text-muted)] hover:text-[var(--status-deny)] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      value={prv.baseURL}
                      onChange={(e) =>
                        updateProviderEntry(prv.id, { baseURL: e.target.value })
                      }
                      placeholder="baseURL (https://...)"
                      className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)] focus:text-[var(--text-primary)] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={prv.envVar}
                      onChange={(e) =>
                        updateProviderEntry(prv.id, { envVar: e.target.value })
                      }
                      placeholder="ENV_VAR_KEY"
                      className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)] focus:text-[var(--text-primary)] focus:outline-none"
                    />
                  </div>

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
                    className="w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)] focus:text-[var(--text-primary)] focus:outline-none"
                  />
                </div>
              ))
            )}
          </div>
        )}
      </section>
    </article>
  );
}
