import { NavLink, Outlet, useLocation } from 'react-router'
import {
  Activity,
  BarChart3,
  Building2,
  Cpu,
  Flame,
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
import { SUPPORTED_LANGUAGES, TRANSLATIONS, type AppLanguage } from '../i18n/languages'

export type { AppLanguage }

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
  const t = TRANSLATIONS[language] ?? TRANSLATIONS.en
  const navItems = [
    ...NAV_ITEMS,
    { to: '/hospitals', label: t.navHospitals, icon: Building2 },
    { to: '/simulation', label: t.navSimulation, icon: Flame },
  ]
  const location = useLocation()
  const isMapRoute = location.pathname === '/map'

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Left Sidebar */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <ResqLogo size="md" />
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-4">
          {navItems.map((item) => {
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
                      ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-200 shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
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
                        ? 'bg-rose-50 text-rose-700 ring-rose-200'
                        : 'bg-blue-50 text-blue-700 ring-blue-200'
                    }`}
                  >
                    {badgeValue}
                  </span>
                )}
              </NavLink>
            )
          })}
        </nav>

        <div className="space-y-3 border-t border-slate-200 p-4">
          <div className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
            <div className="flex items-center justify-between text-xs font-medium text-slate-600">
              <span className="truncate font-semibold text-slate-900">{session.user.name}</span>
              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                {session.user.role}
              </span>
            </div>
            <div className="mt-1 truncate text-[11px] text-slate-500">{session.user.email}</div>
          </div>

          <div className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <Cpu className="h-3.5 w-3.5 text-blue-600" />
              <span>Multi-Agent Coordinator</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
              Contract Net auctioning, NetworkX rerouting &amp; ML escalation scoring active.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Persistent Top Header Bar */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-6 py-3 backdrop-blur-md shadow-xs">
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
                apiConnected
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  apiConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                }`}
              />
              {apiConnected ? 'API Connected' : 'API Offline'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Language Switcher */}
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 shadow-xs">
              <Globe className="h-3.5 w-3.5 text-blue-600" />
              <select
                aria-label="Select Language"
                value={language}
                onChange={(e) => onChangeLanguage(e.target.value as AppLanguage)}
                className="bg-transparent text-xs font-medium text-slate-800 focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code} className="bg-white text-slate-900">
                    {lang.nativeName} {lang.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onReset}
              disabled={loading || dispatching}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Scenario
            </button>

            <button
              type="button"
              onClick={onRunBaseline}
              disabled={loading || dispatching}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              Run Baseline
            </button>

            <button
              type="button"
              onClick={onRunResqAi}
              disabled={loading || dispatching}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:brightness-110 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Run ResQ Grid Dispatch
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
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
