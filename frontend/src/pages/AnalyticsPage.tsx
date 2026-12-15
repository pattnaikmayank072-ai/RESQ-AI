import { useState } from 'react'
import { BarChart3, Download, Play, ShieldCheck, Timer, Trophy } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { BenchmarkResponse } from '../types/dispatch'

interface AnalyticsPageProps {
  apiBaseUrl: string
}

export function AnalyticsPage({ apiBaseUrl }: AnalyticsPageProps) {
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<BenchmarkResponse | null>(null)

  const handleRunStressTest = async () => {
    setRunning(true)
    setError(null)
    try {
      const res = await fetch(`${apiBaseUrl}/api/benchmark/run-100`, { method: 'POST' })
      if (!res.ok) {
        throw new Error(`Benchmark failed with status ${res.status}`)
      }
      const data: BenchmarkResponse = await res.json()
      setResult(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run 100-scenario stress test')
    } finally {
      setRunning(false)
    }
  }

  const handleExportCsv = () => {
    if (!result) return
    const headers = ['Batch', 'Baseline Avg (min)', 'RESQ-AI Avg (min)', 'Conflicts Avoided']
    const rows = result.series.map((row) => [
      row.batch,
      row.baseline_min.toString(),
      row.resq_min.toString(),
      row.conflicts_avoided.toString(),
    ])
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'resq-ai-100-crisis-audit.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Analytics &amp; 100-Crisis Benchmark</h1>
          <p className="text-sm text-slate-400">
            Monte Carlo stress test comparing Greedy Baseline vs. RESQ-AI across 100 randomized Bhubaneswar scenarios.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {result && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm font-semibold text-slate-200 transition hover:bg-slate-800"
            >
              <Download className="h-4 w-4 text-emerald-400" />
              Export Audit CSV
            </button>
          )}

          <button
            type="button"
            onClick={handleRunStressTest}
            disabled={running}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-sm font-bold text-slate-950 shadow-[0_0_18px_rgba(34,211,238,0.3)] transition hover:brightness-110 disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            {running ? 'Running 100 Scenarios...' : 'Run 100-Scenario Stress Test'}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {result && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 backdrop-blur-md">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Trophy className="h-4 w-4 text-amber-400" />
              RESQ-AI Win Rate
            </div>
            <div className="mt-2 text-3xl font-bold text-emerald-400">{result.win_rate}%</div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 backdrop-blur-md">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Timer className="h-4 w-4 text-cyan-400" />
              Avg Time Saved
            </div>
            <div className="mt-2 text-3xl font-bold text-cyan-300">
              {result.avg_time_saved_min} min
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 backdrop-blur-md">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Conflicts Avoided
            </div>
            <div className="mt-2 text-3xl font-bold text-white">
              {result.total_conflicts_avoided}
            </div>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 backdrop-blur-md">
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
          <BarChart3 className="h-4 w-4 text-cyan-400" />
          <span>Response Time (min) &amp; Conflicts Avoided by 10-Run Batch</span>
        </div>

        {result ? (
          <div style={{ width: '100%', height: 340 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={result.series} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="batch" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.5rem',
                    color: '#f8fafc',
                  }}
                />
                <Legend />
                <Bar dataKey="baseline_min" name="Greedy Baseline (min)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resq_min" name="RESQ-AI (min)" fill="#22d3ee" radius={[4, 4, 0, 0]} />
                <Bar dataKey="conflicts_avoided" name="Conflicts Avoided" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-[340px] items-center justify-center rounded-lg border border-dashed border-slate-800 text-sm text-slate-400">
            Click &ldquo;Run 100-Scenario Stress Test&rdquo; to generate benchmark telemetry.
          </div>
        )}
      </div>
    </div>
  )
}
