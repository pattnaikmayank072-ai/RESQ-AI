from __future__ import annotations

from collections import defaultdict
from typing import Optional, Sequence

import numpy as np
from pydantic import BaseModel
from scipy.optimize import linear_sum_assignment

from agents.base_agent import AgentBid, BaseSpecialistAgent, IncidentLike, ResponderLike, RouteFn
from agents.drone_agent import DroneAgent
from agents.fire_agent import FireAgent
from agents.medical_agent import MedicalAgent
from agents.rescue_agent import RescueAgent
from agents.traffic_agent import TrafficAgent

INFEASIBLE_COST = 1e6


class CoordinatorBidLogEntry(AgentBid):
    won: bool
    decision_note: str


class DecisionExplanation(BaseModel):
    incident_id: str
    incident_title: str
    winning_agent: str
    winning_unit_id: str
    winning_unit_callsign: str
    travel_time_min: float
    bid_score: float
    conflict_resolved: bool
    summary: str
    held_back_units: list[str]


class CoordinatorResult(BaseModel):
    winning_bids: list[AgentBid]
    unassigned_incident_ids: list[str]
    total_travel_cost: float
    conflicts_resolved: int
    decision_explanations: list[DecisionExplanation]
    bid_log: list[CoordinatorBidLogEntry]


