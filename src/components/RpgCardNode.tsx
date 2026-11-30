import { useEffect, useState } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  GripHorizontal,
  Maximize2,
  Minus,
  Palette,
  Plus,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useCanvasActions } from '../context/CanvasActionsContext';
import { HintTooltip } from './HintTooltip';
import { AGENT_HINTS, PERMISSION_HINTS } from '../data/opencodeHints';
import {
  getAvatarById,
  isUnknownAvatarId,
  matchContextualAvatarId,
  shouldApplyMonochromeFilter,
} from '../data/avatarLibrary';
import {
  MODEL_PRESETS,
  NATIVE_OPENCODE_ACTIONS,
  SAFETY_PERMISSION_ACTIONS,
  createId,
  resolveAgentRef,
  sanitizeSlug,
} from '../schema/opencodeAdapter';
import type {
  AgentZone,
  CustomField,
  CustomFieldType,
  OpenCodeFlowNode,
  PermissionEffect,
} from '../types/schema';

const EFFECT_CYCLE: Array<PermissionEffect | null> = ['allow', 'ask', 'deny', null];

const AGENT_COLOR_SWATCHES: Array<{ hex: string; label: string }> = [
  { hex: '#00FF41', label: 'Zielony Fosfor' },
  { hex: '#2CEAA3', label: 'Miętowy HUD' },
  { hex: '#00E5FF', label: 'Cyber Cyjan' },
  { hex: '#38BDF8', label: 'Błękit Sygnałowy' },
  { hex: '#2563EB', label: 'Kobalt' },
  { hex: '#8B5CF6', label: 'Fiolet Sieciowy' },
  { hex: '#FF2A85', label: 'Laser Magenta' },
  { hex: '#FF3355', label: 'Karmazyn Alert' },
  { hex: '#FFB000', label: 'Bursztyn HUD' },
  { hex: '#F3E600', label: 'Cyber Żółć' },
  { hex: '#E2E8F0', label: 'Jasna Stal' },
  { hex: '#64748B', label: 'Łupek' },
];

function shortModelLabel(model: string): string {
  const afterSlash = model.includes('/') ? model.split('/')[1] : model;
  return afterSlash.replace('claude-', '');
}

