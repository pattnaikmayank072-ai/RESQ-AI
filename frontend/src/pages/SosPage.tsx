import { useState } from 'react'
import { Link } from 'react-router'
import {
  AlertCircle,
  BookOpenCheck,
  Bot,
  CheckCircle2,
  Map as MapIcon,
  Radio,
  Send,
  Sparkles,
} from 'lucide-react'
import type { AppLanguage } from '../components/Layout'
import type {
  ParseSosResponse,
  RagQueryResponse,
  ResqAiDispatchResponse,
} from '../types/dispatch'

interface SosPageProps {
  apiBaseUrl: string
  language: AppLanguage
  onDispatchSuccess: (data: ResqAiDispatchResponse, message: string) => void
}

interface ChatMessage {
  role: 'user' | 'assistant'
  text: string
  rag?: RagQueryResponse
}

const SAMPLE_PROMPTS: Record<AppLanguage, Array<{ label: string; text: string }>> = {
  en: [
    {
      label: 'Tanker Fire (Rasulgarh)',
      text: 'Fuel tanker overturned and caught fire near Rasulgarh Square, multiple people injured',
    },
    {
      label: 'Cyclone Flood (Jaydev Vihar)',
      text: 'Severe waterlogging and people trapped in flooded basement near Jaydev Vihar',
    },
  ],
  or: [
    {
      label: 'ଅଗ୍ନିକାଣ୍ଡ (ଜୟଦେବ ବିହାର)',
      text: 'ଜୟଦେବ ବିହାର ଛକ ନିକଟରେ ବଡ଼ ନିଆଁ ଲାଗିଛି, ଜରୁରୀ ସାହାଯ୍ୟ ଦରକାର',
    },
    {
      label: 'ବନ୍ୟା ଉଦ୍ଧାର (କଳ୍ପନା)',
      text: 'କଳ୍ପନା ଛକରେ ବନ୍ୟା ପାଣିରେ ଲୋକ ବନ୍ଧା ଅଛନ୍ତି',
    },
  ],
  hi: [
    {
      label: 'सड़क दुर्घटना (जयदेव विहार)',
      text: 'जयदेव विहार के पास गंभीर बस दुर्घटना हुई है, कई लोग घायल हैं',
    },
    {
      label: 'आग (एयरपोर्ट)',
      text: 'एयरपोर्ट रोड के पास सिलेंडर में आग लगी है, तुरंत सहायता भेजें',
    },
  ],
}

