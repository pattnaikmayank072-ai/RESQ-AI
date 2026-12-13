import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  Cpu,
  GitCompareArrows,
  MapPin,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Truck,
} from 'lucide-react'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

interface RoadNode {
  id: string
  name: string
  lat: number
  lng: number
  zone: string
}

interface RoadEdge {
  source: string
  target: string
  distance_km: number
  travel_time_min: number
  road_name: string
  status: string
}

interface Incident {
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
}

interface Responder {
  id: string
  callsign: string
  unit_type: string
  node_id: string
  status: 'available' | 'dispatched' | string
  assigned_incident_id: string | null
}

interface WorldSummary {
  total_incidents: number
  pending_incidents: number
  dispatched_incidents: number
  total_responders: number
  available_responders: number
  dispatched_responders: number
}

interface WorldState {
  city_name: string
  nodes: RoadNode[]
  edges: RoadEdge[]
  incidents: Incident[]
  responders: Responder[]
  summary: WorldSummary
}

interface DispatchAssignment {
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

interface DecisionExplanation {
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

interface CoordinatorBidLogEntry {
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

interface DispatchResponse {
  assignments: DispatchAssignment[]
  unassigned_incident_ids: string[]
  total_travel_cost: number
  world_state: WorldState
}

interface ResqAiDispatchResponse extends DispatchResponse {
  conflicts_resolved: number
  decision_explanations: DecisionExplanation[]
  bid_log: CoordinatorBidLogEntry[]
}

interface RunMetrics {
  assignedCount: number
  totalTravelCost: number
  avgEta: number
  conflictsResolved: number
}

const SEVERITY_STYLES: Record<string, string> = {
  critical: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  high: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  medium: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  low: 'bg-slate-500/20 text-slate-300 border-slate-500/40',
}

function formatUnitType(unitType: string): string {
  return unitType.replaceAll('_', ' ').replace(/\b\w/g, (ch) => ch.toUpperCase())
}

function computeRunMetrics(
  assignments: DispatchAssignment[],
  totalTravelCost: number,
  conflictsResolved: number
): RunMetrics {
  const count = assignments.length
  const computedTotal =
    totalTravelCost > 0
      ? totalTravelCost
      : Number(assignments.reduce((sum, item) => sum + item.travel_time_min, 0).toFixed(2))
  const avgEta = count > 0 ? Number((computedTotal / count).toFixed(1)) : 0
  return {
    assignedCount: count,
    totalTravelCost: computedTotal,
    avgEta,
    conflictsResolved,
  }
}

export function App() {
  const [worldState, setWorldState] = useState<WorldState | null>(null)
  const [assignments, setAssignments] = useState<DispatchAssignment[]>([])
  const [activeMode, setActiveMode] = useState<'baseline' | 'resq-ai' | null>(null)
  const [baselineMetrics, setBaselineMetrics] = useState<RunMetrics | null>(null)
  const [resqAiMetrics, setResqAiMetrics] = useState<RunMetrics | null>(null)
  const [decisionExplanations, setDecisionExplanations] = useState<DecisionExplanation[]>([])
  const [bidLog, setBidLog] = useState<CoordinatorBidLogEntry[]>([])
  const [logTab, setLogTab] = useState<'decisions' | 'bids'>('decisions')
  const [loading, setLoading] = useState<boolean>(true)
  const [dispatching, setDispatching] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string>('')

  const fetchWorldState = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${API_BASE_URL}/api/world-state`)
      if (!res.ok) {
        throw new Error(`Backend responded with status ${res.status}`)
      }
      const data: WorldState = await res.json()
      setWorldState(data)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to connect to backend API'
      setError(`Unable to load world state: ${msg}`)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchWorldState()
  }, [fetchWorldState])

  const handleRunBaselineDispatch = async () => {
    setDispatching(true)
    setError(null)
    try {
      const res = await fetch(`${API_BASE_URL}/api/dispatch/baseline`, {
        method: 'POST',
      })
      if (!res.ok) {
        throw new Error(`Baseline dispatch failed with status ${res.status}`)
      }
      const data: DispatchResponse = await res.json()
      setWorldState(data.world_state)
      setAssignments(data.assignments)
      setActiveMode('baseline')
      if (data.assignments.length > 0) {
        setBaselineMetrics(computeRunMetrics(data.assignments, data.total_travel_cost, 0))
        setStatusMessage(
          `Baseline dispatch assigned ${data.assignments.length} unit(s) with total travel cost ${data.total_travel_cost} min.`
        )
      } else {
        setStatusMessage('No pending incidents required dispatch. Reset scenario to re-run.')
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Baseline dispatch request failed'
      setError(msg)
    } finally {
      setDispatching(false)
    }
  }

  const handleRunResqAiDispatch = async () => {
    setDispatching(true)
    setError(null)
    try {
      const res = await fetch(`${API_BASE_URL}/api/dispatch/resq-ai`, {
        method: 'POST',
      })
      if (!res.ok) {
        throw new Error(`RESQ-AI dispatch failed with status ${res.status}`)
      }
      const data: ResqAiDispatchResponse = await res.json()
      setWorldState(data.world_state)
      setAssignments(data.assignments)
      setActiveMode('resq-ai')
      setDecisionExplanations(data.decision_explanations)
      setBidLog(data.bid_log)
      if (data.assignments.length > 0) {
        setResqAiMetrics(
          computeRunMetrics(data.assignments, data.total_travel_cost, data.conflicts_resolved)
        )
        setStatusMessage(
          `RESQ-AI Multi-Agent Dispatch assigned ${data.assignments.length} unit(s) (${data.total_travel_cost} min total cost, ${data.conflicts_resolved} conflict(s) resolved).`
        )
      } else {
        setStatusMessage('No pending incidents required dispatch. Reset scenario to re-run.')
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'RESQ-AI dispatch request failed'
      setError(msg)
    } finally {
      setDispatching(false)
    }
  }

  const handleResetScenario = async () => {
    setDispatching(true)
    setError(null)
    try {
      const res = await fetch(`${API_BASE_URL}/api/simulation/reset`, { method: 'POST' })
      if (!res.ok) {
        throw new Error(`Reset failed with status ${res.status}`)
      }
      const data: WorldState = await res.json()
      setWorldState(data)
      setAssignments([])
      setActiveMode(null)
      setStatusMessage(
        'Scenario reset to initial pending incidents and available responders. Comparison metrics preserved.'
      )
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Reset request failed'
      setError(msg)
    } finally {
      setDispatching(false)
    }
  }

  const nodesById = useMemo(() => {
    const map = new Map<string, RoadNode>()
    for (const node of worldState?.nodes ?? []) {
      map.set(node.id, node)
    }
    return map
  }, [worldState])

  const respondersById = useMemo(() => {
    const map = new Map<string, Responder>()
    for (const res of worldState?.responders ?? []) {
      map.set(res.id, res)
    }
    return map
  }, [worldState])

  const travelDelta = useMemo(() => {
    if (!baselineMetrics || !resqAiMetrics) return null
    return Number((baselineMetrics.totalTravelCost - resqAiMetrics.totalTravelCost).toFixed(2))
  }, [baselineMetrics, resqAiMetrics])

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-white">
                RESQ-AI Command Center
              </h1>
              <p className="text-xs text-slate-400">
                {worldState
                  ? `${worldState.city_name} · ${worldState.nodes.length}-Node Grid · Contract Net + SciPy Optimization`
                  : 'Connecting to city grid...'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                error
                  ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                  : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              }`}
            >
              <Radio className="h-3.5 w-3.5" aria-hidden="true" />
              {error ? 'Backend Offline' : 'API Connected'}
            </span>

