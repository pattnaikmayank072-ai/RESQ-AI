import { useState } from 'react'
import { useNavigate } from 'react-router'
import { AlertCircle, Radio, Send } from 'lucide-react'
import type { ResqAiDispatchResponse, RoadNode } from '../types/dispatch'

interface SosPageProps {
  apiBaseUrl: string
  nodes: RoadNode[]
  onDispatchSuccess: (data: ResqAiDispatchResponse, message: string) => void
}

export function SosPage({ apiBaseUrl, nodes, onDispatchSuccess }: SosPageProps) {
  const navigate = useNavigate()
  const [nodeId, setNodeId] = useState(nodes[0]?.id ?? 'n1')
  const [division, setDivision] = useState('medical')
  const [severity, setSeverity] = useState('critical')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const res = await fetch(`${apiBaseUrl}/api/chaos/spawn-incident`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          node_id: nodeId || nodes[0]?.id || 'n1',
          type: division,
          severity,
          title: description.trim() || `Citizen SOS (${division.toUpperCase()})`,
        }),
      })
      if (!res.ok) {
        throw new Error(`SOS submission failed with status ${res.status}`)
      }
      const data: ResqAiDispatchResponse = await res.json()
      onDispatchSuccess(
        data,
        `Citizen SOS logged at ${nodeId} and RESQ-AI dispatched ${data.assignments.length} unit(s).`
      )
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit Citizen SOS')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Left: Emergency Intake Info */}
      <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/30 p-6">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-rose-500/40 bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-300">
            <Radio className="h-3.5 w-3.5 animate-pulse" />
            24/7 Bhubaneswar Citizen SOS Intake
          </div>
          <h1 className="text-2xl font-bold text-white">Report an Emergency</h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Submit a live incident from any Bhubaneswar landmark. RESQ-AI immediately injects the
            emergency into the city graph, runs multi-agent auction dispatch, and routes the
            nearest optimal responder.
          </p>
        </div>

        <div className="mt-8 rounded-xl border border-slate-800/80 bg-slate-950/60 p-4 text-xs text-slate-400">
          Upon submission, you will be redirected to the Tactical Command Center to watch the
          dispatched unit&apos;s live route on the Bhubaneswar map.
        </div>
      </div>

      {/* Right: Intake Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6"
      >
        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Bhubaneswar Landmark
          </label>
          <select
            value={nodeId}
            onChange={(e) => setNodeId(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
          >
            {nodes.map((node) => (
              <option key={node.id} value={node.id}>
                {node.name} ({node.id})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Division
            </label>
            <select
              value={division}
              onChange={(e) => setDivision(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
            >
              <option value="medical">Medical (Ambulance)</option>
              <option value="fire">Fire (Fire Truck)</option>
              <option value="police">Police (Police Unit)</option>
              <option value="rescue">Rescue (Rescue Unit)</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Severity
            </label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
            >
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Emergency Description
          </label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the incident (e.g., Multi-vehicle collision near Jaydev Vihar square)..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-rose-500 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_18px_rgba(244,63,94,0.3)] transition hover:bg-rose-400 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          {submitting ? 'Dispatching Emergency...' : 'Submit SOS & Dispatch Unit'}
        </button>
      </form>
    </div>
  )
}