class DispatchCoordinator:
    """Global Contract Net Protocol coordinator using SciPy linear_sum_assignment."""

    def __init__(self, agents: Sequence[BaseSpecialistAgent] | None = None) -> None:
        self.agents: list[BaseSpecialistAgent] = list(
            agents
            if agents is not None
            else [
                MedicalAgent(),
                FireAgent(),
                RescueAgent(),
                TrafficAgent(),
                DroneAgent(),
            ]
        )

    def coordinate(
        self,
        incidents: Sequence[IncidentLike],
        responders: Sequence[ResponderLike],
        route_fn: Optional[RouteFn] = None,
    ) -> CoordinatorResult:
        pending_incidents = [
            inc
            for inc in incidents
            if inc.status == "pending" and inc.assigned_responder_id is None
        ]
        if not pending_incidents:
            return CoordinatorResult(
                winning_bids=[],
                unassigned_incident_ids=[],
                total_travel_cost=0.0,
                conflicts_resolved=0,
                decision_explanations=[],
                bid_log=[],
            )

        all_bids: list[AgentBid] = []
        for agent in self.agents:
            all_bids.extend(agent.generate_bids(pending_incidents, responders, route_fn))

        if not all_bids:
            return CoordinatorResult(
                winning_bids=[],
                unassigned_incident_ids=[inc.id for inc in pending_incidents],
                total_travel_cost=0.0,
                conflicts_resolved=0,
                decision_explanations=[],
                bid_log=[],
            )

        # Index unique bidding units and pending incidents for rectangular cost matrix
        unit_ids = sorted({bid.unit_id for bid in all_bids})
        incident_ids = [inc.id for inc in pending_incidents]
        unit_idx = {uid: i for i, uid in enumerate(unit_ids)}
        inc_idx = {iid: j for j, iid in enumerate(incident_ids)}

        cost_matrix = np.full((len(unit_ids), len(incident_ids)), INFEASIBLE_COST, dtype=float)
        best_bid_for_pair: dict[tuple[str, str], AgentBid] = {}

        for bid in all_bids:
            key = (bid.unit_id, bid.incident_id)
            existing = best_bid_for_pair.get(key)
            if existing is None or bid.bid_cost < existing.bid_cost:
                best_bid_for_pair[key] = bid
                cost_matrix[unit_idx[bid.unit_id], inc_idx[bid.incident_id]] = bid.bid_cost

        row_ind, col_ind = linear_sum_assignment(cost_matrix)

        winning_bids: list[AgentBid] = []
        winning_pair_keys: set[tuple[str, str]] = set()
        winning_unit_to_incident: dict[str, str] = {}
        assigned_incident_ids: set[str] = set()

        for r, c in zip(row_ind, col_ind):
            if cost_matrix[r, c] >= INFEASIBLE_COST:
                continue
            uid = unit_ids[r]
            iid = incident_ids[c]
            # Strict double-assignment guard
            if uid in winning_unit_to_incident or iid in assigned_incident_ids:
                continue
            bid = best_bid_for_pair[(uid, iid)]
            winning_bids.append(bid)
            winning_pair_keys.add((uid, iid))
            winning_unit_to_incident[uid] = iid
            assigned_incident_ids.add(iid)

        # Sort winning bids deterministically by incident_id
        winning_bids.sort(key=lambda b: b.incident_id)
        unassigned_incident_ids = [
            inc.id for inc in pending_incidents if inc.id not in assigned_incident_ids
        ]

        # Identify greedy nearest-unit preferences to detect contention & conflicts resolved
        bids_by_incident: dict[str, list[AgentBid]] = defaultdict(list)
        for bid in all_bids:
            bids_by_incident[bid.incident_id].append(bid)

        nearest_unit_for_incident: dict[str, str] = {}
        nearest_unit_claimants: dict[str, list[str]] = defaultdict(list)
        for iid, inc_bids in bids_by_incident.items():
            fastest = min(inc_bids, key=lambda b: (b.travel_time_min, b.bid_cost, b.unit_id))
            nearest_unit_for_incident[iid] = fastest.unit_id
            nearest_unit_claimants[fastest.unit_id].append(iid)

        explanations: list[DecisionExplanation] = []
        conflicts_resolved = 0

        for win in winning_bids:
            inc_bids = sorted(
                bids_by_incident[win.incident_id],
                key=lambda b: (b.travel_time_min, b.bid_cost, b.unit_id),
            )
            held_back_notes: list[str] = []
            had_conflict = False

            # Check if any unit was claimed as nearest by multiple incidents
            if len(nearest_unit_claimants.get(win.unit_id, [])) > 1:
                had_conflict = True

            for alt in inc_bids:
                if alt.unit_id == win.unit_id:
                    continue
                assigned_elsewhere = winning_unit_to_incident.get(alt.unit_id)
                if alt.travel_time_min < win.travel_time_min:
                    had_conflict = True
                    reason = (
                        f"assigned to {assigned_elsewhere} to minimize global fleet travel cost"
                        if assigned_elsewhere
                        else "held back due to higher scarcity/opportunity cost"
                    )
                    held_back_notes.append(
                        f"{alt.unit_callsign} ({alt.travel_time_min} min) — {reason}"
                    )
                elif alt.travel_time_min == win.travel_time_min and assigned_elsewhere:
                    had_conflict = True
                    held_back_notes.append(
                        f"{alt.unit_callsign} ({alt.travel_time_min} min) — "
                        f"committed to {assigned_elsewhere}"
                    )
                else:
                    held_back_notes.append(
                        f"{alt.unit_callsign} ({alt.travel_time_min} min, score {alt.bid_score}) — "
                        f"slower ETA or higher composite cost"
                    )

            if had_conflict:
                conflicts_resolved += 1

            if any(
                alt.travel_time_min < win.travel_time_min
                for alt in inc_bids
                if alt.unit_id != win.unit_id
            ):
                summary = (
                    f"{win.agent_name} "
                    f"assigned {win.unit_callsign} to {win.incident_id} ({win.travel_time_min} min, "
                    f"score {win.bid_score}). Closer unit(s) were redirected to prevent contention "
                    f"and minimize total citywide response time."
                )
            elif len(nearest_unit_claimants.get(win.unit_id, [])) > 1:
                other_claims = [
                    cid for cid in nearest_unit_claimants[win.unit_id] if cid != win.incident_id
                ]
                summary = (
                    f"{win.agent_name} won {win.unit_callsign} for {win.incident_id} "
                    f"({win.travel_time_min} min, score {win.bid_score}), resolving contention "
                    f"with {', '.join(other_claims)} via global optimization."
                )
            else:
                summary = (
                    f"{win.agent_name} assigned {win.unit_callsign} to {win.incident_id} "
                    f"({win.travel_time_min} min, score {win.bid_score}) as the globally optimal "
                    f"unit with {win.scarcity_opportunity_cost} scarcity cost."
                )

            explanations.append(
                DecisionExplanation(
                    incident_id=win.incident_id,
                    incident_title=win.incident_title,
                    winning_agent=win.agent_name,
                    winning_unit_id=win.unit_id,
                    winning_unit_callsign=win.unit_callsign,
                    travel_time_min=win.travel_time_min,
                    bid_score=win.bid_score,
                    conflict_resolved=had_conflict,
                    summary=summary,
                    held_back_units=held_back_notes,
                )
            )

        bid_log: list[CoordinatorBidLogEntry] = []
        for bid in sorted(all_bids, key=lambda b: (b.incident_id, b.bid_cost, b.unit_id)):
            is_winner = (bid.unit_id, bid.incident_id) in winning_pair_keys
            if is_winner:
                note = "Selected by global linear_sum_assignment"
            elif bid.unit_id in winning_unit_to_incident:
                note = f"Held back — unit assigned to {winning_unit_to_incident[bid.unit_id]}"
            else:
                note = "Held back — outbid on composite travel + scarcity cost"
            bid_log.append(
                CoordinatorBidLogEntry(
                    **bid.model_dump(),
                    won=is_winner,
                    decision_note=note,
                )
            )

        total_travel_cost = round(sum(b.travel_time_min for b in winning_bids), 2)
        return CoordinatorResult(
            winning_bids=winning_bids,
            unassigned_incident_ids=unassigned_incident_ids,
            total_travel_cost=total_travel_cost,
            conflicts_resolved=conflicts_resolved,
            decision_explanations=explanations,
            bid_log=bid_log,
        )
