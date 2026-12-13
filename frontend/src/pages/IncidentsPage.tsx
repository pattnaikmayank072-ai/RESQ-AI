import { AlertTriangle, Clock, MapPin, Shield } from 'lucide-react'
import type { Incident, Responder, RoadNode } from '../types/dispatch'

interface IncidentsPageProps {
  incidents: Incident[]
  nodesById: Map<string, RoadNode>
  respondersById: Map<string, Responder>
}

const SEVERITY_BADGE: Record<string, string> = {
  critical: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  high: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  medium: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  low: 'bg-slate-500/20 text-slate-300 border-slate-500/40',
}

export function IncidentsPage({ incidents, nodesById, respondersById }: IncidentsPageProps) {
  const counts = {
    critical: incidents.filter((i) => i.severity === 'critical').length,
    high: incidents.filter((i) => i.severity === 'high').length,
    medium: incidents.filter((i) => i.severity === 'medium').length,
    low: incidents.filter((i) => i.severity === 'low').length,
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white">Incident Triage Queue</h1>
        <p className="text-sm text-slate-400">
          Severity breakdown and live dispatch status for all active and pending Bhubaneswar emergencies.
        </p>
      </div>

      {/* Severity Summary Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: 'Critical', count: counts.critical, color: 'text-rose-400 border-rose-500/30 bg-rose-500/10' },
          { label: 'High', count: counts.high, color: 'text-amber-400 border-amber-500/30 bg-amber-500/10' },
          { label: 'Medium', count: counts.medium, color: 'text-sky-400 border-sky-500/30 bg-sky-500/10' },
          { label: 'Low', count: counts.low, color: 'text-slate-300 border-slate-700 bg-slate-900/70' },
        ].map((card) => (
          <div key={card.label} className={`rounded-xl border p-4 ${card.color}`}>
            <div className="text-xs font-semibold uppercase tracking-wider opacity-80">{card.label}</div>
            <div className="mt-1 text-2xl font-bold">{card.count}</div>
          </div>
        ))}
      </div>

      {/* Incident Grid */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {incidents.map((inc) => {
          const node = nodesById.get(inc.node_id)
          const responder = inc.assigned_responder_id
            ? respondersById.get(inc.assigned_responder_id)
            : undefined
          const sevStyle = SEVERITY_BADGE[inc.severity] ?? SEVERITY_BADGE.low

          return (
            <div
              key={inc.id}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/70 p-4 transition hover:border-slate-700"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                    <h3 className="font-semibold text-white">{inc.title}</h3>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase ${sevStyle}`}
                  >
                    {inc.severity}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-cyan-400" />
                    <span>{node ? `${node.name} (${inc.node_id})` : inc.node_id}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Shield className="h-3.5 w-3.5 text-slate-400" />
                    <span className="capitalize">
                      Division: {inc.type} ({inc.required_unit_type.replaceAll('_', ' ')})
                    </span>
                  </div>
                  {inc.eta_minutes !== null && inc.eta_minutes !== undefined && (
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 text-emerald-400" />
                      <span>ETA: {inc.eta_minutes.toFixed(1)} min</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
                <span className="text-slate-400">
                  Responder:{' '}
                  <strong className="text-slate-200">
                    {responder ? responder.callsign : inc.assigned_responder_id ?? 'Unassigned'}
                  </strong>
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-medium capitalize ${
                    inc.status === 'dispatched'
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-amber-500/15 text-amber-300'
                  }`}
                >
                  {inc.status}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
