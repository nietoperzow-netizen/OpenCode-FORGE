import { useState } from 'react';
import type { NodeProps } from '@xyflow/react';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  GripHorizontal,
  Maximize2,
  Palette,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useCanvasActions } from '../context/CanvasActionsContext';
import { SKILL_HINTS } from '../data/opencodeHints';
import { sanitizeSlug } from '../schema/opencodeAdapter';
import type { OpenCodeSkillFlowNode } from '../types/schema';
import { HintTooltip } from './HintTooltip';

const SKILL_COLOR_SWATCHES: Array<{ hex: string; label: string }> = [
  { hex: '#00FF41', label: 'Zielony Fosfor' },
  { hex: '#2CEAA3', label: 'Miętowy HUD' },
  { hex: '#00E5FF', label: 'Cyber Cyjan' },
  { hex: '#38BDF8', label: 'Błękit Sygnałowy' },
  { hex: '#8B5CF6', label: 'Fiolet Sieciowy' },
  { hex: '#FF2A85', label: 'Laser Magenta' },
  { hex: '#FFB000', label: 'Bursztyn HUD' },
  { hex: '#E2E8F0', label: 'Jasna Stal' },
];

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

export function SkillCardNode({ id, data, selected }: NodeProps<OpenCodeSkillFlowNode>) {
  const { updateSkillData, duplicateSkill, deleteSkill, openSkillModal } =
    useCanvasActions();
  const [triggerDraft, setTriggerDraft] = useState('');
  const [showContent, setShowContent] = useState(true);
  const [showColorPalette, setShowColorPalette] = useState(false);

  const customHex = parseValidHexColor(data.color);
  const accentColor = customHex ?? 'var(--accent-skill)';
  const cleanKey = sanitizeSlug(data.skillKey, 'skill');

  const baseBorderColor = selected ? accentColor : 'var(--border-subtle)';
  const selectedLiftShadow = customHex
    ? `5px 5px 0px ${hexToRgba(customHex, 0.42)}, 0 0 22px ${hexToRgba(customHex, 0.32)}, 0 14px 28px -10px ${hexToRgba(customHex, 0.45)}`
    : '5px 5px 0px rgba(148, 163, 184, 0.34), 0 0 18px rgba(148, 163, 184, 0.22), var(--shadow-card)';

  const handleAddTrigger = () => {
    const clean = triggerDraft.trim();
    if (!clean) return;
    updateSkillData(id, (prev) => {
      if (prev.triggers.some((t) => t.toLowerCase() === clean.toLowerCase())) {
        return prev;
      }
      return {
        ...prev,
        triggers: [...prev.triggers, clean],
      };
    });
    setTriggerDraft('');
  };

  const handleRemoveTrigger = (index: number) => {
    updateSkillData(id, (prev) => ({
      ...prev,
      triggers: prev.triggers.filter((_, idx) => idx !== index),
    }));
  };

  return (
    <article
      className="relative w-[396px] select-none rounded-[2px] bg-[var(--surface-primary)] text-[var(--text-primary)] transition-[transform,box-shadow] duration-150"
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
      {/* Narożne znaczniki celownicze HUD */}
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

      {/* Nagłówek karty SKILL */}
      <header className="border-b border-[var(--border-subtle)] px-4 pt-3 pb-3">
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 font-mono text-[11px] leading-tight">
              <GripHorizontal className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] cursor-move" />
              <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} />
              <span className="font-semibold uppercase shrink-0" style={{ color: accentColor }}>
                SKILL
              </span>
              <span aria-hidden="true" className="text-[var(--text-muted)]">
                ·
              </span>
              <span className="truncate text-[var(--text-secondary)]">
                skills/{cleanKey}/SKILL.md
              </span>
              <HintTooltip hint={SKILL_HINTS.skillKey} />
            </div>

            <input
              type="text"
              value={data.skillKey}
              onChange={(e) =>
                updateSkillData(id, (prev) => ({
                  ...prev,
                  skillKey: sanitizeSlug(e.target.value, ''),
                }))
              }
              onBlur={() =>
                updateSkillData(id, (prev) => ({
                  ...prev,
                  skillKey: sanitizeSlug(prev.skillKey, 'skill'),
                }))
              }
              placeholder="nazwa-skilla"
              aria-label="Identyfikator skilla"
              className="nodrag cursor-text mt-1.5 w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-1 text-base font-bold tracking-wider text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              style={{ fontFamily: 'var(--font-display)' }}
            />
          </div>

          <div className="nodrag flex items-center gap-1 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowColorPalette((prev) => !prev)}
                title="Kolor akcentu karty skilla"
                aria-label="Kolor akcentu karty skilla"
                className="rounded-[2px] p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <Palette className="h-3.5 w-3.5" style={customHex ? { color: customHex } : undefined} />
              </button>

              {showColorPalette && (
                <div className="absolute right-0 top-full z-40 mt-1.5 w-48 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-2 shadow-2xl">
                  <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
                    <span>Akcent karty</span>
                    {data.color && (
                      <button
                        type="button"
                        onClick={() => {
                          updateSkillData(id, (prev) => ({ ...prev, color: '' }));
                          setShowColorPalette(false);
                        }}
                        className="hover:text-[var(--status-deny)] cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {SKILL_COLOR_SWATCHES.map((swatch) => (
                      <button
                        key={swatch.hex}
                        type="button"
                        title={swatch.label}
                        onClick={() => {
                          updateSkillData(id, (prev) => ({ ...prev, color: swatch.hex }));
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
              onClick={() => duplicateSkill(id)}
              title="Duplikuj skill"
              aria-label="Duplikuj skill"
              className="rounded-[2px] p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => deleteSkill(id)}
              title="Usuń skill"
              aria-label="Usuń skill"
              className="rounded-[2px] p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--status-deny)] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Opis skilla (description) używany przez OpenCode przy wyszukiwaniu skilli */}
        <div className="mt-2.5 flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
          <span>description</span>
          <HintTooltip hint={SKILL_HINTS.description} />
        </div>
        <textarea
          rows={2}
          value={data.description}
          onChange={(e) =>
            updateSkillData(id, (prev) => ({ ...prev, description: e.target.value }))
          }
          placeholder="description: kiedy agent powinien użyć tego skilla..."
          aria-label="Opis skilla (description)"
          className="nodrag cursor-text mt-1 w-full resize-none rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-1.5 text-xs leading-relaxed text-[var(--text-secondary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:text-[var(--text-primary)] focus:outline-none"
        />
      </header>

      {/* Sekcja 1: Triggery wywołania */}
      <div className="space-y-2 border-b border-[var(--border-subtle)] px-4 py-3">
        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1">
            <span>Triggery wywołania (triggers)</span>
            <HintTooltip hint={SKILL_HINTS.triggers} />
          </span>
          <span className="tabular-nums">{data.triggers.length}</span>
        </div>

        {data.triggers.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {data.triggers.map((trigger, index) => (
              <span
                key={`${trigger}_${index}`}
                className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-inset)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-primary)]"
              >
                <span>{trigger}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveTrigger(index)}
                  aria-label={`Usuń trigger ${trigger}`}
                  className="nodrag text-[var(--text-muted)] hover:text-[var(--status-deny)] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={triggerDraft}
            onChange={(e) => setTriggerDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddTrigger();
              }
            }}
            placeholder="np. review, deploy, security..."
            aria-label="Dodaj nowy trigger wywołania"
            className="nodrag cursor-text min-w-0 flex-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddTrigger}
            disabled={!triggerDraft.trim()}
            className="nodrag inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-inset)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] disabled:opacity-40 cursor-pointer shrink-0"
          >
            <Plus className="h-3 w-3" />
            <span>Dodaj</span>
          </button>
        </div>
      </div>

      {/* Sekcja 2: Treść instrukcji SKILL.md */}
      <div className="px-4 py-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowContent((prev) => !prev)}
              className="nodrag inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {showContent ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              <span>Instrukcje SKILL.md ({data.content.length} zn.)</span>
            </button>

            <button
              type="button"
              onClick={() => openSkillModal(id)}
              title="Otwórz edytor skilla w dużym oknie modalnym"
              aria-label="Otwórz edytor skilla w dużym oknie modalnym"
              className="nodrag rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-1 text-[var(--text-muted)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
            >
              <Maximize2 className="h-3 w-3" />
            </button>
            <HintTooltip hint={SKILL_HINTS.content} />
          </div>

          <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
            YAML + Markdown
          </span>
        </div>

        {showContent && (
          <div className="relative">
            <textarea
              rows={5}
              value={data.content}
              onChange={(e) =>
                updateSkillData(id, (prev) => ({ ...prev, content: e.target.value }))
              }
              placeholder="# Nazwa skilla&#10;&#10;Opisz instrukcje i kroki procedury dla OpenCode..."
              aria-label="Treść Markdown pliku SKILL.md"
              className="nodrag cursor-text w-full resize-y rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-2 pr-8 font-mono text-[11px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => openSkillModal(id)}
              title="Powiększ do dużego okna edytora skilla"
              aria-label="Powiększ do dużego okna edytora skilla"
              className="nodrag absolute right-1.5 top-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)]/90 p-1 text-[var(--text-muted)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
            >
              <Maximize2 className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
