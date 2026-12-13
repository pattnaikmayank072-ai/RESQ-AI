from __future__ import annotations

from agents.base_agent import BaseSpecialistAgent, IncidentLike, ResponderLike


class DroneAgent(BaseSpecialistAgent):
    """Specialist agent managing aerial recon drones for rapid assessment & recon."""

    agent_name = "DroneAgent"
    managed_unit_types = ("drone", "recon_drone")
    primary_incident_types = ("recon", "drone", "surveillance")

    def _check_capability(
        self, responder: ResponderLike, incident: IncidentLike
    ) -> tuple[bool, float, str]:
        if (
            responder.unit_type in self.managed_unit_types
            and incident.required_unit_type in self.managed_unit_types
        ):
            return True, 1.0, "aerial recon & thermal telemetry match"
        return super()._check_capability(responder, incident)