export function SosPage({ apiBaseUrl, language, onDispatchSuccess }: SosPageProps) {
  const [sosText, setSosText] = useState('')
  const [sosLang, setSosLang] = useState<AppLanguage>(language)
  const [parsingSos, setParsingSos] = useState(false)
  const [sosError, setSosError] = useState<string | null>(null)
  const [parsedResult, setParsedResult] = useState<ParseSosResponse | null>(null)

  const [ragInput, setRagInput] = useState('')
  const [ragLoading, setRagLoading] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'NDMA & Odisha SDMA (OSDMA) RAG Copilot online. Ask about Urban Flood Rescue, Hazmat Tanker Perimeters, Mass-Casualty Triage, Fire Evacuation, or ERSS-112 Multi-Agency Coordination.',
    },
  ])

  const handleSubmitSos = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!sosText.trim()) return
    setParsingSos(true)
    setSosError(null)
    try {
      const res = await fetch(`${apiBaseUrl}/api/ai/parse-sos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: sosText.trim(), language: sosLang }),
      })
      if (!res.ok) {
        throw new Error(`AI SOS parser failed (${res.status})`)
      }
      const data: ParseSosResponse = await res.json()
      setParsedResult(data)
      onDispatchSuccess(
        data.dispatch,
        `AI Triage spawned ${data.parsed.severity.toUpperCase()} ${data.parsed.type} incident at ${data.parsed.node_id} (${data.dispatch.assignments.length} unit(s) dispatched).`
      )
    } catch (err) {
      setSosError(err instanceof Error ? err.message : 'Failed to parse and dispatch SOS')
    } finally {
      setParsingSos(false)
    }
  }

  const handleAskRag = async (e: React.FormEvent) => {
    e.preventDefault()
    const query = ragInput.trim()
    if (!query || ragLoading) return

    setMessages((prev) => [...prev, { role: 'user', text: query }])
    setRagInput('')
    setRagLoading(true)

    try {
      const res = await fetch(`${apiBaseUrl}/api/rag/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      })
      if (!res.ok) {
        throw new Error(`RAG query failed (${res.status})`)
      }
      const data: RagQueryResponse = await res.json()
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: data.answer, rag: data },
      ])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err instanceof Error ? err.message : 'Unable to reach NDMA RAG Copilot',
        },
      ])
    } finally {
      setRagLoading(false)
    }
  }

  const samples = SAMPLE_PROMPTS[sosLang] ?? SAMPLE_PROMPTS.en

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Left: AI Free-Text / Multilingual SOS Intake */}
      <section className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-6 backdrop-blur-md">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-rose-500/40 bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-300">
              <Radio className="h-3.5 w-3.5 animate-pulse" />
              AI Multilingual SOS Triage
            </div>

            <select
              value={sosLang}
              onChange={(e) => setSosLang(e.target.value as AppLanguage)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
            >
              <option value="en">English</option>
              <option value="or">ଓଡ଼ିଆ (Odia)</option>
              <option value="hi">हिन्दी (Hindi)</option>
            </select>
          </div>

          <div>
            <h1 className="text-xl font-bold text-white">Free-Text Citizen SOS Intake</h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Describe the emergency in English, ଓଡ଼ିଆ, or हिन्दी. Gemini Structured Schema / NLP
              extracts landmark node (N1–N10), division, severity, and triggers Contract Net dispatch.
            </p>
          </div>

          {/* Quick Samples */}
          <div className="flex flex-wrap gap-2">
            {samples.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setSosText(s.text)}
                className="rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-1 text-[11px] font-medium text-cyan-300 transition hover:border-cyan-500/50"
              >
                + {s.label}
              </button>
            ))}
          </div>

          {sosError && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{sosError}</span>
            </div>
          )}

          <form onSubmit={handleSubmitSos} className="space-y-4">
            <textarea
              rows={5}
              value={sosText}
              onChange={(e) => setSosText(e.target.value)}
              placeholder="e.g., Fuel tanker overturned near Rasulgarh Square with fire and multiple injured..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
            />

            <button
              type="submit"
              disabled={parsingSos || !sosText.trim()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 px-4 py-3 text-sm font-bold text-white shadow-[0_0_20px_rgba(244,63,94,0.3)] transition hover:brightness-110 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              {parsingSos ? 'Parsing & Dispatching...' : 'AI Parse SOS & Auto-Dispatch'}
            </button>
          </form>
        </div>

        {parsedResult && (
          <div className="mt-5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-xs">
            <div className="flex items-center justify-between font-semibold text-emerald-300">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                Structured Triage &amp; Dispatch Complete
              </span>
              <span className="rounded bg-slate-950 px-2 py-0.5 text-[10px] text-slate-300">
                {parsedResult.mode}
              </span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-slate-200">
              <div>Title: <strong>{parsedResult.parsed.title}</strong></div>
              <div>Node: <strong>{parsedResult.parsed.node_id}</strong></div>
              <div>Division: <strong className="uppercase">{parsedResult.parsed.type}</strong></div>
              <div>Severity: <strong className="uppercase">{parsedResult.parsed.severity}</strong></div>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-emerald-500/20 pt-2.5">
              <span className="text-slate-300">
                Multi-Agency: <strong>{parsedResult.parsed.multi_agency ? 'Yes' : 'No'}</strong> •{' '}
                {parsedResult.dispatch.assignments.length} unit(s) routed
              </span>
              <Link
                to="/map"
                className="inline-flex items-center gap-1 font-semibold text-cyan-300 hover:underline"
              >
                <MapIcon className="h-3.5 w-3.5" />
                View on Map
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Right: Interactive NDMA / Odisha SDMA RAG Protocol Copilot */}
      <section className="flex h-[620px] flex-col rounded-2xl border border-slate-800 bg-slate-900/80 p-6 backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-2">
            <BookOpenCheck className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="text-base font-bold text-white">NDMA / OSDMA RAG Copilot</h2>
              <p className="text-[11px] text-slate-400">
                TF-IDF + Gemini 4 Hydrogen • Live Bhubaneswar road-closure aware
              </p>
            </div>
          </div>
          <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-300">
            SOP GROUNDED
          </span>
        </div>

        {/* Quick SOP Chips */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {[
            'Tanker fire perimeter SOP',
            'Urban flood rescue checklist',
            'Mass-casualty START triage',
            'ERSS-112 multi-agency sync',
          ].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setRagInput(q)}
              className="rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-300"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Chat History */}
        <div className="mt-3 flex-1 space-y-3 overflow-y-auto pr-1">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`rounded-xl p-3.5 text-xs ${
                msg.role === 'user'
                  ? 'ml-8 border border-cyan-500/30 bg-cyan-500/10 text-cyan-100'
                  : 'mr-4 border border-slate-800 bg-slate-950/80 text-slate-200'
              }`}
            >
              <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {msg.role === 'assistant' ? (
                  <>
                    <Bot className="h-3.5 w-3.5 text-emerald-400" />
                    <span>NDMA Copilot {msg.rag ? `• ${msg.rag.mode}` : ''}</span>
                  </>
                ) : (
                  <span>Dispatcher</span>
                )}
              </div>
              <p className="leading-relaxed">{msg.text}</p>

              {msg.rag && (
                <div className="mt-2.5 space-y-2 border-t border-slate-800 pt-2">
                  <div className="font-semibold text-emerald-300">Actionable SOP Steps:</div>
                  <ol className="list-inside list-decimal space-y-1 text-slate-300">
                    {msg.rag.sop_steps.map((step, sIdx) => (
                      <li key={sIdx}>{step}</li>
                    ))}
                  </ol>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {msg.rag.cited_sections.map((sec) => (
                      <span
                        key={sec.id}
                        className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] text-cyan-300"
                      >
                        {sec.section_code}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
          {ragLoading && (
            <div className="mr-4 rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-xs text-slate-400">
              Querying NDMA &amp; Odisha SDMA SOPs...
            </div>
          )}
        </div>

        <form onSubmit={handleAskRag} className="mt-3 flex gap-2 border-t border-slate-800 pt-3">
          <input
            type="text"
            value={ragInput}
            onChange={(e) => setRagInput(e.target.value)}
            placeholder="Ask NDMA SOP copilot (e.g., hazmat perimeter with closed roads)..."
            className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={ragLoading || !ragInput.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            Ask
          </button>
        </form>
      </section>
    </div>
  )
}
