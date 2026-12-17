import { useMemo } from 'react'
import { Activity, Ambulance, BedDouble, Building2, ShieldAlert } from 'lucide-react'
import type { DispatchAssignment, WorldState } from '../types/dispatch'

interface TraumaGridPageProps {
  apiBaseUrl: string
  worldState: WorldState | null
  assignments: DispatchAssignment[]
}

interface BackendHospital {
  id: string
  name: string
  lat?: number
  lng?: number
  trauma_level?: string
  available_icu_beds?: number
}

interface RecommendedHospitalObj {
  name?: string
  eta_min?: number
  icu_beds?: number
  match_score?: number
}

interface HospitalCardData {
  id: string
  name: string
  zone: string
  traumaLevel: string
  icuBedsAvailable: number
  icuBedsTotal: number
  inboundAmbulances: number
  specialties: string[]
}

const DEFAULT_HOSPITALS: HospitalCardData[] = [
  {
    id: 'hosp_aiims',
    name: 'AIIMS Bhubaneswar Level-I Trauma',
    zone: 'Sijua / Patrapada',
    traumaLevel: 'Level-I',
    icuBedsAvailable: 14,
    icuBedsTotal: 40,
    inboundAmbulances: 0,
    specialties: ['Polytrauma', 'Neurosurgery', 'Burns', 'Cardiac'],
  },
  {
    id: 'hosp_kims',
    name: 'KIMS Hospital Patia',
    zone: 'Patia / KIIT',
    traumaLevel: 'Level-I',
    icuBedsAvailable: 9,
    icuBedsTotal: 32,
    inboundAmbulances: 0,
    specialties: ['Orthopedic Trauma', 'ICU', 'Respiratory'],
  },
  {
    id: 'hosp_capital',
    name: 'Capital Hospital',
    zone: 'Unit 6 / Bhubaneswar',
    traumaLevel: 'Level-II',
    icuBedsAvailable: 8,
    icuBedsTotal: 24,
    inboundAmbulances: 0,
    specialties: ['Emergency Medicine', 'Mass Casualty', 'Triage'],
  },
  {
    id: 'hosp_apollo',
    name: 'Apollo Hospitals',
    zone: 'Sainik School / Gajapati Nagar',
    traumaLevel: 'Level-I',
    icuBedsAvailable: 9,
    icuBedsTotal: 28,
    inboundAmbulances: 0,
    specialties: ['Cardiac', 'Stroke', 'Critical Care'],
  },
]

function extractHospitalName(rec: unknown): string | null {
  if (!rec) return null
  if (typeof rec === 'string') return rec
  if (typeof rec === 'object' && 'name' in rec && typeof (rec as RecommendedHospitalObj).name === 'string') {
    return (rec as RecommendedHospitalObj).name ?? null
  }
  return null
}

