import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Pencil, RefreshCw, RotateCcw, User, X } from 'lucide-react';
import { useCanvasActions } from '../context/CanvasActionsContext';
import {
  fetchServerAvatars,
  getAvatarById,
  shouldApplyMonochromeFilter,
  type ServerAvatarCategory,
  type ServerAvatarItem,
} from '../data/avatarLibrary';
import { resolveAgentRef } from '../schema/opencodeAdapter';
import type { AgentZone, OpenCodeFlowNode } from '../types/schema';

interface PromptEditorModalProps {
  node: OpenCodeFlowNode | null;
  onClose: () => void;
}

type ModalEditorView = 'prompt' | 'avatar-gallery';

function parseValidHexColor(raw: string): string | null {
  const trimmed = raw.trim();
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed) ? trimmed : null;
}

export function PromptEditorModal({ node, onClose }: PromptEditorModalProps) {
  const { teamSlugByNodeId, easterEggAvatarsUnlocked, updateCardData } = useCanvasActions();
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});
  const [activeView, setActiveView] = useState<ModalEditorView>('prompt');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [serverCategories, setServerCategories] = useState<ServerAvatarCategory[]>([]);
  const [serverAvatars, setServerAvatars] = useState<ServerAvatarItem[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [galleryError, setGalleryError] = useState<string | null>(null);
  const [initialPrompt, setInitialPrompt] = useState('');
  const [initialDescription, setInitialDescription] = useState('');
  const [initialAvatarId, setInitialAvatarId] = useState<string | undefined>(undefined);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const loadGallery = useCallback(async () => {
    setGalleryLoading(true);
    setGalleryError(null);
    try {
      const data = await fetchServerAvatars(easterEggAvatarsUnlocked);
      setServerCategories(data.categories);
      setServerAvatars(data.avatars);
      setFailedThumbIds({});
      setActiveCategory((prev) =>
        prev === 'all' || data.categories.some((c) => c.id === prev) ? prev : 'all'
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Nie udało się pobrać listy avatarów z serwera.';
      setGalleryError(msg);
    } finally {
      setGalleryLoading(false);
    }
  }, [easterEggAvatarsUnlocked]);

  useEffect(() => {
    if (!node) return;
    setAvatarFailed(false);
    setFailedThumbIds({});
    setActiveView('prompt');
    setActiveCategory('all');
    setInitialPrompt(node.data.prompt);
    setInitialDescription(node.data.description);
    setInitialAvatarId(node.data.avatarId);

    const frame = requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      const len = el.value.length;
      el.setSelectionRange(len, len);
    });

    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node?.id]);

  useEffect(() => {
    if (!node) return;
    if (activeView === 'avatar-gallery') {
      void loadGallery();
      return;
    }
    const frame = requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [activeView, node, loadGallery]);

  useEffect(() => {
    if (!node) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key === 'Enter')) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [node, onClose]);

  if (!node) return null;

  const isSubagent = node.data.mode === 'subagent';
  const roleZone: AgentZone = isSubagent ? 'subagent' : 'agent';
  const customHex = parseValidHexColor(node.data.color);
  const zoneAccent = isSubagent ? 'var(--accent-subagent)' : 'var(--accent-agent)';
  const accentColor = customHex ?? zoneAccent;

  const agentTeamSlug = teamSlugByNodeId[node.id] ?? '';
  const fullRef = resolveAgentRef(node.data.agentKey, agentTeamSlug);
  const fullPath = `.opencode/agents/${fullRef}.md`;
  const avatar = getAvatarById(node.data.avatarId, roleZone);
  const visibleCategories = serverCategories.filter((cat) =>
    activeCategory === 'all' ? true : cat.id === activeCategory
  );

  const promptText = node.data.prompt;
  const descriptionText = node.data.description;
  const charCount = promptText.length;
  const lineCount = charCount === 0 ? 0 : promptText.split(/\r?\n/).length;
  const isModified =
    promptText !== initialPrompt ||
    descriptionText !== initialDescription ||
    (node.data.avatarId ?? '') !== (initialAvatarId ?? '');

  const handlePromptChange = (nextPrompt: string) => {
    updateCardData(node.id, (prev) => ({ ...prev, prompt: nextPrompt }));
  };

  const handleDescriptionChange = (nextDesc: string) => {
    updateCardData(node.id, (prev) => ({ ...prev, description: nextDesc }));
  };

  const handleSelectAvatar = (avatarId: string) => {
    setAvatarFailed(false);
    updateCardData(node.id, (prev) => ({ ...prev, avatarId }));
  };

  const handleToggleGallery = () => {
    setActiveView((prev) => (prev === 'prompt' ? 'avatar-gallery' : 'prompt'));
  };

  const handleRevert = () => {
    setAvatarFailed(false);
    updateCardData(node.id, (prev) => ({
      ...prev,
      prompt: initialPrompt,
      description: initialDescription,
      avatarId: initialAvatarId,
    }));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="terminal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="flex h-[88vh] w-full max-w-[1008px] flex-col overflow-hidden rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-primary)] text-[var(--text-primary)] font-mono shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Belka tytułowa okna terminala systemowego */}
        <header className="flex h-10 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--surface-primary)] px-4 text-xs">
          <div className="flex items-center gap-2 truncate text-[var(--text-secondary)]">
            <span className="text-[var(--accent-primary)]">◆</span>
            <span className="truncate">okno terminala — {fullPath}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij okno terminala"
            title="Zamknij (Esc)"
            className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Ekran terminala ze wspólnym tłem --surface-inset (nagłówek przypięty, przewija się tylko dolna sekcja) */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--surface-inset)] p-6 text-xs">
          {/* Przypięty nagłówek kartoteki: Avatar 300x300 z przyciskiem ołówka po lewej + informacje po prawej */}
          <div className="flex shrink-0 items-start gap-6 pb-4">
            {/* Avatar 300x300 px + ikona ołówka w lewym górnym rogu widoczna po najechaniu */}
            <div className="group relative h-[300px] w-[300px] shrink-0">
              <div
                className="h-full w-full overflow-hidden rounded-[2px] border bg-black"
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
                  <div className="flex h-full w-full items-center justify-center bg-[var(--surface-primary)] text-[var(--text-muted)]">
                    <User className="h-10 w-10" />
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleToggleGallery}
                aria-label={
                  activeView === 'avatar-gallery'
                    ? 'Wróć do edycji promptu'
                    : 'Zmień avatar'
                }
                aria-pressed={activeView === 'avatar-gallery'}
                title={
                  activeView === 'avatar-gallery'
                    ? 'Wróć do edycji promptu'
                    : 'Zmień avatar — otwórz galerię'
                }
                className="absolute top-2.5 left-2.5 flex h-10 w-10 items-center justify-center rounded-[2px] border bg-[var(--surface-primary)]/95 text-[var(--text-primary)] opacity-0 shadow-md transition-[opacity,transform,background-color,border-color,color] duration-150 group-hover:opacity-100 focus-visible:opacity-100 hover:-translate-y-0.5 hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] cursor-pointer"
                style={{
                  borderColor:
                    activeView === 'avatar-gallery' ? accentColor : 'var(--border-strong)',
                  color: activeView === 'avatar-gallery' ? accentColor : 'var(--text-primary)',
                }}
              >
                <Pencil className="h-4 w-4" />
              </button>
            </div>

            {/* Prawa strona nagłówka w ustalonej kolejności */}
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                <span className="font-semibold uppercase" style={{ color: zoneAccent }}>
                  {isSubagent ? 'SUBAGENT' : 'AGENT'}
                </span>
                <span aria-hidden="true" className="text-[var(--text-muted)]">
                  ·
                </span>
                <span className="uppercase text-[var(--text-primary)]">
                  {node.data.mode}
                </span>
                <span aria-hidden="true" className="text-[var(--text-muted)]">
                  ·
                </span>
                <span className="truncate text-[var(--text-muted)]">{fullPath}</span>
                <span aria-hidden="true" className="text-[var(--text-muted)]">
                  ·
                </span>
                <span className="text-[var(--text-muted)]">{avatar.label}</span>
              </div>

              {/* Nazwa / rola agenta większymi literami */}
              <h2
                id="terminal-modal-title"
                className="truncate text-2xl font-bold tracking-wider text-[var(--text-primary)]"
              >
                {node.data.agentKey.trim() || 'nowy-agent'}
              </h2>

              <div className="space-y-1 pt-1">
                <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Edycja opisu roli agenta
                </div>
                <input
                  type="text"
                  value={descriptionText}
                  onChange={(e) => handleDescriptionChange(e.target.value)}
                  placeholder="Wpisz opis roli agenta..."
                  aria-label="Edycja opisu roli agenta"
                  className="w-full rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Poziomy separator ze znaków ---------- */}
          <div
            aria-hidden="true"
            className="shrink-0 overflow-hidden whitespace-nowrap py-2 text-[var(--border-strong)] select-none"
          >
            ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
          </div>

          {/* Dolny obszar: zamiennie Edycja promptu albo Galeria avatarów */}
          {activeView === 'prompt' ? (
            <div className="flex min-h-0 flex-1 flex-col space-y-2 pt-2">
              <div className="shrink-0 text-[11px] font-semibold text-[var(--text-secondary)]">
                Edycja polecenia systemowego agenta
              </div>
              <textarea
                ref={textareaRef}
                value={promptText}
                onChange={(e) => handlePromptChange(e.target.value)}
                placeholder="Wpisz treść instrukcji systemowej (promptu Markdown)..."
                aria-label="Szeroki edytor polecenia systemowego agenta"
                className="min-h-[140px] w-full flex-1 resize-none rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] p-4 text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
          ) : (
            <section
              aria-label="Galeria avatarów"
              className="flex min-h-0 flex-1 flex-col space-y-3 pt-2"
            >
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
                  <span className="shrink-0 text-[11px] font-semibold text-[var(--text-secondary)]">
                    Galeria avatarów
                  </span>

                  <div
                    role="tablist"
                    aria-label="Kategorie avatarów"
                    className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] p-1"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeCategory === 'all'}
                      onClick={() => setActiveCategory('all')}
                      className={`inline-flex items-center gap-1.5 rounded-[2px] px-3 py-1.5 text-[11px] whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                        activeCategory === 'all'
                          ? 'bg-[var(--surface-hover)] font-semibold text-[var(--text-primary)]'
                          : 'bg-transparent font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span>Wszystkie</span>
                      <span className="tabular-nums text-[var(--text-muted)]">
                        {serverAvatars.length}
                      </span>
                    </button>

                    {serverCategories.map((cat) => {
                      const isActive = activeCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => setActiveCategory(cat.id)}
                          className={`inline-flex items-center gap-1.5 rounded-[2px] px-3 py-1.5 text-[11px] whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                            isActive
                              ? 'bg-[var(--surface-hover)] font-semibold text-[var(--text-primary)]'
                              : 'bg-transparent font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <span>{cat.label}</span>
                          <span className="tabular-nums text-[var(--text-muted)]">
                            {cat.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void loadGallery()}
                    disabled={galleryLoading}
                    title="Przeskanuj ponownie foldery avatarów na serwerze"
                    className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] whitespace-nowrap shrink-0 transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] disabled:opacity-60 cursor-pointer"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${galleryLoading ? 'animate-spin' : ''}`}
                    />
                    <span>Odśwież</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveView('prompt')}
                    className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-3 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors hover:bg-[var(--surface-hover)] cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Powrót do promptu</span>
                  </button>
                </div>
              </div>

              <div className="flex min-h-0 flex-1 flex-col space-y-4 overflow-y-auto pr-1">
                {galleryLoading && serverAvatars.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] p-8 text-[var(--text-secondary)]">
                    Wczytywanie kategorii avatarów z serwera...
                  </div>
                ) : galleryError ? (
                  <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-[2px] border border-[var(--status-deny)]/50 bg-[var(--surface-primary)] p-6 text-center">
                    <p className="text-xs text-[var(--status-deny)]">{galleryError}</p>
                    <button
                      type="button"
                      onClick={() => void loadGallery()}
                      className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Spróbuj ponownie</span>
                    </button>
                  </div>
                ) : visibleCategories.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-primary)] p-8 text-center text-[var(--text-secondary)]">
                    <p>Brak rozpoznanych avatarów w katalogach serwera.</p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Umieść pliki w formacie avatar_&lt;nazwa_postaci&gt;.jpg/png/webp w podfolderze kategorii i kliknij Odśwież.
                    </p>
                  </div>
                ) : (
                  visibleCategories.map((cat) => {
                    const categoryAvatars = serverAvatars.filter(
                      (item) => item.category === cat.id
                    );

                    return (
                      <div key={cat.id} className="shrink-0 space-y-2">
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="font-semibold text-[var(--text-primary)]">
                            {cat.label}
                          </span>
                          <span aria-hidden="true" className="text-[var(--text-muted)]">
                            ·
                          </span>
                          <span className="tabular-nums text-[var(--text-muted)]">
                            {categoryAvatars.length}
                          </span>
                          <span aria-hidden="true" className="text-[var(--text-muted)]">
                            ·
                          </span>
                          <span className="truncate text-[var(--text-muted)]">
                            {cat.description}
                          </span>
                        </div>

                        <div
                          onWheel={(e) => {
                            const el = e.currentTarget;
                            if (el.scrollWidth <= el.clientWidth) return;
                            if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
                            const atLeft = el.scrollLeft <= 0 && e.deltaY < 0;
                            const atRight =
                              el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 &&
                              e.deltaY > 0;
                            if (atLeft || atRight) return;
                            e.preventDefault();
                            el.scrollLeft += e.deltaY;
                          }}
                          className="flex items-stretch gap-2.5 overflow-x-auto pb-2 pt-0.5"
                        >
                          {categoryAvatars.map((item) => {
                            const isSelected = node.data.avatarId === item.id;
                            const thumbFailed = Boolean(failedThumbIds[item.id]);

                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => handleSelectAvatar(item.id)}
                                aria-pressed={isSelected}
                                className="group flex w-[128px] shrink-0 flex-col overflow-hidden rounded-[2px] border bg-[var(--surface-primary)] text-left transition-[transform,border-color,background-color] duration-150 ease-out hover:-translate-y-0.5 hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] cursor-pointer"
                                style={{
                                  borderColor: isSelected
                                    ? accentColor
                                    : 'var(--border-subtle)',
                                }}
                              >
                                <div className="relative aspect-square w-full overflow-hidden border-b border-[var(--border-subtle)] bg-black">
                                  {!thumbFailed ? (
                                    <img
                                      src={item.src}
                                      alt={item.label}
                                      referrerPolicy="no-referrer"
                                      onError={() =>
                                        setFailedThumbIds((prev) => ({
                                          ...prev,
                                          [item.id]: true,
                                        }))
                                      }
                                      className={
                                        item.preserveColors
                                          ? 'h-full w-full object-cover'
                                          : 'h-full w-full object-cover grayscale contrast-125'
                                      }
                                      style={{ imageRendering: 'pixelated' }}
                                    />
                                  ) : (
                                    <div className="flex h-full w-full items-center justify-center bg-[var(--surface-inset)] text-[var(--text-muted)]">
                                      <User className="h-6 w-6" />
                                    </div>
                                  )}

                                  {isSelected && (
                                    <span
                                      className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-[2px] border"
                                      style={{
                                        backgroundColor: accentColor,
                                        borderColor: 'var(--surface-primary)',
                                        color: 'var(--accent-primary-fg)',
                                      }}
                                    >
                                      <Check className="h-3.5 w-3.5" />
                                    </span>
                                  )}
                                </div>

                                <div className="flex flex-col gap-0.5 px-2 py-1.5">
                                  <span className="truncate text-[11px] font-semibold text-[var(--text-primary)]">
                                    {item.label}
                                  </span>
                                  <span className="truncate text-[10px] text-[var(--text-muted)]">
                                    {item.categoryLabel}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          )}
        </div>

        {/* Dolny pasek statusu terminala */}
        <footer className="flex h-12 items-center justify-between gap-4 border-t border-[var(--border-subtle)] bg-[var(--surface-primary)] px-6 text-xs">
          <div className="flex items-center gap-3 text-[var(--text-secondary)] tabular-nums">
            <span>Znaki: {charCount}</span>
            <span aria-hidden="true" className="text-[var(--text-muted)]">
              ·
            </span>
            <span>Linie: {lineCount}</span>
          </div>

          <div className="flex items-center gap-2">
            {isModified && (
              <button
                type="button"
                onClick={handleRevert}
                title="Przywróć stan początkowy z momentu otwarcia okna"
                className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-1.5 text-xs text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Przywróć</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              title="Zamknij okno terminala (Esc)"
              className="rounded-[2px] px-4 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-fg)',
              }}
            >
              Zamknij (Esc)
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