function parseValidHexColor(raw: string): string | null {
  const trimmed = raw.trim();
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed) ? trimmed : null;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean;
  const r = Number.parseInt(full.slice(0, 2), 16);
  const g = Number.parseInt(full.slice(2, 4), 16);
  const b = Number.parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function RpgCardNode({ id, data, selected }: NodeProps<OpenCodeFlowNode>) {
  const {
    teamSlugByNodeId,
    activeAvatarStyle,
    availableSkills,
    updateCardData,
    duplicateCard,
    deleteCard,
    toggleAgentSkill,
    openPromptModal,
  } = useCanvasActions();
  const [showPrompt, setShowPrompt] = useState(false);
  const [showExtra, setShowExtra] = useState(data.customFields.length > 0);
  const [showColorPalette, setShowColorPalette] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const isSubagent = data.mode === 'subagent';
  const roleZone: AgentZone = isSubagent ? 'subagent' : 'agent';
  const customHex = parseValidHexColor(data.color);

  const zoneAccent = isSubagent ? 'var(--accent-subagent)' : 'var(--accent-agent)';
  const accentColor = customHex ?? zoneAccent;
  const accentSoft = isSubagent ? 'var(--accent-subagent-soft)' : 'var(--accent-agent-soft)';

  const agentTeamSlug = teamSlugByNodeId[id] ?? '';
  const fullRef = resolveAgentRef(data.agentKey, agentTeamSlug);
  const avatar = getAvatarById(data.avatarId, roleZone);
  const isPendingAvatar = isUnknownAvatarId(data.avatarId);

  const validSkillKeys = new Set(availableSkills.map((s) => s.skillKey));
  const assignedSkillKeys = (data.skills ?? []).filter((key) => validSkillKeys.has(key));
  const assignedSkillCount = assignedSkillKeys.length;

  useEffect(() => {
    setAvatarFailed(false);
  }, [avatar.src]);

  // Kontekstowe przypisanie avataru po wpisaniu nazwy i opisu roli (tylko raz, gdy widnieje znak '?')
  useEffect(() => {
    if (!isPendingAvatar) return;
    if (data.agentKey.trim().length < 2 || data.description.trim().length < 3) {
      return;
    }

    const timer = window.setTimeout(() => {
      updateCardData(id, (prev) => {
        if (!isUnknownAvatarId(prev.avatarId)) return prev;
        if (prev.agentKey.trim().length < 2 || prev.description.trim().length < 3) {
          return prev;
        }
        return {
          ...prev,
          avatarId: matchContextualAvatarId({
            name: prev.agentKey,
            description: prev.description,
            role: prev.mode === 'subagent' ? 'subagent' : 'agent',
            style: activeAvatarStyle,
          }),
        };
      });
    }, 550);

    return () => window.clearTimeout(timer);
  }, [
    id,
    isPendingAvatar,
    data.agentKey,
    data.description,
    activeAvatarStyle,
    updateCardData,
  ]);

  const getWildcardEffect = (action: string): PermissionEffect | null => {
    const match = data.permissions.find(
      (r) => r.action === action && (r.resource.trim() === '*' || r.resource.trim() === '')
    );
    return match ? match.effect : null;
  };

  const cycleNativePermission = (action: string) => {
    updateCardData(id, (prev) => {
      const idx = prev.permissions.findIndex(
        (r) => r.action === action && (r.resource.trim() === '*' || r.resource.trim() === '')
      );
      const current = idx >= 0 ? prev.permissions[idx].effect : null;
      const next = EFFECT_CYCLE[(EFFECT_CYCLE.indexOf(current) + 1) % EFFECT_CYCLE.length];

      const filtered = prev.permissions.filter((_, i) => i !== idx);
      if (next) {
        filtered.unshift({
          id: idx >= 0 ? prev.permissions[idx].id : createId('perm'),
          action,
          resource: '*',
          effect: next,
        });
      }
      return { ...prev, permissions: filtered };
    });
  };

  const customRules = data.permissions.filter(
    (r) =>
      (!NATIVE_OPENCODE_ACTIONS.some((n) => n.action === r.action) &&
        !SAFETY_PERMISSION_ACTIONS.some((s) => s.action === r.action)) ||
      (r.resource.trim() !== '*' && r.resource.trim() !== '')
  );

  const addCustomRule = () => {
    updateCardData(id, (prev) => ({
      ...prev,
      permissions: [
        ...prev.permissions,
        { id: createId('perm'), action: 'bash', resource: 'git status *', effect: 'allow' },
      ],
    }));
  };

  const updateRule = (
    ruleId: string,
    patch: Partial<{ action: string; resource: string; effect: PermissionEffect }>
  ) => {
    updateCardData(id, (prev) => ({
      ...prev,
      permissions: prev.permissions.map((r) => (r.id === ruleId ? { ...r, ...patch } : r)),
    }));
  };

  const removeRule = (ruleId: string) => {
    updateCardData(id, (prev) => ({
      ...prev,
      permissions: prev.permissions.filter((r) => r.id !== ruleId),
    }));
  };

  const addCustomField = () => {
    setShowExtra(true);
    updateCardData(id, (prev) => ({
      ...prev,
      customFields: [
        ...prev.customFields,
        { id: createId('fld'), key: `opcja_${prev.customFields.length + 1}`, type: 'string', value: '' },
      ],
    }));
  };

  const updateCustomField = (
    fieldId: string,
    patch: Partial<Pick<CustomField, 'key' | 'type' | 'value'>>
  ) => {
    updateCardData(id, (prev) => ({
      ...prev,
      customFields: prev.customFields.map((fld) => {
        if (fld.id !== fieldId) return fld;
        const nextType: CustomFieldType = patch.type ?? fld.type;
        let nextValue = patch.value !== undefined ? patch.value : fld.value;
        if (patch.type && patch.type !== fld.type) {
          if (nextType === 'number') {
            const parsed = Number(fld.value);
            nextValue = Number.isFinite(parsed) ? parsed : 0;
          } else if (nextType === 'boolean') {
            nextValue = Boolean(fld.value);
          } else {
            nextValue = String(fld.value);
          }
        }
        return {
          ...fld,
          key: patch.key !== undefined ? patch.key : fld.key,
          type: nextType,
          value: nextValue,
        };
      }),
    }));
  };

  const removeCustomField = (fieldId: string) => {
    updateCardData(id, (prev) => ({
      ...prev,
      customFields: prev.customFields.filter((fld) => fld.id !== fieldId),
    }));
  };

  const baseBorderColor = selected ? accentColor : 'var(--border-subtle)';
  const selectedLiftShadow = customHex
    ? `5px 5px 0px ${hexToRgba(customHex, 0.42)}, 0 0 22px ${hexToRgba(customHex, 0.32)}, 0 14px 28px -10px ${hexToRgba(customHex, 0.45)}`
    : '5px 5px 0px rgba(148, 163, 184, 0.34), 0 0 18px rgba(148, 163, 184, 0.22), var(--shadow-card)';

  return (
    <article
      className="relative w-[396px] rounded-[2px] bg-[var(--surface-primary)] text-[var(--text-primary)] transition-[transform,box-shadow] duration-150"
      style={{
        borderStyle: 'solid',
        borderRightWidth: '1px',
        borderBottomWidth: '1px',
        borderLeftWidth: '1px',
        borderTopWidth: customHex ? '3px' : '1px',
        borderRightColor: baseBorderColor,
        borderBottomColor: baseBorderColor,
        borderLeftColor: baseBorderColor,
        borderTopColor: customHex ?? baseBorderColor,
        transform: selected ? 'translate(-2px, -2px)' : 'translate(0, 0)',
        boxShadow: selected ? selectedLiftShadow : 'var(--shadow-card)',
      }}
    >
      {/* Narożne znaczniki celownicze Cyberpunk HUD */}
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

      {/* Port wejściowy (górna krawędź) */}
      <Handle
        type="target"
        position={Position.Top}
        className="!h-3.5 !w-6 !-top-2 !rounded-[2px] !border !transition-transform hover:!scale-110"
        style={{
          backgroundColor: 'var(--surface-primary)',
          borderColor: accentColor,
        }}
      />

      {/* Port wyjściowy (dolna krawędź) */}
      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-3.5 !w-6 !-bottom-2 !rounded-[2px] !border !transition-transform hover:!scale-110"
        style={{
          backgroundColor: accentColor,
          borderColor: 'var(--surface-primary)',
        }}
      />

      {/* Nagłówek karty: lewa kolumna (ścieżka, nazwa, kompaktowy tryb), środek-prawo powiększony avatar, prawy róg akcje */}
      <header className="border-b border-[var(--border-subtle)] px-4 pt-3 pb-3">
        <div className="flex items-start justify-between gap-2.5">
          {/* Lewa kolumna: rola/plik + pole nazwy + kompaktowy wybór trybu pod nazwą */}
          <div className="flex min-w-0 flex-1 flex-col justify-between min-h-[96px]">
            <div>
              <div className="flex items-center gap-1.5 font-mono text-[11px] leading-tight">
                <GripHorizontal className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] cursor-move" />
                <span className="font-semibold uppercase shrink-0" style={{ color: zoneAccent }}>
                  {isSubagent ? 'Subagent' : 'Agent'}
                </span>
                <span aria-hidden="true" className="text-[var(--text-muted)]">
                  ·
                </span>
                <span className="truncate text-[var(--text-secondary)]">
                  {fullRef}.md
                </span>
                <HintTooltip hint={AGENT_HINTS.agentKey} iconClassName="h-3 w-3" />
              </div>

              <input
                type="text"
                value={data.agentKey}
                onChange={(e) =>
                  updateCardData(id, (prev) => ({
                    ...prev,
                    agentKey: sanitizeSlug(e.target.value, ''),
                  }))
                }
                onBlur={() =>
                  updateCardData(id, (prev) => {
                    const nextKey = prev.agentKey.trim()
                      ? sanitizeSlug(prev.agentKey, 'agent')
                      : '';
                    const shouldAssign =
                      isUnknownAvatarId(prev.avatarId) &&
                      nextKey.length >= 2 &&
                      prev.description.trim().length >= 3;
                    return {
                      ...prev,
                      agentKey: nextKey,
                      avatarId: shouldAssign
                        ? matchContextualAvatarId({
                            name: nextKey,
                            description: prev.description,
                            role: prev.mode === 'subagent' ? 'subagent' : 'agent',
                            style: activeAvatarStyle,
                          })
                        : prev.avatarId,
                    };
                  })
                }
                placeholder="nazwa-agenta"
                aria-label="Identyfikator agenta"
                className="nodrag mt-1.5 w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-1 text-base font-bold tracking-wider text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                style={{ fontFamily: 'var(--font-display)' }}
              />
            </div>

            <div className="nodrag mt-1.5 flex items-center gap-1.5">
              <div className="inline-flex items-center rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-0.5 font-mono text-[9px]">
                {(['primary', 'all', 'subagent'] as const).map((m) => {
                  const active = data.mode === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() =>
                        updateCardData(id, (prev) => ({
                          ...prev,
                          mode: m,
                        }))
                      }
                      className="rounded-[1px] px-1.5 py-0.5 uppercase leading-none transition-colors cursor-pointer"
                      style={{
                        backgroundColor: active ? accentSoft : 'transparent',
                        color: active ? zoneAccent : 'var(--text-muted)',
                        fontWeight: active ? 600 : 500,
                      }}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
              <HintTooltip hint={AGENT_HINTS.mode} iconClassName="h-3 w-3" />
            </div>
          </div>

          {/* Powiększony avatar: kliknięcie otwiera okno terminala, na hover unosi się do góry */}
          <button
            type="button"
            onClick={() => openPromptModal(id)}
            title={
              isPendingAvatar
                ? 'Otwórz kartotekę agenta, aby edytować prompt lub wybrać avatar'
                : `${avatar.label} — kliknij, aby otworzyć edycję promptu i avatara`
            }
            aria-label={`Otwórz edycję promptu i avatara (${avatar.label})`}
            className="nodrag relative h-[96px] w-[96px] shrink-0 overflow-hidden rounded-[2px] border bg-black transition-[transform,box-shadow] duration-150 ease-out hover:-translate-y-1 hover:shadow-[0_8px_16px_-4px_rgba(0,0,0,0.65)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] cursor-pointer"
            style={{ borderColor: accentColor }}
          >
            {!avatarFailed ? (
              <img
                src={avatar.src}
                alt={avatar.label}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className={
                  shouldApplyMonochromeFilter(avatar.id)
                    ? 'h-full w-full object-cover grayscale contrast-125'
                    : 'h-full w-full object-cover'
                }
                style={{ imageRendering: 'pixelated' }}
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-[var(--surface-inset)] text-[var(--text-muted)]">
                <User className="h-6 w-6" />
              </div>
            )}
          </button>

          {/* Prawy górny róg: ikony duplikowania i usuwania oraz liczba skilli bezpośrednio pod nimi */}
          <div className="nodrag flex flex-col items-end gap-2 shrink-0">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => duplicateCard(id)}
                title="Duplikuj kartę"
                aria-label="Duplikuj kartę"
                className="rounded-[2px] p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => deleteCard(id)}
                title="Usuń kartę"
                aria-label="Usuń kartę"
                className="rounded-[2px] p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--status-deny)] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>

            <div
              title={`Liczba przypisanych skilli: ${assignedSkillCount}`}
              aria-label={`Liczba przypisanych skilli: ${assignedSkillCount}`}
              className="inline-flex min-w-[26px] items-center justify-center rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-1.5 py-0.5 font-mono text-sm font-bold leading-none tabular-nums"
              style={{
                color: assignedSkillCount > 0 ? accentColor : 'var(--text-muted)',
                borderColor: assignedSkillCount > 0 ? accentColor : 'var(--border-subtle)',
              }}
            >
              {assignedSkillCount}
            </div>
          </div>
        </div>

        {/* Opis agenta na pełnej szerokości poniżej całego bloku nagłówka */}
        <div className="nodrag mt-2.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1">
            <span>description</span>
            <HintTooltip hint={AGENT_HINTS.description} iconClassName="h-3 w-3" />
          </span>
        </div>
        <textarea
          rows={2}
          value={data.description}
          onChange={(e) =>
            updateCardData(id, (prev) => ({ ...prev, description: e.target.value }))
          }
          onBlur={() =>
            updateCardData(id, (prev) => {
              if (
                !isUnknownAvatarId(prev.avatarId) ||
                prev.agentKey.trim().length < 2 ||
                prev.description.trim().length < 3
              ) {
                return prev;
              }
              return {
                ...prev,
                avatarId: matchContextualAvatarId({
                  name: prev.agentKey,
                  description: prev.description,
                  role: prev.mode === 'subagent' ? 'subagent' : 'agent',
                  style: activeAvatarStyle,
                }),
              };
            })
          }
          placeholder="description: opisz rolę agenta (nazwa + opis dobiorą avatar)..."
          aria-label="Opis agenta (description)"
          className="nodrag mt-1 w-full resize-none rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-1.5 text-xs leading-relaxed text-[var(--text-secondary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:text-[var(--text-primary)] focus:outline-none"
        />
      </header>

      {/* Sekcja 1: Model, parametry liczbowe i flagi OpenCode */}
      <div className="space-y-3 border-b border-[var(--border-subtle)] px-4 py-3">
        <div>
          <div className="mb-1 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <span>model (provider/model)</span>
              <HintTooltip hint={AGENT_HINTS.model} iconClassName="h-3 w-3" />
            </span>
            {data.model && (
              <button
                type="button"
                onClick={() => updateCardData(id, (prev) => ({ ...prev, model: '' }))}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                dziedzicz
              </button>
            )}
          </div>
          <input
            type="text"
            value={data.model}
            onChange={(e) =>
              updateCardData(id, (prev) => ({ ...prev, model: e.target.value }))
            }
            placeholder="np. anthropic/claude-sonnet-5-5#high"
            aria-label="Model LLM"
            className="nodrag w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
          <div className="nodrag mt-1.5 flex flex-wrap gap-1">
            {MODEL_PRESETS.map((preset) => {
              const active = data.model === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() =>
                    updateCardData(id, (prev) => ({
                      ...prev,
                      model: prev.model === preset ? '' : preset,
                    }))
                  }
                  className="rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] transition-colors cursor-pointer"
                  style={{
                    borderColor: active ? zoneAccent : 'var(--border-subtle)',
                    backgroundColor: active ? accentSoft : 'var(--surface-inset)',
                    color: active ? zoneAccent : 'var(--text-muted)',
                  }}
                >
                  {shortModelLabel(preset)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Parametry liczbowe: temperature, top_p, steps */}
        <div className="nodrag grid grid-cols-3 gap-1.5">
          <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-1.5">
            <div className="flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1">
                <span>temp</span>
                <HintTooltip hint={AGENT_HINTS.temperature} iconClassName="h-2.5 w-2.5" />
              </span>
              <button
                type="button"
                onClick={() =>
                  updateCardData(id, (prev) => ({
                    ...prev,
                    temperature: prev.temperature === null ? 0.2 : null,
                  }))
                }
                className="text-[10px] uppercase cursor-pointer"
                style={{ color: data.temperature !== null ? zoneAccent : 'var(--text-muted)' }}
              >
                {data.temperature !== null ? 'on' : 'off'}
              </button>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <button
                type="button"
                disabled={data.temperature === null}
                onClick={() =>
                  updateCardData(id, (prev) => ({
                    ...prev,
                    temperature:
                      prev.temperature !== null
                        ? Math.max(0, Math.round((prev.temperature - 0.1) * 10) / 10)
                        : 0.2,
                  }))
                }
                className="p-0.5 text-[var(--text-secondary)] disabled:opacity-30 cursor-pointer"
                aria-label="Zmniejsz temperature"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="font-mono text-xs font-semibold tabular-nums">
                {data.temperature !== null ? data.temperature.toFixed(1) : '—'}
              </span>
              <button
                type="button"
                disabled={data.temperature === null}
                onClick={() =>
                  updateCardData(id, (prev) => ({
                    ...prev,
                    temperature:
                      prev.temperature !== null
                        ? Math.min(1, Math.round((prev.temperature + 0.1) * 10) / 10)
                        : 0.2,
                  }))
                }
                className="p-0.5 text-[var(--text-secondary)] disabled:opacity-30 cursor-pointer"
                aria-label="Zwiększ temperature"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
          </div>

          <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-1.5">
            <div className="flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1">
                <span>top_p</span>
                <HintTooltip hint={AGENT_HINTS.top_p} iconClassName="h-2.5 w-2.5" />
              </span>
              <button
                type="button"
                onClick={() =>
                  updateCardData(id, (prev) => ({
                    ...prev,
                    top_p: prev.top_p === null ? 0.9 : null,
                  }))
                }
                className="text-[10px] uppercase cursor-pointer"
                style={{ color: data.top_p !== null ? zoneAccent : 'var(--text-muted)' }}
              >
                {data.top_p !== null ? 'on' : 'off'}
              </button>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <button
                type="button"
                disabled={data.top_p === null}
                onClick={() =>
                  updateCardData(id, (prev) => ({
                    ...prev,
                    top_p:
                      prev.top_p !== null
                        ? Math.max(0.1, Math.round((prev.top_p - 0.05) * 100) / 100)
                        : 0.9,
                  }))
                }
                className="p-0.5 text-[var(--text-secondary)] disabled:opacity-30 cursor-pointer"
                aria-label="Zmniejsz top_p"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="font-mono text-xs font-semibold tabular-nums">
                {data.top_p !== null ? data.top_p.toFixed(2) : '—'}
              </span>
              <button
                type="button"
                disabled={data.top_p === null}
                onClick={() =>
                  updateCardData(id, (prev) => ({
                    ...prev,
                    top_p:
                      prev.top_p !== null
                        ? Math.min(1, Math.round((prev.top_p + 0.05) * 100) / 100)
                        : 0.9,
                  }))
                }
                className="p-0.5 text-[var(--text-secondary)] disabled:opacity-30 cursor-pointer"
                aria-label="Zwiększ top_p"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
          </div>

          <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-1.5">
            <div className="flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1">
                <span>steps</span>
                <HintTooltip hint={AGENT_HINTS.steps} iconClassName="h-2.5 w-2.5" />
              </span>
              <button
                type="button"
                onClick={() =>
                  updateCardData(id, (prev) => ({
                    ...prev,
                    steps: prev.steps === null ? 25 : null,
                  }))
                }
                className="text-[10px] uppercase cursor-pointer"
                style={{ color: data.steps !== null ? zoneAccent : 'var(--text-muted)' }}
              >
                {data.steps !== null ? 'on' : 'off'}
              </button>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <button
                type="button"
                disabled={data.steps === null}
                onClick={() =>
                  updateCardData(id, (prev) => ({
                    ...prev,
                    steps: prev.steps !== null ? Math.max(1, prev.steps - 5) : 25,
                  }))
                }
                className="p-0.5 text-[var(--text-secondary)] disabled:opacity-30 cursor-pointer"
                aria-label="Zmniejsz steps"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="font-mono text-xs font-semibold tabular-nums">
                {data.steps !== null ? data.steps : '—'}
              </span>
              <button
                type="button"
                disabled={data.steps === null}
                onClick={() =>
                  updateCardData(id, (prev) => ({
                    ...prev,
                    steps: prev.steps !== null ? prev.steps + 5 : 25,
                  }))
                }
                className="p-0.5 text-[var(--text-secondary)] disabled:opacity-30 cursor-pointer"
                aria-label="Zwiększ steps"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>

        {/* Flagi hidden / disable z podpowiedziami + pole color #hex */}
        <div className="nodrag space-y-1">
          <div className="flex items-center gap-1.5 font-mono text-[11px]">
            <button
              type="button"
              onClick={() =>
                updateCardData(id, (prev) => ({ ...prev, hidden: !prev.hidden }))
              }
              className="flex flex-1 items-center justify-between gap-1 rounded-[2px] border px-2 py-1 transition-colors cursor-pointer"
              style={{
                borderColor: data.hidden ? 'var(--status-ask)' : 'var(--border-subtle)',
                backgroundColor: 'var(--surface-inset)',
              }}
            >
              <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                <span>hidden</span>
                <HintTooltip asSpan hint={AGENT_HINTS.hidden} iconClassName="h-3 w-3" />
              </span>
              <span
                style={{
                  color: data.hidden ? 'var(--status-ask)' : 'var(--text-muted)',
                }}
              >
                {data.hidden ? 'true' : 'false'}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                updateCardData(id, (prev) => ({ ...prev, disable: !prev.disable }))
              }
              className="flex flex-1 items-center justify-between gap-1 rounded-[2px] border px-2 py-1 transition-colors cursor-pointer"
              style={{
                borderColor: data.disable ? 'var(--status-deny)' : 'var(--border-subtle)',
                backgroundColor: 'var(--surface-inset)',
              }}
            >
              <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                <span>disable</span>
                <HintTooltip asSpan hint={AGENT_HINTS.disable} iconClassName="h-3 w-3" />
              </span>
              <span
                style={{
                  color: data.disable ? 'var(--status-deny)' : 'var(--text-muted)',
                }}
              >
                {data.disable ? 'true' : 'false'}
              </span>
            </button>

            <div className="relative">
              <div
                className="flex w-28 items-center gap-1 rounded-[2px] border bg-[var(--surface-inset)] px-1.5 py-1"
                style={{
                  borderColor: customHex ?? 'var(--border-subtle)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowColorPalette((prev) => !prev)}
                  title="Wybierz kolor z palety"
                  aria-label="Otwórz paletę kolorów"
                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[1px] border border-[var(--border-strong)] transition-transform hover:scale-110 cursor-pointer"
                  style={{
                    backgroundColor: customHex ?? 'var(--surface-primary)',
                  }}
                >
                  {!customHex && (
                    <Palette className="h-2.5 w-2.5 text-[var(--text-muted)]" />
                  )}
                </button>
                <input
                  type="text"
                  value={data.color}
                  onChange={(e) =>
                    updateCardData(id, (prev) => ({ ...prev, color: e.target.value }))
                  }
                  placeholder="#hex"
                  aria-label="Kolor karty i TUI"
                  className="min-w-0 w-full bg-transparent text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                />
                <HintTooltip hint={AGENT_HINTS.color} iconClassName="h-3 w-3" />
              </div>

              {showColorPalette && (
                <div
                  className="nodrag nopan absolute right-0 top-full z-50 mt-1.5 w-56 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-2.5 shadow-2xl"
                  onMouseLeave={() => setShowColorPalette(false)}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                      Paleta kolorów
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowColorPalette(false)}
                      aria-label="Zamknij paletę kolorów"
                      className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="grid grid-cols-6 gap-1.5">
                    {AGENT_COLOR_SWATCHES.map((swatch) => {
                      const isCurrent =
                        customHex?.toUpperCase() === swatch.hex.toUpperCase();
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          title={`${swatch.label} (${swatch.hex})`}
                          aria-label={`${swatch.label} (${swatch.hex})`}
                          onClick={() => {
                            updateCardData(id, (prev) => ({
                              ...prev,
                              color: swatch.hex,
                            }));
                            setShowColorPalette(false);
                          }}
                          className="h-6 w-full rounded-[2px] border transition-transform hover:scale-110 cursor-pointer"
                          style={{
                            backgroundColor: swatch.hex,
                            borderColor: isCurrent
                              ? 'var(--text-primary)'
                              : 'rgba(255, 255, 255, 0.2)',
                            boxShadow: isCurrent
                              ? '0 0 0 1px var(--text-primary)'
                              : undefined,
                          }}
                        />
                      );
                    })}
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2">
                    <label className="inline-flex items-center gap-1.5 font-mono text-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer">
                      <input
                        type="color"
                        value={customHex ?? '#00FF41'}
                        onChange={(e) =>
                          updateCardData(id, (prev) => ({
                            ...prev,
                            color: e.target.value.toUpperCase(),
                          }))
                        }
                        className="h-5 w-6 cursor-pointer rounded-[2px] border border-[var(--border-strong)] bg-transparent p-0"
                      />
                      <span>Dowolny kolor</span>
                    </label>

                    {data.color && (
                      <button
                        type="button"
                        onClick={() => {
                          updateCardData(id, (prev) => ({ ...prev, color: '' }));
                          setShowColorPalette(false);
                        }}
                        className="rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--status-deny)] cursor-pointer"
                      >
                        Resetuj
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 px-0.5 text-[10px] text-[var(--text-muted)]">
            <span>hidden: ukrywa w menu @</span>
            <span>disable: wyłącza agenta</span>
          </div>
        </div>
      </div>

      {/* Sekcja 2: Klikalna macierz uprawnień OpenCode (permissions) */}
      <div className="space-y-2.5 border-b border-[var(--border-subtle)] px-4 py-3">
        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1">
            <span>permissions (allow → ask → deny)</span>
            <HintTooltip hint={AGENT_HINTS.permissionsSection} iconClassName="h-3 w-3" />
          </span>
          <button
            type="button"
            onClick={addCustomRule}
            className="nodrag inline-flex items-center gap-0.5 hover:underline cursor-pointer"
            style={{ color: zoneAccent }}
          >
            <Plus className="h-3 w-3" />
            <span>reguła</span>
          </button>
        </div>

        <div className="nodrag grid grid-cols-4 gap-1">
          {NATIVE_OPENCODE_ACTIONS.map((item) => {
            const effect = getWildcardEffect(item.action);
            const effectColor =
              effect === 'allow'
                ? 'var(--status-allow)'
                : effect === 'ask'
                  ? 'var(--status-ask)'
                  : effect === 'deny'
                    ? 'var(--status-deny)'
                    : 'var(--text-muted)';
            const permHint = PERMISSION_HINTS[item.action];

            return (
              <button
                key={item.action}
                type="button"
                onClick={() => cycleNativePermission(item.action)}
                className="flex flex-col items-center rounded-[2px] border px-1 py-1 font-mono transition-colors cursor-pointer"
                style={{
                  borderColor: effect ? effectColor : 'var(--border-subtle)',
                  backgroundColor: 'var(--surface-inset)',
                }}
              >
                <span className="inline-flex max-w-full items-center gap-0.5 text-[10px] text-[var(--text-primary)]">
                  <span className="truncate">{item.label}</span>
                  {permHint && (
                    <HintTooltip asSpan hint={permHint} iconClassName="h-2.5 w-2.5" />
                  )}
                </span>
                <span
                  className="text-[9px] font-semibold uppercase"
                  style={{ color: effectColor }}
                >
                  {effect ?? '—'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Strażniki bezpieczeństwa OpenCode (external_directory, doom_loop) */}
        <div className="nodrag space-y-1">
          <div className="font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)]">
            Strażniki bezpieczeństwa
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {SAFETY_PERMISSION_ACTIONS.map((guard) => {
              const effect = getWildcardEffect(guard.action);
              const effectColor =
                effect === 'allow'
                  ? 'var(--status-allow)'
                  : effect === 'ask'
                    ? 'var(--status-ask)'
                    : effect === 'deny'
                      ? 'var(--status-deny)'
                      : 'var(--text-muted)';
              const guardHint = PERMISSION_HINTS[guard.action];

              return (
                <button
                  key={guard.action}
                  type="button"
                  onClick={() => cycleNativePermission(guard.action)}
                  className="flex items-center justify-between gap-1 rounded-[2px] border px-2 py-1 font-mono text-[10px] transition-colors cursor-pointer"
                  style={{
                    borderColor: effect ? effectColor : 'var(--border-subtle)',
                    backgroundColor: 'var(--surface-inset)',
                  }}
                >
                  <span className="inline-flex min-w-0 items-center gap-1 text-[var(--text-primary)]">
                    <span className="truncate">{guard.label}</span>
                    {guardHint && (
                      <HintTooltip asSpan hint={guardHint} iconClassName="h-2.5 w-2.5" />
                    )}
                  </span>
                  <span
                    className="shrink-0 text-[9px] font-semibold uppercase"
                    style={{ color: effectColor }}
                  >
                    {effect ?? '—'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {customRules.length > 0 && (
          <div className="nodrag space-y-1 pt-1">
            {customRules.map((rule) => {
              const effColor =
                rule.effect === 'allow'
                  ? 'var(--status-allow)'
                  : rule.effect === 'ask'
                    ? 'var(--status-ask)'
                    : 'var(--status-deny)';
              return (
                <div
                  key={rule.id}
                  className="flex items-center gap-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-1.5 py-1 font-mono text-[11px]"
                >
                  <input
                    type="text"
                    value={rule.action}
                    onChange={(e) => updateRule(rule.id, { action: e.target.value })}
                    placeholder="action"
                    className="w-16 min-w-0 bg-transparent text-[var(--text-primary)] focus:outline-none"
                  />
                  <span className="text-[var(--text-muted)]">:</span>
                  <input
                    type="text"
                    value={rule.resource}
                    onChange={(e) => updateRule(rule.id, { resource: e.target.value })}
                    placeholder="*"
                    className="min-w-0 flex-1 bg-transparent text-[var(--text-secondary)] focus:outline-none"
                  />
                  <select
                    value={rule.effect}
                    onChange={(e) =>
                      updateRule(rule.id, {
                        effect: e.target.value as PermissionEffect,
                      })
                    }
                    className="rounded-[2px] bg-[var(--surface-primary)] px-1 py-0.5 text-[10px] font-semibold uppercase focus:outline-none cursor-pointer"
                    style={{ color: effColor }}
                  >
                    <option value="allow">allow</option>
                    <option value="ask">ask</option>
                    <option value="deny">deny</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => removeRule(rule.id)}
                    aria-label="Usuń regułę"
                    className="text-[var(--text-muted)] hover:text-[var(--status-deny)] cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Sekcja 2B: Skille projektu przypisane do agenta */}
      <div className="space-y-2 border-b border-[var(--border-subtle)] px-4 py-2.5">
        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1">
            <span>Skille projektu</span>
            <HintTooltip hint={AGENT_HINTS.skillsSection} iconClassName="h-3 w-3" />
          </span>
          <span className="tabular-nums">
            {assignedSkillCount}/{availableSkills.length}
          </span>
        </div>

        {availableSkills.length === 0 ? (
          <div className="rounded-[2px] border border-dashed border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--text-muted)]">
            Brak zdefiniowanych skilli — przełącz widok na „Skille”, aby dodać nowe.
          </div>
        ) : (
          <div className="nodrag flex flex-wrap gap-1.5">
            {availableSkills.map((skill) => {
              const isAssigned = assignedSkillKeys.includes(skill.skillKey);
              return (
                <button
                  key={skill.nodeId}
                  type="button"
                  onClick={() => toggleAgentSkill(id, skill.skillKey)}
                  title={skill.description || `Przełącz skill ${skill.skillKey}`}
                  aria-pressed={isAssigned}
                  className="inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-1 font-mono text-[11px] transition-colors cursor-pointer"
                  style={{
                    borderColor: isAssigned ? accentColor : 'var(--border-subtle)',
                    backgroundColor: isAssigned ? accentSoft : 'var(--surface-inset)',
                    color: isAssigned ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  <span
                    className="flex h-3.5 w-3.5 items-center justify-center rounded-[1px] border"
                    style={{
                      borderColor: isAssigned ? accentColor : 'var(--border-strong)',
                      backgroundColor: isAssigned ? accentColor : 'transparent',
                      color: isAssigned ? 'var(--surface-primary)' : 'transparent',
                    }}
                  >
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                  </span>
                  <span className="truncate max-w-[150px]">{skill.skillKey}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Sekcja 3: Prompt systemowy (treść pliku .md) + Własne pola */}
      <div className="px-4 py-2.5 space-y-2">
        <div className="nodrag flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowPrompt((prev) => !prev)}
              className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {showPrompt ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              <span>Prompt Markdown ({data.prompt.length} zn.)</span>
            </button>

            <HintTooltip hint={AGENT_HINTS.promptSection} iconClassName="h-3 w-3" />

            <button
              type="button"
              onClick={() => openPromptModal(id)}
              title="Otwórz edytor promptu w dużym oknie modalnym"
              aria-label="Otwórz edytor promptu w dużym oknie modalnym"
              className="ml-0.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-1 text-[var(--text-muted)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
            >
              <Maximize2 className="h-3 w-3" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowExtra((prev) => !prev)}
              className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {showExtra ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              <span>Własne pola ({data.customFields.length})</span>
            </button>
            <HintTooltip hint={AGENT_HINTS.customFieldsSection} iconClassName="h-3 w-3" />
          </div>
        </div>

        {showPrompt && (
          <div className="nodrag relative">
            <textarea
              rows={4}
              value={data.prompt}
              onChange={(e) =>
                updateCardData(id, (prev) => ({ ...prev, prompt: e.target.value }))
              }
              placeholder="Treść instrukcji systemowej zapisywana poniżej --- w pliku .md (lub jako prompt w opencode.json)..."
              className="w-full resize-y rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-2 pr-8 font-mono text-[11px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => openPromptModal(id)}
              title="Powiększ do dużego okna edytora promptu"
              aria-label="Powiększ do dużego okna edytora promptu"
              className="absolute right-1.5 top-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)]/90 p-1 text-[var(--text-muted)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
            >
              <Maximize2 className="h-3 w-3" />
            </button>
          </div>
        )}

        {showExtra && (
          <div className="nodrag space-y-1.5 pt-1">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                Dodatkowe klucze JSON / YAML
              </span>
              <button
                type="button"
                onClick={addCustomField}
                className="inline-flex items-center gap-0.5 font-mono text-[11px] hover:underline cursor-pointer"
                style={{ color: zoneAccent }}
              >
                <Plus className="h-3 w-3" />
                <span>Dodaj</span>
              </button>
            </div>

            {data.customFields.map((field) => (
              <div
                key={field.id}
                className="flex items-center gap-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-1 font-mono text-[11px]"
              >
                <input
                  type="text"
                  value={field.key}
                  onChange={(e) => updateCustomField(field.id, { key: e.target.value })}
                  placeholder="klucz"
                  className="w-24 min-w-0 bg-transparent text-[var(--text-primary)] focus:outline-none"
                />
                <select
                  value={field.type}
                  onChange={(e) =>
                    updateCustomField(field.id, {
                      type: e.target.value as CustomFieldType,
                    })
                  }
                  className="rounded-[2px] bg-[var(--surface-primary)] px-1 py-0.5 text-[10px] text-[var(--text-secondary)] focus:outline-none cursor-pointer"
                >
                  <option value="string">txt</option>
                  <option value="number">num</option>
                  <option value="boolean">bool</option>
                </select>
                {field.type === 'boolean' ? (
                  <button
                    type="button"
                    onClick={() =>
                      updateCustomField(field.id, { value: !Boolean(field.value) })
                    }
                    className="flex-1 text-left cursor-pointer"
                    style={{
                      color: field.value ? 'var(--status-allow)' : 'var(--text-muted)',
                    }}
                  >
                    {field.value ? 'true' : 'false'}
                  </button>
                ) : (
                  <input
                    type={field.type === 'number' ? 'number' : 'text'}
                    value={String(field.value)}
                    onChange={(e) =>
                      updateCustomField(field.id, {
                        value:
                          field.type === 'number'
                            ? Number(e.target.value || 0)
                            : e.target.value,
                      })
                    }
                    placeholder="wartość"
                    className="min-w-0 flex-1 bg-transparent text-[var(--text-secondary)] focus:text-[var(--text-primary)] focus:outline-none tabular-nums"
                  />
                )}
                <button
                  type="button"
                  onClick={() => removeCustomField(field.id)}
                  aria-label="Usuń własne pole"
                  className="text-[var(--text-muted)] hover:text-[var(--status-deny)] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
