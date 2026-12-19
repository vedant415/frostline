import type { HazardReport, PlowCorridor, WarmingCenter } from '../types/emergency';

export interface RouteNode {
  id: string;
  label: string;
  x: number;
  y: number;
  isStartSector?: boolean;
}

interface RouteEdge {
  from: string;
  to: string;
  corridorId: string;
  distanceMi: number;
}

export const ROUTE_NODES: RouteNode[] = [
  // Starting neighborhood anchor nodes
  { id: 'nw-ridge', label: 'Oakwood Ridge (NW)', x: 220, y: 160, isStartSector: true },
  { id: 'north-cedar', label: 'Cedar Valley (North)', x: 365, y: 190, isStartSector: true },
  { id: 'west-mill', label: 'Westgate / Mill Creek', x: 220, y: 285, isStartSector: true },
  { id: 'sw-birch', label: 'Birch Hollow (SW)', x: 255, y: 465, isStartSector: true },
  { id: 'central-hub', label: 'Pinecrest Central', x: 430, y: 275, isStartSector: true },
  { id: 'south-stn', label: 'South Station', x: 460, y: 420, isStartSector: true },
  { id: 'east-river', label: 'Riverfront (East)', x: 680, y: 260, isStartSector: true },
  { id: 'lake-causeway', label: 'Harborview Causeway', x: 870, y: 415, isStartSector: true },

  // Intermediate connector junctions matching corridor polylines
  { id: 'cor1-w', label: 'West Pinecrest', x: 60, y: 290 },
  { id: 'cor1-e', label: 'East Pinecrest', x: 940, y: 248 },
  { id: 'cor2-n', label: 'North Cedar', x: 340, y: 60 },
  { id: 'cor2-s', label: 'South Cedar', x: 490, y: 590 },
  { id: 'cor3-nw', label: 'St. Jude North', x: 540, y: 120 },
  { id: 'cor3-ne', label: 'Riverfront Clinic', x: 640, y: 165 },
  { id: 'cor3-se', label: 'Elm & Riverfront', x: 660, y: 390 },
  { id: 'cor3-sw', label: 'River Park', x: 560, y: 480 },
  { id: 'cor4-w', label: 'Upper Oakwood', x: 110, y: 120 },
  { id: 'cor4-e', label: 'Ridge Terrace', x: 470, y: 150 },
  { id: 'cor5-w', label: 'South Rail West', x: 160, y: 490 },
  { id: 'cor5-m', label: 'Rail Underpass W', x: 320, y: 455 },
  { id: 'cor6-n', label: 'North Causeway', x: 760, y: 80 },
  { id: 'cor6-m1', label: 'Causeway Mile 1.8', x: 795, y: 210 },
  { id: 'cor6-m2', label: 'Harbor Point', x: 825, y: 330 },
  { id: 'cor6-s', label: 'South Bay', x: 910, y: 550 },
  { id: 'cor7-nw', label: 'Maple Curve', x: 115, y: 380 },
  { id: 'cor7-sw', label: 'Lower Mill Creek', x: 210, y: 575 },
];

