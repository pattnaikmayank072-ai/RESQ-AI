import { useMemo, useState } from 'react'
import { AlertTriangle, Search, Truck } from 'lucide-react'
import type { Responder, ResqAiDispatchResponse, RoadNode } from '../types/dispatch'

interface FleetPageProps {
  apiBaseUrl: string
  responders: Responder[]
  nodesById: Map<string, RoadNode>
  onChaosSuccess: (data: ResqAiDispatchResponse, message: string) => void
  onChaosError: (message: string) => void
}

const DIVISION_STYLES: Record<string, string> = {
  ambulance: 'bg-rose-500/15 text-rose-700 border-rose-500/30',
  fire_truck: 'bg-amber-500/15 text-amber-700 border-amber-500/30',
  police_unit: 'bg-sky-500/15 text-sky-700 border-sky-500/30',
  rescue_unit: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30',
  drone: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
}

const STATUS_STYLES: Record<string, string> = {
  available: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/40',
  dispatched: 'bg-cyan-500/15 text-blue-700 border-cyan-500/40',
  offline: 'bg-rose-500/15 text-rose-700 border-rose-500/40',
}

export function FleetPage({
  apiBaseUrl,
  responders,
  nodesById,
  onChaosSuccess,
  onChaosError,
}: FleetPageProps) {
  const [query, setQuery] = useState('')
  const [divisionFilter, setDivisionFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [failingUnitId, setFailingUnitId] = useState<string | null>(null)

  const handleSimulateBreakdown = async (unit: Responder) => {
    setFailingUnitId(unit.id)
    try {
      const res = await fetch(`${apiBaseUrl}/api/units/${unit.id}/fail`, {
        method: 'POST',
      })
      if (!res.ok) {
        throw new Error(`Unit breakdown simulation failed (${res.status})`)
      }
      const data: ResqAiDispatchResponse = await res.json()
      onChaosSuccess(
        data,
        `${unit.callsign} marked OFFLINE — Contract Net reassigned active mission.`
      )
    } catch (err) {
      onChaosError(err instanceof Error ? err.message : 'Failed to simulate unit breakdown')
    } finally {
      setFailingUnitId(null)
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return responders.filter((r) => {
      if (divisionFilter !== 'all' && r.unit_type !== divisionFilter) return false
      if (statusFilter !== 'all' && r.status !== statusFilter) return false
      if (!q) return true
      const nodeName = nodesById.get(r.node_id)?.name ?? r.node_id
      return (
        r.id.toLowerCase().includes(q) ||
        r.callsign.toLowerCase().includes(q) ||
        nodeName.toLowerCase().includes(q) ||
        (r.assigned_incident_id ?? '').toLowerCase().includes(q)
      )
    })
  }, [responders, nodesById, query, divisionFilter, statusFilter])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Fleet &amp; Responder Telemetry</h1>
          <p className="text-sm text-slate-600">
            Live unit locations across Bhubaneswar landmarks, division assignments, and operational status.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700">
          <Truck className="h-4 w-4 text-blue-600" />
          <span>{filtered.length} of {responders.length} units shown</span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search unit ID, callsign, landmark, or incident..."
            className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <select
          value={divisionFilter}
          onChange={(e) => setDivisionFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-cyan-500 focus:outline-none"
        >
          <option value="all">All Divisions</option>
          <option value="ambulance">Ambulance</option>
          <option value="fire_truck">Fire Truck</option>
          <option value="police_unit">Police Unit</option>
          <option value="rescue_unit">Rescue Unit</option>
          <option value="drone">Drone</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-cyan-500 focus:outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="available">Available</option>
          <option value="dispatched">Dispatched</option>
          <option value="offline">Offline</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-600">
              <tr>
                <th className="px-4 py-3">Unit ID</th>
                <th className="px-4 py-3">Callsign</th>
                <th className="px-4 py-3">Division</th>
                <th className="px-4 py-3">Bhubaneswar Landmark</th>
                <th className="px-4 py-3">Assigned Incident</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Recovery Test</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70">
              {filtered.map((unit) => {
                const node = nodesById.get(unit.node_id)
                const divStyle =
                  DIVISION_STYLES[unit.unit_type] ?? 'bg-slate-100 text-slate-700 border-slate-300'
                const statusStyle =
                  STATUS_STYLES[unit.status] ?? 'bg-slate-100 text-slate-700 border-slate-300'

                return (
                  <tr key={unit.id} className="transition hover:bg-slate-100/40">
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">{unit.id}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{unit.callsign}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${divStyle}`}
                      >
                        {unit.unit_type.replaceAll('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {node ? `${node.name} (${unit.node_id})` : unit.node_id}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                      {unit.assigned_incident_id ?? '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${statusStyle}`}
                      >
                        {unit.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {unit.status !== 'offline' ? (
                        <button
                          type="button"
                          onClick={() => void handleSimulateBreakdown(unit)}
                          disabled={failingUnitId === unit.id}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                        >
                          <AlertTriangle className="h-3 w-3" />
                          {failingUnitId === unit.id ? 'Reassigning...' : 'Simulate Breakdown'}
                        </button>
                      ) : (
                        <span className="text-xs font-medium text-slate-400">Offline</span>
                      )}
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-600">
                    No responder units match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
