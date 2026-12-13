from __future__ import annotations

import json
from pathlib import Path
from typing import Optional

import networkx as nx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from optimization.coordinator import (
    CoordinatorBidLogEntry,
    DecisionExplanation,
    DispatchCoordinator,
)

DATA_DIR = Path(__file__).resolve().parent / "data"

SEVERITY_PRIORITY = {
    "critical": 0,
    "high": 1,
    "medium": 2,
    "low": 3,
}


class RoadNode(BaseModel):
    id: str
    name: str
    lat: float
    lng: float
    zone: str


class RoadEdge(BaseModel):
    source: str
    target: str
    distance_km: float
    travel_time_min: float
    road_name: str
    status: str = "open"


class Incident(BaseModel):
    id: str
    title: str
    type: str
    severity: str
    node_id: str
    required_unit_type: str
    status: str = "pending"
    assigned_responder_id: Optional[str] = None
    eta_minutes: Optional[float] = None
    reported_at: str


class Responder(BaseModel):
    id: str
    callsign: str
    unit_type: str
    node_id: str
    status: str = "available"
    assigned_incident_id: Optional[str] = None


class WorldSummary(BaseModel):
    total_incidents: int
    pending_incidents: int
    dispatched_incidents: int
    total_responders: int
    available_responders: int
    dispatched_responders: int


class WorldStateResponse(BaseModel):
    city_name: str
    nodes: list[RoadNode]
    edges: list[RoadEdge]
    incidents: list[Incident]
    responders: list[Responder]
    summary: WorldSummary


class DispatchAssignment(BaseModel):
    incident_id: str
    incident_title: str
    responder_id: str
    responder_callsign: str
    unit_type: str
    from_node: str
    to_node: str
    travel_time_min: float
    distance_km: float
    route: list[str]


class DispatchResponse(BaseModel):
    assignments: list[DispatchAssignment]
    unassigned_incident_ids: list[str]
    total_travel_cost: float = 0.0
    world_state: WorldStateResponse


class ResqAiDispatchResponse(DispatchResponse):
    conflicts_resolved: int = 0
    decision_explanations: list[DecisionExplanation] = []
    bid_log: list[CoordinatorBidLogEntry] = []


