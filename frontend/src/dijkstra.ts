/**
 * Frontend Dijkstra implementation.
 * Used as a fallback when the FastAPI backend is unreachable (e.g. on Vercel static deploy).
 */
import { LocationItem, PathwayItem, RouteResponse, RouteResult, NavigationMode, TrafficLevel } from './types';

const WALK_SPEED = 1.4; // m/s
const TRAFFIC_MULT: Record<TrafficLevel, number> = { LOW: 1.0, MODERATE: 1.5, HIGH: 2.2 };

function edgeWeight(pathway: PathwayItem, mode: NavigationMode): number {
  if (!pathway.is_open) return Infinity;
  const mult = TRAFFIC_MULT[pathway.traffic_level] ?? 1.0;
  if (mode === 'shortest_distance') return pathway.distance;
  return (pathway.distance / WALK_SPEED) * mult; // seconds
}

function dijkstra(
  startId: number,
  endId: number,
  locations: LocationItem[],
  pathways: PathwayItem[],
  mode: NavigationMode
): number[] | null {
  const dist: Record<number, number> = {};
  const prev: Record<number, number | null> = {};
  const visited = new Set<number>();

  locations.forEach((l) => {
    dist[l.id] = Infinity;
    prev[l.id] = null;
  });
  dist[startId] = 0;

  const queue = new Set<number>(locations.map((l) => l.id));

  while (queue.size > 0) {
    // Pick node with smallest dist
    let u = -1;
    queue.forEach((id) => {
      if (u === -1 || dist[id] < dist[u]) u = id;
    });
    if (u === -1 || dist[u] === Infinity) break;
    queue.delete(u);
    visited.add(u);
    if (u === endId) break;

    // Neighbours via pathways (undirected)
    pathways.forEach((p) => {
      let neighbour = -1;
      if (p.source_location_id === u) neighbour = p.destination_location_id;
      else if (p.destination_location_id === u) neighbour = p.source_location_id;
      if (neighbour === -1 || visited.has(neighbour)) return;

      const w = edgeWeight(p, mode);
      if (dist[u] + w < dist[neighbour]) {
        dist[neighbour] = dist[u] + w;
        prev[neighbour] = u;
      }
    });
  }

  if (dist[endId] === Infinity) return null;

  // Reconstruct path
  const path: number[] = [];
  let cur: number | null = endId;
  while (cur !== null) {
    path.unshift(cur);
    cur = prev[cur] ?? null;
  }
  return path;
}

export function computeRouteLocally(
  startId: number,
  endId: number,
  locations: LocationItem[],
  pathways: PathwayItem[],
  mode: NavigationMode
): RouteResponse {
  const locMap: Record<number, LocationItem> = {};
  locations.forEach((l) => (locMap[l.id] = l));

  const path = dijkstra(startId, endId, locations, pathways, mode);

  if (!path) {
    return {
      success: false,
      message: 'No available route between these locations.',
      mode,
      recommended_route: null,
      alternative_routes: [],
    };
  }

  // Build steps
  let totalDist = 0;
  let totalTime = 0;
  const steps = [];
  for (let i = 0; i < path.length - 1; i++) {
    const u = path[i];
    const v = path[i + 1];
    const pw = pathways.find(
      (p) =>
        (p.source_location_id === u && p.destination_location_id === v) ||
        (p.source_location_id === v && p.destination_location_id === u)
    );
    if (!pw) continue;
    const mult = TRAFFIC_MULT[pw.traffic_level] ?? 1.0;
    const time = (pw.distance / WALK_SPEED) * mult;
    totalDist += pw.distance;
    totalTime += time;
    steps.push({
      from_id: u,
      to_id: v,
      from_name: locMap[u]?.name ?? String(u),
      to_name: locMap[v]?.name ?? String(v),
      distance: pw.distance,
      traffic_level: pw.traffic_level,
      time_seconds: Math.round(time),
      is_open: pw.is_open,
    });
  }

  const route_names = path.map((id) => locMap[id]?.name ?? String(id));
  const trafficLevels = steps.map((s) => s.traffic_level);
  const trafficSummary =
    trafficLevels.includes('HIGH')
      ? 'Heavy traffic on some segments'
      : trafficLevels.includes('MODERATE')
      ? 'Moderate traffic on route'
      : 'Clear – low traffic throughout';

  const recommended: RouteResult = {
    route_id: `local-${startId}-${endId}`,
    title:
      mode === 'shortest_distance'
        ? '🗺️ Shortest Distance Route'
        : mode === 'fastest_time'
        ? '⚡ Fastest Walking Route'
        : '🚦 Traffic-Aware Route',
    route_nodes: path,
    route_names,
    total_distance: Math.round(totalDist),
    estimated_time: Math.round(totalTime),
    stops_count: path.length,
    steps,
    traffic_summary: trafficSummary,
    is_recommended: true,
    reason:
      mode === 'shortest_distance'
        ? 'Minimum total distance path using Dijkstra\'s algorithm.'
        : 'Minimum travel time considering traffic multipliers.',
  };

  return {
    success: true,
    message: 'Route calculated successfully (offline mode).',
    mode,
    recommended_route: recommended,
    alternative_routes: [],
  };
}
