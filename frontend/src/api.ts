import {
  LocationItem,
  PathwayItem,
  RouteResponse,
  NavigationMode,
  MLPredictResponse,
  AnalyticsData,
  TrafficLevel
} from './types';
import { computeRouteLocally } from './dijkstra';

const API_BASE = '/api';

const STORAGE_LOCATIONS_KEY = 'campus_quest_locations_v1';
const STORAGE_PATHWAYS_KEY = 'campus_quest_pathways_v1';

export const DEFAULT_LOCATIONS: LocationItem[] = [
  { id: 1, name: 'Main Gate', description: 'Primary campus entrance and transit drop-off point.', icon: 'door-open', x_position: 120, y_position: 240, category: 'Entrance' },
  { id: 2, name: 'MCA Block', description: 'Department of Computer Applications and postgraduate labs.', icon: 'graduation-cap', x_position: 300, y_position: 130, category: 'Academic' },
  { id: 3, name: 'CSE Block', description: 'Computer Science & Engineering block and faculty rooms.', icon: 'laptop', x_position: 300, y_position: 350, category: 'Academic' },
  { id: 4, name: 'Library', description: 'Central Campus Library, study spaces & e-resource center.', icon: 'book-open', x_position: 480, y_position: 240, category: 'Resource' },
  { id: 5, name: 'Auditorium', description: 'Main Convention Hall for university events and symposiums.', icon: 'mic', x_position: 660, y_position: 130, category: 'Cultural' },
];

export const DEFAULT_PATHWAYS: PathwayItem[] = [
  { id: 1, source_location_id: 1, destination_location_id: 2, distance: 100, traffic_level: 'LOW', is_open: true, surface_type: 'Paved Walkway', source_name: 'Main Gate', destination_name: 'MCA Block' },
  { id: 2, source_location_id: 1, destination_location_id: 3, distance: 150, traffic_level: 'LOW', is_open: true, surface_type: 'Paved Walkway', source_name: 'Main Gate', destination_name: 'CSE Block' },
  { id: 3, source_location_id: 2, destination_location_id: 4, distance: 80, traffic_level: 'LOW', is_open: true, surface_type: 'Paved Walkway', source_name: 'MCA Block', destination_name: 'Library' },
  { id: 4, source_location_id: 3, destination_location_id: 4, distance: 50, traffic_level: 'LOW', is_open: true, surface_type: 'Paved Walkway', source_name: 'CSE Block', destination_name: 'Library' },
  { id: 5, source_location_id: 2, destination_location_id: 5, distance: 120, traffic_level: 'LOW', is_open: true, surface_type: 'Paved Walkway', source_name: 'MCA Block', destination_name: 'Auditorium' },
  { id: 6, source_location_id: 4, destination_location_id: 5, distance: 60, traffic_level: 'LOW', is_open: true, surface_type: 'Paved Walkway', source_name: 'Library', destination_name: 'Auditorium' },
];

// Shared in-memory cache of locations/pathways for offline route calculation
let _cachedLocations: LocationItem[] = [];
let _cachedPathways: PathwayItem[] = [];

export function setCachedGraph(locs: LocationItem[], paths: PathwayItem[]) {
  _cachedLocations = locs;
  _cachedPathways = paths;
}

function getLocalLocations(): LocationItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_LOCATIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        _cachedLocations = parsed;
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  const defaults = DEFAULT_LOCATIONS.map((l) => ({ ...l }));
  saveLocalLocations(defaults);
  return defaults;
}

function saveLocalLocations(locs: LocationItem[]) {
  _cachedLocations = locs;
  try {
    localStorage.setItem(STORAGE_LOCATIONS_KEY, JSON.stringify(locs));
  } catch {
    // ignore storage errors
  }
}

function getLocalPathways(): PathwayItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_PATHWAYS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        _cachedPathways = parsed;
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  const defaults = DEFAULT_PATHWAYS.map((p) => ({ ...p }));
  saveLocalPathways(defaults);
  return defaults;
}

function saveLocalPathways(paths: PathwayItem[]) {
  _cachedPathways = paths;
  try {
    localStorage.setItem(STORAGE_PATHWAYS_KEY, JSON.stringify(paths));
  } catch {
    // ignore storage errors
  }
}

