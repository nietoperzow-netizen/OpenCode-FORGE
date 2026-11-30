import { useState } from 'react';
import {
  BookOpen,
  FileCode2,
  FileJson,
  FolderPlus,
  HelpCircle,
  Magnet,
  Maximize2,
  PackageOpen,
  Palette,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Users,
} from 'lucide-react';
import {
  AVATAR_STYLE_OPTIONS,
  type AvatarStyleFilter,
} from '../data/avatarLibrary';
import { useI18n } from '../i18n';
import { THEME_PALETTES, type ThemeId } from '../theme/palettes';
import type { WorkspaceMode } from '../types/schema';

interface TopToolbarProps {
  activeTheme: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
  activeAvatarStyle: AvatarStyleFilter;
  onChangeAvatarStyle: (style: AvatarStyleFilter) => void;
  teamZoneCount: number;
  onAddTeamZone: () => void;
  workspaceMode: WorkspaceMode;
  onChangeWorkspaceMode: (mode: WorkspaceMode) => void;
  agentTotalCount: number;
  skillCount: number;
  snapEnabled: boolean;
  onToggleSnap: () => void;
  onFitView: () => void;
  onOpenHelp: () => void;
  onExportZip: () => void;
  isOutputDrawerOpen: boolean;
  onToggleOutputDrawer: () => void;
  isImportDrawerOpen: boolean;
  onToggleImportDrawer: () => void;
  isOptionsDrawerOpen: boolean;
  onToggleOptionsDrawer: () => void;
}

