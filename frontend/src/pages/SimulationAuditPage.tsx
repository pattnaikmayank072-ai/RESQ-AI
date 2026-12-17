import { useEffect, useRef, useState } from 'react'
import { Download, FileText, Flame, Play, Sparkles, Square } from 'lucide-react'
import type { DispatchAssignment, WorldState } from '../types/dispatch'

interface SimulationAuditPageProps {
  apiBaseUrl: string
  worldState: WorldState | null
  assignments: DispatchAssignment[]
  onWorldUpdate: (ws: WorldState, message: string) => void
  onRunResqAi: () => Promise<void>
}

interface AfterActionReport {
  summary?: string
  metrics?: Record<string, unknown>
  recommendations?: string[]
  [key: string]: unknown
}

export function SimulationAuditPage({
  apiBaseUrl,
  worldState,
  assignments,
  onWorldUpdate,
  onRunResqAi,
}: SimulationAuditPageProps) {
  const [demoRunning, setDemoRunning] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [demoLog, setDemoLog] = useState<string[]>([])
  const [aarLoading, setAarLoading] = useState(false)
  const [aarError, setAarError] = useState<string | null>(null)
  const [aarReport, setAarReport] = useState<AfterActionReport | null>(null)

  const timerRef = useRef<number | null>(null)
  const countdownRef = useRef<number | null>(null)

  const stopDemo = () => {
    if (timerRef.current) window.clearInterval(timerRef.current)
    if (countdownRef.current) window.clearInterval(countdownRef.current)
    timerRef.current = null
    countdownRef.current = null
    setDemoRunning(false)
    setSecondsLeft(0)
  }

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current)
      if (countdownRef.current) window.clearInterval(countdownRef.current)
    }
  }, [])

  const triggerSurgeTick = async (tick: number) => {
    try {
      const isEmergency = tick % 2 === 1
      if (isEmergency) {
        const res = await fetch(`${apiBaseUrl}/api/chaos/spawn-emergency`, { method: 'POST' })
        if (res.ok) {
          const data = (await res.json()) as { world_state?: WorldState; message?: string }
          if (data.world_state) {
            onWorldUpdate(data.world_state, data.message ?? 'Cyclone surge emergency spawned')
          }
          setDemoLog((prev) => [`[T+${(tick - 1) * 6}s] Spawned Bhubaneswar emergency`, ...prev])
        }
      } else {
        const res = await fetch(`${apiBaseUrl}/api/chaos/block-road`, { method: 'POST' })
        if (res.ok) {
          const data = (await res.json()) as { world_state?: WorldState; message?: string }
          if (data.world_state) {
            onWorldUpdate(data.world_state, data.message ?? 'Arterial road closed')
          }
          setDemoLog((prev) => [`[T+${(tick - 1) * 6}s] Closed arterial road`, ...prev])
        }
      }
      await onRunResqAi()
      setDemoLog((prev) => [`[T+${(tick - 1) * 6}s] Triggered ResQ Grid dispatch`, ...prev])
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Surge tick failed'
      setDemoLog((prev) => [`[Error] ${msg}`, ...prev])
    }
  }

  const handleLaunchDemo = () => {
    if (demoRunning) {
      stopDemo()
      return
    }
    setDemoRunning(true)
    setSecondsLeft(30)
    setDemoLog(['[T+0s] Cyclone Surge Demo started (30s, 6s interval)'])

    let tick = 1
    void triggerSurgeTick(tick)

    timerRef.current = window.setInterval(() => {
      tick += 1
      if (tick > 5) {
        stopDemo()
        setDemoLog((prev) => ['[T+30s] Cyclone Surge Demo completed', ...prev])
        return
      }
      void triggerSurgeTick(tick)
    }, 6000)

    countdownRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) return 0
        return prev - 1
      })
    }, 1000)
  }

  const handleGenerateAar = async () => {
    setAarLoading(true)
    setAarError(null)
    try {
      const res = await fetch(`${apiBaseUrl}/api/ai/after-action-report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          incident_count: worldState?.incidents.length ?? 0,
          assignment_count: assignments.length,
        }),
      })
      if (!res.ok) {
        throw new Error(`AAR endpoint returned ${res.status}`)
      }
      const data = (await res.json()) as AfterActionReport
      setAarReport(data)
    } catch (err) {
      setAarError(err instanceof Error ? err.message : 'Failed to generate After-Action Report')
    } finally {
      setAarLoading(false)
    }
  }

  const handleExportJson = () => {
    if (!aarReport) return
    const blob = new Blob([JSON.stringify(aarReport, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `resq-aar-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleExportCsv = () => {
    if (!aarReport) return
    const rows = [
      ['Field', 'Value'],
      ['Summary', String(aarReport.summary ?? '')],
      ['Incidents', String(worldState?.incidents.length ?? 0)],
      ['Assignments', String(assignments.length)],
      [
        'Recommendations',
        Array.isArray(aarReport.recommendations) ? aarReport.recommendations.join(' | ') : '',
      ],
    ]
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `resq-aar-${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white/75 p-5 backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-600">
            <Flame className="h-4 w-4" />
            <span>Cyclone Surge Simulation & Audit</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Stress-Test & After-Action Report</h1>
          <p className="mt-1 text-sm text-slate-600">
            Run a 30-second Bhubaneswar Cyclone Surge demo and generate an AI After-Action Report (AAR).
          </p>
        </div>

        <button
          type="button"
          onClick={handleLaunchDemo}
          className={`flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition ${
            demoRunning
              ? 'bg-rose-500/20 text-rose-700 ring-1 ring-rose-500/40 hover:bg-rose-500/30'
              : 'bg-gradient-to-r from-amber-500 to-rose-500 text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-110'
          }`}
        >
          {demoRunning ? (
            <>
              <Square className="h-4 w-4" />
              <span>Stop Surge Demo ({secondsLeft}s)</span>
            </>
          ) : (
            <>
              <Play className="h-4 w-4" />
              <span>Launch 30s Cyclone Surge Demo</span>
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Surge Event Log */}
        <div className="rounded-2xl border border-slate-200 bg-white/75 p-5 backdrop-blur-md">
          <h2 className="text-lg font-bold text-slate-900">Live Surge Telemetry Log</h2>
          <p className="mt-1 text-xs text-slate-600">
            Spawns a Bhubaneswar emergency or closes an arterial road every 6 seconds for 30 seconds.
          </p>
          <div className="mt-4 max-h-72 space-y-2 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-700">
            {demoLog.length === 0 ? (
              <div className="text-slate-500">Click "Launch 30s Cyclone Surge Demo" to begin.</div>
            ) : (
              demoLog.map((entry, i) => (
                <div key={i} className="border-b border-slate-200/50 pb-1.5 last:border-none">
                  {entry}
                </div>
              ))
            )}
          </div>
        </div>

        {/* AI After-Action Report (AAR) */}
        <div className="rounded-2xl border border-slate-200 bg-white/75 p-5 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-600" />
              <h2 className="text-lg font-bold text-slate-900">AI After-Action Report (AAR)</h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleGenerateAar()}
                disabled={aarLoading}
                className="flex items-center gap-1.5 rounded-lg bg-cyan-500/20 px-3 py-1.5 text-xs font-semibold text-blue-700 ring-1 ring-cyan-500/40 hover:bg-cyan-500/30 disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{aarLoading ? 'Generating...' : 'Generate AAR'}</span>
              </button>
              {aarReport && (
                <>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-700"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-700"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>CSV</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {aarError && (
            <div className="mt-3 rounded-lg bg-rose-500/15 p-3 text-xs text-rose-700 ring-1 ring-rose-500/30">
              {aarError}
            </div>
          )}

          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
            {!aarReport ? (
              <p className="text-xs text-slate-500">
                Generate an AI After-Action Report to audit dispatch efficiency, bottlenecks, and recommendations.
              </p>
            ) : (
              <div className="space-y-3">
                {aarReport.summary && (
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Summary</div>
                    <p className="mt-1 text-slate-800">{aarReport.summary}</p>
                  </div>
                )}
                {Array.isArray(aarReport.recommendations) && aarReport.recommendations.length > 0 && (
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                      Recommendations
                    </div>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-slate-700">
                      {aarReport.recommendations.map((rec, idx) => (
                        <li key={idx}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <pre className="max-h-40 overflow-auto rounded-lg bg-white p-2.5 text-[11px] text-slate-600">
                  {JSON.stringify(aarReport, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
