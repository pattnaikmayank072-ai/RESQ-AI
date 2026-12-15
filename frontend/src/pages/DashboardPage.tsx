import { useState } from 'react'
import { Link } from 'react-router'
import {
  Activity,
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  Cpu,
  Flame,
  GitCompareArrows,
  Map as MapIcon,
  MapPin,
  Truck,
} from 'lucide-react'
import { ChaosControls } from '../components/ChaosControls'
import type {
  CoordinatorBidLogEntry,
  DecisionExplanation,
  DispatchAssignment,
  Responder,
  ResqAiDispatchResponse,
  RoadNode,
  WorldState,
} from '../types/dispatch'

export interface RunMetrics {
  assignedCount: number
  totalTravelCost: number
  avgEta: number
  conflictsResolved: number
}

interface DashboardPageProps {
  apiBaseUrl: string
  worldState: WorldState | null
  assignments: DispatchAssignment[]
  activeMode: 'baseline' | 'resq-ai' | null
  baselineMetrics: RunMetrics | null
  resqAiMetrics: RunMetrics | null
  decisionExplanations: DecisionExplanation[]
  bidLog: CoordinatorBidLogEntry[]
  loading: boolean
  dispatching: boolean
  error: string | null
  statusMessage: string
  nodesById: Map<string, RoadNode>
  respondersById: Map<string, Responder>
  onChaosSuccess: (data: ResqAiDispatchResponse, message: string) => void
  onChaosError: (message: string) => void
}

const SEVERITY_STYLES: Record<string, string> = {
  critical: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  high: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  medium: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  low: 'bg-slate-500/20 text-slate-300 border-slate-500/40',
}

function getRiskBadgeStyle(risk: number): string {
  if (risk >= 80) return 'border-rose-500/50 bg-rose-500/15 text-rose-300'
  if (risk >= 55) return 'border-amber-500/50 bg-amber-500/15 text-amber-300'
  return 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
}

function formatUnitType(unitType: string): string {
  return unitType.replaceAll('_', ' ').replace(/\b\w/g, (ch) => ch.toUpperCase())
}

