from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Optional

import networkx as nx

DEFAULT_ROAD_NETWORK_PATH = Path(__file__).resolve().parent.parent / "data" / "road_network.json"


class RoadNetwork:
    """Undirected weighted road network backed by NetworkX."""

    def __init__(self, data_path: Path = DEFAULT_ROAD_NETWORK_PATH) -> None:
        self.data_path = data_path
        self.city_name: str = ""
        self.graph: nx.Graph = nx.Graph()
        self.reload()

    def reload(self) -> None:
        """Load nodes and edges from road_network.json into an undirected graph."""
        raw = json.loads(self.data_path.read_text(encoding="utf-8"))
        self.city_name = raw.get("city_name", "Bhubaneswar")
        self.graph = nx.Graph()

        for node in raw.get("nodes", []):
            node_id = node["id"]
            self.graph.add_node(
                node_id,
                id=node_id,
                name=node.get("name", node_id),
                lat=float(node["lat"]),
                lng=float(node["lng"]),
                zone=node.get("zone", ""),
            )

        for edge in raw.get("edges", []):
            source = edge["source"]
            target = edge["target"]
            travel_time = float(edge.get("travel_time", edge.get("travel_time_min", 1.0)))
            is_closed = bool(
                edge.get("is_closed", edge.get("status", "open") != "open")
            )
            self.graph.add_edge(
                source,
                target,
                source=source,
                target=target,
                travel_time=travel_time,
                travel_time_min=travel_time,
                distance_km=float(edge.get("distance_km", 0.0)),
                road_name=edge.get("road_name", f"{source}-{target}"),
                is_closed=is_closed,
                status="closed" if is_closed else "open",
            )

    @staticmethod
    def _edge_weight(_u: str, _v: str, attrs: dict[str, Any]) -> Optional[float]:
        """Return None when an edge is closed so Dijkstra ignores it without deleting it."""
        if attrs.get("is_closed", False):
            return None
        return float(attrs.get("travel_time", attrs.get("travel_time_min", 1.0)))

    def shortest_route(self, source: str, target: str) -> Optional[tuple[float, list[str]]]:
        """Compute shortest open-road path and total travel time using Dijkstra."""
        if source not in self.graph or target not in self.graph:
            return None
        if source == target:
            return 0.0, [source]

        try:
            path = nx.dijkstra_path(self.graph, source=source, target=target, weight=self._edge_weight)
        except (nx.NetworkXNoPath, nx.NodeNotFound):
            return None

        total_time = sum(
            float(self.graph[u][v].get("travel_time", self.graph[u][v].get("travel_time_min", 1.0)))
            for u, v in zip(path, path[1:])
        )
        return round(total_time, 2), list(path)

    def route_distance(self, path: list[str]) -> float:
        """Compute total distance in km along an ordered node path."""
        if len(path) < 2:
            return 0.0
        distance = sum(
            float(self.graph[u][v].get("distance_km", 0.0))
            for u, v in zip(path, path[1:])
        )
        return round(distance, 2)

    def shortest_route_with_distance(
        self, source: str, target: str
    ) -> Optional[tuple[float, float, list[str]]]:
        """Return (total_time, distance_km, ordered_node_path) or None if unreachable."""
        result = self.shortest_route(source, target)
        if result is None:
            return None
        total_time, path = result
        return total_time, self.route_distance(path), path

    def set_edge_closed(
        self,
        source: Optional[str] = None,
        target: Optional[str] = None,
        road_name: Optional[str] = None,
        is_closed: Optional[bool] = None,
    ) -> Optional[dict[str, Any]]:
        """Toggle or set is_closed on an edge without removing it from the graph."""
        matched_u: Optional[str] = None
        matched_v: Optional[str] = None

        if source is not None and target is not None and self.graph.has_edge(source, target):
            matched_u, matched_v = source, target
        elif road_name is not None:
            target_name = road_name.strip().lower()
            for u, v, attrs in self.graph.edges(data=True):
                if str(attrs.get("road_name", "")).strip().lower() == target_name:
                    matched_u, matched_v = u, v
                    break

        if matched_u is None or matched_v is None:
            return None

        attrs = self.graph[matched_u][matched_v]
        new_closed = (not bool(attrs.get("is_closed", False))) if is_closed is None else bool(is_closed)
        attrs["is_closed"] = new_closed
        attrs["status"] = "closed" if new_closed else "open"
        return attrs


road_network = RoadNetwork()


def shortest_route(source: str, target: str) -> Optional[tuple[float, list[str]]]:
    """Module-level convenience wrapper around the shared road_network instance."""
    return road_network.shortest_route(source, target)