export function TraumaGridPage({ worldState, assignments }: TraumaGridPageProps) {
  const incidents = worldState?.incidents ?? []
  const safeAssignments = assignments ?? []
  const backendHospitals =
    ((worldState as { hospitals?: BackendHospital[] } | null)?.hospitals ?? []) as BackendHospital[]

  const hospitalCards = useMemo<HospitalCardData[]>(() => {
    const inboundCounts: Record<string, number> = {}
    for (const inc of incidents) {
      const recName = extractHospitalName((inc as { recommended_hospital?: unknown }).recommended_hospital)
      if (recName) {
        const key = recName.toLowerCase()
        inboundCounts[key] = (inboundCounts[key] ?? 0) + 1
      }
    }

    const sourceList: HospitalCardData[] =
      backendHospitals.length > 0
        ? backendHospitals.map((bh, idx) => {
            const fallback = DEFAULT_HOSPITALS[idx % DEFAULT_HOSPITALS.length]
            const avail = bh.available_icu_beds ?? fallback.icuBedsAvailable ?? 0
            const total = Math.max(avail, fallback.icuBedsTotal)
            const coords =
              typeof bh.lat === 'number' && typeof bh.lng === 'number'
                ? `${bh.lat.toFixed(4)}, ${bh.lng.toFixed(4)}`
                : fallback.zone
            return {
              id: bh.id ?? fallback.id,
              name: bh.name ?? fallback.name,
              zone: coords,
              traumaLevel: bh.trauma_level ?? fallback.traumaLevel,
              icuBedsAvailable: avail,
              icuBedsTotal: total,
              inboundAmbulances: 0,
              specialties: fallback.specialties,
            }
          })
        : DEFAULT_HOSPITALS

    return sourceList.map((h) => {
      const firstWord = h.name.toLowerCase().split(' ')[0] ?? ''
      const matchCount = Object.entries(inboundCounts).reduce((acc, [key, count]) => {
        if (h.name.toLowerCase().includes(key) || (firstWord && key.includes(firstWord))) {
          return acc + count
        }
        return acc
      }, 0)
      return {
        ...h,
        inboundAmbulances: matchCount,
      }
    })
  }, [incidents, backendHospitals])

  const medicalIncidents = useMemo(() => {
    return incidents.map((inc, idx) => {
      const assignment = safeAssignments.find((a) => a.incident_id === inc.id)
      const recName =
        extractHospitalName((inc as { recommended_hospital?: unknown }).recommended_hospital) ??
        hospitalCards[idx % hospitalCards.length]?.name ??
        'AIIMS Bhubaneswar'
      const incType =
        (inc as { type?: string; incident_type?: string }).type ??
        (inc as { incident_type?: string }).incident_type ??
        'emergency'
      return {
        incident: inc,
        incType,
        assignment,
        recommendedHospital: recName,
      }
    })
  }, [incidents, safeAssignments, hospitalCards])

  if (!worldState) {
    return (
      <div className="p-6">
        <div className="rounded-2xl border border-slate-200 bg-white/75 p-8 text-center backdrop-blur-md">
          <Building2 className="mx-auto h-8 w-8 text-emerald-600" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">Loading Bhubaneswar Trauma Grid...</h2>
          <p className="mt-1 text-sm text-slate-600">
            Waiting for live world state telemetry from the ResQ Grid backend.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white/75 p-5 backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600">
            <Building2 className="h-4 w-4" />
            <span>Bhubaneswar Trauma & ICU Grid</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Live Hospital Capacity & AI Matching</h1>
          <p className="mt-1 text-sm text-slate-600">
            Real-time ICU bed availability, trauma level readiness, and inbound ambulance routing across Bhubaneswar.
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-700">
          <Activity className="h-4 w-4 text-emerald-600" />
          <span>
            Active Incidents: <strong className="text-slate-900">{incidents.length}</strong>
          </span>
        </div>
      </div>

      {/* Hospital Capacity Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {hospitalCards.map((h) => {
          const total = h.icuBedsTotal > 0 ? h.icuBedsTotal : 1
          const occupancyPct = Math.min(100, Math.max(0, Math.round(((total - h.icuBedsAvailable) / total) * 100)))
          return (
            <div
              key={h.id}
              className="rounded-2xl border border-slate-200 bg-white/75 p-5 backdrop-blur-md transition hover:border-emerald-500/40"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">{h.name}</h2>
                  <p className="text-xs text-slate-600">{h.zone}</p>
                </div>
                <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-500/30">
                  {h.traumaLevel}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                    <BedDouble className="h-3.5 w-3.5 text-blue-600" />
                    <span>ICU Beds</span>
                  </div>
                  <div className="mt-1 text-lg font-bold text-slate-900">
                    {h.icuBedsAvailable}{' '}
                    <span className="text-xs font-normal text-slate-500">/ {h.icuBedsTotal}</span>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                    <Ambulance className="h-3.5 w-3.5 text-amber-600" />
                    <span>Inbound</span>
                  </div>
                  <div className="mt-1 text-lg font-bold text-amber-700">{h.inboundAmbulances}</div>
                </div>
              </div>

              <div className="mt-3">
                <div className="flex justify-between text-[11px] text-slate-600">
                  <span>ICU Utilization</span>
                  <span>{occupancyPct}%</span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400"
                    style={{ width: `${occupancyPct}%` }}
                  />
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {h.specialties.map((spec) => (
                  <span
                    key={spec}
                    className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700"
                  >
                    {spec}
                  </span>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {/* AI Hospital Matching Table */}
      <div className="rounded-2xl border border-slate-200 bg-white/75 p-5 backdrop-blur-md">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-blue-600" />
            <h2 className="text-lg font-bold text-slate-900">AI Hospital Matching</h2>
          </div>
          <span className="text-xs text-slate-600">{medicalIncidents.length} active routes</span>
        </div>

        {medicalIncidents.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-8 text-center text-sm text-slate-600">
            No active incidents in the queue. Trigger a dispatch or SOS to see live AI hospital matching.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-600">
                  <th className="pb-3 pr-4">Incident</th>
                  <th className="pb-3 pr-4">Type</th>
                  <th className="pb-3 pr-4">Severity</th>
                  <th className="pb-3 pr-4">Recommended Hospital</th>
                  <th className="pb-3 pr-4">Responder</th>
                  <th className="pb-3">ETA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60">
                {medicalIncidents.map(({ incident, incType, assignment, recommendedHospital }) => (
                  <tr key={incident.id} className="text-slate-800 hover:bg-slate-100/30">
                    <td className="py-3 pr-4 font-mono text-xs text-slate-700">{incident.id}</td>
                    <td className="py-3 pr-4 capitalize">{incType}</td>
                    <td className="py-3 pr-4">
                      <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-500/30">
                        {incident.severity}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-semibold text-emerald-700">{recommendedHospital}</td>
                    <td className="py-3 pr-4 text-xs text-slate-700">
                      {assignment ? assignment.responder_id : 'Pending'}
                    </td>
                    <td className="py-3 text-xs text-blue-700">
                      {typeof assignment?.travel_time_min === 'number'
                        ? `${assignment.travel_time_min.toFixed(1)} min`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
