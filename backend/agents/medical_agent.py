from __future__ import annotations

from agents.base_agent import BaseSpecialistAgent, IncidentLike, ResponderLike


class MedicalAgent(BaseSpecialistAgent):
    """Specialist agent managing ambulance units for medical emergencies."""

    agent_name = "MedicalAgent"
    managed_unit_types = ("ambulance",)
    primary_incident_types = ("medical",)

    def _severity_bonus(self, severity: str) -> float:
        # Medical emergencies with critical life-safety urgency receive higher priority
        if severity == "critical":
            return 6.0
        return super()._severity_bonus(severity)

    def _check_capability(
        self, responder: ResponderLike, incident: IncidentLike
    ) -> tuple[bool, float, str]:
        if responder.unit_type == "ambulance" and incident.required_unit_type == "ambulance":
            return True, 1.0, "ALS ambulance capability match"
        return super()._check_capability(responder, incident)
