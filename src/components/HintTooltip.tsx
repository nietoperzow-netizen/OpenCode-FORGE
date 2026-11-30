import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, HelpCircle } from 'lucide-react';
import type { OpenCodeOptionHint } from '../data/opencodeHints';

interface HintTooltipProps {
  hint: OpenCodeOptionHint;
  className?: string;
  iconClassName?: string;
  /**
   * Ustaw true wewnątrz istniejącego przycisku (<button>), aby uniknąć niepoprawnego zagnieżdżenia <button> w <button>.
   */
  asSpan?: boolean;
}

export function HintTooltip({
  hint,
  className = '',
  iconClassName = 'h-3 w-3',
  asSpan = false,
}: HintTooltipProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{
    left: number;
    top?: number;
    bottom?: number;
  } | null>(null);

  const triggerRef = useRef<HTMLElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const cancelCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    cancelCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
    }, 110);
  }, [cancelCloseTimer]);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;

    const width = 276;
    const estimatedHeight = 148;
    const margin = 10;
    const gap = 8;

    const centerX = rect.left + rect.width / 2;
    const clampedLeft = Math.max(
      margin,
      Math.min(centerX - width / 2, window.innerWidth - width - margin)
    );
    const openAbove = rect.top >= estimatedHeight + 68;

    setCoords(
      openAbove
        ? {
            left: clampedLeft,
            bottom: window.innerHeight - rect.top + gap,
          }
        : {
            left: clampedLeft,
            top: Math.min(rect.bottom + gap, window.innerHeight - estimatedHeight - margin),
          }
    );
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setCoords(null);
      return;
    }
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (
        target &&
        (triggerRef.current?.contains(target) || popoverRef.current?.contains(target))
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    window.addEventListener('pointerdown', handlePointerDown, true);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('wheel', updatePosition, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown, true);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('wheel', updatePosition);
    };
  }, [open, updatePosition]);

  useEffect(() => () => cancelCloseTimer(), [cancelCloseTimer]);

  const handleOpen = () => {
    cancelCloseTimer();
    setOpen(true);
  };

  const handleClick = (e: ReactMouseEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    cancelCloseTimer();
    setOpen((prev) => !prev);
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      cancelCloseTimer();
      setOpen((prev) => !prev);
    }
  };

  const sharedClassName = `nodrag nopan inline-flex shrink-0 items-center justify-center rounded-[2px] text-[var(--text-muted)] transition-colors hover:text-[var(--accent-primary)] focus-visible:text-[var(--accent-primary)] focus-visible:outline-none cursor-help ${className}`;

  return (
    <>
      {asSpan ? (
        <span
          ref={(node) => {
            triggerRef.current = node;
          }}
          role="button"
          tabIndex={0}
          aria-label={`Podpowiedź: ${hint.title}`}
          onMouseEnter={handleOpen}
          onMouseLeave={scheduleClose}
          onFocus={handleOpen}
          onBlur={scheduleClose}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={handleClick}
          onKeyDown={handleKeyDown}
          className={sharedClassName}
        >
          <HelpCircle className={iconClassName} />
        </span>
      ) : (
        <button
          ref={(node) => {
            triggerRef.current = node;
          }}
          type="button"
          aria-label={`Podpowiedź: ${hint.title}`}
          onMouseEnter={handleOpen}
          onMouseLeave={scheduleClose}
          onFocus={handleOpen}
          onBlur={scheduleClose}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={handleClick}
          className={sharedClassName}
        >
          <HelpCircle className={iconClassName} />
        </button>
      )}

      {open &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            role="tooltip"
            onMouseEnter={cancelCloseTimer}
            onMouseLeave={scheduleClose}
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              left: coords.left,
              top: coords.top,
              bottom: coords.bottom,
              zIndex: 60,
            }}
            className="nodrag nopan w-[276px] rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-2.5 text-left shadow-2xl"
          >
            <div className="font-mono text-[11px] font-semibold text-[var(--accent-primary)]">
              {hint.title}
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-primary)]">
              {hint.description}
            </p>
            <p className="mt-1.5 border-t border-[var(--border-subtle)] pt-1.5 text-[10px] leading-relaxed text-[var(--text-secondary)]">
              <strong className="font-mono uppercase text-[var(--text-muted)]">Wpływ: </strong>
              {hint.impact}
            </p>
            {hint.docsUrl && (
              <a
                href={hint.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="mt-1.5 inline-flex items-center gap-1 font-mono text-[10px] font-medium text-[var(--accent-primary)] hover:underline"
              >
                <span>{hint.docsLabel ?? 'Dokumentacja OpenCode'}</span>
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            )}
          </div>,
          document.body
        )}
    </>
  );
}
