import { useMemo, useState } from 'react'
import { Search, Truck } from 'lucide-react'
import type { Responder, RoadNode } from '../types/dispatch'

interface FleetPageProps {
  responders: Responder[]
  nodesById: Map<string, RoadNode>
}

const DIVISION_STYLES: Record<string, string> = {
  ambulance: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  fire_truck: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  police_unit: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  rescue_unit: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  drone: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
}

const STATUS_STYLES: Record<string, string> = {
  available: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  dispatched: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
  offline: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
}

export function FleetPage({ responders, nodesById }: FleetPageProps) {
  const [query, setQuery] = useState('')
  const [divisionFilter, setDivisionFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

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
          <h1 className="text-xl font-bold text-white">Fleet &amp; Responder Telemetry</h1>
          <p className="text-sm text-slate-400">
            Live unit locations across Bhubaneswar landmarks, division assignments, and operational status.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-300">
          <Truck className="h-4 w-4 text-cyan-400" />
          <span>{filtered.length} of {responders.length} units shown</span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search unit ID, callsign, landmark, or incident..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <select
          value={divisionFilter}
          onChange={(e) => setDivisionFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 focus:border-cyan-500 focus:outline-none"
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
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 focus:border-cyan-500 focus:outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="available">Available</option>
          <option value="dispatched">Dispatched</option>
          <option value="offline">Offline</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-950/70 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Unit ID</th>
                <th className="px-4 py-3">Callsign</th>
                <th className="px-4 py-3">Division</th>
                <th className="px-4 py-3">Bhubaneswar Landmark</th>
                <th className="px-4 py-3">Assigned Incident</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filtered.map((unit) => {
                const node = nodesById.get(unit.node_id)
                const divStyle =
                  DIVISION_STYLES[unit.unit_type] ?? 'bg-slate-800 text-slate-300 border-slate-700'
                const statusStyle =
                  STATUS_STYLES[unit.status] ?? 'bg-slate-800 text-slate-300 border-slate-700'

                return (
                  <tr key={unit.id} className="transition hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-xs text-slate-300">{unit.id}</td>
                    <td className="px-4 py-3 font-semibold text-white">{unit.callsign}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${divStyle}`}
                      >
                        {unit.unit_type.replaceAll('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-300">
                      {node ? `${node.name} (${unit.node_id})` : unit.node_id}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-300">
                      {unit.assigned_incident_id ?? '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${statusStyle}`}
                      >
                        {unit.status}
                      </span>
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-400">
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
