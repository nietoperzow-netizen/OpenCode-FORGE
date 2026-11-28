import { useState } from 'react';
import {
  EdgeLabelRenderer,
  getSmoothStepPath,
  type EdgeProps,
} from '@xyflow/react';
import { Trash2, X } from 'lucide-react';
import { useCanvasActions } from '../context/CanvasActionsContext';
import { EFFECT_META } from '../schema/opencodeAdapter';
import type { DelegationFlowEdge, PermissionEffect } from '../types/schema';

const EFFECT_ORDER: PermissionEffect[] = ['allow', 'ask', 'deny'];

export function DependencyEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  selected,
}: EdgeProps<DelegationFlowEdge>) {
  const { edgeRoutes, updateEdgeEffect, deleteEdge } = useCanvasActions();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const effect: PermissionEffect = data?.effect ?? 'allow';
  const route = edgeRoutes[id];
  const verticalGap = targetY - sourceY;

  let resolvedCenterY = route?.centerY;
  let resolvedOffset = route?.offset ?? 24;

  if (resolvedCenterY !== undefined && verticalGap >= 28) {
    resolvedCenterY = Math.max(
      sourceY + 12,
      Math.min(targetY - 12, resolvedCenterY)
    );
    resolvedOffset = Math.min(
      resolvedOffset,
      Math.max(8, Math.floor(verticalGap / 2) - 2)
    );
  } else if (verticalGap < 28) {
    resolvedCenterY = undefined;
  }

  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 12,
    centerY: resolvedCenterY,
    centerX: verticalGap < 28 ? route?.centerX : undefined,
    offset: resolvedOffset,
  });

  const lineColor = route?.targetColor ?? 'var(--edge-neutral)';

  const effectColor =
    effect === 'allow'
      ? 'var(--status-allow)'
      : effect === 'ask'
        ? 'var(--status-ask)'
        : 'var(--status-deny)';

  const showQuickDelete = isHovered || selected || menuOpen;

  return (
    <>
      {/* Interaktywna grupa ścieżki SVG z poszerzoną strefą najechania */}
      <g
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <path
          d={edgePath}
          fill="none"
          stroke={lineColor}
          strokeWidth={selected || isHovered ? 3 : 2}
          strokeDasharray={effect === 'deny' ? '5 4' : undefined}
          style={{
            opacity: selected || isHovered ? 1 : 0.9,
            transition: 'stroke 150ms ease, stroke-width 150ms ease, opacity 150ms ease',
          }}
        />
        <path
          d={edgePath}
          fill="none"
          stroke="transparent"
          strokeWidth={22}
          className="react-flow__edge-interaction cursor-pointer"
        />
      </g>

      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: 'all',
            zIndex: menuOpen ? 50 : isHovered || selected ? 20 : 10,
          }}
          className="nodrag nopan"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <div className="relative flex items-center gap-1">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-[2px] border bg-[var(--surface-primary)] px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wide shadow-md transition-colors hover:bg-[var(--surface-hover)] cursor-pointer whitespace-nowrap"
              style={{
                borderColor: selected ? lineColor : effectColor,
                color: effectColor,
              }}
              title="Kliknij, aby zmienić regułę permission.task (allow / ask / deny)"
            >
              {route?.targetColor && (
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-[1px]"
                  style={{ backgroundColor: route.targetColor }}
                />
              )}
              <span>task: {effect}</span>
            </button>

            {showQuickDelete && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteEdge(id);
                }}
                title="Usuń połączenie"
                aria-label="Usuń połączenie"
                className="flex h-[26px] w-[26px] items-center justify-center rounded-[2px] border border-[var(--status-deny)] bg-[var(--surface-primary)] text-[var(--status-deny)] shadow-md transition-colors hover:bg-[var(--status-deny)] hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}

            {menuOpen && (
              <div
                className="absolute left-1/2 top-full z-50 mt-1.5 w-60 -translate-x-1/2 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-1.5 shadow-2xl"
                onMouseLeave={() => setMenuOpen(false)}
              >
                <div className="px-2 py-1 font-mono text-[11px] text-[var(--text-muted)]">
                  Uprawnienie delegowania (permission.task)
                </div>
                <div className="space-y-0.5">
                  {EFFECT_ORDER.map((optionEffect) => {
                    const meta = EFFECT_META[optionEffect];
                    const active = optionEffect === effect;
                    const optColor =
                      optionEffect === 'allow'
                        ? 'var(--status-allow)'
                        : optionEffect === 'ask'
                          ? 'var(--status-ask)'
                          : 'var(--status-deny)';

                    return (
                      <button
                        key={optionEffect}
                        type="button"
                        onClick={() => {
                          updateEdgeEffect(id, optionEffect);
                          setMenuOpen(false);
                        }}
                        className={`flex w-full flex-col items-start rounded-[2px] px-2 py-1.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--surface-hover)]'
                            : 'hover:bg-[var(--surface-hover)]'
                        }`}
                      >
                        <span
                          className="font-mono text-xs font-semibold uppercase"
                          style={{ color: optColor }}
                        >
                          {meta.label}
                        </span>
                        <span className="text-[11px] text-[var(--text-secondary)]">
                          {meta.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="my-1 border-t border-[var(--border-subtle)]" />
                <button
                  type="button"
                  onClick={() => {
                    deleteEdge(id);
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-1.5 rounded-[2px] px-2 py-1.5 text-xs font-medium text-[var(--status-deny)] transition-colors hover:bg-[var(--surface-hover)] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Usuń połączenie</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
