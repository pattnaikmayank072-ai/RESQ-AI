from fastapi.testclient import TestClient

from agents import DroneAgent, FireAgent, MedicalAgent, RescueAgent, TrafficAgent
from main import Incident, Responder, app, store
from optimization.coordinator import DispatchCoordinator

client = TestClient(app)


def test_simulation_reset_and_resq_ai_dispatch_no_double_booking() -> None:
    reset_resp = client.post("/api/simulation/reset")
    assert reset_resp.status_code == 200
    assert reset_resp.json()["summary"]["pending_incidents"] == 6

    resq_resp = client.post("/api/dispatch/resq-ai")
    assert resq_resp.status_code == 200
    data = resq_resp.json()

    assignments = data["assignments"]
    assert len(assignments) == 6
    assert data["unassigned_incident_ids"] == []
    assert data["total_travel_cost"] > 0

    # Strict zero double-assignment check
    responder_ids = [a["responder_id"] for a in assignments]
    incident_ids = [a["incident_id"] for a in assignments]
    assert len(responder_ids) == len(set(responder_ids))
    assert len(incident_ids) == len(set(incident_ids))

    # Every assigned unit must match the incident's required_unit_type
    incidents_by_id = {inc["id"]: inc for inc in data["world_state"]["incidents"]}
    for assignment in assignments:
        assert assignment["unit_type"] == incidents_by_id[assignment["incident_id"]]["required_unit_type"]

    # Explanations and CNP bid log should be populated
    assert len(data["decision_explanations"]) == 6
    assert len(data["bid_log"]) >= 6
    for explanation in data["decision_explanations"]:
        assert explanation["summary"]

    # Re-running without reset produces no duplicate assignments
    second_run = client.post("/api/dispatch/resq-ai")
    assert second_run.status_code == 200
    assert second_run.json()["assignments"] == []


def test_baseline_and_resq_ai_on_same_scenario_via_reset() -> None:
    client.post("/api/simulation/reset")
    baseline = client.post("/api/dispatch/baseline").json()

    client.post("/api/simulation/reset")
    resq_ai = client.post("/api/dispatch/resq-ai").json()

    assert len(baseline["assignments"]) == len(resq_ai["assignments"]) == 6
    assert resq_ai["total_travel_cost"] <= baseline["total_travel_cost"]


def test_five_specialist_agents_and_drone_support() -> None:
    store.reset()
    agents = [MedicalAgent(), FireAgent(), RescueAgent(), TrafficAgent(), DroneAgent()]

    # Add a synthetic drone incident + drone responder to verify DroneAgent bidding
    incidents = list(store.incidents) + [
        Incident(
            id="INC-DRONE",
            title="Aerial Thermal Recon",
            type="recon",
            severity="high",
            node_id="N6",
            required_unit_type="drone",
            status="pending",
            reported_at="2026-12-13T21:00:00Z",
        )
    ]
    responders = list(store.responders) + [
        Responder(
            id="RES-DRONE",
            callsign="UAV-501",
            unit_type="drone",
            node_id="N3",
            status="available",
        )
    ]

    coordinator = DispatchCoordinator(agents=agents)
    result = coordinator.coordinate(incidents, responders, store._compute_route)

    assert len(result.winning_bids) == 7
    drone_wins = [b for b in result.winning_bids if b.agent_name == "DroneAgent"]
    assert len(drone_wins) == 1
    assert drone_wins[0].unit_callsign == "UAV-501"
    assert drone_wins[0].incident_id == "INC-DRONE"
