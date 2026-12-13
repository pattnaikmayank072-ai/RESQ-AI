from fastapi.testclient import TestClient

from agents import MedicalAgent
from main import app, store
from routing.road_network import road_network, shortest_route

client = TestClient(app)


def test_road_network_shortest_route_hides_closed_edges_and_handles_no_path() -> None:
    store.reset()

    # Direct edge N5 <-> N8 has travel_time 4.0
    result = shortest_route("N5", "N8")
    assert result == (4.0, ["N5", "N8"])

    # Close N5 <-> N8 without deleting it from the graph
    attrs = road_network.set_edge_closed(source="N5", target="N8", is_closed=True)
    assert attrs is not None
    assert attrs["is_closed"] is True
    assert road_network.graph.has_edge("N5", "N8")

    # Should detour via N1 -> N4 -> N8 (5.0 + 4.5 + 5.0 = 14.5)
    detour = shortest_route("N5", "N8")
    assert detour == (14.5, ["N5", "N1", "N4", "N8"])

    # Close all edges incident to N8 so NetworkXNoPath is raised and handled gracefully
    road_network.set_edge_closed(source="N4", target="N8", is_closed=True)
    assert shortest_route("N5", "N8") is None

    # Unknown node also returns None gracefully
    assert shortest_route("N5", "N999") is None


def test_specialist_agent_queries_road_network_dynamically() -> None:
    store.reset()
    agent = MedicalAgent()

    # Without passing route_fn, MedicalAgent queries road_network.shortest_route()
    open_bids = agent.generate_bids(store.incidents, store.responders)
    res02_inc001 = next(
        b for b in open_bids if b.unit_id == "RES-02" and b.incident_id == "INC-001"
    )
    assert res02_inc001.travel_time_min == 4.0
    assert res02_inc001.route == ["N5", "N8"]

    # Close N5 <-> N8 and re-bid without recreating agents or passing static distances
    road_network.set_edge_closed(source="N5", target="N8", is_closed=True)
    closed_bids = agent.generate_bids(store.incidents, store.responders)
    res02_inc001_closed = next(
        b for b in closed_bids if b.unit_id == "RES-02" and b.incident_id == "INC-001"
    )
    assert res02_inc001_closed.travel_time_min == 14.5
    assert res02_inc001_closed.route == ["N5", "N1", "N4", "N8"]


def test_world_state_includes_is_closed_and_active_routes() -> None:
    client.post("/api/simulation/reset")
    dispatch_resp = client.post("/api/dispatch/resq-ai")
    assert dispatch_resp.status_code == 200

    ws_resp = client.get("/api/world-state")
    assert ws_resp.status_code == 200
    ws = ws_resp.json()

    assert len(ws["nodes"]) == 10
    assert len(ws["edges"]) == 15
    assert all("is_closed" in edge and edge["is_closed"] is False for edge in ws["edges"])
    assert len(ws["active_routes"]) == 6

    for res in ws["responders"]:
        if res["assigned_incident_id"] is not None:
            assert res["route"]
            assert ws["active_routes"][res["id"]] == res["route"]
        else:
            assert res["route"] == []


def test_chaos_close_road_reroutes_affected_units() -> None:
    client.post("/api/simulation/reset")
    client.post("/api/dispatch/resq-ai")

    # RES-02 (N5) is assigned to INC-001 (N8) via ["N5", "N8"]
    ws_before = client.get("/api/world-state").json()
    assert ws_before["active_routes"]["RES-02"] == ["N5", "N8"]

    # Close N5 <-> N8
    chaos_resp = client.post(
        "/api/chaos/close-road",
        json={"source": "N5", "target": "N8"},
    )
    assert chaos_resp.status_code == 200
    data = chaos_resp.json()

    closed_edges = [
        e for e in data["world_state"]["edges"]
        if {e["source"], e["target"]} == {"N5", "N8"}
    ]
    assert len(closed_edges) == 1
    assert closed_edges[0]["is_closed"] is True

    # INC-001 must still be dispatched with a valid detour route not using N5-N8 directly
    inc001 = next(i for i in data["world_state"]["incidents"] if i["id"] == "INC-001")
    assert inc001["status"] == "dispatched"
    assigned_res_id = inc001["assigned_responder_id"]
    new_route = data["world_state"]["active_routes"][assigned_res_id]
    assert len(new_route) >= 2
    assert not any({u, v} == {"N5", "N8"} for u, v in zip(new_route, new_route[1:]))


def test_chaos_spawn_incident_dispatches_immediately() -> None:
    client.post("/api/simulation/reset")
    client.post("/api/dispatch/resq-ai")

    # Spawn a new medical incident at N3 (RES-01 or RES-03 is available!)
    spawn_resp = client.post(
        "/api/chaos/spawn-incident",
        json={
            "title": "Heatstroke Collapse",
            "type": "medical",
            "severity": "critical",
            "node_id": "N3",
        },
    )
    assert spawn_resp.status_code == 200
    data = spawn_resp.json()

    assert data["world_state"]["summary"]["total_incidents"] == 7
    assert len(data["assignments"]) == 1
    new_assignment = data["assignments"][0]
    assert new_assignment["incident_title"] == "Heatstroke Collapse"
    assert new_assignment["unit_type"] == "ambulance"
    assert new_assignment["route"][-1] == "N3"


def test_chaos_fail_unit_sets_offline_and_reassigns_incident() -> None:
    client.post("/api/simulation/reset")
    client.post("/api/dispatch/resq-ai")

    ws_before = client.get("/api/world-state").json()
    inc001_before = next(i for i in ws_before["incidents"] if i["id"] == "INC-001")
    failed_unit_id = inc001_before["assigned_responder_id"]
    assert failed_unit_id is not None

    fail_resp = client.post(
        "/api/chaos/fail-unit",
        json={"responder_id": failed_unit_id},
    )
    assert fail_resp.status_code == 200
    data = fail_resp.json()

    failed_res = next(
        r for r in data["world_state"]["responders"] if r["id"] == failed_unit_id
    )
    assert failed_res["status"] == "offline"
    assert failed_res["assigned_incident_id"] is None
    assert failed_res["route"] == []

    inc001_after = next(
        i for i in data["world_state"]["incidents"] if i["id"] == "INC-001"
    )
    assert inc001_after["status"] == "dispatched"
    assert inc001_after["assigned_responder_id"] is not None
    assert inc001_after["assigned_responder_id"] != failed_unit_id
    assert data["world_state"]["summary"]["offline_responders"] == 1
