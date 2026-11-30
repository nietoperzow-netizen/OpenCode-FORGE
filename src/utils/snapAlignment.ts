import type { Node } from '@xyflow/react';

export const SNAP_GRID_SIZE = 24;
export const SNAP_CARD_GAP = 24;
const AXIS_THRESHOLD = 14;
const GAP_THRESHOLD = 16;

export interface AlignmentGuide {
  orientation: 'vertical' | 'horizontal';
  position: number;
  start: number;
  end: number;
  kind: 'axis' | 'gap';
}

function snapToGridValue(val: number, gridSize = SNAP_GRID_SIZE): number {
  return Math.round(val / gridSize) * gridSize;
}

function getNodeSize(node: Node): { width: number; height: number } {
  const width = node.measured?.width ?? (node.type === 'opencodeSkill' ? 396 : 396);
  const height = node.measured?.height ?? (node.type === 'opencodeSkill' ? 400 : 480);
  return { width, height };
}

export function computeSnapAndGuides(
  draggedNode: Node,
  allNodes: Node[],
  snapEnabled: boolean
): { position: { x: number; y: number }; guides: AlignmentGuide[] } {
  if (!snapEnabled) {
    return {
      position: { x: draggedNode.position.x, y: draggedNode.position.y },
      guides: [],
    };
  }

  if (draggedNode.type === 'opencodeTeamZone') {
    return {
      position: {
        x: snapToGridValue(draggedNode.position.x),
        y: snapToGridValue(draggedNode.position.y),
      },
      guides: [],
    };
  }

  const { width: dw, height: dh } = getNodeSize(draggedNode);
  const rawX = draggedNode.position.x;
  const rawY = draggedNode.position.y;

  let bestXDist = Infinity;
  let snappedX: number | null = null;
  let xGuide: AlignmentGuide | null = null;

  let bestYDist = Infinity;
  let snappedY: number | null = null;
  let yGuide: AlignmentGuide | null = null;

  for (const other of allNodes) {
    if (other.id === draggedNode.id) continue;
    if (other.type === 'opencodeTeamZone') continue;
    const { width: ow, height: oh } = getNodeSize(other);
    const ox = other.position.x;
    const oy = other.position.y;

    const spanStartY = Math.min(rawY, oy) - 24;
    const spanEndY = Math.max(rawY + dh, oy + oh) + 24;
    const spanStartX = Math.min(rawX, ox) - 24;
    const spanEndX = Math.max(rawX + dw, ox + ow) + 24;

    // 1. Wyrównanie osi pionowych (lewa, środek, prawa)
    const xAxisCandidates: Array<{ targetX: number; guideX: number }> = [
      { targetX: ox, guideX: ox },
      { targetX: ox + ow - dw, guideX: ox + ow },
      { targetX: ox + ow / 2 - dw / 2, guideX: ox + ow / 2 },
    ];

    for (const cand of xAxisCandidates) {
      const dist = Math.abs(rawX - cand.targetX);
      if (dist <= AXIS_THRESHOLD && dist < bestXDist) {
        bestXDist = dist;
        snappedX = cand.targetX;
        xGuide = {
          orientation: 'vertical',
          position: cand.guideX,
          start: spanStartY,
          end: spanEndY,
          kind: 'axis',
        };
      }
    }

    // 2. Przyciąganie sąsiednich kart w poziomie z zachowaniem stałego odstępu (SNAP_CARD_GAP)
    const xGapCandidates: Array<{ targetX: number; guideX: number }> = [
      { targetX: ox + ow + SNAP_CARD_GAP, guideX: ox + ow + SNAP_CARD_GAP / 2 },
      { targetX: ox - SNAP_CARD_GAP - dw, guideX: ox - SNAP_CARD_GAP / 2 },
    ];

    for (const cand of xGapCandidates) {
      const dist = Math.abs(rawX - cand.targetX);
      if (dist <= GAP_THRESHOLD && dist < bestXDist) {
        bestXDist = dist;
        snappedX = cand.targetX;
        xGuide = {
          orientation: 'vertical',
          position: cand.guideX,
          start: spanStartY,
          end: spanEndY,
          kind: 'gap',
        };
      }
    }

    // 3. Wyrównanie osi poziomych (góra, środek, dół)
    const yAxisCandidates: Array<{ targetY: number; guideY: number }> = [
      { targetY: oy, guideY: oy },
      { targetY: oy + oh - dh, guideY: oy + oh },
      { targetY: oy + oh / 2 - dh / 2, guideY: oy + oh / 2 },
    ];

    for (const cand of yAxisCandidates) {
      const dist = Math.abs(rawY - cand.targetY);
      if (dist <= AXIS_THRESHOLD && dist < bestYDist) {
        bestYDist = dist;
        snappedY = cand.targetY;
        yGuide = {
          orientation: 'horizontal',
          position: cand.guideY,
          start: spanStartX,
          end: spanEndX,
          kind: 'axis',
        };
      }
    }

    // 4. Przyciąganie sąsiednich kart w pionie z zachowaniem stałego odstępu (SNAP_CARD_GAP)
    const yGapCandidates: Array<{ targetY: number; guideY: number }> = [
      { targetY: oy + oh + SNAP_CARD_GAP, guideY: oy + oh + SNAP_CARD_GAP / 2 },
      { targetY: oy - SNAP_CARD_GAP - dh, guideY: oy - SNAP_CARD_GAP / 2 },
    ];

    for (const cand of yGapCandidates) {
      const dist = Math.abs(rawY - cand.targetY);
      if (dist <= GAP_THRESHOLD && dist < bestYDist) {
        bestYDist = dist;
        snappedY = cand.targetY;
        yGuide = {
          orientation: 'horizontal',
          position: cand.guideY,
          start: spanStartX,
          end: spanEndX,
          kind: 'gap',
        };
      }
    }
  }

  const guides: AlignmentGuide[] = [];
  if (xGuide) guides.push(xGuide);
  if (yGuide) guides.push(yGuide);

  return {
    position: {
      x: snappedX !== null ? Math.round(snappedX) : snapToGridValue(rawX),
      y: snappedY !== null ? Math.round(snappedY) : snapToGridValue(rawY),
    },
    guides,
  };
}
