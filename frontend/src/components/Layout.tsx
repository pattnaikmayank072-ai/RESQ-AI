import { NavLink, Outlet, useLocation } from 'react-router'
import {
  Activity,
  BarChart3,
  Cpu,
  Globe,
  LogOut,
  Map as MapIcon,
  Play,
  Radio,
  RotateCcw,
  Sparkles,
  Truck,
} from 'lucide-react'
import { ResqLogo } from './ResqLogo'
import type { AuthSession } from '../types/dispatch'

export type AppLanguage = 'en' | 'or' | 'hi'

interface LayoutProps {
  apiConnected: boolean
  loading: boolean
  dispatching: boolean
  fleetCount: number
  incidentCount: number
  session: AuthSession
  language: AppLanguage
  onChangeLanguage: (lang: AppLanguage) => void
  onLogout: () => void
  onReset: () => void
  onRunBaseline: () => void
  onRunResqAi: () => void
}

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Command Overview', icon: Activity, badgeKey: 'incidents' as const },
  { to: '/map', label: 'Tactical Map', icon: MapIcon },
  { to: '/fleet', label: 'Fleet Telemetry', icon: Truck, badgeKey: 'fleet' as const },
  { to: '/analytics', label: '100-Crisis Benchmark', icon: BarChart3 },
  { to: '/sos', label: 'Citizen SOS & Copilot', icon: Radio },
]

export function Layout({
  apiConnected,
  loading,
  dispatching,
  fleetCount,
  incidentCount,
  session,
  language,
  onChangeLanguage,
  onLogout,
  onReset,
  onRunBaseline,
  onRunResqAi,
}: LayoutProps) {
  const location = useLocation()
  const isMapRoute = location.pathname === '/map'

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">
      {/* Left Sidebar */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-slate-800/80 bg-slate-900/80 backdrop-blur-md">
        <div className="border-b border-slate-800/80 px-5 py-4">
          <ResqLogo size="md" />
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

        <div className="space-y-3 border-t border-slate-800/80 p-4">
          <div className="rounded-lg bg-slate-950/70 p-3 ring-1 ring-slate-800">
            <div className="flex items-center justify-between text-xs font-medium text-slate-300">
              <span className="truncate font-semibold text-white">{session.user.name}</span>
              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                {session.user.role}
              </span>
            </div>
            <div className="mt-1 truncate text-[11px] text-slate-400">{session.user.email}</div>
          </div>

          <div className="rounded-lg bg-slate-950/70 p-3 ring-1 ring-slate-800">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
              <Cpu className="h-3.5 w-3.5 text-cyan-400" />
              <span>Multi-Agent Coordinator</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
              Contract Net auctioning, NetworkX rerouting &amp; ML escalation scoring active.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Persistent Top Header Bar */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-slate-950/90 px-6 py-3 backdrop-blur-md">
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
            {/* Language Switcher */}
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-200">
              <Globe className="h-3.5 w-3.5 text-cyan-400" />
              <select
                aria-label="Select Language"
                value={language}
                onChange={(e) => onChangeLanguage(e.target.value as AppLanguage)}
                className="bg-transparent text-xs font-medium text-slate-100 focus:outline-none"
              >
                <option value="en" className="bg-slate-900">
                  English
                </option>
                <option value="or" className="bg-slate-900">
                  ଓଡ଼ିଆ Odia
                </option>
                <option value="hi" className="bg-slate-900">
                  हिन्दी Hindi
                </option>
              </select>
            </div>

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
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 shadow-[0_0_15px_rgba(34,211,238,0.3)] transition hover:brightness-110 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Run RESQ-AI Dispatch
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-rose-500/50 hover:text-rose-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </header>

        <main className={isMapRoute ? 'flex-1 p-3' : 'flex-1 p-6'}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
