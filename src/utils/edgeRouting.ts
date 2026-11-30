import { getTeamZoneColorTokens, type ThemeId } from '../theme/palettes';
import type {
  DelegationFlowEdge,
  OpenCodeFlowNode,
  OpenCodeTeamZoneFlowNode,
} from '../types/schema';

export interface EdgeRouteHint {
  centerY?: number;
  centerX?: number;
  offset: number;
  targetColor: string | null;
}

function parseValidHexColor(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed) ? trimmed : null;
}

const DEFAULT_NODE_WIDTH = 396;
const DEFAULT_NODE_HEIGHT = 480;
const DESIRED_LANE_GAP = 30;
const X_OVERLAP_PAD = 12;

interface DownwardEdgeDescriptor {
  id: string;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  minX: number;
  maxX: number;
  spanX: number;
  lo: number;
  hi: number;
  midY: number;
}

interface TightEdgeDescriptor {
  id: string;
  sx: number;
  tx: number;
  minX: number;
  maxX: number;
}

function intervalsOverlap(
  aMin: number,
  aMax: number,
  bMin: number,
  bMax: number,
  pad = X_OVERLAP_PAD
): boolean {
  return Math.max(aMin, bMin) <= Math.min(aMax, bMax) + pad;
}

/**
 * Wylicza bezkolizyjne tory poziome dla krawędzi delegowania,
 * aby linie mogły się przecinać pion/poziom, ale nigdy nie nakładały się
 * swoimi poziomymi odcinkami.
 */
