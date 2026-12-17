import { Link } from 'react-router'
import {
  Activity,
  ArrowRight,
  BookOpenCheck,
  BrainCircuit,
  GitBranch,
  MapPin,
  Network,
  Radio,
  ShieldAlert,
} from 'lucide-react'
import { ResqLogo } from '../components/ResqLogo'

const ARCHITECTURE_CARDS = [
  {
    title: 'Multi-Agent Contract Net',
    badge: 'SciPy Linear Sum Assignment',
    description:
      'Autonomous Fire, Medical, Police, ODRAF, and Drone agents bid on live emergencies using capability match, scarcity cost, and conflict-free optimization.',
    icon: Network,
    accent: 'text-emerald-700 bg-emerald-50 ring-emerald-200',
  },
  {
    title: 'NetworkX Rerouting',
    badge: 'Live Graph Topology',
    description:
      'Real-time shortest-path recalculation across Bhubaneswar arterial nodes (Master Canteen to KIIT Patia) the instant a road segment floods or closes.',
    icon: GitBranch,
    accent: 'text-blue-700 bg-blue-50 ring-blue-200',
  },
  {
    title: 'NDMA RAG Copilot',
    badge: 'TF-IDF + Gemini 4 Hydrogen',
    description:
      'Grounded Standard Operating Procedures from NDMA & Odisha SDMA (OSDMA) with live road-closure awareness and multilingual SOS triage.',
    icon: BookOpenCheck,
    accent: 'text-sky-700 bg-sky-50 ring-sky-200',
  },
  {
    title: 'ML Escalation Scoring',
    badge: 'scikit-learn RandomForest',
    description:
      'Startup-trained RandomForestClassifier scores every incident (15–99%) using severity, division risk, unassigned delay, and corridor closures.',
    icon: BrainCircuit,
    accent: 'text-amber-700 bg-amber-50 ring-amber-200',
  },
]

export function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/70 text-slate-900">
      {/* Background radial glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-blue-200/30 blur-3xl" />
        <div className="absolute top-1/3 right-1/5 h-96 w-96 rounded-full bg-emerald-200/25 blur-3xl" />
      </div>

      {/* Top Navigation */}
      <header className="relative z-10 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <ResqLogo size="md" />
          <div className="flex items-center gap-3">
            <Link
              to="/sos"
              className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
            >
              <Radio className="h-3.5 w-3.5 animate-pulse" />
              Citizen SOS Portal
            </Link>
            <Link
              to="/auth"
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-110"
            >
              Command Login
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 mx-auto max-w-7xl px-6 pb-20 pt-16">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700">
              <Activity className="h-3.5 w-3.5" />
              ERSS-112 &amp; Odisha SDMA Integrated Command Grid
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Autonomous Crisis Dispatch for{' '}
              <span className="bg-gradient-to-r from-blue-600 via-cyan-600 to-emerald-600 bg-clip-text text-transparent">
                Bhubaneswar
              </span>
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              ResQ Grid unifies Multi-Agent Contract Net bidding, NetworkX dynamic road rerouting,
              RandomForest escalation scoring, and an NDMA-grounded RAG Copilot into a single
              real-time tactical command platform.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/auth"
                className="inline-flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-emerald-600 px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:brightness-110"
              >
                Launch Command Center
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/sos"
                className="inline-flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 shadow-xs transition hover:border-blue-300 hover:text-blue-700"
              >
                <ShieldAlert className="h-4 w-4 text-rose-600" />
                Report Citizen SOS
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-slate-200 pt-6">
              <div>
                <div className="text-2xl font-bold text-emerald-600">10 Nodes</div>
                <div className="text-xs text-slate-600">Master Canteen to KIIT Patia</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-blue-600">5 Agencies</div>
                <div className="text-xs text-slate-600">Medical, Fire, Police, ODRAF, Drone</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-sky-600">23 Official Languages</div>
                <div className="text-xs text-slate-600">
                  All 22 Eighth Schedule Indian Languages + English
                </div>
              </div>
            </div>
          </div>

          {/* Right Tactical Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-700">
                  <MapPin className="h-4 w-4" />
                  Live Sector Telemetry
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  ONLINE
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {[
                  { node: 'N1 • Master Canteen Square', status: 'Hub Active', color: 'text-emerald-700' },
                  { node: 'N3 • Jaydev Vihar Corridor', status: 'Medical Priority', color: 'text-amber-600' },
                  { node: 'N7 • Biju Patnaik Airport', status: 'Drone Recon Ready', color: 'text-blue-700' },
                  { node: 'N10 • KIIT Square (Patia)', status: 'Expressway Spur Open', color: 'text-sky-700' },
                ].map((row) => (
                  <div
                    key={row.node}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs"
                  >
                    <span className="font-medium text-slate-800">{row.node}</span>
                    <span className={`font-semibold ${row.color}`}>{row.status}</span>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-slate-700">
                <span className="font-semibold text-blue-700">Zero-Conflict Guarantee:</span>{' '}
                Contract Net auctioning prevents double-booking and dynamically reroutes units
                around flooded or blocked Bhubaneswar corridors.
              </div>
            </div>
          </div>
        </div>

        {/* Architecture Highlights */}
        <section className="mt-20">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Enterprise AI &amp; Dispatch Architecture</h2>
              <p className="mt-1 text-sm text-slate-600">
                Four coordinated intelligence layers powering sub-second emergency decisions.
              </p>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {ARCHITECTURE_CARDS.map((card) => {
              const Icon = card.icon
              return (
                <div
                  key={card.title}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300"
                >
                  <div>
                    <div className={`inline-flex rounded-xl p-2.5 ring-1 ${card.accent}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-base font-bold text-slate-900">{card.title}</h3>
                    <div className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-blue-600">
                      {card.badge}
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                      {card.description}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </main>
    </div>
  )
}
