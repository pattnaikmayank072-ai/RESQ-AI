from __future__ import annotations

from agents.base_agent import BaseSpecialistAgent, IncidentLike, ResponderLike


class RescueAgent(BaseSpecialistAgent):
    """Specialist agent managing heavy rescue squads for technical rescue incidents."""

    agent_name = "RescueAgent"
    managed_unit_types = ("rescue_unit",)
    primary_incident_types = ("rescue",)

    def _check_capability(
        self, responder: ResponderLike, incident: IncidentLike
    ) -> tuple[bool, float, str]:
        if responder.unit_type == "rescue_unit" and incident.required_unit_type == "rescue_unit":
            return True, 1.0, "technical & swift-water rescue match"
        return super()._check_capability(responder, incident)