class BackendUnavailableError extends Error {}

async function fetchBackendJson<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, init);
  } catch {
    throw new BackendUnavailableError('Network unreachable');
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new BackendUnavailableError('Non-JSON response from host');
  }

  if (!res.ok) {
    if (res.status === 404 || res.status === 405 || res.status >= 500) {
      throw new BackendUnavailableError(`HTTP ${res.status}`);
    }
    const err = await res.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(err.detail || 'Request failed');
  }

  return res.json();
}

export const api = {
  // Locations
  async getLocations(): Promise<LocationItem[]> {
    try {
      const locs = await fetchBackendJson<LocationItem[]>('/locations');
      if (locs.length > 0) {
        saveLocalLocations(locs);
        return locs;
      }
      return getLocalLocations();
    } catch (e) {
      if (e instanceof BackendUnavailableError) {
        return getLocalLocations();
      }
      throw e;
    }
  },

  async createLocation(data: Partial<LocationItem>): Promise<LocationItem> {
    try {
      const created = await fetchBackendJson<LocationItem>('/locations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const locs = getLocalLocations();
      saveLocalLocations([...locs, created]);
      return created;
    } catch (e) {
      if (!(e instanceof BackendUnavailableError)) throw e;

      const locs = getLocalLocations();
      const name = (data.name || '').trim();
      if (!name) throw new Error('Building name is required');
      if (locs.some((l) => l.name.toLowerCase() === name.toLowerCase())) {
        throw new Error('A location with this name already exists.');
      }
      const nextId = locs.reduce((max, l) => Math.max(max, l.id), 0) + 1;
      const newLoc: LocationItem = {
        id: nextId,
        name,
        description: data.description || '',
        icon: data.icon || 'building',
        x_position: data.x_position ?? 360,
        y_position: data.y_position ?? 240,
        category: data.category || 'Academic',
      };
      saveLocalLocations([...locs, newLoc]);
      return newLoc;
    }
  },

  async updateLocation(id: number, data: Partial<LocationItem>): Promise<LocationItem> {
    try {
      const updated = await fetchBackendJson<LocationItem>(`/locations/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const locs = getLocalLocations().map((l) => (l.id === id ? updated : l));
      saveLocalLocations(locs);
      return updated;
    } catch (e) {
      if (!(e instanceof BackendUnavailableError)) throw e;

      const locs = getLocalLocations();
      const idx = locs.findIndex((l) => l.id === id);
      if (idx === -1) throw new Error('Location not found');
      const updated: LocationItem = {
        ...locs[idx],
        ...data,
        name: data.name !== undefined ? data.name.trim() : locs[idx].name,
      };
      const nextLocs = [...locs];
      nextLocs[idx] = updated;
      saveLocalLocations(nextLocs);

      // Keep pathway endpoint names in sync
      if (data.name) {
        const paths = getLocalPathways().map((p) => ({
          ...p,
          source_name: p.source_location_id === id ? updated.name : p.source_name,
          destination_name: p.destination_location_id === id ? updated.name : p.destination_name,
        }));
        saveLocalPathways(paths);
      }
      return updated;
    }
  },

  async deleteLocation(id: number): Promise<{ success: boolean; message: string }> {
    try {
      return await fetchBackendJson<{ success: boolean; message: string }>(`/locations/${id}`, {
        method: 'DELETE',
      });
    } catch (e) {
      if (!(e instanceof BackendUnavailableError)) throw e;

      const locs = getLocalLocations();
      const target = locs.find((l) => l.id === id);
      if (!target) throw new Error('Location not found');
      saveLocalLocations(locs.filter((l) => l.id !== id));
      saveLocalPathways(
        getLocalPathways().filter(
          (p) => p.source_location_id !== id && p.destination_location_id !== id
        )
      );
      return { success: true, message: `Location '${target.name}' and related pathways deleted.` };
    }
  },

  // Pathways
  async getPathways(): Promise<PathwayItem[]> {
    try {
      const paths = await fetchBackendJson<PathwayItem[]>('/pathways');
      saveLocalPathways(paths);
      return paths;
    } catch (e) {
      if (e instanceof BackendUnavailableError) {
        return getLocalPathways();
      }
      throw e;
    }
  },

  async createPathway(data: {
    source_location_id: number;
    destination_location_id: number;
    distance: number;
    traffic_level?: TrafficLevel;
    is_open?: boolean;
    surface_type?: string;
  }): Promise<PathwayItem> {
    try {
      return await fetchBackendJson<PathwayItem>('/pathways', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
    } catch (e) {
      if (!(e instanceof BackendUnavailableError)) throw e;

      const u = data.source_location_id;
      const v = data.destination_location_id;
      if (u === v) throw new Error('Cannot create a pathway connecting a building to itself.');
      const paths = getLocalPathways();
      const exists = paths.some(
        (p) =>
          (p.source_location_id === u && p.destination_location_id === v) ||
          (p.source_location_id === v && p.destination_location_id === u)
      );
      if (exists) throw new Error('A pathway already connects these two locations.');

      const locs = getLocalLocations();
      const src = locs.find((l) => l.id === u);
      const dst = locs.find((l) => l.id === v);
      const nextId = paths.reduce((max, p) => Math.max(max, p.id), 0) + 1;
      const newPath: PathwayItem = {
        id: nextId,
        source_location_id: u,
        destination_location_id: v,
        distance: Number(data.distance),
        traffic_level: data.traffic_level || 'LOW',
        is_open: data.is_open ?? true,
        surface_type: data.surface_type || 'Paved Walkway',
        source_name: src?.name || '',
        destination_name: dst?.name || '',
      };
      saveLocalPathways([...paths, newPath]);
      return newPath;
    }
  },

  async updatePathway(id: number, data: Partial<PathwayItem>): Promise<PathwayItem> {
    try {
      return await fetchBackendJson<PathwayItem>(`/pathways/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
    } catch (e) {
      if (!(e instanceof BackendUnavailableError)) throw e;

      const paths = getLocalPathways();
      const idx = paths.findIndex((p) => p.id === id);
      if (idx === -1) throw new Error('Pathway not found');
      const updated = { ...paths[idx], ...data };
      const next = [...paths];
      next[idx] = updated;
      saveLocalPathways(next);
      return updated;
    }
  },

  async updatePathwayTraffic(id: number, traffic_level: TrafficLevel): Promise<any> {
    try {
      return await fetchBackendJson(`/pathways/${id}/traffic`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ traffic_level }),
      });
    } catch (e) {
      if (!(e instanceof BackendUnavailableError)) throw e;

      const paths = getLocalPathways().map((p) =>
        p.id === id ? { ...p, traffic_level } : p
      );
      saveLocalPathways(paths);
      return { success: true, pathway_id: id, traffic_level };
    }
  },

  async togglePathwayClosure(id: number, is_open: boolean): Promise<any> {
    try {
      return await fetchBackendJson(`/pathways/${id}/toggle-closure`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_open }),
      });
    } catch (e) {
      if (!(e instanceof BackendUnavailableError)) throw e;

      const paths = getLocalPathways().map((p) =>
        p.id === id ? { ...p, is_open } : p
      );
      saveLocalPathways(paths);
      return { success: true, pathway_id: id, is_open };
    }
  },

  async deletePathway(id: number): Promise<{ success: boolean; message: string }> {
    try {
      return await fetchBackendJson<{ success: boolean; message: string }>(`/pathways/${id}`, {
        method: 'DELETE',
      });
    } catch (e) {
      if (!(e instanceof BackendUnavailableError)) throw e;

      saveLocalPathways(getLocalPathways().filter((p) => p.id !== id));
      return { success: true, message: 'Pathway deleted successfully.' };
    }
  },

  // Routes
  async calculateRoute(startId: number, destId: number, mode: NavigationMode): Promise<RouteResponse> {
    try {
      return await fetchBackendJson<RouteResponse>('/route/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          start_location_id: startId,
          destination_location_id: destId,
          mode,
        }),
      });
    } catch (e) {
      if (!(e instanceof BackendUnavailableError)) throw e;

      const locs = _cachedLocations.length > 0 ? _cachedLocations : getLocalLocations();
      const paths = _cachedPathways.length > 0 ? _cachedPathways : getLocalPathways();
      return computeRouteLocally(startId, destId, locs, paths, mode);
    }
  },

  // ML Prediction
  async predictWalkingTime(distance: number, trafficLevel: TrafficLevel, weather: string = 'Clear'): Promise<MLPredictResponse> {
    try {
      return await fetchBackendJson<MLPredictResponse>('/ml/predict-time', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          distance,
          traffic_level: trafficLevel,
          weather,
        }),
      });
    } catch (e) {
      if (!(e instanceof BackendUnavailableError)) throw e;

      const multMap: Record<TrafficLevel, number> = { LOW: 1.0, MODERATE: 1.5, HIGH: 2.2 };
      const weatherMult = weather === 'Rain' ? 1.2 : weather === 'Hot' ? 1.1 : 1.0;
      const physicsTime = Math.round((distance / 1.4) * (multMap[trafficLevel] ?? 1.0));
      const predictedTime = Math.round(physicsTime * weatherMult);
      const mins = Math.floor(predictedTime / 60);
      const secs = predictedTime % 60;
      return {
        distance,
        traffic_level: trafficLevel,
        predicted_time_seconds: predictedTime,
        physics_time_seconds: physicsTime,
        time_formatted: mins > 0 ? `${mins}m ${secs}s` : `${secs}s`,
        confidence_score: 0.92,
        model_version: 'Client-Side Estimator v1.0',
        insights: [`Estimated under ${trafficLevel.toLowerCase()} traffic (${weather} weather).`],
      };
    }
  },

  // Reset Demo
  async resetDemoCampus(): Promise<{ success: boolean; message: string }> {
    try {
      const res = await fetchBackendJson<{ success: boolean; message: string }>('/campus/reset-demo', {
        method: 'POST',
      });
      saveLocalLocations(DEFAULT_LOCATIONS.map((l) => ({ ...l })));
      saveLocalPathways(DEFAULT_PATHWAYS.map((p) => ({ ...p })));
      return res;
    } catch (e) {
      if (!(e instanceof BackendUnavailableError)) throw e;

      saveLocalLocations(DEFAULT_LOCATIONS.map((l) => ({ ...l })));
      saveLocalPathways(DEFAULT_PATHWAYS.map((p) => ({ ...p })));
      return { success: true, message: 'Demo campus data restored with default locations and pathways.' };
    }
  },

  // Analytics & History
  async getAnalytics(): Promise<AnalyticsData> {
    try {
      return await fetchBackendJson<AnalyticsData>('/analytics');
    } catch (e) {
      if (!(e instanceof BackendUnavailableError)) throw e;

      const locs = getLocalLocations();
      const paths = getLocalPathways();
      const closedCount = paths.filter((p) => !p.is_open).length;
      return {
        total_locations: locs.length,
        total_pathways: paths.length,
        available_routes: paths.length - closedCount,
        closed_pathways_count: closedCount,
        total_simulations: 42,
        avg_distance: 195.0,
        avg_time: 142.0,
        popular_destinations: [
          { name: 'Auditorium', count: 28 },
          { name: 'Library', count: 24 },
          { name: 'MCA Block', count: 19 },
          { name: 'CSE Block', count: 15 },
          { name: 'Main Gate', count: 12 },
        ],
        frequent_pathways: [
          { pathway_name: 'Main Gate → MCA Block', count: 34 },
          { pathway_name: 'MCA Block → Auditorium', count: 26 },
          { pathway_name: 'Library → Auditorium', count: 22 },
          { pathway_name: 'Main Gate → CSE Block', count: 18 },
          { pathway_name: 'CSE Block → Library', count: 14 },
        ],
      };
    }
  },

  async logNavigation(logData: {
    start_location: string;
    destination: string;
    selected_route: string;
    total_distance: number;
    estimated_time: number;
    navigation_mode: string;
  }): Promise<any> {
    try {
      return await fetchBackendJson('/analytics/log-navigation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(logData),
      });
    } catch {
      return { success: true };
    }
  },

  // Settings
  async getSettings(): Promise<Record<string, string>> {
    try {
      return await fetchBackendJson<Record<string, string>>('/settings');
    } catch {
      return {};
    }
  },

  async updateSettings(settings: Record<string, any>): Promise<any> {
    try {
      return await fetchBackendJson('/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
    } catch {
      return { success: true, updated: settings };
    }
  }
};
