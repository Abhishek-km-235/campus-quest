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

// Shared in-memory cache of locations/pathways for offline route calculation
let _cachedLocations: LocationItem[] = [];
let _cachedPathways: PathwayItem[] = [];
export function setCachedGraph(locs: LocationItem[], paths: PathwayItem[]) {
  _cachedLocations = locs;
  _cachedPathways = paths;
}

export const api = {
  // Locations
  async getLocations(): Promise<LocationItem[]> {
    const res = await fetch(`${API_BASE}/locations`);
    if (!res.ok) throw new Error('Failed to fetch campus locations');
    return res.json();
  },

  async createLocation(data: Partial<LocationItem>): Promise<LocationItem> {
    const res = await fetch(`${API_BASE}/locations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Failed to create location' }));
      throw new Error(err.detail || 'Failed to create location');
    }
    return res.json();
  },

  async updateLocation(id: number, data: Partial<LocationItem>): Promise<LocationItem> {
    const res = await fetch(`${API_BASE}/locations/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update location');
    return res.json();
  },

  async deleteLocation(id: number): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/locations/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete location');
    return res.json();
  },

  // Pathways
  async getPathways(): Promise<PathwayItem[]> {
    const res = await fetch(`${API_BASE}/pathways`);
    if (!res.ok) throw new Error('Failed to fetch pathways');
    return res.json();
  },

  async createPathway(data: {
    source_location_id: number;
    destination_location_id: number;
    distance: number;
    traffic_level?: TrafficLevel;
    is_open?: boolean;
    surface_type?: string;
  }): Promise<PathwayItem> {
    const res = await fetch(`${API_BASE}/pathways`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Failed to create pathway' }));
      throw new Error(err.detail || 'Failed to create pathway');
    }
    return res.json();
  },

  async updatePathway(id: number, data: Partial<PathwayItem>): Promise<PathwayItem> {
    const res = await fetch(`${API_BASE}/pathways/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update pathway');
    return res.json();
  },

  async updatePathwayTraffic(id: number, traffic_level: TrafficLevel): Promise<any> {
    const res = await fetch(`${API_BASE}/pathways/${id}/traffic`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ traffic_level }),
    });
    if (!res.ok) throw new Error('Failed to update traffic');
    return res.json();
  },

  async togglePathwayClosure(id: number, is_open: boolean): Promise<any> {
    const res = await fetch(`${API_BASE}/pathways/${id}/toggle-closure`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_open }),
    });
    if (!res.ok) throw new Error('Failed to toggle pathway closure');
    return res.json();
  },

  async deletePathway(id: number): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/pathways/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete pathway');
    return res.json();
  },

  // Routes
  async calculateRoute(startId: number, destId: number, mode: NavigationMode): Promise<RouteResponse> {
    try {
      const res = await fetch(`${API_BASE}/route/calculate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          start_location_id: startId,
          destination_location_id: destId,
          mode,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: 'Route calculation failed' }));
        throw new Error(err.detail || 'Route calculation failed');
      }
      return res.json();
    } catch (e) {
      // Backend unreachable – run Dijkstra locally in the browser
      console.warn('Backend unavailable, running Dijkstra locally:', e);
      return computeRouteLocally(startId, destId, _cachedLocations, _cachedPathways, mode);
    }
  },

  // ML Prediction
  async predictWalkingTime(distance: number, trafficLevel: TrafficLevel, weather: string = 'Clear'): Promise<MLPredictResponse> {
    const res = await fetch(`${API_BASE}/ml/predict-time`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        distance,
        traffic_level: trafficLevel,
        weather,
      }),
    });
    if (!res.ok) throw new Error('Failed to get ML prediction');
    return res.json();
  },

  // Reset Demo
  async resetDemoCampus(): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/campus/reset-demo`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Failed to reset demo campus');
    return res.json();
  },

  // Analytics & History
  async getAnalytics(): Promise<AnalyticsData> {
    const res = await fetch(`${API_BASE}/analytics`);
    if (!res.ok) throw new Error('Failed to fetch analytics');
    return res.json();
  },

  async logNavigation(logData: {
    start_location: string;
    destination: string;
    selected_route: string;
    total_distance: number;
    estimated_time: number;
    navigation_mode: string;
  }): Promise<any> {
    const res = await fetch(`${API_BASE}/analytics/log-navigation`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(logData),
    });
    return res.json();
  },

  // Settings
  async getSettings(): Promise<Record<string, string>> {
    const res = await fetch(`${API_BASE}/settings`);
    if (!res.ok) throw new Error('Failed to fetch settings');
    return res.json();
  },

  async updateSettings(settings: Record<string, any>): Promise<any> {
    const res = await fetch(`${API_BASE}/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    });
    return res.json();
  }
};