export function TopToolbar({
  activeTheme,
  onChangeTheme,
  activeAvatarStyle,
  onChangeAvatarStyle,
  teamZoneCount,
  onAddTeamZone,
  workspaceMode,
  onChangeWorkspaceMode,
  agentTotalCount,
  skillCount,
  snapEnabled,
  onToggleSnap,
  onFitView,
  onOpenHelp,
  onExportZip,
  isOutputDrawerOpen,
  onToggleOutputDrawer,
  isImportDrawerOpen,
  onToggleImportDrawer,
  isOptionsDrawerOpen,
  onToggleOptionsDrawer,
}: TopToolbarProps) {
  const { t } = useI18n();
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [teamHelpOpen, setTeamHelpOpen] = useState(false);

  return (
    <header className="relative z-30 flex h-14 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--surface-primary)] px-4">
      {/* Strefa 1: Nazwa OPENCODE FORGE oraz przycisk Obszaru zespołu (widoczny wyłącznie w przestrzeni Agenci) */}
      <div className="flex items-center gap-4 shrink-0">
        <div className="flex flex-col leading-none shrink-0">
          <span
            className="text-base font-bold tracking-wider uppercase text-[var(--text-primary)] whitespace-nowrap"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {t('app.title')}
          </span>
          <span className="mt-0.5 font-mono text-[10px] font-medium text-[var(--text-muted)] tabular-nums">
            v0.12.1
          </span>
        </div>

        {workspaceMode === 'agents' && (
          <div className="relative hidden lg:flex items-center gap-1">
            <button
              type="button"
              onClick={onAddTeamZone}
              title="Dodaj nowy obszar zespołu na płótno (.opencode/agents/<zespół>/)"
              className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-inset)] px-2.5 py-1.5 font-mono text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--surface-hover)] hover:text-[var(--accent-primary)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderPlus className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span>{t('toolbar.team.addZone')}</span>
              {teamZoneCount > 0 && (
                <span className="ml-0.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-1 py-0.2 text-[10px] text-[var(--text-muted)] tabular-nums">
                  {teamZoneCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setTeamHelpOpen((prev) => !prev)}
              onMouseEnter={() => setTeamHelpOpen(true)}
              onMouseLeave={() => setTeamHelpOpen(false)}
              aria-label="Jak działają obszary zespołów?"
              title="Jak działają obszary zespołów w OpenCode?"
              className="rounded-[2px] p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--accent-primary)] cursor-pointer"
            >
              <HelpCircle className="h-3.5 w-3.5" />
            </button>

            {teamHelpOpen && (
              <div
                onMouseEnter={() => setTeamHelpOpen(true)}
                onMouseLeave={() => setTeamHelpOpen(false)}
                className="absolute left-0 top-full z-50 mt-2 w-84 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-3 text-[11px] leading-relaxed text-[var(--text-secondary)] shadow-2xl"
              >
                <div className="font-mono text-[11px] font-semibold text-[var(--text-primary)]">
                  Obszary zespołów i delegacja grupowa
                </div>
                <p className="mt-1.5">
                  Każdy obszar zespołu tworzy własny podfolder w{' '}
                  <span className="font-mono text-[var(--text-primary)]">.opencode/agents/</span>.
                  Przenieś kartę agenta na obszar, aby przypisać go do tego folderu (jeden agent należy naraz do jednej grupy).
                </p>
                <p className="mt-1.5">
                  Podepnij linię od nadzorcy do punktu na krawędzi obszaru, aby dodać delegację do całej grupy (<span className="font-mono text-[var(--text-primary)]">zespół/*</span>).
                </p>
                <div className="mt-2 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-2 font-mono text-[10px] text-[var(--text-primary)] space-y-0.5">
                  <div>poza obszarem → agents/architect.md</div>
                  <div>obszar backend → agents/backend/api.md</div>
                  <div>delegacja grupy → backend/* + członkowie</div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Strefa 2: Trójdzielny przełącznik przestrzeni roboczej + Snap + Dopasuj + Pomoc */}
      <div className="flex items-center gap-2 overflow-x-auto">
        <div
          role="tablist"
          aria-label="Przestrzeń robocza płótna"
          className="inline-flex items-center gap-0.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-0.5 font-mono shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={workspaceMode === 'agents'}
            onClick={() => onChangeWorkspaceMode('agents')}
            title="Przestrzeń definicji agentów i subagentów (.opencode/agents/)"
            className="inline-flex items-center gap-1.5 rounded-[1px] px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            style={
              workspaceMode === 'agents'
                ? {
                    backgroundColor: 'var(--accent-agent)',
                    color: 'var(--accent-primary-fg)',
                  }
                : {
                    color: 'var(--text-muted)',
                  }
            }
          >
            <Users className="h-3.5 w-3.5" />
            <span>{t('toolbar.workspace.agents')}</span>
            <span className="text-[10px] opacity-80 tabular-nums">{agentTotalCount}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={workspaceMode === 'skills'}
            onClick={() => onChangeWorkspaceMode('skills')}
            title="Przestrzeń zarządzania skillami (.opencode/skills/)"
            className="inline-flex items-center gap-1.5 rounded-[1px] px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            style={
              workspaceMode === 'skills'
                ? {
                    backgroundColor: 'var(--accent-skill)',
                    color: 'var(--accent-primary-fg)',
                  }
                : {
                    color: 'var(--text-muted)',
                  }
            }
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t('toolbar.workspace.skills')}</span>
            <span className="text-[10px] opacity-80 tabular-nums">{skillCount}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={workspaceMode === 'config'}
            onClick={() => onChangeWorkspaceMode('config')}
            title="Przestrzeń konfiguracji globalnej (.opencode/opencode.json)"
            className="inline-flex items-center gap-1.5 rounded-[1px] px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            style={
              workspaceMode === 'config'
                ? {
                    backgroundColor: 'var(--accent-config)',
                    color: 'var(--accent-primary-fg)',
                  }
                : {
                    color: 'var(--text-muted)',
                  }
            }
          >
            <FileJson className="h-3.5 w-3.5" />
            <span>{t('toolbar.workspace.config')}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleSnap}
          aria-pressed={snapEnabled}
          title={
            snapEnabled
              ? 'Przyciąganie do siatki i wyrównywanie kart z odstępem: WŁĄCZONE'
              : 'Przyciąganie do siatki i wyrównywanie kart: WYŁĄCZONE'
          }
          className="inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1.5 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          style={
            snapEnabled
              ? {
                  borderColor: 'var(--accent-primary)',
                  backgroundColor: 'var(--accent-agent-soft)',
                  color: 'var(--text-primary)',
                }
              : {
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'transparent',
                  color: 'var(--text-muted)',
                }
          }
        >
          <Magnet
            className="h-3.5 w-3.5"
            style={{ color: snapEnabled ? 'var(--accent-primary)' : undefined }}
          />
          <span className="hidden md:inline">{t('toolbar.snap')}</span>
        </button>

        <button
          type="button"
          onClick={onFitView}
          title="Dopasuj widok i zoom do wszystkich kart"
          className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-transparent px-3 py-1.5 font-mono text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Maximize2 className="h-3.5 w-3.5" />
          <span className="hidden md:inline">{t('toolbar.fitView')}</span>
        </button>

        <button
          type="button"
          onClick={onOpenHelp}
          title="Otwórz podręcznik użytkownika (docs/manual.md)"
          className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-transparent px-3 py-1.5 font-mono text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BookOpen className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          <span>{t('toolbar.help')}</span>
        </button>
      </div>

      {/* Strefa 3: Opcje, Wczytaj, eksport ZIP, 3 motywy i podgląd wyników */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleOptionsDrawer}
          title="Otwórz panel opcji (nowy projekt, lokalne i zdalne szablony .opencode)"
          className={`inline-flex items-center gap-1.5 rounded-[2px] border px-3 py-1.5 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isOptionsDrawerOpen
              ? 'border-[var(--accent-primary)] bg-[var(--accent-agent-soft)] text-[var(--text-primary)]'
              : 'border-[var(--border-subtle)] bg-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t('toolbar.options')}</span>
        </button>

        <button
          type="button"
          onClick={onToggleImportDrawer}
          title="Otwórz panel importu folderu .opencode lub pliku opencode.json (.jsonc)"
          className={`inline-flex items-center gap-1.5 rounded-[2px] border px-3 py-1.5 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isImportDrawerOpen
              ? 'border-[var(--accent-primary)] bg-[var(--accent-agent-soft)] text-[var(--text-primary)]'
              : 'border-[var(--border-subtle)] bg-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Upload className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t('toolbar.load')}</span>
        </button>

        <button
          type="button"
          onClick={onExportZip}
          title="Pobierz kompletne środowisko .opencode/ jako archiwum ZIP"
          className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-transparent px-3 py-1.5 font-mono text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <PackageOpen className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t('toolbar.exportZip')}</span>
        </button>

        {/* Przełącznik schematów kolorystycznych oraz stylu avatarów */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setThemeMenuOpen((prev) => !prev)}
            title="Wybierz schemat kolorystyczny i styl avatarów"
            className={`inline-flex items-center gap-1.5 rounded-[2px] border px-3 py-1.5 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              themeMenuOpen
                ? 'border-[var(--accent-primary)] bg-[var(--surface-hover)] text-[var(--text-primary)]'
                : 'border-[var(--border-subtle)] bg-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Palette className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Styl</span>
          </button>

          {themeMenuOpen && (
            <div
              className="absolute right-0 top-full z-50 mt-2 w-80 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-2 shadow-2xl"
              onMouseLeave={() => setThemeMenuOpen(false)}
            >
              <div className="px-2 py-1 font-mono text-[11px] font-semibold uppercase text-[var(--text-muted)]">
                Schemat kolorystyczny (3)
              </div>
              <div className="mt-1 space-y-1">
                {THEME_PALETTES.map((palette) => {
                  const isActive = palette.id === activeTheme;
                  return (
                    <button
                      key={palette.id}
                      type="button"
                      onClick={() => {
                        onChangeTheme(palette.id);
                        setThemeMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-[2px] border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                        isActive
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-agent-soft)]'
                          : 'border-transparent hover:bg-[var(--surface-hover)]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[var(--text-primary)]">
                          {palette.name}
                        </div>
                        <div className="truncate text-[11px] text-[var(--text-muted)]">
                          {palette.description}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span
                          className="h-3.5 w-3.5 rounded-[1px] border border-[var(--border-strong)]"
                          style={{ backgroundColor: palette.swatches.canvas }}
                        />
                        <span
                          className="h-3.5 w-3.5 rounded-[1px] border border-[var(--border-strong)]"
                          style={{ backgroundColor: palette.swatches.agent }}
                        />
                        <span
                          className="h-3.5 w-3.5 rounded-[1px] border border-[var(--border-strong)]"
                          style={{ backgroundColor: palette.swatches.subagent }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="my-2 border-t border-[var(--border-subtle)] pt-2">
                <div className="px-2 py-1 font-mono text-[11px] font-semibold uppercase text-[var(--text-muted)]">
                  Styl avatarów (nowe karty)
                </div>
                <div className="mt-1 space-y-1">
                  {AVATAR_STYLE_OPTIONS.map((styleOpt) => {
                    const isActive = styleOpt.id === activeAvatarStyle;
                    return (
                      <button
                        key={styleOpt.id}
                        type="button"
                        onClick={() => {
                          onChangeAvatarStyle(styleOpt.id);
                          setThemeMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-[2px] border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                          isActive
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-agent-soft)]'
                            : 'border-transparent hover:bg-[var(--surface-hover)]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                            <span className="truncate">{styleOpt.label}</span>
                            <span
                              aria-hidden="true"
                              className="text-[var(--text-muted)] font-normal"
                            >
                              ·
                            </span>
                            <span className="font-mono text-[10px] font-normal text-[var(--text-muted)] tabular-nums shrink-0">
                              {styleOpt.count}
                            </span>
                          </div>
                          <div className="truncate text-[11px] text-[var(--text-muted)]">
                            {styleOpt.description}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {styleOpt.previews.map((src, idx) => (
                            <img
                              key={`${styleOpt.id}_${idx}`}
                              src={src}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="h-5 w-5 rounded-[2px] border border-[var(--border-strong)] bg-black object-cover grayscale contrast-125"
                              style={{ imageRendering: 'pixelated' }}
                            />
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleOutputDrawer}
          className="inline-flex items-center gap-1.5 rounded-[2px] px-3.5 py-1.5 font-mono text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          style={{
            backgroundColor: isOutputDrawerOpen
              ? 'var(--surface-hover)'
              : 'var(--accent-primary)',
            color: isOutputDrawerOpen ? 'var(--text-primary)' : 'var(--accent-primary-fg)',
            border: isOutputDrawerOpen
              ? '1px solid var(--accent-primary)'
              : '1px solid transparent',
          }}
        >
          <FileCode2 className="h-3.5 w-3.5" />
          <span>{t('toolbar.output')}</span>
        </button>
      </div>
    </header>
  );
}
