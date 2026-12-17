import { useState } from 'react'
import { Flame, OctagonAlert, RefreshCw, RouteOff, Zap } from 'lucide-react'
import type { ResqAiDispatchResponse, WorldState } from '../types/dispatch'

interface ChaosControlsProps {
  apiBaseUrl: string
  worldState: WorldState | null
  disabled?: boolean
  onChaosSuccess: (data: ResqAiDispatchResponse, message: string) => void
  onChaosError: (message: string) => void
}

export function ChaosControls({
  apiBaseUrl,
  worldState,
  disabled = false,
  onChaosSuccess,
  onChaosError,
}: ChaosControlsProps) {
  const [selectedEdgeIdx, setSelectedEdgeIdx] = useState<number>(0)
  const [incidentTitle, setIncidentTitle] = useState<string>('Critical Highway Emergency')
  const [incidentType, setIncidentType] = useState<string>('medical')
  const [incidentSeverity, setIncidentSeverity] = useState<string>('critical')
  const [selectedNodeId, setSelectedNodeId] = useState<string>('')
  const [selectedResponderId, setSelectedResponderId] = useState<string>('')
  const [pendingAction, setPendingAction] = useState<'road' | 'incident' | 'unit' | null>(null)

  const edges = worldState?.edges ?? []
  const nodes = worldState?.nodes ?? []
  const responders = worldState?.responders ?? []

  const effectiveEdgeIdx =
    edges.length > 0 && selectedEdgeIdx >= 0 && selectedEdgeIdx < edges.length ? selectedEdgeIdx : 0
  const selectedEdge = edges[effectiveEdgeIdx] ?? null

  const effectiveNodeId = nodes.some((n) => n.id === selectedNodeId)
    ? selectedNodeId
    : (nodes[0]?.id ?? '')

  const currentResponder = responders.find((r) => r.id === selectedResponderId)
  const selectedResponder =
    currentResponder && currentResponder.status !== 'offline'
      ? currentResponder
      : (responders.find((r) => r.status !== 'offline') ?? responders[0] ?? null)
  const effectiveResponderId = selectedResponder?.id ?? ''

  const isBusy = disabled || pendingAction !== null || !worldState

  const handleToggleRoadClosure = async () => {
    if (!selectedEdge) return
    setPendingAction('road')
    try {
      const nextClosed = !selectedEdge.is_closed
      const res = await fetch(`${apiBaseUrl}/api/chaos/close-road`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: selectedEdge.source,
          target: selectedEdge.target,
          road_name: selectedEdge.road_name,
          is_closed: nextClosed,
        }),
      })
      if (!res.ok) {
        throw new Error(`Road closure toggle failed (${res.status})`)
      }
      const data: ResqAiDispatchResponse = await res.json()
      onChaosSuccess(
        data,
        `${selectedEdge.road_name} (${selectedEdge.source} ↔ ${selectedEdge.target}) ${
          nextClosed ? 'closed' : 'reopened'
        }. Routes re-optimized (${data.assignments.length} active assignment(s)).`
      )
    } catch (err) {
      onChaosError(err instanceof Error ? err.message : 'Failed to toggle road closure')
    } finally {
      setPendingAction(null)
    }
  }

  const handleSpawnIncident = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!effectiveNodeId) return
    setPendingAction('incident')
    try {
      const title = incidentTitle.trim() || 'Critical Emergency'
      const res = await fetch(`${apiBaseUrl}/api/chaos/spawn-incident`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          type: incidentType,
          severity: incidentSeverity,
          node_id: effectiveNodeId,
        }),
      })
      if (!res.ok) {
        throw new Error(`Spawn incident failed (${res.status})`)
      }
      const data: ResqAiDispatchResponse = await res.json()
      onChaosSuccess(
        data,
        `Spawned ${incidentSeverity.toUpperCase()} ${incidentType} incident "${title}" at ${effectiveNodeId}. ResQ Grid re-dispatched ${data.assignments.length} unit(s).`
      )
    } catch (err) {
      onChaosError(err instanceof Error ? err.message : 'Failed to spawn incident')
    } finally {
      setPendingAction(null)
    }
  }

  const handleFailUnit = async () => {
    if (!selectedResponder) return
    setPendingAction('unit')
    try {
      const res = await fetch(`${apiBaseUrl}/api/chaos/fail-unit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          responder_id: selectedResponder.id,
        }),
      })
      if (!res.ok) {
        throw new Error(`Simulate unit failure failed (${res.status})`)
      }
      const data: ResqAiDispatchResponse = await res.json()
      onChaosSuccess(
        data,
        `Unit ${selectedResponder.callsign} (${selectedResponder.id}) marked offline. Affected incidents reassigned (${data.assignments.length} active).`
      )
    } catch (err) {
      onChaosError(err instanceof Error ? err.message : 'Failed to simulate unit failure')
    } finally {
      setPendingAction(null)
    }
  }

  return (
    <section
      aria-labelledby="chaos-controls-heading"
      className="flex h-full flex-col justify-between rounded-xl border border-slate-800 bg-slate-900 p-4"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-amber-400" aria-hidden="true" />
            <h2 id="chaos-controls-heading" className="text-base font-semibold text-white">
              Live Disruption Controls
            </h2>
          </div>
          <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300">
            Chaos Lab
          </span>
        </div>

        {/* 1. Road Closure Toggle */}
        <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/60 p-3">
          <label
            htmlFor="chaos-road-select"
            className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-300"
          >
            <RouteOff className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
            Road Closure
          </label>
          <select
            id="chaos-road-select"
            value={effectiveEdgeIdx}
            onChange={(e) => setSelectedEdgeIdx(Number(e.target.value))}
            disabled={isBusy || edges.length === 0}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none disabled:opacity-50"
          >
            {edges.map((edge, idx) => (
              <option key={`${edge.source}-${edge.target}-${edge.road_name}`} value={idx}>
                {edge.road_name} ({edge.source} ↔ {edge.target}) —{' '}
                {edge.is_closed || edge.status === 'closed' ? 'CLOSED' : 'Open'}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleToggleRoadClosure}
            disabled={isBusy || !selectedEdge}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pendingAction === 'road' ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RouteOff className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Toggle Road Closure
          </button>
        </div>

        {/* 2. Quick Spawn Critical Incident */}
        <form
          onSubmit={handleSpawnIncident}
          className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/60 p-3"
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-300">
            <Flame className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            Spawn Incident
          </div>
          <input
            type="text"
            aria-label="Incident title"
            value={incidentTitle}
            onChange={(e) => setIncidentTitle(e.target.value)}
            disabled={isBusy}
            placeholder="Incident title"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none disabled:opacity-50"
          />
          <div className="grid grid-cols-3 gap-2">
            <select
              aria-label="Target node"
              value={effectiveNodeId}
              onChange={(e) => setSelectedNodeId(e.target.value)}
              disabled={isBusy || nodes.length === 0}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none disabled:opacity-50"
            >
              {nodes.map((node) => (
                <option key={node.id} value={node.id}>
                  {node.id} · {node.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Incident type"
              value={incidentType}
              onChange={(e) => setIncidentType(e.target.value)}
              disabled={isBusy}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none disabled:opacity-50"
            >
              <option value="medical">Medical</option>
              <option value="fire">Fire</option>
              <option value="police">Police</option>
              <option value="rescue">Rescue</option>
              <option value="recon">Recon</option>
            </select>
            <select
              aria-label="Incident severity"
              value={incidentSeverity}
              onChange={(e) => setIncidentSeverity(e.target.value)}
              disabled={isBusy}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none disabled:opacity-50"
            >
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={isBusy || !effectiveNodeId}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pendingAction === 'incident' ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Spawn Critical Incident
          </button>
        </form>

        {/* 3. Simulate Unit Failure */}
        <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/60 p-3">
          <label
            htmlFor="chaos-unit-select"
            className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-300"
          >
            <OctagonAlert className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
            Responder Failure
          </label>
          <select
            id="chaos-unit-select"
            value={effectiveResponderId}
            onChange={(e) => setSelectedResponderId(e.target.value)}
            disabled={isBusy || responders.length === 0}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none disabled:opacity-50"
          >
            {responders.map((res) => (
              <option key={res.id} value={res.id}>
                {res.callsign} ({res.id}) — {res.status.toUpperCase()}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleFailUnit}
            disabled={isBusy || !selectedResponder || selectedResponder.status === 'offline'}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pendingAction === 'unit' ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <OctagonAlert className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Simulate Unit Failure
          </button>
        </div>
      </div>
    </section>
  )
}