            <button
              type="button"
              onClick={handleResetScenario}
              disabled={loading || dispatching}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset Scenario
            </button>

            <button
              type="button"
              onClick={handleRunBaselineDispatch}
              disabled={loading || dispatching || (worldState?.summary.pending_incidents ?? 0) === 0}
              className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3.5 py-1.5 text-sm font-semibold text-sky-300 transition hover:bg-sky-500/25 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {dispatching ? (
                <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4" aria-hidden="true" />
              )}
              Run Baseline Dispatch
            </button>

            <button
              type="button"
              onClick={handleRunResqAiDispatch}
              disabled={loading || dispatching || (worldState?.summary.pending_incidents ?? 0) === 0}
              className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-emerald-500 px-4 py-1.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {dispatching ? (
                <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              )}
              Run RESQ-AI Dispatch
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={fetchWorldState}
              className="rounded-md border border-rose-400/40 px-2.5 py-1 text-xs font-medium text-rose-100 hover:bg-rose-500/20"
            >
              Retry
            </button>
          </div>
        )}

        <div aria-live="polite" className="min-h-0">
          {statusMessage && !error && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              <span>{statusMessage}</span>
            </div>
          )}
        </div>

        {/* Summary KPI Strip */}
        <section aria-labelledby="kpi-heading">
          <h2 id="kpi-heading" className="sr-only">
            Operational Summary
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                <span>Pending Incidents</span>
                <AlertTriangle className="h-4 w-4 text-amber-400" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-bold text-white">
                {worldState ? worldState.summary.pending_incidents : '—'}
                <span className="ml-1.5 text-sm font-normal text-slate-400">
                  / {worldState ? worldState.summary.total_incidents : '—'} total
                </span>
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                <span>Dispatched Incidents</span>
                <Activity className="h-4 w-4 text-sky-400" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-bold text-white">
                {worldState ? worldState.summary.dispatched_incidents : '—'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                <span>Available Responders</span>
                <Truck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-bold text-white">
                {worldState ? worldState.summary.available_responders : '—'}
                <span className="ml-1.5 text-sm font-normal text-slate-400">
                  / {worldState ? worldState.summary.total_responders : '—'} units
                </span>
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                <span>Active Dispatch Mode</span>
                <Cpu className="h-4 w-4 text-indigo-400" aria-hidden="true" />
              </div>
              <p className="mt-2 text-lg font-bold text-white">
                {activeMode === 'resq-ai'
                  ? 'RESQ-AI Multi-Agent'
                  : activeMode === 'baseline'
                    ? 'Baseline Greedy'
                    : 'Awaiting Dispatch'}
              </p>
            </div>
          </div>
        </section>

        {/* Side-by-Side Baseline vs RESQ-AI Comparison */}
        <section
          aria-labelledby="comparison-heading"
          className="rounded-xl border border-slate-800 bg-slate-900 p-4 sm:p-5"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <GitCompareArrows className="h-4 w-4 text-sky-400" aria-hidden="true" />
              <h2 id="comparison-heading" className="text-base font-semibold text-white">
                Baseline vs. RESQ-AI Performance Comparison
              </h2>
            </div>
            {travelDelta !== null && (
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                  travelDelta >= 0
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                }`}
              >
                {travelDelta > 0
                  ? `RESQ-AI saved ${travelDelta} min total travel`
                  : travelDelta === 0
                    ? 'Equal total travel cost'
                    : `Delta: +${Math.abs(travelDelta)} min`}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Baseline Card */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-sky-300">
                  Baseline Dispatch (Greedy Nearest-Unit)
                </span>
                <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-400">
                  Milestone 1
                </span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3">
                <div>
                  <p className="text-xs text-slate-400">Total Travel Cost</p>
                  <p className="mt-1 text-xl font-bold text-white">
                    {baselineMetrics ? `${baselineMetrics.totalTravelCost} min` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Conflicts Resolved</p>
                  <p className="mt-1 text-xl font-bold text-slate-300">
                    {baselineMetrics ? baselineMetrics.conflictsResolved : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Avg ETA</p>
                  <p className="mt-1 text-xl font-bold text-white">
                    {baselineMetrics ? `${baselineMetrics.avgEta} min` : '—'}
                  </p>
                </div>
              </div>
            </div>

            {/* RESQ-AI Card */}
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-emerald-300">
                  RESQ-AI Multi-Agent (CNP + SciPy)
                </span>
                <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-xs text-emerald-300">
                  Milestone 2
                </span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3">
                <div>
                  <p className="text-xs text-slate-400">Total Travel Cost</p>
                  <p className="mt-1 text-xl font-bold text-white">
                    {resqAiMetrics ? `${resqAiMetrics.totalTravelCost} min` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Conflicts Resolved</p>
                  <p className="mt-1 text-xl font-bold text-emerald-300">
                    {resqAiMetrics ? resqAiMetrics.conflictsResolved : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Avg ETA</p>
                  <p className="mt-1 text-xl font-bold text-white">
                    {resqAiMetrics ? `${resqAiMetrics.avgEta} min` : '—'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Incidents and Responders Tables */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <section
            aria-labelledby="incidents-heading"
            className="rounded-xl border border-slate-800 bg-slate-900 xl:col-span-7"
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
              <h2 id="incidents-heading" className="text-base font-semibold text-white">
                Active Incidents
              </h2>
              <span className="text-xs text-slate-400">
                {worldState?.incidents.length ?? 0} reported
              </span>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-labelledby="incidents-heading"
              className="overflow-x-auto"
            >
              <table className="w-full border-collapse text-left text-sm">
                <caption className="sr-only">
                  Emergency incidents across the 10-node city grid
                </caption>
                <thead className="border-b border-slate-800 bg-slate-900/95 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">ID</th>
                    <th scope="col" className="px-4 py-3 font-medium">Incident</th>
                    <th scope="col" className="px-4 py-3 font-medium">Severity</th>
                    <th scope="col" className="px-4 py-3 font-medium">Location</th>
                    <th scope="col" className="px-4 py-3 font-medium">Status</th>
                    <th scope="col" className="px-4 py-3 font-medium">Assigned Unit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {loading && !worldState ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                        Loading incidents...
                      </td>
                    </tr>
                  ) : (
                    worldState?.incidents.map((incident) => {
                      const node = nodesById.get(incident.node_id)
                      const assignedUnit = incident.assigned_responder_id
                        ? respondersById.get(incident.assigned_responder_id)
                        : null

                      return (
                        <tr key={incident.id} className="hover:bg-slate-800/40">
                          <th
                            scope="row"
                            className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-sky-300"
                          >
                            {incident.id}
                          </th>
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-100">{incident.title}</div>
                            <div className="text-xs text-slate-400">
                              Needs {formatUnitType(incident.required_unit_type)}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <span
                              className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium capitalize ${
                                SEVERITY_STYLES[incident.severity] ?? SEVERITY_STYLES.low
                              }`}
                            >
                              {incident.severity}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-slate-300">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                              {incident.node_id}
                            </span>
                            {node && <div className="text-xs text-slate-400">{node.name}</div>}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                                incident.status === 'dispatched'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-amber-500/20 text-amber-300'
                              }`}
                            >
                              {incident.status}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-300">
                            {assignedUnit ? (
                              <div>
                                <span className="font-mono font-semibold text-emerald-300">
                                  {assignedUnit.callsign}
                                </span>
                                {incident.eta_minutes !== null && (
                                  <div className="text-slate-400">
                                    ETA {incident.eta_minutes} min
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-500">Unassigned</span>
                            )}
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section
            aria-labelledby="responders-heading"
            className="rounded-xl border border-slate-800 bg-slate-900 xl:col-span-5"
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
              <h2 id="responders-heading" className="text-base font-semibold text-white">
                Responder Fleet
              </h2>
              <span className="text-xs text-slate-400">
                {worldState?.responders.length ?? 0} units
              </span>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-labelledby="responders-heading"
              className="overflow-x-auto"
            >
              <table className="w-full border-collapse text-left text-sm">
                <caption className="sr-only">
                  Emergency response units and their current dispatch status
                </caption>
                <thead className="border-b border-slate-800 bg-slate-900/95 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">Unit</th>
                    <th scope="col" className="px-4 py-3 font-medium">Type</th>
                    <th scope="col" className="px-4 py-3 font-medium">Node</th>
                    <th scope="col" className="px-4 py-3 font-medium">Status</th>
                    <th scope="col" className="px-4 py-3 font-medium">Assignment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {loading && !worldState ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                        Loading responders...
                      </td>
                    </tr>
                  ) : (
                    worldState?.responders.map((responder) => {
                      const node = nodesById.get(responder.node_id)
                      return (
                        <tr key={responder.id} className="hover:bg-slate-800/40">
                          <th
                            scope="row"
                            className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-white"
                          >
                            {responder.callsign}
                            <div className="font-sans font-normal text-slate-400">
                              {responder.id}
                            </div>
                          </th>
                          <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-300">
                            {formatUnitType(responder.unit_type)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-300">
                            <span className="font-mono text-slate-200">{responder.node_id}</span>
                            {node && <div className="text-slate-400">{node.name}</div>}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                                responder.status === 'available'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-sky-500/20 text-sky-300'
                              }`}
                            >
                              {responder.status}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-300">
                            {responder.assigned_incident_id ?? (
                              <span className="font-sans text-slate-500">—</span>
                            )}
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Agent Decision & Bid Log Panel */}
        <section
          aria-labelledby="agent-log-heading"
          className="rounded-xl border border-slate-800 bg-slate-900"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-3">
            <div className="flex items-center gap-2">
              <BrainCircuit className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              <h2 id="agent-log-heading" className="text-base font-semibold text-white">
                Agent Decision &amp; Bid Log
              </h2>
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-slate-950 p-1">
              <button
                type="button"
                onClick={() => setLogTab('decisions')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                  logTab === 'decisions'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Coordinator Decisions ({decisionExplanations.length})
              </button>
              <button
                type="button"
                onClick={() => setLogTab('bids')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                  logTab === 'bids'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                CNP Bid Log ({bidLog.length})
              </button>
            </div>
          </div>

          {decisionExplanations.length === 0 && bidLog.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-slate-400">
              Run <span className="font-semibold text-emerald-300">RESQ-AI Dispatch</span> to inspect
              Contract Net Protocol specialist bids and SciPy global optimization explanations.
            </div>
          ) : logTab === 'decisions' ? (
            <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2">
              {decisionExplanations.map((item) => (
                <div
                  key={`${item.incident_id}-${item.winning_unit_id}`}
                  className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-sky-300">
                        {item.incident_id}
                      </span>
                      <span className="font-medium text-slate-200">{item.incident_title}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {item.conflict_resolved && (
                        <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                          Conflict Resolved
                        </span>
                      )}
                      <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                        {item.winning_unit_callsign}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 leading-relaxed text-slate-300">{item.summary}</p>
                  {item.held_back_units.length > 0 && (
                    <div className="mt-2.5 border-t border-slate-800/80 pt-2 text-[11px] text-slate-400">
                      <span className="font-semibold text-slate-300">Competing / Held Back: </span>
                      {item.held_back_units.join(' · ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-slate-800 bg-slate-900/95 uppercase tracking-wider text-slate-400">
                  <tr>
                    <th scope="col" className="px-4 py-2.5 font-medium">Agent</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Unit</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Incident</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Travel</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Scarcity Cost</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Bid Score</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {bidLog.map((bid) => (
                    <tr key={`${bid.unit_id}-${bid.incident_id}`} className="hover:bg-slate-800/40">
                      <td className="whitespace-nowrap px-4 py-2.5 font-medium text-slate-200">
                        {bid.agent_name}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-slate-300">
                        {bid.unit_callsign}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-sky-300">
                        {bid.incident_id}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-slate-300">
                        {bid.travel_time_min} min
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-slate-300">
                        {bid.scarcity_opportunity_cost}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 font-semibold text-white">
                        {bid.bid_score}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`mr-2 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            bid.won
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {bid.won ? 'WON' : 'HELD BACK'}
                        </span>
                        <span className="text-slate-400">{bid.decision_note}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Active Dispatch Route Assignments */}
        {assignments.length > 0 && (
          <section
            aria-labelledby="dispatch-log-heading"
            className="rounded-xl border border-slate-800 bg-slate-900"
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
              <h2 id="dispatch-log-heading" className="text-base font-semibold text-white">
                {activeMode === 'resq-ai'
                  ? 'RESQ-AI Dispatch Assignments'
                  : 'Baseline Dispatch Assignments'}
              </h2>
              <span className="text-xs text-slate-400">
                {activeMode === 'resq-ai'
                  ? 'Global linear_sum_assignment routes'
                  : 'Shortest-path nearest suitable unit'}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2 lg:grid-cols-3">
              {assignments.map((item) => (
                <div
                  key={`${item.incident_id}-${item.responder_id}`}
                  className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-sky-300">
                      {item.incident_id}
                    </span>
                    <span className="font-mono font-semibold text-emerald-300">
                      {item.responder_callsign}
                    </span>
                  </div>
                  <p className="mt-1 font-medium text-slate-200">{item.incident_title}</p>
                  <div className="mt-2 flex items-center justify-between text-slate-400">
                    <span>Route: {item.route.join(' -> ')}</span>
                    <span>
                      {item.travel_time_min} min · {item.distance_km} km
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}

export default App
