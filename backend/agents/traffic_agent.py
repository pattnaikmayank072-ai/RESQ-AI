from __future__ import annotations

from agents.base_agent import BaseSpecialistAgent, IncidentLike, ResponderLike


class TrafficAgent(BaseSpecialistAgent):
    """Specialist agent managing police/traffic units for perimeter & traffic incidents."""

    agent_name = "TrafficAgent"
    managed_unit_types = ("police_unit", "traffic_unit")
    primary_incident_types = ("police", "traffic")

    def _check_capability(
        self, responder: ResponderLike, incident: IncidentLike
    ) -> tuple[bool, float, str]:
        if (
            responder.unit_type in self.managed_unit_types
            and incident.required_unit_type in self.managed_unit_types
        ):
            return True, 1.0, "traffic & perimeter control match"
        return super()._check_capability(responder, incident)
