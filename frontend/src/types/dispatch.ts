export interface RoadNode {
  id: string
  name: string
  lat: number
  lng: number
  zone: string
}

export interface RoadEdge {
  source: string
  target: string
  distance_km: number
  travel_time_min: number
  road_name: string
  status: string
  is_closed: boolean
}

export interface Incident {
  id: string
  title: string
  type: string
  severity: 'critical' | 'high' | 'medium' | 'low' | string
  node_id: string
  required_unit_type: string
  status: 'pending' | 'dispatched' | 'resolved' | string
  assigned_responder_id: string | null
  eta_minutes: number | null
  reported_at: string
  escalation_risk?: number
}

export interface Responder {
  id: string
  callsign: string
  unit_type: string
  node_id: string
  status: 'available' | 'dispatched' | 'offline' | string
  assigned_incident_id: string | null
  route?: string[]
}

export interface WorldSummary {
  total_incidents: number
  pending_incidents: number
  dispatched_incidents: number
  total_responders: number
  available_responders: number
  dispatched_responders: number
  offline_responders?: number
}

export interface WorldState {
  city_name: string
  nodes: RoadNode[]
  edges: RoadEdge[]
  incidents: Incident[]
  responders: Responder[]
  active_routes?: Record<string, string[]>
  summary: WorldSummary
}

export interface DispatchAssignment {
  incident_id: string
  incident_title: string
  responder_id: string
  responder_callsign: string
  unit_type: string
  from_node: string
  to_node: string
  travel_time_min: number
  distance_km: number
  route: string[]
}

export interface DecisionExplanation {
  incident_id: string
  incident_title: string
  winning_agent: string
  winning_unit_id: string
  winning_unit_callsign: string
  travel_time_min: number
  bid_score: number
  conflict_resolved: boolean
  summary: string
  held_back_units: string[]
}

export interface CoordinatorBidLogEntry {
  agent_name: string
  unit_id: string
  unit_callsign: string
  unit_type: string
  incident_id: string
  incident_title: string
  incident_severity: string
  from_node: string
  to_node: string
  travel_time_min: number
  distance_km: number
  route: string[]
  capability_match: number
  scarcity_opportunity_cost: number
  bid_cost: number
  bid_score: number
  rationale: string
  won: boolean
  decision_note: string
}

export interface DispatchResponse {
  assignments: DispatchAssignment[]
  unassigned_incident_ids: string[]
  total_travel_cost: number
  world_state: WorldState
}

export interface ResqAiDispatchResponse extends DispatchResponse {
  conflicts_resolved: number
  decision_explanations: DecisionExplanation[]
  bid_log: CoordinatorBidLogEntry[]
}

export type UserRole = 'dispatcher' | 'responder' | 'citizen'

export interface AuthSession {
  token: string
  user: {
    name: string
    email: string
    role: UserRole
  }
}

export interface BenchmarkBatchPoint {
  batch: string
  baseline_min: number
  resq_min: number
  conflicts_avoided: number
}

export interface BenchmarkResponse {
  total_scenarios: number
  win_rate: number
  avg_time_saved_min: number
  total_conflicts_avoided: number
  series: BenchmarkBatchPoint[]
}

export interface RagCitedSection {
  id: string
  authority: string
  section_code: string
  title: string
  relevance: number
}

export interface RagQueryResponse {
  answer: string
  sop_steps: string[]
  cited_sections: RagCitedSection[]
  closed_roads_considered: string[]
  mode: string
}

export interface ParsedSosFields {
  title: string
  type: string
  severity: string
  node_id: string
  multi_agency: boolean
}

export interface ParseSosResponse {
  parsed: ParsedSosFields
  mode: string
  dispatch: ResqAiDispatchResponse
}
