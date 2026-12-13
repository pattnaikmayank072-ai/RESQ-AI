from __future__ import annotations

from agents.base_agent import BaseSpecialistAgent, IncidentLike, ResponderLike


class FireAgent(BaseSpecialistAgent):
    """Specialist agent managing fire apparatus for fire suppression incidents."""

    agent_name = "FireAgent"
    managed_unit_types = ("fire_truck",)
    primary_incident_types = ("fire",)

    def _severity_bonus(self, severity: str) -> float:
        if severity in ("critical", "high"):
            return super()._severity_bonus(severity) + 1.0
        return super()._severity_bonus(severity)

    def _check_capability(
        self, responder: ResponderLike, incident: IncidentLike
    ) -> tuple[bool, float, str]:
        if responder.unit_type == "fire_truck" and incident.required_unit_type == "fire_truck":
            return True, 1.0, "pump & suppression apparatus match"
        return super()._check_capability(responder, incident)
