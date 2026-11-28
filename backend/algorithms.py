import heapq
import math
from typing import Dict, List, Tuple, Optional, Any

# Standard Traffic Multipliers as per project specs
TRAFFIC_MULTIPLIERS = {
    "LOW": 1.0,
    "MODERATE": 1.5,
    "HIGH": 2.2
}

DEFAULT_WALKING_SPEED = 1.4  # meters per second

def format_duration(seconds: float) -> str:
    """Format travel time in human-friendly string (e.g., '2 min 37 sec')"""
    seconds = int(round(seconds))
    if seconds < 60:
        return f"{seconds} sec"
    mins = seconds // 60
    rem_sec = seconds % 60
    if rem_sec == 0:
        return f"{mins} min"
    return f"{mins} min {rem_sec} sec"

class CampusGraph:
    def __init__(self):
        # adj[u] = list of (v, edge_data)
        self.adj: Dict[int, List[Tuple[int, Dict[str, Any]]]] = {}
        self.nodes: Dict[int, Dict[str, Any]] = {}

    def add_node(self, node_id: int, node_data: Dict[str, Any]):
        self.nodes[node_id] = node_data
        if node_id not in self.adj:
            self.adj[node_id] = []

    def add_edge(self, u: int, v: int, distance: float, traffic_level: str, is_open: bool, pathway_id: int):
        if u not in self.adj:
            self.adj[u] = []
        if v not in self.adj:
            self.adj[v] = []

        edge_data = {
            "pathway_id": pathway_id,
            "distance": float(distance),
            "traffic_level": traffic_level.upper(),
            "is_open": is_open
        }

        # Undirected edge
        self.adj[u].append((v, edge_data))
        self.adj[v].append((u, edge_data))

    def get_edge_weight(self, edge: Dict[str, Any], mode: str) -> float:
        """Calculate edge weight based on navigation mode."""
        if not edge["is_open"]:
            return float('inf')

        dist = edge["distance"]
        traffic = edge["traffic_level"]
        multiplier = TRAFFIC_MULTIPLIERS.get(traffic, 1.0)

        if mode == "shortest_distance":
            return dist

        # Travel time in seconds: distance / walking_speed * multiplier
        travel_time = (dist / DEFAULT_WALKING_SPEED) * multiplier

        if mode == "fastest_time":
            return travel_time

        if mode == "traffic_aware":
            # Extra congestion aversion penalty for HIGH traffic
            congestion_penalty = 1.3 if traffic == "HIGH" else (1.1 if traffic == "MODERATE" else 1.0)
            return travel_time * congestion_penalty

        return dist

    def dijkstra(
        self,
        start_id: int,
        target_id: int,
        mode: str = "shortest_distance",
        banned_edges: Optional[set] = None
    ) -> Optional[Tuple[List[int], float]]:
        """
        Standard Dijkstra Shortest Path algorithm.
        Returns: (path_node_ids, total_weight) or None if unreachable.
        """
        if banned_edges is None:
            banned_edges = set()

        if start_id not in self.adj or target_id not in self.adj:
            return None

        distances: Dict[int, float] = {node: float('inf') for node in self.adj}
        predecessors: Dict[int, Optional[int]] = {node: None for node in self.adj}
        distances[start_id] = 0.0

        # Priority queue stores (cost, current_node)
        pq = [(0.0, start_id)]

        while pq:
            current_cost, u = heapq.heappop(pq)

            if current_cost > distances[u]:
                continue

            if u == target_id:
                break

            for v, edge in self.adj.get(u, []):
                # Check if pathway is closed
                if not edge["is_open"]:
                    continue

                # Check banned edge for alternative path search
                edge_pair = (min(u, v), max(u, v))
                if edge_pair in banned_edges:
                    continue

                weight = self.get_edge_weight(edge, mode)
                if weight == float('inf'):
                    continue

                new_cost = current_cost + weight
                if new_cost < distances[v]:
                    distances[v] = new_cost
                    predecessors[v] = u
                    heapq.heappush(pq, (new_cost, v))

        if distances[target_id] == float('inf'):
            return None

        # Reconstruct path
        path = []
        curr = target_id
        while curr is not None:
            path.append(curr)
            curr = predecessors[curr]
        path.reverse()

        return (path, distances[target_id])

    def build_route_details(self, path: List[int], mode: str) -> Dict[str, Any]:
        """Calculates distance, time, steps, and traffic conditions for a path."""
        total_distance = 0.0
        total_time_seconds = 0.0
        steps = []
        traffic_levels = []

        for i in range(len(path) - 1):
            u, v = path[i], path[i + 1]
            # Find the edge data between u and v
            edge_info = None
            for neighbor, data in self.adj.get(u, []):
                if neighbor == v:
                    edge_info = data
                    break

            if edge_info:
                dist = edge_info["distance"]
                traffic = edge_info["traffic_level"]
                multiplier = TRAFFIC_MULTIPLIERS.get(traffic, 1.0)
                step_time = (dist / DEFAULT_WALKING_SPEED) * multiplier

                total_distance += dist
                total_time_seconds += step_time
                traffic_levels.append(traffic)

                steps.append({
                    "from_id": u,
                    "to_id": v,
                    "from_name": self.nodes.get(u, {}).get("name", f"Loc #{u}"),
                    "to_name": self.nodes.get(v, {}).get("name", f"Loc #{v}"),
                    "distance": round(dist, 1),
                    "traffic_level": traffic,
                    "time_seconds": round(step_time, 1),
                    "is_open": edge_info["is_open"]
                })

        # Traffic summary
        if "HIGH" in traffic_levels:
            traffic_summary = "Heavy Traffic on parts of route"
        elif "MODERATE" in traffic_levels:
            traffic_summary = "Moderate Walking Traffic"
        else:
            traffic_summary = "Smooth / Low Traffic"

        route_names = [self.nodes.get(nid, {}).get("name", f"Loc #{nid}") for nid in path]

        return {
            "route_nodes": path,
            "route_names": route_names,
            "total_distance": round(total_distance, 1),
            "estimated_time": round(total_time_seconds, 1),
            "stops_count": max(0, len(path) - 2),
            "steps": steps,
            "traffic_summary": traffic_summary
        }

    def find_routes(
        self,
        start_id: int,
        target_id: int,
        mode: str = "shortest_distance"
    ) -> Dict[str, Any]:
        """
        Find primary recommended route and up to 2 distinct alternative routes.
        """
        if start_id == target_id:
            return {
                "success": False,
                "message": "Starting location and destination cannot be the same.",
                "mode": mode,
                "recommended_route": None,
                "alternative_routes": []
            }

        # 1. Primary best route
        primary_result = self.dijkstra(start_id, target_id, mode=mode)
        if not primary_result:
            return {
                "success": False,
                "message": "No available route to this destination. Connecting pathways may be closed or blocked.",
                "mode": mode,
                "recommended_route": None,
                "alternative_routes": []
            }

        primary_path, _ = primary_result
        primary_details = self.build_route_details(primary_path, mode)

        # Smart insight generation
        has_heavy = any(s["traffic_level"] == "HIGH" for s in primary_details["steps"])
        has_mod = any(s["traffic_level"] == "MODERATE" for s in primary_details["steps"])
        if mode == "shortest_distance":
            reason = "Direct shortest physical distance between selected buildings."
            if has_heavy:
                reason += " Note: moderate-to-heavy traffic present on path."
        elif mode == "fastest_time":
            reason = "Fastest calculated walking time accounting for pedestrian pace."
        else:
            reason = "Traffic-optimized route avoiding congested bottlenecks."

        recommended = {
            "route_id": "route_recommended",
            "title": "Recommended Route",
            **primary_details,
            "is_recommended": True,
            "reason": reason
        }

        # 2. Find alternative routes by penalizing or temporarily excluding edges from primary path
        alternatives = []
        seen_paths = [primary_path]

        # Try removing each edge in primary path one by one to find alternative paths
        for i in range(len(primary_path) - 1):
            u, v = primary_path[i], primary_path[i + 1]
            banned = {(min(u, v), max(u, v))}
            alt_res = self.dijkstra(start_id, target_id, mode=mode, banned_edges=banned)

            if alt_res:
                alt_path, _ = alt_res
                # Check uniqueness
                if alt_path not in seen_paths:
                    seen_paths.append(alt_path)
                    alt_details = self.build_route_details(alt_path, mode)

                    diff_dist = alt_details["total_distance"] - primary_details["total_distance"]
                    diff_time = alt_details["estimated_time"] - primary_details["estimated_time"]

                    if diff_time < -2:
                        alt_reason = f"Alternative path {abs(round(diff_time))}s faster due to lighter pathway traffic."
                    elif diff_dist > 0:
                        alt_reason = f"Scenic bypass (+{round(diff_dist, 1)}m) through open corridors."
                    else:
                        alt_reason = "Alternative campus pathway."

                    alternatives.append({
                        "route_id": f"route_alt_{len(alternatives) + 1}",
                        "title": f"Alternative Route {chr(65 + len(alternatives))}",
                        **alt_details,
                        "is_recommended": False,
                        "reason": alt_reason
                    })

                    if len(alternatives) >= 2:
                        break

        return {
            "success": True,
            "message": f"Successfully calculated optimal path using {mode.replace('_', ' ').title()}.",
            "mode": mode,
            "recommended_route": recommended,
            "alternative_routes": alternatives
        }
