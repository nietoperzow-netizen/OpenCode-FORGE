import { useState } from 'react';
import {
  BookOpen,
  FileCode2,
  HelpCircle,
  Maximize2,
  PackageOpen,
  Palette,
  Plus,
  Upload,
} from 'lucide-react';
import {
  AVATAR_STYLE_OPTIONS,
  type AvatarStyleFilter,
} from '../data/avatarLibrary';
import { sanitizeTeamPath } from '../schema/opencodeAdapter';
import { THEME_PALETTES, type ThemeId } from '../theme/palettes';
import type { AgentZone } from '../types/schema';

interface TopToolbarProps {
  activeTheme: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
  activeAvatarStyle: AvatarStyleFilter;
  onChangeAvatarStyle: (style: AvatarStyleFilter) => void;
  teamName: string;
  onChangeTeamName: (team: string) => void;
  onAddCard: (zone: AgentZone) => void;
  onFitView: () => void;
  onOpenHelp: () => void;
  onExportZip: () => void;
  isOutputDrawerOpen: boolean;
  onToggleOutputDrawer: () => void;
  isImportDrawerOpen: boolean;
  onToggleImportDrawer: () => void;
}

export function TopToolbar({
  activeTheme,
  onChangeTheme,
  activeAvatarStyle,
  onChangeAvatarStyle,
  teamName,
  onChangeTeamName,
  onAddCard,
  onFitView,
  onOpenHelp,
  onExportZip,
  isOutputDrawerOpen,
  onToggleOutputDrawer,
  isImportDrawerOpen,
  onToggleImportDrawer,
}: TopToolbarProps) {
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [teamHelpOpen, setTeamHelpOpen] = useState(false);

  return (
    <header className="relative z-30 flex h-14 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--surface-primary)] px-4">
      {/* Strefa 1: Nazwa OPENCODE FORGE z numerem wersji oraz prefiks drużyny (namespace) */}
      <div className="flex items-center gap-4 shrink-0">
        <div className="flex flex-col leading-none shrink-0">
          <span
            className="text-base font-bold tracking-wider uppercase text-[var(--text-primary)] whitespace-nowrap"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            OPENCODE FORGE
          </span>
          <span className="mt-0.5 font-mono text-[10px] font-medium text-[var(--text-muted)] tabular-nums">
            v0.9.0
          </span>
        </div>

        <div className="relative hidden lg:flex items-center gap-1">
          <label className="flex items-center gap-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-1 font-mono text-xs">
            <span className="text-[var(--text-muted)] whitespace-nowrap">drużyna:</span>
            <input
              type="text"
              value={teamName}
              onChange={(e) => onChangeTeamName(sanitizeTeamPath(e.target.value))}
              placeholder="brak (główny)"
              title="Prefiks podfolderu w .opencode/agents/<drużyna>/<agent>.md (namespace identyfikatora w OpenCode)"
              className="w-24 bg-transparent text-[var(--accent-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
          </label>

          <button
            type="button"
            onClick={() => setTeamHelpOpen((prev) => !prev)}
            onMouseEnter={() => setTeamHelpOpen(true)}
            onMouseLeave={() => setTeamHelpOpen(false)}
            aria-label="Co oznacza pole drużyna (team)?"
            title="Czym jest drużyna (team) w OpenCode?"
            className="rounded-[2px] p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--accent-primary)] cursor-pointer"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>

          {teamHelpOpen && (
            <div
              onMouseEnter={() => setTeamHelpOpen(true)}
              onMouseLeave={() => setTeamHelpOpen(false)}
              className="absolute left-0 top-full z-50 mt-2 w-80 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-3 text-[11px] leading-relaxed text-[var(--text-secondary)] shadow-2xl"
            >
              <div className="font-mono text-[11px] font-semibold text-[var(--text-primary)]">
                Czym jest „drużyna” (team) w OpenCode?
              </div>
              <p className="mt-1.5">
                Podfolder w <span className="font-mono text-[var(--text-primary)]">.opencode/agents/</span> nie przełącza aktywnego trybu sesji — tworzy <strong>prefiks przestrzeni nazw (namespace)</strong> w identyfikatorze agenta, ułatwiając porządkowanie większych zespołów.
              </p>
              <div className="mt-2 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-2 font-mono text-[10px] text-[var(--text-primary)] space-y-0.5">
                <div>architect.md → architect</div>
                <div>backend/api.md → backend/api</div>
                <div>qa/tester.md → qa/tester</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Strefa 2: Akcje planszy oraz przycisk Pomoc dokładnie pomiędzy Dopasuj a Folder */}
      <div className="flex items-center gap-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => onAddCard('agent')}
          className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-1.5 font-mono text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-agent)] hover:bg-[var(--surface-hover)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5 text-[var(--accent-agent)]" />
          <span>Agent</span>
        </button>

        <button
          type="button"
          onClick={() => onAddCard('subagent')}
          className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-1.5 font-mono text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-subagent)] hover:bg-[var(--surface-hover)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5 text-[var(--accent-subagent)]" />
          <span>Subagent</span>
        </button>

        <button
          type="button"
          onClick={onFitView}
          title="Dopasuj widok i zoom do wszystkich kart"
          className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-transparent px-3 py-1.5 font-mono text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Maximize2 className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Dopasuj</span>
        </button>

        <button
          type="button"
          onClick={onOpenHelp}
          title="Otwórz podręcznik użytkownika (docs/manual.md)"
          className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-transparent px-3 py-1.5 font-mono text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BookOpen className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          <span>Pomoc</span>
        </button>
      </div>

      {/* Strefa 3: Wczytaj (Import .opencode / opencode.json), eksport ZIP, 3 motywy i podgląd wyników */}
      <div className="flex items-center gap-2 shrink-0">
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
          <span className="hidden sm:inline">Wczytaj</span>
        </button>

        <button
          type="button"
          onClick={onExportZip}
          title="Pobierz kompletne środowisko .opencode/ jako archiwum ZIP"
          className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-transparent px-3 py-1.5 font-mono text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <PackageOpen className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Eksport ZIP</span>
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
          <span>Wynik .opencode</span>
        </button>
      </div>
    </header>
  );
}
