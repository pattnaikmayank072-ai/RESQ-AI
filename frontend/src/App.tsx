import { useCallback, useEffect, useMemo, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router'
import { Layout, type AppLanguage } from './components/Layout'
import { AnalyticsPage } from './pages/AnalyticsPage'
import { AuthPage } from './pages/AuthPage'
import { DashboardPage, type RunMetrics } from './pages/DashboardPage'
import { FleetPage } from './pages/FleetPage'
import { LandingPage } from './pages/LandingPage'
import { MapPage } from './pages/MapPage'
import { SimulationAuditPage } from './pages/SimulationAuditPage'
import { SosPage } from './pages/SosPage'
import { TraumaGridPage } from './pages/TraumaGridPage'
import type {
  AuthSession,
  CoordinatorBidLogEntry,
  DecisionExplanation,
  DispatchAssignment,
  DispatchResponse,
  Responder,
  ResqAiDispatchResponse,
  RoadNode,
  WorldState,
} from './types/dispatch'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function loadStoredSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem('resq_auth_session')
    if (!raw) return null
    const parsed = JSON.parse(raw) as AuthSession
    return parsed?.token && parsed?.user ? parsed : null
  } catch {
    return null
  }
}

function computeRunMetrics(
  assignments: DispatchAssignment[],
  totalTravelCost: number,
  conflictsResolved: number
): RunMetrics {
  const count = assignments.length
  const computedTotal =
    totalTravelCost > 0
      ? totalTravelCost
      : Number(assignments.reduce((sum, item) => sum + item.travel_time_min, 0).toFixed(2))
  const avgEta = count > 0 ? Number((computedTotal / count).toFixed(1)) : 0
  return {
    assignedCount: count,
    totalTravelCost: computedTotal,
    avgEta,
    conflictsResolved,
  }
}

function ProtectedCommandShell({
  session,
  children,
}: {
  session: AuthSession | null
  children: React.ReactNode
}) {
  const location = useLocation()
  if (!session) {
    const nextPath = encodeURIComponent(location.pathname)
    return <Navigate to={`/auth?next=${nextPath}`} replace />
  }
  return <>{children}</>
}