const ROAD_EDGES: RouteEdge[] = [
  // cor-1 Pinecrest Arterial
  { from: 'cor1-w', to: 'west-mill', corridorId: 'cor-1', distanceMi: 0.9 },
  { from: 'west-mill', to: 'central-hub', corridorId: 'cor-1', distanceMi: 1.1 },
  { from: 'central-hub', to: 'east-river', corridorId: 'cor-1', distanceMi: 1.3 },
  { from: 'east-river', to: 'cor1-e', corridorId: 'cor-1', distanceMi: 1.2 },

  // cor-2 Cedar Valley Pkwy
  { from: 'cor2-n', to: 'north-cedar', corridorId: 'cor-2', distanceMi: 0.8 },
  { from: 'north-cedar', to: 'central-hub', corridorId: 'cor-2', distanceMi: 0.7 },
  { from: 'central-hub', to: 'south-stn', corridorId: 'cor-2', distanceMi: 0.9 },
  { from: 'south-stn', to: 'cor2-s', corridorId: 'cor-2', distanceMi: 1.0 },

  // cor-3 Riverfront Loop
  { from: 'cor3-nw', to: 'cor3-ne', corridorId: 'cor-3', distanceMi: 0.7 },
  { from: 'cor3-ne', to: 'east-river', corridorId: 'cor-3', distanceMi: 0.6 },
  { from: 'east-river', to: 'cor3-se', corridorId: 'cor-3', distanceMi: 0.8 },
  { from: 'cor3-se', to: 'cor3-sw', corridorId: 'cor-3', distanceMi: 0.8 },

  // cor-4 Oakwood Ridge Drive
  { from: 'cor4-w', to: 'nw-ridge', corridorId: 'cor-4', distanceMi: 0.7 },
  { from: 'nw-ridge', to: 'north-cedar', corridorId: 'cor-4', distanceMi: 0.9 },
  { from: 'north-cedar', to: 'cor4-e', corridorId: 'cor-4', distanceMi: 0.8 },

  // cor-5 South Station Connector
  { from: 'cor5-w', to: 'cor5-m', corridorId: 'cor-5', distanceMi: 0.9 },
  { from: 'cor5-m', to: 'south-stn', corridorId: 'cor-5', distanceMi: 0.8 },
  { from: 'south-stn', to: 'cor3-se', corridorId: 'cor-5', distanceMi: 1.1 },
  { from: 'cor3-se', to: 'lake-causeway', corridorId: 'cor-5', distanceMi: 1.2 },

  // cor-6 Harborview Causeway
  { from: 'cor6-n', to: 'cor6-m1', corridorId: 'cor-6', distanceMi: 0.9 },
  { from: 'cor6-m1', to: 'cor6-m2', corridorId: 'cor-6', distanceMi: 0.7 },
  { from: 'cor6-m2', to: 'lake-causeway', corridorId: 'cor-6', distanceMi: 0.6 },
  { from: 'lake-causeway', to: 'cor6-s', corridorId: 'cor-6', distanceMi: 0.8 },

  // cor-7 Mill Creek Road
  { from: 'cor7-nw', to: 'west-mill', corridorId: 'cor-7', distanceMi: 0.8 },
  { from: 'west-mill', to: 'sw-birch', corridorId: 'cor-7', distanceMi: 1.0 },
  { from: 'sw-birch', to: 'cor7-sw', corridorId: 'cor-7', distanceMi: 0.7 },

  // Short neighborhood cross-links connecting SW Birch & Riverfront/Eastside cleanly
  { from: 'sw-birch', to: 'cor5-m', corridorId: 'cor-5', distanceMi: 0.4 },
  { from: 'cor3-ne', to: 'north-cedar', corridorId: 'cor-2', distanceMi: 1.3 },
  { from: 'east-river', to: 'cor6-m2', corridorId: 'cor-6', distanceMi: 0.9 },
];

const SHELTER_NODE_MAP: Record<string, string> = {
  'sh-1': 'central-hub',
  'sh-2': 'north-cedar',
  'sh-3': 'east-river',
  'sh-4': 'west-mill',
  'sh-5': 'south-stn',
  'sh-6': 'cor6-m2',
};