class WorldStateStore:
    """In-memory world state loaded from the synthetic city grid JSON files."""

    def __init__(self, data_dir: Path = DATA_DIR) -> None:
        self.data_dir = data_dir
        self.city_name: str = ""
        self.nodes: list[RoadNode] = []
        self.edges: list[RoadEdge] = []
        self.incidents: list[Incident] = []
        self.responders: list[Responder] = []
        self.graph: nx.Graph = nx.Graph()
        self.reset()

    def reset(self) -> None:
        """Reload initial network, incidents, and responders from JSON files."""
        road_data = json.loads((self.data_dir / "road_network.json").read_text(encoding="utf-8"))
        incidents_data = json.loads((self.data_dir / "incidents.json").read_text(encoding="utf-8"))
        responders_data = json.loads((self.data_dir / "responders.json").read_text(encoding="utf-8"))

        self.city_name = road_data.get("city_name", "MetroGrid-10")
        self.nodes = [RoadNode(**n) for n in road_data["nodes"]]
        self.edges = [RoadEdge(**e) for e in road_data["edges"]]
        self.incidents = [Incident(**inc) for inc in incidents_data]
        self.responders = [Responder(**res) for res in responders_data]
        self.graph = self._build_graph(self.nodes, self.edges)

    @staticmethod
    def _build_graph(nodes: list[RoadNode], edges: list[RoadEdge]) -> nx.Graph:
        graph = nx.Graph()
        for node in nodes:
            graph.add_node(node.id, **node.model_dump())
        for edge in edges:
            if edge.status == "open":
                graph.add_edge(
                    edge.source,
                    edge.target,
                    distance_km=edge.distance_km,
                    travel_time_min=edge.travel_time_min,
                    road_name=edge.road_name,
                )
        return graph

    def get_world_state(self) -> WorldStateResponse:
        pending = sum(1 for inc in self.incidents if inc.status == "pending")
        dispatched_inc = sum(1 for inc in self.incidents if inc.status == "dispatched")
        available_res = sum(1 for res in self.responders if res.status == "available")
        dispatched_res = sum(1 for res in self.responders if res.status == "dispatched")
        return WorldStateResponse(
            city_name=self.city_name,
            nodes=self.nodes,
            edges=self.edges,
            incidents=self.incidents,
            responders=self.responders,
            summary=WorldSummary(
                total_incidents=len(self.incidents),
                pending_incidents=pending,
                dispatched_incidents=dispatched_inc,
                total_responders=len(self.responders),
                available_responders=available_res,
                dispatched_responders=dispatched_res,
            ),
        )

    def _compute_route(self, source: str, target: str) -> Optional[tuple[float, float, list[str]]]:
        if source == target:
            return 0.0, 0.0, [source]
        try:
            route = nx.shortest_path(self.graph, source=source, target=target, weight="travel_time_min")
        except (nx.NetworkXNoPath, nx.NodeNotFound):
            return None

        travel_time = sum(self.graph[u][v]["travel_time_min"] for u, v in zip(route, route[1:]))
        distance = sum(self.graph[u][v]["distance_km"] for u, v in zip(route, route[1:]))
        return round(travel_time, 2), round(distance, 2), route

    def run_baseline_dispatch(self) -> DispatchResponse:
        """Assign nearest suitable available responder to each pending incident without double-booking."""
        booked_responder_ids: set[str] = {
            res.id
            for res in self.responders
            if res.status != "available" or res.assigned_incident_id is not None
        }

        pending_incidents = sorted(
            (
                inc
                for inc in self.incidents
                if inc.status == "pending" and inc.assigned_responder_id is None
            ),
            key=lambda inc: (SEVERITY_PRIORITY.get(inc.severity, 99), inc.reported_at, inc.id),
        )

        assignments: list[DispatchAssignment] = []
        unassigned_ids: list[str] = []

        for incident in pending_incidents:
            best_choice: Optional[tuple[float, float, list[str], Responder]] = None

            for responder in self.responders:
                if responder.id in booked_responder_ids:
                    continue
                if responder.status != "available":
                    continue
                if responder.unit_type != incident.required_unit_type:
                    continue

                route_info = self._compute_route(responder.node_id, incident.node_id)
                if route_info is None:
                    continue

                travel_time, distance, route = route_info
                if best_choice is None or (travel_time, distance, responder.id) < (
                    best_choice[0],
                    best_choice[1],
                    best_choice[3].id,
                ):
                    best_choice = (travel_time, distance, route, responder)

            if best_choice is None:
                unassigned_ids.append(incident.id)
                continue

            travel_time, distance, route, chosen = best_choice
            booked_responder_ids.add(chosen.id)
            chosen.status = "dispatched"
            chosen.assigned_incident_id = incident.id

            incident.status = "dispatched"
            incident.assigned_responder_id = chosen.id
            incident.eta_minutes = travel_time

            assignments.append(
                DispatchAssignment(
                    incident_id=incident.id,
                    incident_title=incident.title,
                    responder_id=chosen.id,
                    responder_callsign=chosen.callsign,
                    unit_type=chosen.unit_type,
                    from_node=chosen.node_id,
                    to_node=incident.node_id,
                    travel_time_min=travel_time,
                    distance_km=distance,
                    route=route,
                )
            )

        total_travel_cost = round(sum(a.travel_time_min for a in assignments), 2)
        return DispatchResponse(
            assignments=assignments,
            unassigned_incident_ids=unassigned_ids,
            total_travel_cost=total_travel_cost,
            world_state=self.get_world_state(),
        )

    def run_resq_ai_dispatch(self) -> ResqAiDispatchResponse:
        """Run multi-agent Contract Net Protocol bidding + SciPy global optimization."""
        coordinator = DispatchCoordinator()
        result = coordinator.coordinate(
            incidents=self.incidents,
            responders=self.responders,
            route_fn=self._compute_route,
        )

        incidents_by_id = {inc.id: inc for inc in self.incidents}
        responders_by_id = {res.id: res for res in self.responders}
        assignments: list[DispatchAssignment] = []

        for bid in result.winning_bids:
            incident = incidents_by_id[bid.incident_id]
            responder = responders_by_id[bid.unit_id]

            responder.status = "dispatched"
            responder.assigned_incident_id = incident.id

            incident.status = "dispatched"
            incident.assigned_responder_id = responder.id
            incident.eta_minutes = bid.travel_time_min

            assignments.append(
                DispatchAssignment(
                    incident_id=incident.id,
                    incident_title=incident.title,
                    responder_id=responder.id,
                    responder_callsign=responder.callsign,
                    unit_type=responder.unit_type,
                    from_node=responder.node_id,
                    to_node=incident.node_id,
                    travel_time_min=bid.travel_time_min,
                    distance_km=bid.distance_km,
                    route=bid.route,
                )
            )

        return ResqAiDispatchResponse(
            assignments=assignments,
            unassigned_incident_ids=result.unassigned_incident_ids,
            total_travel_cost=result.total_travel_cost,
            conflicts_resolved=result.conflicts_resolved,
            decision_explanations=result.decision_explanations,
            bid_log=result.bid_log,
            world_state=self.get_world_state(),
        )


store = WorldStateStore()

app = FastAPI(title="RESQ-AI Dispatch API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/world-state", response_model=WorldStateResponse)
def get_world_state() -> WorldStateResponse:
    return store.get_world_state()


@app.post("/api/dispatch/baseline", response_model=DispatchResponse)
def dispatch_baseline() -> DispatchResponse:
    return store.run_baseline_dispatch()


@app.post("/api/dispatch/resq-ai", response_model=ResqAiDispatchResponse)
def dispatch_resq_ai() -> ResqAiDispatchResponse:
    return store.run_resq_ai_dispatch()


@app.post("/api/reset", response_model=WorldStateResponse)
def reset_world_state() -> WorldStateResponse:
    store.reset()
    return store.get_world_state()


@app.post("/api/simulation/reset", response_model=WorldStateResponse)
def reset_simulation() -> WorldStateResponse:
    store.reset()
    return store.get_world_state()
