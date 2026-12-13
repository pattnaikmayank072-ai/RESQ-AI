from __future__ import annotations

from abc import ABC
from typing import Callable, Optional, Protocol, Sequence

from pydantic import BaseModel

from routing.road_network import road_network

RouteFn = Callable[[str, str], Optional[tuple[float, float, list[str]]]]

SEVERITY_URGENCY = {
    "critical": 4.0,
    "high": 2.5,
    "medium": 1.0,
    "low": 0.0,
}


class IncidentLike(Protocol):
    id: str
    title: str
    type: str
    severity: str
    node_id: str
    required_unit_type: str
    status: str
    assigned_responder_id: Optional[str]


class ResponderLike(Protocol):
    id: str
    callsign: str
    unit_type: str
    node_id: str
    status: str
    assigned_incident_id: Optional[str]


class AgentBid(BaseModel):
    agent_name: str
    unit_id: str
    unit_callsign: str
    unit_type: str
    incident_id: str
    incident_title: str
    incident_severity: str
    from_node: str
    to_node: str
    travel_time_min: float
    distance_km: float
    route: list[str]
    capability_match: float
    scarcity_opportunity_cost: float
    bid_cost: float
    bid_score: float
    rationale: str


class BaseSpecialistAgent(ABC):
    """Base Contract Net Protocol specialist agent for a responder domain."""

    agent_name: str = "BaseAgent"
    managed_unit_types: tuple[str, ...] = ()
    primary_incident_types: tuple[str, ...] = ()

    def _is_unit_available(self, responder: ResponderLike) -> bool:
        return (
            responder.status == "available"
            and responder.assigned_incident_id is None
            and responder.unit_type in self.managed_unit_types
        )

    def _check_capability(
        self, responder: ResponderLike, incident: IncidentLike
    ) -> tuple[bool, float, str]:
        """Verify unit capability and capacity constraints for an incident."""
        if responder.unit_type == incident.required_unit_type:
            return True, 1.0, "exact capability match"
        return False, 0.0, "unit type mismatch"

    def _severity_bonus(self, severity: str) -> float:
        return SEVERITY_URGENCY.get(severity, 0.0)

    def _compute_scarcity_opportunity_cost(
        self,
        unit: ResponderLike,
        incident: IncidentLike,
        unit_travel_map: dict[tuple[str, str], float],
        competing_incidents: Sequence[IncidentLike],
        available_units: Sequence[ResponderLike],
    ) -> float:
        """Estimate scarcity + contention opportunity cost of committing this unit."""
        same_type_units = [u for u in available_units if u.unit_type == unit.unit_type]
        same_type_demand = sum(
            1 for inc in competing_incidents if inc.required_unit_type == unit.unit_type
        )
        supply_count = max(1, len(same_type_units))
        fleet_scarcity = max(0.0, (same_type_demand / supply_count) - 0.5) * 1.2

        # Contention regret: if committing `unit` to `incident` forces another
        # competing incident onto a slower backup unit, add half that delta.
        max_regret = 0.0
        for other in competing_incidents:
            if other.id == incident.id or other.required_unit_type != unit.unit_type:
                continue
            times = sorted(
                (
                    (unit_travel_map[(u.id, other.id)], u.id)
                    for u in same_type_units
                    if (u.id, other.id) in unit_travel_map
                ),
                key=lambda item: item[0],
            )
            if len(times) >= 2 and times[0][1] == unit.id:
                regret = times[1][0] - times[0][0]
                if regret > max_regret:
                    max_regret = regret

        return round(fleet_scarcity + 0.5 * max_regret, 2)

    def _resolve_route(
        self,
        source: str,
        target: str,
        route_fn: Optional[RouteFn],
    ) -> Optional[tuple[float, float, list[str]]]:
        """Query dynamic shortest route from road_network or a custom route_fn."""
        if route_fn is not None:
            return route_fn(source, target)
        result = road_network.shortest_route(source, target)
        if result is None:
            return None
        total_time, path = result
        return total_time, road_network.route_distance(path), path

    def generate_bids(
        self,
        incidents: Sequence[IncidentLike],
        responders: Sequence[ResponderLike],
        route_fn: Optional[RouteFn] = None,
    ) -> list[AgentBid]:
        """Inspect available units, verify constraints, and submit CNP bids."""
        pending_incidents = [
            inc
            for inc in incidents
            if inc.status == "pending" and inc.assigned_responder_id is None
        ]
        available_units = [res for res in responders if self._is_unit_available(res)]
        if not pending_incidents or not available_units:
            return []

        route_cache: dict[tuple[str, str], tuple[float, float, list[str]]] = {}
        travel_time_map: dict[tuple[str, str], float] = {}
        capable_pairs: list[tuple[ResponderLike, IncidentLike, float, str]] = []

        for unit in available_units:
            for inc in pending_incidents:
                eligible, capability_match, note = self._check_capability(unit, inc)
                if not eligible:
                    continue
                route_info = self._resolve_route(unit.node_id, inc.node_id, route_fn)
                if route_info is None:
                    continue
                route_cache[(unit.id, inc.id)] = route_info
                travel_time_map[(unit.id, inc.id)] = route_info[0]
                capable_pairs.append((unit, inc, capability_match, note))

        bids: list[AgentBid] = []
        for unit, inc, capability_match, note in capable_pairs:
            travel_time_min, distance_km, route = route_cache[(unit.id, inc.id)]
            scarcity_cost = self._compute_scarcity_opportunity_cost(
                unit=unit,
                incident=inc,
                unit_travel_map=travel_time_map,
                competing_incidents=pending_incidents,
                available_units=available_units,
            )
            capability_penalty = (1.0 - capability_match) * 10.0
            bid_cost = round(travel_time_min + scarcity_cost + capability_penalty, 2)
            severity_bonus = self._severity_bonus(inc.severity)
            raw_score = 100.0 - bid_cost * 3.5 + severity_bonus
            bid_score = round(min(100.0, max(5.0, raw_score)), 1)

            rationale = (
                f"{self.agent_name} bid {unit.callsign} ({note}) — "
                f"{travel_time_min} min travel, {scarcity_cost} scarcity cost."
            )
            bids.append(
                AgentBid(
                    agent_name=self.agent_name,
                    unit_id=unit.id,
                    unit_callsign=unit.callsign,
                    unit_type=unit.unit_type,
                    incident_id=inc.id,
                    incident_title=inc.title,
                    incident_severity=inc.severity,
                    from_node=unit.node_id,
                    to_node=inc.node_id,
                    travel_time_min=travel_time_min,
                    distance_km=distance_km,
                    route=route,
                    capability_match=capability_match,
                    scarcity_opportunity_cost=scarcity_cost,
                    bid_cost=bid_cost,
                    bid_score=bid_score,
                    rationale=rationale,
                )
            )

        return bids