export function App() {
  const [session, setSession] = useState<AuthSession | null>(() => loadStoredSession())
  const [language, setLanguage] = useState<AppLanguage>('en')

  const [worldState, setWorldState] = useState<WorldState | null>(null)
  const [assignments, setAssignments] = useState<DispatchAssignment[]>([])
  const [activeMode, setActiveMode] = useState<'baseline' | 'resq-ai' | null>(null)
  const [baselineMetrics, setBaselineMetrics] = useState<RunMetrics | null>(null)
  const [resqAiMetrics, setResqAiMetrics] = useState<RunMetrics | null>(null)
  const [decisionExplanations, setDecisionExplanations] = useState<DecisionExplanation[]>([])
  const [bidLog, setBidLog] = useState<CoordinatorBidLogEntry[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [dispatching, setDispatching] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string>('')
  const [dbSavedCount, setDbSavedCount] = useState<number>(0)

  const fetchWorldState = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [res, dbRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/world-state`),
        fetch(`${API_BASE_URL}/api/db/status`).catch(() => null),
      ])
      if (!res.ok) {
        throw new Error(`Backend responded with status ${res.status}`)
      }
      const data: WorldState = await res.json()
      setWorldState(data)
      if (dbRes && dbRes.ok) {
        const dbData = (await dbRes.json()) as {
          saved_incidents?: number
          saved_dispatches?: number
        }
        setDbSavedCount((dbData.saved_incidents ?? 0) + (dbData.saved_dispatches ?? 0))
      }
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
      const res = await fetch(`${API_BASE_URL}/api/dispatch/baseline`, { method: 'POST' })
      if (!res.ok) {
        throw new Error(`Baseline dispatch failed with status ${res.status}`)
      }
      const data: DispatchResponse = await res.json()
      setWorldState(data.world_state)
      setAssignments(data.assignments)
      setActiveMode('baseline')
      if (data.assignments.length > 0) {
        setBaselineMetrics(computeRunMetrics(data.assignments, data.total_travel_cost, 0))
        setStatusMessage(
          `Baseline dispatch assigned ${data.assignments.length} unit(s) with total travel cost ${data.total_travel_cost} min.`
        )
      } else {
        setStatusMessage('No pending incidents required dispatch. Reset scenario to re-run.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Baseline dispatch request failed')
    } finally {
      setDispatching(false)
    }
  }

  const handleRunResqAiDispatch = async () => {
    setDispatching(true)
    setError(null)
    try {
      const res = await fetch(`${API_BASE_URL}/api/dispatch/resq-ai`, { method: 'POST' })
      if (!res.ok) {
        throw new Error(`ResQ Grid dispatch failed with status ${res.status}`)
      }
      const data: ResqAiDispatchResponse = await res.json()
      setWorldState(data.world_state)
      setAssignments(data.assignments)
      setActiveMode('resq-ai')
      setDecisionExplanations(data.decision_explanations)
      setBidLog(data.bid_log)
      if (data.assignments.length > 0) {
        setResqAiMetrics(
          computeRunMetrics(data.assignments, data.total_travel_cost, data.conflicts_resolved)
        )
        setStatusMessage(
          `ResQ Grid Multi-Agent Dispatch assigned ${data.assignments.length} unit(s) (${data.total_travel_cost} min total cost, ${data.conflicts_resolved} conflict(s) resolved).`
        )
      } else {
        setStatusMessage('No pending incidents required dispatch. Reset scenario to re-run.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ResQ Grid dispatch request failed')
    } finally {
      setDispatching(false)
    }
  }

  const handleResetScenario = async () => {
    setDispatching(true)
    setError(null)
    try {
      const res = await fetch(`${API_BASE_URL}/api/simulation/reset`, { method: 'POST' })
      if (!res.ok) {
        throw new Error(`Reset failed with status ${res.status}`)
      }
      const data: WorldState = await res.json()
      setWorldState(data)
      setAssignments([])
      setActiveMode(null)
      setStatusMessage(
        'Scenario reset to initial pending incidents and available responders. Comparison metrics preserved.'
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset request failed')
    } finally {
      setDispatching(false)
    }
  }

  const handleChaosSuccess = useCallback((data: ResqAiDispatchResponse, message: string) => {
    setError(null)
    setWorldState(data.world_state)
    setAssignments(data.assignments)
    setActiveMode('resq-ai')
    setDecisionExplanations(data.decision_explanations)
    setBidLog(data.bid_log)
    if (data.assignments.length > 0) {
      setResqAiMetrics(
        computeRunMetrics(data.assignments, data.total_travel_cost, data.conflicts_resolved)
      )
    }
    setStatusMessage(message)
  }, [])

  const handleChaosError = useCallback((message: string) => {
    setError(message)
  }, [])

  const handleLogout = useCallback(() => {
    localStorage.removeItem('resq_auth_session')
    setSession(null)
  }, [])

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

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route
          path="/auth"
          element={<AuthPage apiBaseUrl={API_BASE_URL} onAuthSuccess={setSession} />}
        />

        {/* Protected Command Layout wrapping 5 Operational Routes */}
        <Route
          element={
            <ProtectedCommandShell session={session}>
              <div className="fixed top-3 right-4 z-50 pointer-events-none">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/95 px-2.5 py-1 text-xs font-medium text-slate-700 shadow-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                  SQLite DB • {dbSavedCount} Saved
                </span>
              </div>
              <Layout
                apiConnected={worldState !== null && !error}
                loading={loading}
                dispatching={dispatching}
                fleetCount={worldState?.responders.length ?? 0}
                incidentCount={worldState?.incidents.length ?? 0}
                session={session!}
                language={language}
                onChangeLanguage={setLanguage}
                onLogout={handleLogout}
                onReset={() => void handleResetScenario()}
                onRunBaseline={() => void handleRunBaselineDispatch()}
                onRunResqAi={() => void handleRunResqAiDispatch()}
              />
            </ProtectedCommandShell>
          }
        >
          <Route
            path="/dashboard"
            element={
              <DashboardPage
                apiBaseUrl={API_BASE_URL}
                worldState={worldState}
                assignments={assignments}
                activeMode={activeMode}
                baselineMetrics={baselineMetrics}
                resqAiMetrics={resqAiMetrics}
                decisionExplanations={decisionExplanations}
                bidLog={bidLog}
                loading={loading}
                dispatching={dispatching}
                error={error}
                statusMessage={statusMessage}
                nodesById={nodesById}
                respondersById={respondersById}
                onChaosSuccess={handleChaosSuccess}
                onChaosError={handleChaosError}
              />
            }
          />
          <Route
            path="/map"
            element={
              <MapPage
                apiBaseUrl={API_BASE_URL}
                worldState={worldState}
                assignments={assignments}
                decisionExplanations={decisionExplanations}
                bidLog={bidLog}
                loading={loading}
                dispatching={dispatching}
                nodesById={nodesById}
                respondersById={respondersById}
                onChaosSuccess={handleChaosSuccess}
                onChaosError={handleChaosError}
              />
            }
          />
          <Route
            path="/fleet"
            element={
              <FleetPage
                apiBaseUrl={API_BASE_URL}
                responders={worldState?.responders ?? []}
                nodesById={nodesById}
                onChaosSuccess={handleChaosSuccess}
                onChaosError={handleChaosError}
              />
            }
          />
          <Route path="/analytics" element={<AnalyticsPage apiBaseUrl={API_BASE_URL} />} />
          <Route
            path="/sos"
            element={
              <SosPage
                apiBaseUrl={API_BASE_URL}
                language={language}
                onDispatchSuccess={handleChaosSuccess}
              />
            }
          />
          <Route
            path="/hospitals"
            element={
              <TraumaGridPage
                apiBaseUrl={API_BASE_URL}
                worldState={worldState}
                assignments={assignments}
              />
            }
          />
          <Route
            path="/simulation"
            element={
              <SimulationAuditPage
                apiBaseUrl={API_BASE_URL}
                worldState={worldState}
                assignments={assignments}
                onWorldUpdate={handleChaosSuccess}
                onRunResqAi={handleRunResqAiDispatch}
              />
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <footer className="border-t border-slate-800/80 bg-slate-950/95 px-4 py-2 text-center text-[11px] text-slate-400">
        ResQ Grid • Bhubaneswar Multi-Agent Emergency Command Suite | PS ID: GITACVPS003 • OSDMA &amp; NDMA Grounded • 23 Official Indian Languages
      </footer>
    </BrowserRouter>
  )
}

export default App