export function computeEdgeRoutingMap(
  nodes: OpenCodeFlowNode[],
  edges: DelegationFlowEdge[],
  teamZones: OpenCodeTeamZoneFlowNode[] = [],
  activeTheme: ThemeId = 'phosphor'
): Record<string, EdgeRouteHint> {
  const routes: Record<string, EdgeRouteHint> = {};
  if (edges.length === 0 || (nodes.length === 0 && teamZones.length === 0)) return routes;

  const nodeMap = new Map<string, OpenCodeFlowNode>();
  for (const node of nodes) {
    nodeMap.set(node.id, node);
  }

  const zoneMap = new Map<string, OpenCodeTeamZoneFlowNode>();
  for (const zone of teamZones) {
    zoneMap.set(zone.id, zone);
  }

  const downwardEdges: Array<DownwardEdgeDescriptor & { targetColor: string | null }> = [];
  const tightOrReverseEdges: Array<TightEdgeDescriptor & { targetColor: string | null }> = [];

  for (const edge of edges) {
    const sourceNode = nodeMap.get(edge.source);
    if (!sourceNode) continue;

    const targetAgent = nodeMap.get(edge.target);
    const targetZone = zoneMap.get(edge.target);
    if (!targetAgent && !targetZone) continue;

    const sw = sourceNode.measured?.width ?? DEFAULT_NODE_WIDTH;
    const sh = sourceNode.measured?.height ?? DEFAULT_NODE_HEIGHT;
    const sx = sourceNode.position.x + sw / 2;
    const sy = sourceNode.position.y + sh + 8;

    let targetColor: string | null = null;
    let tx = 0;
    let ty = 0;

    if (targetZone) {
      targetColor = getTeamZoneColorTokens(targetZone.data.colorId, activeTheme).accent;
      const zw = targetZone.measured?.width ?? targetZone.width ?? targetZone.data.width;
      const zh = targetZone.measured?.height ?? targetZone.height ?? targetZone.data.height;
      const handleId = edge.targetHandle;

      if (handleId === 'team-left' || handleId === 'team-right') {
        routes[edge.id] = { offset: 28, targetColor };
        continue;
      }

      if (handleId === 'team-bottom') {
        tx = targetZone.position.x + zw / 2;
        ty = targetZone.position.y + zh + 8;
      } else {
        tx = targetZone.position.x + zw / 2;
        ty = targetZone.position.y - 8;
      }
    } else if (targetAgent) {
      targetColor = parseValidHexColor(targetAgent.data.color);
      const tw = targetAgent.measured?.width ?? DEFAULT_NODE_WIDTH;
      tx = targetAgent.position.x + tw / 2;
      ty = targetAgent.position.y - 8;
    }

    const minX = Math.min(sx, tx);
    const maxX = Math.max(sx, tx);
    const spanX = maxX - minX;
    const verticalGap = ty - sy;

    // Czysto pionowa linia nie ma poziomego odcinka
    if (spanX < 4 && verticalGap >= 32) {
      routes[edge.id] = { offset: 20, targetColor };
      continue;
    }

    if (verticalGap >= 36) {
      const clearance = Math.min(22, Math.max(12, Math.floor(verticalGap * 0.16)));
      const lo = sy + clearance;
      const hi = ty - clearance;
      downwardEdges.push({
        id: edge.id,
        sx,
        sy,
        tx,
        ty,
        minX,
        maxX,
        spanX,
        lo,
        hi,
        midY: (lo + hi) / 2,
        targetColor,
      });
    } else {
      tightOrReverseEdges.push({
        id: edge.id,
        sx,
        tx,
        minX,
        maxX,
        targetColor,
      });
    }
  }

  // Sortowanie deterministyczne: szersze rozpiętości poziome najpierw, potem od lewej do prawej
  downwardEdges.sort(
    (a, b) =>
      a.minX - b.minX ||
      b.spanX - a.spanX ||
      a.sx - b.sx ||
      a.id.localeCompare(b.id)
  );

  const placedDownward: Array<{ minX: number; maxX: number; centerY: number }> = [];

  for (const edge of downwardEdges) {
    const overlapping = placedDownward.filter((p) =>
      intervalsOverlap(edge.minX, edge.maxX, p.minX, p.maxX)
    );

    let chosenY = edge.midY;

    if (overlapping.length > 0) {
      const candidates: number[] = [];
      const corridorHeight = Math.max(0, edge.hi - edge.lo);
      const sampleStep = corridorHeight > 120 ? 3 : 2;

      candidates.push(edge.midY);
      for (let delta = sampleStep; delta <= corridorHeight / 2 + sampleStep; delta += sampleStep) {
        const up = edge.midY - delta;
        const down = edge.midY + delta;
        if (up >= edge.lo) candidates.push(up);
        if (down <= edge.hi) candidates.push(down);
      }

      let bestSafeY: number | null = null;
      let bestFallbackY = edge.midY;
      let bestFallbackMinDist = -1;

      for (const candidateY of candidates) {
        let minDist = Infinity;
        for (const p of overlapping) {
          const d = Math.abs(candidateY - p.centerY);
          if (d < minDist) minDist = d;
        }

        if (minDist >= DESIRED_LANE_GAP) {
          bestSafeY = candidateY;
          break;
        }

        if (minDist > bestFallbackMinDist + 0.5) {
          bestFallbackMinDist = minDist;
          bestFallbackY = candidateY;
        }
      }

      chosenY = bestSafeY !== null ? bestSafeY : bestFallbackY;
    }

    placedDownward.push({
      minX: edge.minX,
      maxX: edge.maxX,
      centerY: chosenY,
    });

    const maxSafeOffset = Math.max(8, Math.floor((edge.ty - edge.sy) / 2) - 2);
    routes[edge.id] = {
      centerY: chosenY,
      offset: Math.min(20, maxSafeOffset),
      targetColor: edge.targetColor,
    };
  }

  // Pętle zawracające (gdy cel jest powyżej lub bardzo blisko w pionie)
  tightOrReverseEdges.sort(
    (a, b) => a.minX - b.minX || a.sx - b.sx || a.id.localeCompare(b.id)
  );

  const placedTight: Array<{ minX: number; maxX: number; lane: number }> = [];
  for (const edge of tightOrReverseEdges) {
    const usedLanes = new Set<number>();
    for (const p of placedTight) {
      if (intervalsOverlap(edge.minX, edge.maxX, p.minX, p.maxX)) {
        usedLanes.add(p.lane);
      }
    }
    let lane = 0;
    while (usedLanes.has(lane)) {
      lane += 1;
    }
    placedTight.push({ minX: edge.minX, maxX: edge.maxX, lane });

    const xShift =
      lane === 0 ? 0 : (lane % 2 === 1 ? -1 : 1) * Math.ceil(lane / 2) * 18;
    routes[edge.id] = {
      centerX: (edge.sx + edge.tx) / 2 + xShift,
      offset: 24 + lane * 14,
      targetColor: edge.targetColor,
    };
  }

  return routes;
}