function pointToSegmentDist(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export interface SafeRouteResult {
  startNode: RouteNode;
  shelter: WarmingCenter;
  polylinePoints: string;
  nodeLabels: string[];
  corridorNames: string[];
  distanceMi: number;
  etaMinutes: number;
  warnings: string[];
  avoidedHazards: HazardReport[];
  usesImpassableRoad: boolean;
}

export interface RouteOptions {
  requirePets?: boolean;
  requireAccessible?: boolean;
  requireMedical?: boolean;
  requireGenerator?: boolean;
}

/**
 * Finds the safest open warming center and optimal route using Dijkstra's algorithm,
 * weighting cleared plow corridors favorably and penalizing/avoiding impassable roads
 * and active critical hazards (e.g., downed power lines, black ice).
 */
export function computeSafeShelterRoute(
  startNodeId: string,
  shelters: WarmingCenter[],
  corridors: PlowCorridor[],
  hazards: HazardReport[],
  options: RouteOptions = {}
): SafeRouteResult | null {
  const startNode = ROUTE_NODES.find((n) => n.id === startNodeId);
  if (!startNode) return null;

  const eligibleShelters = shelters.filter((sh) => {
    if (sh.status === 'standby') return false;
    if (sh.occupied >= sh.capacity) return false;
    if (options.requirePets && !sh.amenities.includes('pets')) return false;
    if (options.requireAccessible && !sh.amenities.includes('accessible')) return false;
    if (options.requireMedical && !sh.amenities.includes('medical')) return false;
    if (options.requireGenerator && !sh.amenities.includes('generator')) return false;
    return true;
  });

  if (eligibleShelters.length === 0) return null;

  const nodeMap = new Map(ROUTE_NODES.map((n) => [n.id, n]));
  const corridorMap = new Map(corridors.map((c) => [c.id, c]));
  const activeHazards = hazards.filter((h) => h.status !== 'cleared');

  // Build weighted bidirectional adjacency list
  const adj = new Map<
    string,
    Array<{
      to: string;
      corridor: PlowCorridor;
      distanceMi: number;
      cost: number;
      edgeHazards: HazardReport[];
    }>
  >();

  for (const n of ROUTE_NODES) adj.set(n.id, []);

  for (const edge of ROAD_EDGES) {
    const a = nodeMap.get(edge.from);
    const b = nodeMap.get(edge.to);
    const corridor = corridorMap.get(edge.corridorId);
    if (!a || !b || !corridor) continue;

    // Identify active hazards within 38 SVG units of this road segment
    const edgeHazards = activeHazards.filter(
      (h) => pointToSegmentDist(h.mapX, h.mapY, a.x, a.y, b.x, b.y) < 38
    );

    const statusMultiplier =
      corridor.status === 'cleared'
        ? 1
        : corridor.status === 'plowing'
        ? 2.2
        : 11; // strongly avoid unless no alternate path exists

    const hazardPenalty = edgeHazards.reduce((sum, h) => {
      if (h.severity === 'critical') return sum + (h.category === 'power_line' ? 14 : 7);
      if (h.severity === 'high') return sum + 2.5;
      return sum + 0.8;
    }, 0);

    const cost = edge.distanceMi * statusMultiplier + hazardPenalty;

    adj.get(edge.from)?.push({ to: edge.to, corridor, distanceMi: edge.distanceMi, cost, edgeHazards });
    adj.get(edge.to)?.push({ to: edge.from, corridor, distanceMi: edge.distanceMi, cost, edgeHazards });
  }

  // Dijkstra from startNodeId
  const dist = new Map<string, number>();
  const prev = new Map<
    string,
    { nodeId: string; corridor: PlowCorridor; distanceMi: number; edgeHazards: HazardReport[] } | null
  >();
  const visited = new Set<string>();

  for (const n of ROUTE_NODES) {
    dist.set(n.id, Number.POSITIVE_INFINITY);
    prev.set(n.id, null);
  }
  dist.set(startNodeId, 0);

  while (visited.size < ROUTE_NODES.length) {
    let u: string | null = null;
    let best = Number.POSITIVE_INFINITY;
    for (const [id, d] of dist.entries()) {
      if (!visited.has(id) && d < best) {
        best = d;
        u = id;
      }
    }
    if (!u || best === Number.POSITIVE_INFINITY) break;
    visited.add(u);

    for (const e of adj.get(u) ?? []) {
      const alt = best + e.cost;
      if (alt < (dist.get(e.to) ?? Number.POSITIVE_INFINITY)) {
        dist.set(e.to, alt);
        prev.set(e.to, {
          nodeId: u,
          corridor: e.corridor,
          distanceMi: e.distanceMi,
          edgeHazards: e.edgeHazards,
        });
      }
    }
  }

  // Pick eligible shelter with lowest safety-weighted travel cost
  let bestShelter = eligibleShelters[0];
  let bestCost = Number.POSITIVE_INFINITY;
  for (const sh of eligibleShelters) {
    const targetNodeId = SHELTER_NODE_MAP[sh.id] ?? 'central-hub';
    const c = dist.get(targetNodeId) ?? Number.POSITIVE_INFINITY;
    // Slight preference for shelters with more open beds when costs tie
    const capacityBonus = sh.status === 'near_full' ? 0.6 : 0;
    if (c + capacityBonus < bestCost) {
      bestCost = c + capacityBonus;
      bestShelter = sh;
    }
  }

  const targetNodeId = SHELTER_NODE_MAP[bestShelter.id] ?? 'central-hub';
  const pathNodeIds: string[] = [];
  const usedCorridors = new Set<string>();
  const warnings = new Set<string>();
  let totalDist = 0;
  let usesImpassableRoad = false;

  let cur: string | null = targetNodeId;
  while (cur) {
    pathNodeIds.unshift(cur);
    const step = prev.get(cur);
    if (!step) break;
    totalDist += step.distanceMi;
    usedCorridors.add(step.corridor.name);
    if (step.corridor.status === 'impassable') {
      usesImpassableRoad = true;
      warnings.add(`${step.corridor.name} is marked impassable — request tracked rescue if stranded.`);
    } else if (step.corridor.status === 'plowing') {
      warnings.add(`Expect active plows along ${step.corridor.name}.`);
    }
    for (const hz of step.edgeHazards) {
      warnings.add(`Caution near ${hz.code}: ${hz.title}`);
    }
    cur = step.nodeId;
  }

  const coords = pathNodeIds
    .map((id) => nodeMap.get(id))
    .filter((n): n is RouteNode => Boolean(n));

  // Append exact shelter pin coordinate for clean visual finish
  const polylinePoints = [
    ...coords.map((n) => `${n.x},${n.y}`),
    `${bestShelter.mapX},${bestShelter.mapY}`,
  ].join(' ');

  // Compute hazards avoided (active critical/high hazards NOT on chosen route)
  const routeCorridorNames = Array.from(usedCorridors);
  const avoidedHazards = activeHazards.filter((hz) => {
    if (hz.severity !== 'critical' && hz.severity !== 'high') return false;
    return !Array.from(warnings).some((w) => w.includes(hz.code));
  }).slice(0, 3);

  const avgMph = usesImpassableRoad ? 6 : 16;
  const etaMinutes = Math.max(2, Math.round((totalDist / avgMph) * 60));

  return {
    startNode,
    shelter: bestShelter,
    polylinePoints,
    nodeLabels: coords.map((n) => n.label),
    corridorNames: routeCorridorNames,
    distanceMi: Number(totalDist.toFixed(1)),
    etaMinutes,
    warnings: Array.from(warnings).slice(0, 3),
    avoidedHazards,
    usesImpassableRoad,
  };
}
