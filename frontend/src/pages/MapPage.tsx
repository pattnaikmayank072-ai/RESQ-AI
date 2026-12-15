import { useEffect, useState } from 'react'
import {
  BookOpenCheck,
  ChevronRight,
  Layers,
  MapPin,
  Network,
  Route,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { ChaosControls } from '../components/ChaosControls'
import { CityMap, type MapSelection } from '../components/CityMap'
import type {
  CoordinatorBidLogEntry,
  DecisionExplanation,
  DispatchAssignment,
  RagQueryResponse,
  Responder,
  ResqAiDispatchResponse,
  RoadNode,
  WorldState,
} from '../types/dispatch'

interface MapPageProps {
  apiBaseUrl: string
  worldState: WorldState | null
  assignments: DispatchAssignment[]
  decisionExplanations: DecisionExplanation[]
  bidLog: CoordinatorBidLogEntry[]
  loading: boolean
  dispatching: boolean
  nodesById: Map<string, RoadNode>
  respondersById: Map<string, Responder>
  onChaosSuccess: (data: ResqAiDispatchResponse, message: string) => void
  onChaosError: (message: string) => void
}

export function MapPage({
  apiBaseUrl,
  worldState,
  assignments,
  decisionExplanations,
  bidLog,
  loading,
  dispatching,
  nodesById,
  respondersById,
  onChaosSuccess,
  onChaosError,
}: MapPageProps) {
  const [showChaosOverlay, setShowChaosOverlay] = useState(false)
  const [selection, setSelection] = useState<MapSelection | null>(null)
  const [sopData, setSopData] = useState<RagQueryResponse | null>(null)
  const [sopLoading, setSopLoading] = useState(false)

  useEffect(() => {
    if (!selection) {
      setSopData(null)
      return
    }

    let query = 'ERSS-112 multi-agency coordination in Bhubaneswar'
    let incidentId: string | undefined

    if (selection.kind === 'incident') {
      query = `${selection.incident.type} ${selection.incident.severity} ${selection.incident.title}`
      incidentId = selection.incident.id
    } else if (selection.kind === 'responder') {
      query = `${selection.responder.unit_type.replaceAll('_', ' ')} dispatch SOP`
    } else if (selection.kind === 'node') {
      query = `flood rescue and traffic perimeter at ${selection.node.name}`
    }

    let cancelled = false
    setSopLoading(true)
    fetch(`${apiBaseUrl}/api/rag/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, incident_id: incidentId }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: RagQueryResponse | null) => {
        if (!cancelled && data) setSopData(data)
      })
      .catch(() => {
        if (!cancelled) setSopData(null)
      })
      .finally(() => {
        if (!cancelled) setSopLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [apiBaseUrl, selection])

  const closedRoadCount = (worldState?.edges ?? []).filter((e) => e.is_closed).length

  return (
    <div className="relative h-[calc(100vh-5rem)] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
      {/* Full-Viewport Interactive Map */}
      <CityMap
        worldState={worldState}
        assignments={assignments}
        fullScreen
        onSelect={(item) => setSelection(item)}
      />

      {/* Top-Left Floating Legend & Chaos Toggle */}
      <div className="pointer-events-none absolute left-4 top-4 z-[1000] flex flex-wrap items-center gap-2">
        <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-slate-300/80 bg-white/85 px-3.5 py-2 text-xs text-slate-800 backdrop-blur-md shadow-lg">
          <span className="flex items-center gap-1.5 font-semibold text-blue-700">
            <Layers className="h-3.5 w-3.5" />
            Bhubaneswar Grid
          </span>
          <span className="h-3 w-px bg-slate-700" />
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
            Incidents ({worldState?.incidents.length ?? 0})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            Units ({worldState?.responders.length ?? 0})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 border-b-2 border-dashed border-rose-500" />
            Closed ({closedRoadCount})
          </span>
          <span className="h-3 w-px bg-slate-700" />
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700">
            Re-plan Latency:{' '}
            {(((worldState as { replan_latency_ms?: number } | null)?.replan_latency_ms) ?? 0).toFixed(1)} ms
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowChaosOverlay((prev) => !prev)}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-white px-3.5 py-2 text-xs font-semibold text-amber-700 backdrop-blur-md shadow-lg transition hover:bg-slate-100"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          {showChaosOverlay ? 'Hide Chaos Controls' : 'Chaos Controls'}
        </button>
      </div>

      {/* Floating Glassmorphic Chaos Controls Overlay */}
      {showChaosOverlay && (
        <div className="absolute left-4 top-16 z-[1000] max-h-[calc(100vh-10rem)] w-[370px] overflow-y-auto rounded-2xl border border-slate-300/80 bg-white p-1 backdrop-blur-xl shadow-2xl">
          <ChaosControls
            apiBaseUrl={apiBaseUrl}
            worldState={worldState}
            disabled={loading || dispatching}
            onChaosSuccess={onChaosSuccess}
            onChaosError={onChaosError}
          />
        </div>
      )}

      {/* Slide-Over Tactical Inspector Drawer */}
      {selection && (
        <aside className="absolute bottom-3 right-3 top-3 z-[1000] flex w-96 max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-slate-300/80 bg-white/95 backdrop-blur-xl shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700">
              <MapPin className="h-4 w-4" />
              <span>Tactical Inspector</span>
            </div>
            <button
              type="button"
              onClick={() => setSelection(null)}
              aria-label="Close Inspector"
              className="rounded-lg p-1 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
            {selection.kind === 'incident' && (
              <InspectorIncidentView
                incident={selection.incident}
                nodesById={nodesById}
                respondersById={respondersById}
                decisionExplanations={decisionExplanations}
                bidLog={bidLog}
                apiBaseUrl={apiBaseUrl}
                onChaosSuccess={onChaosSuccess}
                onChaosError={onChaosError}
              />
            )}

            {selection.kind === 'responder' && (
              <InspectorResponderView
                responder={selection.responder}
                nodesById={nodesById}
                assignments={assignments}
                apiBaseUrl={apiBaseUrl}
                onChaosSuccess={onChaosSuccess}
                onChaosError={onChaosError}
              />
            )}

            {selection.kind === 'node' && (
              <InspectorNodeView node={selection.node} worldState={worldState} />
            )}

            {/* NDMA SOP Checklist Section */}
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5">
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-700">
                <span className="flex items-center gap-1.5">
                  <BookOpenCheck className="h-4 w-4" />
                  NDMA / OSDMA SOP Checklist
                </span>
                {sopData && (
                  <span className="rounded bg-white px-1.5 py-0.5 text-[10px] text-slate-600">
                    {sopData.mode}
                  </span>
                )}
              </div>

              {sopLoading ? (
                <p className="mt-2 text-slate-600">Retrieving grounded NDMA SOPs...</p>
              ) : sopData ? (
                <div className="mt-2.5 space-y-2">
                  <ul className="space-y-1.5 text-slate-800">
                    {sopData.sop_steps.map((step, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <ChevronRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                  {sopData.cited_sections[0] && (
                    <div className="border-t border-emerald-500/20 pt-2 text-[11px] text-slate-600">
                      Source: {sopData.cited_sections[0].section_code} ({sopData.cited_sections[0].authority})
                    </div>
                  )}
                </div>
              ) : (
                <p className="mt-2 text-slate-600">Select an item to load protocol steps.</p>
              )}
            </div>
          </div>
        </aside>
      )}
    </div>
  )
}

function InspectorIncidentView({
  incident,
  nodesById,
  respondersById,
  decisionExplanations,
  bidLog,
  apiBaseUrl,
  onChaosSuccess,
  onChaosError,
}: {
  incident: Extract<MapSelection, { kind: 'incident' }>['incident']
  nodesById: Map<string, RoadNode>
  respondersById: Map<string, Responder>
  decisionExplanations: DecisionExplanation[]
  bidLog: CoordinatorBidLogEntry[]
  apiBaseUrl: string
  onChaosSuccess: (data: ResqAiDispatchResponse, message: string) => void
  onChaosError: (message: string) => void
}) {
  const [escalating, setEscalating] = useState(false)
  const node = nodesById.get(incident.node_id)
  const responder = incident.assigned_responder_id
    ? respondersById.get(incident.assigned_responder_id)
    : null
  const decision = decisionExplanations.find((d) => d.incident_id === incident.id)
  const bids = bidLog.filter((b) => b.incident_id === incident.id)

  const handleEscalateSeverity = async () => {
    setEscalating(true)
    try {
      const res = await fetch(`${apiBaseUrl}/api/incidents/${incident.id}/escalate`, {
        method: 'POST',
      })
      if (!res.ok) {
        throw new Error(`Incident escalation failed (${res.status})`)
      }
      const data: ResqAiDispatchResponse = await res.json()
      onChaosSuccess(
        data,
        `${incident.title} escalated to Critical — Contract Net re-dispatched.`
      )
    } catch (err) {
      onChaosError(err instanceof Error ? err.message : 'Failed to escalate incident severity')
    } finally {
      setEscalating(false)
    }
  }

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-slate-600">{incident.id}</span>
          <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-700">
            {incident.severity} • Risk {incident.escalation_risk ?? 50}%
          </span>
        </div>
        <h3 className="mt-1 text-sm font-bold text-slate-900">{incident.title}</h3>
        <div className="mt-2 space-y-1 text-slate-700">
          <div>Location: {node ? `${node.name} (${node.id})` : incident.node_id}</div>
          <div>
            Assigned Unit: <strong className="text-emerald-700">{responder?.callsign ?? 'Pending'}</strong>
            {incident.eta_minutes ? ` (ETA ${incident.eta_minutes} min)` : ''}
          </div>
          {(incident.incident_type === 'medical' ||
            (incident as { recommended_hospital?: string }).recommended_hospital) && (
            <div className="mt-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-emerald-700">
              Recommended Hospital:{' '}
              <strong className="text-slate-900">
                {(incident as { recommended_hospital?: string }).recommended_hospital ??
                  'AIIMS Bhubaneswar'}
              </strong>
            </div>
          )}
        </div>
        {incident.severity.toLowerCase() !== 'critical' && (
          <button
            type="button"
            onClick={() => void handleEscalateSeverity()}
            disabled={escalating}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-50"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            {escalating ? 'Escalating & Re-dispatching...' : 'Escalate Severity'}
          </button>
        )}
      </div>

      {responder?.route && responder.route.length > 0 && (
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-3">
          <div className="flex items-center gap-1.5 font-semibold text-blue-700">
            <Route className="h-3.5 w-3.5" />
            NetworkX Shortest Path
          </div>
          <div className="mt-1.5 font-mono text-slate-800">{responder.route.join(' → ')}</div>
        </div>
      )}

      {(decision || bids.length > 0) && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center gap-1.5 font-semibold text-slate-900">
            <Network className="h-3.5 w-3.5 text-emerald-600" />
            Contract Net Bid Breakdown
          </div>
          {decision && <p className="mt-1.5 text-slate-600">{decision.summary}</p>}
          {bids.length > 0 && (
            <div className="mt-2 space-y-1">
              {bids.slice(0, 4).map((b, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded bg-white px-2 py-1"
                >
                  <span className="text-slate-800">{b.unit_callsign}</span>
                  <span className={b.won ? 'font-bold text-emerald-700' : 'text-slate-600'}>
                    Cost {b.bid_cost.toFixed(2)} ({b.won ? 'WON' : 'HELD'})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function InspectorResponderView({
  responder,
  nodesById,
  assignments,
  apiBaseUrl,
  onChaosSuccess,
  onChaosError,
}: {
  responder: Extract<MapSelection, { kind: 'responder' }>['responder']
  nodesById: Map<string, RoadNode>
  assignments: DispatchAssignment[]
  apiBaseUrl: string
  onChaosSuccess: (data: ResqAiDispatchResponse, message: string) => void
  onChaosError: (message: string) => void
}) {
  const [failing, setFailing] = useState(false)
  const node = nodesById.get(responder.node_id)
  const activeAssignment = assignments.find((a) => a.responder_id === responder.id)
  const route =
    responder.route && responder.route.length > 0 ? responder.route : activeAssignment?.route ?? []

  const handleSimulateBreakdown = async () => {
    setFailing(true)
    try {
      const res = await fetch(`${apiBaseUrl}/api/units/${responder.id}/fail`, {
        method: 'POST',
      })
      if (!res.ok) {
        throw new Error(`Unit breakdown simulation failed (${res.status})`)
      }
      const data: ResqAiDispatchResponse = await res.json()
      onChaosSuccess(
        data,
        `${responder.callsign} marked OFFLINE — Contract Net reassigned active mission.`
      )
    } catch (err) {
      onChaosError(err instanceof Error ? err.message : 'Failed to simulate unit breakdown')
    } finally {
      setFailing(false)
    }
  }

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-slate-600">{responder.id}</span>
          <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-blue-700">
            {responder.status}
          </span>
        </div>
        <h3 className="mt-1 text-sm font-bold text-slate-900">{responder.callsign}</h3>
        <div className="mt-2 space-y-1 text-slate-700">
          <div className="capitalize">Division: {responder.unit_type.replaceAll('_', ' ')}</div>
          <div>Current Node: {node ? `${node.name} (${node.id})` : responder.node_id}</div>
          <div>Assigned Incident: {responder.assigned_incident_id ?? 'None (Standby)'}</div>
        </div>
        {responder.status !== 'offline' && (
          <button
            type="button"
            onClick={() => void handleSimulateBreakdown()}
            disabled={failing}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            {failing ? 'Reassigning Mission...' : 'Simulate Unit Breakdown'}
          </button>
        )}
      </div>

      {route.length > 0 && (
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-3">
          <div className="flex items-center gap-1.5 font-semibold text-blue-700">
            <Route className="h-3.5 w-3.5" />
            NetworkX Active Path
          </div>
          <div className="mt-1.5 font-mono text-slate-800">{route.join(' → ')}</div>
        </div>
      )}
    </div>
  )
}

function InspectorNodeView({
  node,
  worldState,
}: {
  node: RoadNode
  worldState: WorldState | null
}) {
  const incidentsHere = (worldState?.incidents ?? []).filter((i) => i.node_id === node.id)
  const unitsHere = (worldState?.responders ?? []).filter((r) => r.node_id === node.id)
  const prepositionZones =
    (worldState as { preposition_zones?: Array<{ node_id?: string; name?: string; reason?: string }> } | null)
      ?.preposition_zones ?? []
  const matchedZone = prepositionZones.find(
    (z) => z.node_id === node.id || (z.name && node.name.toLowerCase().includes(z.name.toLowerCase()))
  )

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
        <div className="font-mono text-slate-600">{node.id}</div>
        <h3 className="mt-0.5 text-sm font-bold text-slate-900">{node.name}</h3>
        {matchedZone && (
          <div className="mt-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-800">
            <strong className="text-amber-700">Pre-Position Zone:</strong>{' '}
            {matchedZone.reason ?? 'Recommended Bhubaneswar staging node'}
          </div>
        )}
        <div className="mt-2 text-slate-600">
          Coordinates: {node.lat.toFixed(4)}, {node.lng.toFixed(4)}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <div className="font-semibold text-slate-900">Node Presence</div>
        <div className="mt-1.5 text-slate-700">
          • {incidentsHere.length} active incident(s)
        </div>
        <div className="text-slate-700">• {unitsHere.length} stationed/active unit(s)</div>
      </div>
    </div>
  )
}
