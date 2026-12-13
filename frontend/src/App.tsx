import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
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

interface DispatchResponse {
  assignments: DispatchAssignment[]
  unassigned_incident_ids: string[]
  world_state: WorldState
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

export function App() {
  const [worldState, setWorldState] = useState<WorldState | null>(null)
  const [assignments, setAssignments] = useState<DispatchAssignment[]>([])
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
        throw new Error(`Dispatch failed with status ${res.status}`)
      }
      const data: DispatchResponse = await res.json()
      setWorldState(data.world_state)
      setAssignments(data.assignments)
      setStatusMessage(
        data.assignments.length > 0
          ? `Baseline dispatch assigned ${data.assignments.length} unit(s) with zero double-booking.`
          : 'No pending incidents required dispatch.'
      )
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Baseline dispatch request failed'
      setError(msg)
    } finally {
      setDispatching(false)
    }
  }

  const handleReset = async () => {
    setDispatching(true)
    setError(null)
    try {
      const res = await fetch(`${API_BASE_URL}/api/reset`, { method: 'POST' })
      if (!res.ok) {
        throw new Error(`Reset failed with status ${res.status}`)
      }
      const data: WorldState = await res.json()
      setWorldState(data)
      setAssignments([])
      setStatusMessage('Grid state reset to initial pending incidents and available responders.')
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

  const avgEta = useMemo(() => {
    if (assignments.length === 0) return null
    const total = assignments.reduce((sum, item) => sum + item.travel_time_min, 0)
    return (total / assignments.length).toFixed(1)
  }, [assignments])

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-white">
                RESQ-AI Dispatch Command
              </h1>
              <p className="text-xs text-slate-400">
                {worldState ? `${worldState.city_name} · ${worldState.nodes.length}-Node Synthetic Grid` : 'Connecting to city grid...'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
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
              onClick={handleReset}
              disabled={loading || dispatching}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset Grid
            </button>

            <button
              type="button"
              onClick={handleRunBaselineDispatch}
              disabled={loading || dispatching || (worldState?.summary.pending_incidents ?? 0) === 0}
              className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-sky-500 px-4 py-1.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {dispatching ? (
                <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4" aria-hidden="true" />
              )}
              Run Baseline Dispatch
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
                <span>Baseline Avg ETA</span>
                <Clock className="h-4 w-4 text-indigo-400" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-bold text-white">
                {avgEta ? `${avgEta} min` : '—'}
              </p>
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
                          <th scope="row" className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-sky-300">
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
                            {node && (
                              <div className="text-xs text-slate-400">{node.name}</div>
                            )}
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
                          <th scope="row" className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-white">
                            {responder.callsign}
                            <div className="font-sans font-normal text-slate-400">{responder.id}</div>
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

        {/* Dispatch Route Log */}
        {assignments.length > 0 && (
          <section
            aria-labelledby="dispatch-log-heading"
            className="rounded-xl border border-slate-800 bg-slate-900"
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
              <h2 id="dispatch-log-heading" className="text-base font-semibold text-white">
                Baseline Dispatch Assignments
              </h2>
              <span className="text-xs text-slate-400">
                Shortest-path nearest suitable unit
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
