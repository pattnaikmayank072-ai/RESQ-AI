from fastapi.testclient import TestClient

from main import app, store

client = TestClient(app)


def test_world_state_loads_10_node_grid() -> None:
    store.reset()
    response = client.get("/api/world-state")
    assert response.status_code == 200
    data = response.json()

    assert len(data["nodes"]) == 10
    assert len(data["edges"]) == 15
    assert data["summary"]["total_incidents"] == 6
    assert data["summary"]["pending_incidents"] == 6
    assert data["summary"]["available_responders"] == 8


def test_baseline_dispatch_nearest_suitable_and_no_double_booking() -> None:
    store.reset()
    response = client.post("/api/dispatch/baseline")
    assert response.status_code == 200
    data = response.json()

    assignments = data["assignments"]
    assert len(assignments) == 6
    assert data["unassigned_incident_ids"] == []

    # Verify zero double-booking across responders and incidents
    responder_ids = [a["responder_id"] for a in assignments]
    incident_ids = [a["incident_id"] for a in assignments]
    assert len(responder_ids) == len(set(responder_ids))
    assert len(incident_ids) == len(set(incident_ids))

    by_incident = {a["incident_id"]: a for a in assignments}
    # INC-001 (critical medical at N8) gets nearest ambulance RES-02 (N5 -> N8 = 4.0 min)
    assert by_incident["INC-001"]["responder_id"] == "RES-02"
    assert by_incident["INC-001"]["travel_time_min"] == 4.0
    # INC-003 (high medical at N1) cannot reuse RES-02; gets next nearest RES-03 (N2 -> N1 = 4.0 min)
    assert by_incident["INC-003"]["responder_id"] == "RES-03"
    assert by_incident["INC-003"]["travel_time_min"] == 4.0

    # Verify suitability: every assigned unit matches incident required_unit_type
    incidents_by_id = {inc["id"]: inc for inc in data["world_state"]["incidents"]}
    for assignment in assignments:
        inc = incidents_by_id[assignment["incident_id"]]
        assert assignment["unit_type"] == inc["required_unit_type"]

    # Re-running dispatch does not double-book or create duplicate assignments
    second_run = client.post("/api/dispatch/baseline")
    assert second_run.status_code == 200
    assert second_run.json()["assignments"] == []
