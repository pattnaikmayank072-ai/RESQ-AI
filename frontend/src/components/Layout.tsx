import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Cpu,
  Play,
  Radio,
  RotateCcw,
  Sparkles,
  Truck,
} from 'lucide-react'

interface LayoutProps {
  children: ReactNode
  apiConnected: boolean
  loading: boolean
  dispatching: boolean
  fleetCount: number
  incidentCount: number
  onReset: () => void
  onRunBaseline: () => void
  onRunResqAi: () => void
}

const NAV_ITEMS = [
  { to: '/', label: 'Command Center', icon: Activity, end: true },
  { to: '/fleet', label: 'Fleet Telemetry', icon: Truck, badgeKey: 'fleet' as const },
  { to: '/incidents', label: 'Incident Triage', icon: AlertTriangle, badgeKey: 'incidents' as const },
  { to: '/analytics', label: '100-Crisis Benchmark', icon: BarChart3 },
  { to: '/sos', label: 'Citizen SOS Portal', icon: Radio },
]

export function Layout({
  children,
  apiConnected,
  loading,
  dispatching,
  fleetCount,
  incidentCount,
  onReset,
  onRunBaseline,
  onRunResqAi,
}: LayoutProps) {
  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">
      {/* Left Sidebar */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-slate-800/80 bg-slate-900/95">
        <div className="flex items-center gap-3 border-b border-slate-800/80 px-5 py-4">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-950/90 ring-1 ring-emerald-500/30 shadow-[0_0_18px_rgba(16,185,129,0.22)]">
            <svg
              viewBox="0 0 36 36"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="h-7 w-7"
              aria-label="RESQ-AI Logo"
            >
              <defs>
                <linearGradient id="resqShieldGrad" x1="4" y1="3" x2="32" y2="33" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#10b981" />
                  <stop offset="55%" stopColor="#06b6d4" />
                  <stop offset="100%" stopColor="#38bdf8" />
                </linearGradient>
                <filter id="resqGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="1.2" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <path
                d="M18 3L5.5 8.2V17.4C5.5 25.1 10.8 31.3 18 33.5C25.2 31.3 30.5 25.1 30.5 17.4V8.2L18 3Z"
                fill="#0f172a"
                stroke="url(#resqShieldGrad)"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M8.5 18.5H12.5L14.8 13.5L17.8 23.5L20.5 16L22.3 18.5H27.5"
                stroke="url(#resqShieldGrad)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                filter="url(#resqGlow)"
              />
            </svg>
          </div>
          <div>
            <div className="bg-gradient-to-r from-emerald-300 via-cyan-300 to-sky-300 bg-clip-text text-sm font-extrabold tracking-wider text-transparent">
              RESQ-AI
            </div>
            <div className="text-[10px] font-semibold tracking-wider text-slate-400">
              CHAKRAVYUH 2.0 • BHUBANESWAR
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const badgeValue =
              item.badgeKey === 'fleet'
                ? fleetCount
                : item.badgeKey === 'incidents'
                  ? incidentCount
                  : null

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `group flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-emerald-500/15 to-cyan-500/15 text-emerald-300 ring-1 ring-emerald-500/40 shadow-[0_0_18px_rgba(16,185,129,0.2)]'
                      : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {badgeValue !== null && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${
                      item.badgeKey === 'incidents'
                        ? 'bg-rose-500/15 text-rose-300 ring-rose-500/30'
                        : 'bg-sky-500/15 text-sky-300 ring-sky-500/30'
                    }`}
                  >
                    {badgeValue}
                  </span>
                )}
              </NavLink>
            )
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-4">
          <div className="rounded-lg bg-slate-950/70 p-3 ring-1 ring-slate-800">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
              <Cpu className="h-3.5 w-3.5 text-cyan-400" />
              <span>Multi-Agent Coordinator</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
              Real-time auction dispatch &amp; congestion-aware routing active.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Persistent Top Header Bar */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-slate-950/90 px-6 py-3 backdrop-blur">
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
                apiConnected
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  apiConnected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'
                }`}
              />
              {apiConnected ? 'API Connected' : 'API Offline'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onReset}
              disabled={loading || dispatching}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Scenario
            </button>

            <button
              type="button"
              onClick={onRunBaseline}
              disabled={loading || dispatching}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              Run Baseline
            </button>

            <button
              type="button"
              onClick={onRunResqAi}
              disabled={loading || dispatching}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 shadow-[0_0_15px_rgba(34,211,238,0.3)] transition hover:bg-cyan-400 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Run RESQ-AI Dispatch
            </button>
          </div>
        </header>

        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  )
}