export function DashboardPage({
  apiBaseUrl,
  worldState,
  assignments,
  activeMode,
  baselineMetrics,
  resqAiMetrics,
  decisionExplanations,
  bidLog,
  loading,
  dispatching,
  error,
  statusMessage,
  nodesById,
  respondersById,
  onChaosSuccess,
  onChaosError,
}: DashboardPageProps) {
  const [logTab, setLogTab] = useState<'decisions' | 'bids'>('decisions')

  const totalCost = resqAiMetrics?.totalTravelCost ?? baselineMetrics?.totalTravelCost ?? 0
  const avgEta = resqAiMetrics?.avgEta ?? baselineMetrics?.avgEta ?? 0
  const closedRoadsCount = (worldState?.edges ?? []).filter((e) => e.is_closed).length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Executive Command Overview</h1>
          <p className="text-sm text-slate-400">
            Live Bhubaneswar crisis telemetry, RandomForest escalation scoring, and multi-agent auction log.
          </p>
        </div>
        <Link
          to="/map"
          className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-2 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20"
        >
          <MapIcon className="h-4 w-4" />
          Open Full-Screen Tactical Map
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {statusMessage && (
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2.5 text-xs font-medium text-cyan-200">
          {statusMessage}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 backdrop-blur-md">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
            <span>Active Incidents</span>
            <AlertTriangle className="h-4 w-4 text-rose-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white">
              {worldState?.summary.total_incidents ?? 0}
            </span>
            <span className="text-xs text-amber-300">
              {worldState?.summary.pending_incidents ?? 0} pending
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 backdrop-blur-md">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
            <span>Fleet Readiness</span>
            <Truck className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-emerald-400">
              {worldState?.summary.available_responders ?? 0}
            </span>
            <span className="text-xs text-slate-400">
              / {worldState?.summary.total_responders ?? 0} units available
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 backdrop-blur-md">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
            <span>Dispatch Cost / Avg ETA</span>
            <Activity className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-cyan-300">{totalCost}m</span>
            <span className="text-xs text-slate-400">avg {avgEta} min</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 backdrop-blur-md">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
            <span>Closed Corridors</span>
            <Flame className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white">{closedRoadsCount}</span>
            <span className="text-xs text-slate-400">
              {resqAiMetrics ? `${resqAiMetrics.conflictsResolved} conflicts resolved` : 'NetworkX live'}
            </span>
          </div>
        </div>
      </div>

      {/* Baseline vs RESQ-AI Comparison Banner */}
      {(baselineMetrics || resqAiMetrics) && (
        <div className="grid gap-4 rounded-xl border border-slate-800 bg-slate-900/80 p-4 backdrop-blur-md md:grid-cols-2">
          <div className="flex items-center justify-between rounded-lg border border-amber-500/20 bg-amber-500/5 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <GitCompareArrows className="h-4 w-4 text-amber-400" />
              <div>
                <div className="text-xs font-semibold uppercase text-amber-300">Greedy Baseline</div>
                <div className="text-xs text-slate-400">
                  {baselineMetrics
                    ? `${baselineMetrics.assignedCount} assigned • avg ${baselineMetrics.avgEta} min`
                    : 'Not run yet'}
                </div>
              </div>
            </div>
            <div className="text-lg font-bold text-amber-300">
              {baselineMetrics ? `${baselineMetrics.totalTravelCost} min` : '—'}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <div>
                <div className="text-xs font-semibold uppercase text-emerald-300">
                  RESQ-AI Auction ({activeMode === 'resq-ai' ? 'Active' : 'Saved'})
                </div>
                <div className="text-xs text-slate-400">
                  {resqAiMetrics
                    ? `${resqAiMetrics.assignedCount} assigned • ${resqAiMetrics.conflictsResolved} conflicts resolved`
                    : 'Not run yet'}
                </div>
              </div>
            </div>
            <div className="text-lg font-bold text-emerald-300">
              {resqAiMetrics ? `${resqAiMetrics.totalTravelCost} min` : '—'}
            </div>
          </div>
        </div>
      )}

      {/* Middle Row: Incident Triage with ML Escalation Risk + Chaos Controls */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <BrainCircuit className="h-4 w-4 text-emerald-400" />
              Active Incident Triage &amp; ML Escalation Risk
            </h2>
            <span className="text-xs text-slate-400">
              RandomForestClassifier (15–99%)
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {(worldState?.incidents ?? []).map((inc) => {
              const node = nodesById.get(inc.node_id)
              const responder = inc.assigned_responder_id
                ? respondersById.get(inc.assigned_responder_id)
                : null
              const sevStyle = SEVERITY_STYLES[inc.severity] ?? SEVERITY_STYLES.low
              const risk = inc.escalation_risk ?? 50

              return (
                <div
                  key={inc.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/80 p-4 backdrop-blur-md"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[11px] text-slate-400">{inc.id}</span>
                        <h3 className="text-sm font-semibold text-white">{inc.title}</h3>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${sevStyle}`}
                      >
                        {inc.severity}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-cyan-400" />
                        {node ? `${node.name} (${inc.node_id})` : inc.node_id}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-400 capitalize">
                        Needs: {formatUnitType(inc.required_unit_type)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${getRiskBadgeStyle(risk)}`}
                      >
                        Escalation {risk}%
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-800 pt-2.5 text-xs">
                    <span className="text-slate-400">
                      Unit:{' '}
                      <strong className="text-slate-200">
                        {responder ? responder.callsign : 'Unassigned'}
                      </strong>
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                        inc.status === 'dispatched'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {inc.status}
                      {inc.eta_minutes ? ` • ${inc.eta_minutes}m` : ''}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <div className="lg:col-span-5">
          <ChaosControls
            apiBaseUrl={apiBaseUrl}
            worldState={worldState}
            disabled={loading || dispatching}
            onChaosSuccess={onChaosSuccess}
            onChaosError={onChaosError}
          />
        </div>
      </div>

      {/* Bottom Row: Agent Decision Log */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 backdrop-blur-md">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-cyan-400" />
            <h2 className="text-base font-semibold text-white">
              Multi-Agent Decision &amp; Contract Net Bid Log
            </h2>
          </div>

          <div className="flex rounded-lg bg-slate-950 p-1 ring-1 ring-slate-800">
            <button
              type="button"
              onClick={() => setLogTab('decisions')}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                logTab === 'decisions'
                  ? 'bg-slate-800 text-emerald-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Decisions ({decisionExplanations.length})
            </button>
            <button
              type="button"
              onClick={() => setLogTab('bids')}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                logTab === 'bids'
                  ? 'bg-slate-800 text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All Bids ({bidLog.length})
            </button>
          </div>
        </div>

        {logTab === 'decisions' ? (
          decisionExplanations.length > 0 ? (
            <div className="grid gap-3 md:grid-cols-2">
              {decisionExplanations.map((dec) => (
                <div
                  key={`${dec.incident_id}-${dec.winning_unit_id}`}
                  className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-emerald-300">
                      {dec.winning_agent} → {dec.winning_unit_callsign}
                    </span>
                    <span className="font-mono text-cyan-300">
                      ETA {dec.travel_time_min}m • Score {dec.bid_score.toFixed(2)}
                    </span>
                  </div>
                  <div className="mt-1 font-medium text-white">
                    {dec.incident_id}: {dec.incident_title}
                  </div>
                  <p className="mt-1.5 leading-relaxed text-slate-400">{dec.summary}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              Click &ldquo;Run RESQ-AI Dispatch&rdquo; in the top bar to view Contract Net auction decisions.
              {assignments.length > 0 ? ` (${assignments.length} baseline assignment(s) active)` : ''}
            </p>
          )
        ) : bidLog.length > 0 ? (
          <div className="max-h-72 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-[11px] uppercase text-slate-400">
                <tr>
                  <th className="py-2 pr-3">Agent / Unit</th>
                  <th className="py-2 pr-3">Incident</th>
                  <th className="py-2 pr-3">Route</th>
                  <th className="py-2 pr-3">ETA</th>
                  <th className="py-2 pr-3">Bid Cost</th>
                  <th className="py-2">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {bidLog.map((bid, idx) => (
                  <tr key={`${bid.unit_id}-${bid.incident_id}-${idx}`}>
                    <td className="py-2 pr-3 font-medium text-slate-200">
                      {bid.unit_callsign} ({bid.agent_name})
                    </td>
                    <td className="py-2 pr-3 text-slate-300">{bid.incident_id}</td>
                    <td className="py-2 pr-3 font-mono text-slate-400">{bid.route.join(' → ')}</td>
                    <td className="py-2 pr-3 text-cyan-300">{bid.travel_time_min}m</td>
                    <td className="py-2 pr-3 text-slate-300">{bid.bid_cost.toFixed(2)}</td>
                    <td className="py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          bid.won
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {bid.won ? 'WON' : 'HELD'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-slate-400">No Contract Net bids recorded yet.</p>
        )}
      </section>
    </div>
  )
}
