import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  FilePlus2,
  FolderGit2,
  GitBranch,
  HardDrive,
  Layers,
  RefreshCw,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import {
  LOCAL_ENVIRONMENT_PRESETS,
  fetchGithubPresets,
  type EnvironmentPreset,
} from '../data/presetEnvironments';

interface OptionsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  hasExistingWork: boolean;
  onCreateNewProject: (mode: 'starter' | 'blank') => void;
  onApplyPreset: (preset: EnvironmentPreset) => void;
}

type PresetSourceTab = 'all' | 'local' | 'github';

export function OptionsDrawer({
  isOpen,
  onClose,
  hasExistingWork,
  onCreateNewProject,
  onApplyPreset,
}: OptionsDrawerProps) {
  const [sourceTab, setSourceTab] = useState<PresetSourceTab>('all');
  const [githubPresets, setGithubPresets] = useState<EnvironmentPreset[]>([]);
  const [githubRepo, setGithubRepo] = useState('');
  const [githubRef, setGithubRef] = useState('main');
  const [githubSubdir, setGithubSubdir] = useState('');
  const [isLoadingGithub, setIsLoadingGithub] = useState(false);
  const [githubError, setGithubError] = useState<string | null>(null);
  const [githubStatus, setGithubStatus] = useState<string | null>(null);

  const [pendingNewProject, setPendingNewProject] = useState<'starter' | 'blank' | null>(
    null
  );
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    LOCAL_ENVIRONMENT_PRESETS[0]?.id ?? ''
  );
  const [pendingApplyPreset, setPendingApplyPreset] = useState<EnvironmentPreset | null>(
    null
  );

  const visiblePresets = useMemo(() => {
    if (sourceTab === 'local') return LOCAL_ENVIRONMENT_PRESETS;
    if (sourceTab === 'github') return githubPresets;
    return [...githubPresets, ...LOCAL_ENVIRONMENT_PRESETS];
  }, [sourceTab, githubPresets]);

  const selectedPreset = useMemo(
    () =>
      visiblePresets.find((p) => p.id === selectedPresetId) ?? visiblePresets[0] ?? null,
    [visiblePresets, selectedPresetId]
  );

  if (!isOpen) return null;

  const handleRequestNewProject = (mode: 'starter' | 'blank') => {
    if (hasExistingWork) {
      setPendingNewProject(mode);
      setPendingApplyPreset(null);
      return;
    }
    onCreateNewProject(mode);
    setPendingNewProject(null);
  };

  const handleConfirmNewProject = () => {
    if (!pendingNewProject) return;
    onCreateNewProject(pendingNewProject);
    setPendingNewProject(null);
  };

  const handleRequestApplyPreset = (preset: EnvironmentPreset) => {
    if (hasExistingWork) {
      setPendingApplyPreset(preset);
      setPendingNewProject(null);
      return;
    }
    onApplyPreset(preset);
    setPendingApplyPreset(null);
  };

  const handleConfirmApplyPreset = () => {
    if (!pendingApplyPreset) return;
    onApplyPreset(pendingApplyPreset);
    setPendingApplyPreset(null);
  };

  const handleFetchGithub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!githubRepo.trim()) {
      setGithubError('Podaj repozytorium GitHub w formacie owner/repo.');
      return;
    }

    setIsLoadingGithub(true);
    setGithubError(null);
    setGithubStatus(null);
    try {
      const result = await fetchGithubPresets({
        repo: githubRepo,
        ref: githubRef,
        subdir: githubSubdir,
      });
      setGithubPresets(result.presets);
      setSourceTab('github');
      if (result.presets[0]) {
        setSelectedPresetId(result.presets[0].id);
      }
      setGithubStatus(
        `Pobrano ${result.presets.length} szablon(ów) z ${result.repo}@${result.ref}.`
      );
    } catch (err) {
      setGithubError(
        err instanceof Error
          ? err.message
          : 'Błąd pobierania szablonów z GitHub. Skorzystaj z lokalnych szablonów poniżej.'
      );
    } finally {
      setIsLoadingGithub(false);
    }
  };

  return (
    <aside
      aria-label="Opcje projektu i szablony .opencode"
      className="fixed left-0 top-14 bottom-0 z-25 flex w-full max-w-[380px] flex-col border-r border-[var(--border-subtle)] bg-[var(--surface-primary)] shadow-2xl"
    >
      {/* Nagłówek */}
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3">
        <div className="min-w-0">
          <h2
            className="text-base font-bold uppercase tracking-wider text-[var(--text-primary)]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Opcje projektu
          </h2>
          <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
            Nowy projekt · Szablony .opencode (lokalne + GitHub)
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Zamknij panel opcji"
          className="rounded-[2px] p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* Sekcja 1: Nowy projekt */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            <span>Nowy projekt</span>
            <span>Reset płótna</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleRequestNewProject('starter')}
              className="flex flex-col items-start gap-1 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-inset)] p-2.5 text-left transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--text-primary)]">
                <FilePlus2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                <span>Startowy</span>
              </div>
              <span className="font-mono text-[10px] leading-snug text-[var(--text-muted)]">
                1 agent (coder) + 2 skille
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleRequestNewProject('blank')}
              className="flex flex-col items-start gap-1 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-inset)] p-2.5 text-left transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--text-primary)]">
                <Square className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                <span>Puste płótno</span>
              </div>
              <span className="font-mono text-[10px] leading-snug text-[var(--text-muted)]">
                Czysty obszar od zera
              </span>
            </button>
          </div>

          {pendingNewProject && (
            <div className="rounded-[2px] border border-[var(--status-ask)] bg-[var(--surface-inset)] p-3 space-y-2 font-mono text-[11px]">
              <div className="flex items-start gap-2 text-[var(--status-ask)]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>
                  Bieżące karty na płótnie zostaną zastąpione nowym projektem (
                  {pendingNewProject === 'starter' ? '1 agent startowy' : 'puste płótno'}).
                </span>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingNewProject(null)}
                  className="rounded-[2px] border border-[var(--border-subtle)] px-2.5 py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Anuluj
                </button>
                <button
                  type="button"
                  onClick={handleConfirmNewProject}
                  className="rounded-[2px] px-2.5 py-1 font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--status-ask)',
                    color: 'var(--accent-primary-fg)',
                  }}
                >
                  Potwierdź reset
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Sekcja 2: Szablony środowisk .opencode */}
        <section className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Szablony .opencode
            </span>
            <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
              {LOCAL_ENVIRONMENT_PRESETS.length} lokalne · {githubPresets.length} GitHub
            </span>
          </div>

          {/* Filtr źródła */}
          <div className="grid grid-cols-3 gap-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-0.5 font-mono text-[11px]">
            {(
              [
                { id: 'all', label: 'Wszystkie' },
                { id: 'local', label: 'Lokalne' },
                { id: 'github', label: 'GitHub' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSourceTab(tab.id)}
                className={`rounded-[1px] py-1 font-medium transition-colors cursor-pointer ${
                  sourceTab === tab.id
                    ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] font-semibold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Opcjonalny loader z GitHub (widoczny w zakładce GitHub lub Wszystkie) */}
          {(sourceTab === 'github' || sourceTab === 'all') && (
            <form
              onSubmit={handleFetchGithub}
              className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3 space-y-2"
            >
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <FolderGit2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  <span>Pobierz z repozytorium GitHub</span>
                </span>
              </div>

              <input
                type="text"
                value={githubRepo}
                onChange={(e) => setGithubRepo(e.target.value)}
                placeholder="owner/repo (publiczne)"
                aria-label="Repozytorium GitHub w formacie owner/repo"
                className="w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />

              <div className="grid grid-cols-2 gap-1.5">
                <label className="flex items-center gap-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-2 py-1 font-mono text-[11px]">
                  <GitBranch className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={githubRef}
                    onChange={(e) => setGithubRef(e.target.value)}
                    placeholder="main"
                    aria-label="Gałąź lub tag GitHub"
                    className="min-w-0 flex-1 bg-transparent text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                  />
                </label>

                <input
                  type="text"
                  value={githubSubdir}
                  onChange={(e) => setGithubSubdir(e.target.value)}
                  placeholder="podkatalog (opcj.)"
                  aria-label="Opcjonalny podkatalog repozytorium"
                  className="min-w-0 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-2 py-1 font-mono text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isLoadingGithub}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-primary)] px-3 py-1.5 font-mono text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isLoadingGithub ? 'animate-spin' : ''}`}
                />
                <span>
                  {isLoadingGithub ? 'Pobieranie z GitHub...' : 'Pobierz szablony z GitHub'}
                </span>
              </button>

              {githubStatus && (
                <p className="font-mono text-[11px] text-[var(--status-allow)]">
                  {githubStatus}
                </p>
              )}
              {githubError && (
                <p className="font-mono text-[11px] leading-relaxed text-[var(--status-ask)]">
                  {githubError}
                </p>
              )}
            </form>
          )}

          {/* Lista szablonów */}
          {visiblePresets.length === 0 ? (
            <div className="rounded-[2px] border border-dashed border-[var(--border-subtle)] bg-[var(--surface-inset)] p-4 text-center font-mono text-xs text-[var(--text-muted)]">
              Brak wczytanych szablonów z GitHub. Wpisz `owner/repo` powyżej lub przełącz się na szablony lokalne.
            </div>
          ) : (
            <div className="space-y-1.5">
              {visiblePresets.map((preset) => {
                const isSelected = selectedPreset?.id === preset.id;
                return (
                  <button
                    key={`${preset.source}_${preset.id}`}
                    type="button"
                    onClick={() => {
                      setSelectedPresetId(preset.id);
                      setPendingApplyPreset(null);
                    }}
                    className={`w-full rounded-[2px] border p-3 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-agent-soft)]'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-xs font-bold text-[var(--text-primary)]">
                        {preset.name}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] text-[var(--text-muted)]">
                        {preset.source === 'github' ? (
                          <FolderGit2 className="h-3 w-3 text-[var(--accent-config)]" />
                        ) : (
                          <HardDrive className="h-3 w-3 text-[var(--accent-primary)]" />
                        )}
                        <span>{preset.source === 'github' ? 'GitHub' : 'Lokalny'}</span>
                      </span>
                    </div>

                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                      {preset.summary}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Bot className="h-3 w-3" />
                        <span>{preset.agentFiles.length} agentów</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="h-3 w-3" />
                        <span>{preset.skillFiles.length} skilli</span>
                      </span>
                      {preset.opencodeJsonRaw && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>opencode.json</span>
                        </>
                      )}
                      {preset.teamName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>drużyna: {preset.teamName}</span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Podgląd szczegółów wybranego szablonu + zastosowanie */}
          {selectedPreset && (
            <div className="rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase text-[var(--text-primary)]">
                  Podgląd szablonu
                </span>
                <span className="truncate font-mono text-[10px] text-[var(--text-muted)]">
                  {selectedPreset.sourceLabel}
                </span>
              </div>

              {selectedPreset.tags.length > 0 && (
                <div className="font-mono text-[10px] text-[var(--text-muted)]">
                  Tagi: {selectedPreset.tags.join(' · ')}
                </div>
              )}

              {pendingApplyPreset?.id === selectedPreset.id ? (
                <div className="rounded-[2px] border border-[var(--status-ask)] bg-[var(--surface-inset)] p-2.5 space-y-2 font-mono text-[11px]">
                  <div className="flex items-start gap-2 text-[var(--status-ask)]">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>
                      Zastąpić obecne płótno środowiskiem „{selectedPreset.name}”?
                    </span>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setPendingApplyPreset(null)}
                      className="rounded-[2px] border border-[var(--border-subtle)] px-2.5 py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      Anuluj
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmApplyPreset}
                      className="inline-flex items-center gap-1 rounded-[2px] px-2.5 py-1 font-semibold cursor-pointer"
                      style={{
                        backgroundColor: 'var(--accent-primary)',
                        color: 'var(--accent-primary-fg)',
                      }}
                    >
                      <Check className="h-3 w-3" />
                      <span>Zastosuj</span>
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleRequestApplyPreset(selectedPreset)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-[2px] px-3.5 py-2 font-mono text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-primary-fg)',
                  }}
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>Zastosuj środowisko na płótno</span>
                </button>
              )}
            </div>
          )}
        </section>
      </div>
    </aside>
  );
}
