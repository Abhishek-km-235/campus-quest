export type TrafficLevel = 'LOW' | 'MODERATE' | 'HIGH';

export type NavigationMode = 'shortest_distance' | 'fastest_time' | 'traffic_aware';

export interface LocationItem {
  id: number;
  name: string;
  description: string;
  icon: string;
  x_position: number;
  y_position: number;
  category: string;
  created_at?: string;
}

export interface PathwayItem {
  id: number;
  source_location_id: number;
  destination_location_id: number;
  distance: number;
  traffic_level: TrafficLevel;
  is_open: boolean;
  surface_type: string;
  source_name?: string;
  destination_name?: string;
}

export interface RouteStep {
  from_id: number;
  to_id: number;
  from_name: string;
  to_name: string;
  distance: number;
  traffic_level: TrafficLevel;
  time_seconds: number;
  is_open: boolean;
}

export interface RouteResult {
  route_id: string;
  title: string;
  route_nodes: number[];
  route_names: string[];
  total_distance: number;
  estimated_time: number;
  stops_count: number;
  steps: RouteStep[];
  traffic_summary: string;
  is_recommended: boolean;
  reason: string;
}

export interface RouteResponse {
  success: boolean;
  message: string;
  mode: NavigationMode;
  recommended_route?: RouteResult | null;
  alternative_routes: RouteResult[];
}

export interface MLPredictResponse {
  distance: number;
  traffic_level: TrafficLevel;
  predicted_time_seconds: number;
  physics_time_seconds: number;
  time_formatted: string;
  confidence_score: number;
  model_version: string;
  insights: string[];
}

export interface DestinationFrequency {
  name: string;
  count: number;
}

export interface PathwayUsage {
  pathway_name: string;
  count: number;
}

export interface AnalyticsData {
  total_locations: number;
  total_pathways: number;
  available_routes: number;
  closed_pathways_count: number;
  total_simulations: number;
  avg_distance: number;
  avg_time: number;
  popular_destinations: DestinationFrequency[];
  frequent_pathways: PathwayUsage[];
}
