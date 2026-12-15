import 'leaflet/dist/leaflet.css'
import { useEffect, useMemo, useRef } from 'react'
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet'
import type { LatLngBoundsExpression, LatLngExpression } from 'leaflet'
import { Map as MapIcon } from 'lucide-react'
import type { DispatchAssignment, Incident, Responder, RoadNode, WorldState } from '../types/dispatch'

const BHUBANESWAR_CENTER: LatLngExpression = [20.2961, 85.8245]

const SEVERITY_COLORS: Record<string, { fill: string; stroke: string }> = {
  critical: { fill: '#f43f5e', stroke: '#ffe4e6' },
  high: { fill: '#f59e0b', stroke: '#fef3c7' },
  medium: { fill: '#38bdf8', stroke: '#e0f2fe' },
  low: { fill: '#94a3b8', stroke: '#f1f5f9' },
}

const RESPONDER_STATUS_COLORS: Record<string, { fill: string; stroke: string }> = {
  available: { fill: '#10b981', stroke: '#d1fae5' },
  dispatched: { fill: '#22d3ee', stroke: '#cffafe' },
  offline: { fill: '#475569', stroke: '#ef4444' },
}

const ROUTE_PALETTE = ['#22d3ee', '#34d399', '#facc15', '#c084fc', '#fb7185', '#60a5fa']

export type MapSelection =
  | { kind: 'node'; node: RoadNode }
  | { kind: 'incident'; incident: Incident }
  | { kind: 'responder'; responder: Responder }

interface CityMapProps {
  worldState: WorldState | null
  assignments?: DispatchAssignment[]
  fullScreen?: boolean
  onSelect?: (selection: MapSelection) => void
}

function formatUnitType(unitType: string): string {
  return unitType.replaceAll('_', ' ').replace(/\b\w/g, (ch) => ch.toUpperCase())
}

function MapBoundsSync({ nodes }: { nodes: RoadNode[] }) {
  const map = useMap()
  const fittedKeyRef = useRef<string>('')

  useEffect(() => {
    if (nodes.length === 0) return
    const key = nodes.map((n) => `${n.id}:${n.lat.toFixed(4)},${n.lng.toFixed(4)}`).join('|')
    if (fittedKeyRef.current === key) return

    const bounds: LatLngBoundsExpression = nodes.map((n) => [n.lat, n.lng] as [number, number])
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 })
    fittedKeyRef.current = key
  }, [map, nodes])

  return null
}

function getOffsetPosition(
  node: RoadNode,
  index: number,
  totalAtNode: number,
  radiusDeg: number
): [number, number] {
  if (totalAtNode <= 1) {
    return [node.lat + radiusDeg, node.lng + radiusDeg]
  }
  const angle = (2 * Math.PI * index) / totalAtNode
  return [
    node.lat + Math.sin(angle) * radiusDeg,
    node.lng + Math.cos(angle) * radiusDeg,
  ]
}

export function CityMap({ worldState, assignments = [], fullScreen = false, onSelect }: CityMapProps) {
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

  const activeRoutes = useMemo(() => {
    if (!worldState) return []

    const entries: Array<{
      responderId: string
      callsign: string
      unitType: string
      route: string[]
      color: string
    }> = []

    const routeMap = worldState.active_routes ?? {}
    const seenResponders = new Set<string>()

    Object.entries(routeMap).forEach(([responderId, route]) => {
      if (route.length < 2) return
      const responder = respondersById.get(responderId)
      seenResponders.add(responderId)
      entries.push({
        responderId,
        callsign: responder?.callsign ?? responderId,
        unitType: responder?.unit_type ?? 'unit',
        route,
        color: ROUTE_PALETTE[entries.length % ROUTE_PALETTE.length],
      })
    })

    for (const responder of worldState.responders) {
      if (seenResponders.has(responder.id)) continue
      const fallbackRoute =
        responder.route && responder.route.length >= 2
          ? responder.route
          : assignments.find((a) => a.responder_id === responder.id)?.route ?? []
      if (fallbackRoute.length >= 2 && responder.status === 'dispatched') {
        seenResponders.add(responder.id)
        entries.push({
          responderId: responder.id,
          callsign: responder.callsign,
          unitType: responder.unit_type,
          route: fallbackRoute,
          color: ROUTE_PALETTE[entries.length % ROUTE_PALETTE.length],
        })
      }
    }

    return entries
  }, [worldState, respondersById, assignments])

  const incidentsByNode = useMemo(() => {
    const grouped = new Map<string, Incident[]>()
    for (const inc of worldState?.incidents ?? []) {
      const list = grouped.get(inc.node_id) ?? []
      list.push(inc)
      grouped.set(inc.node_id, list)
    }
    return grouped
  }, [worldState])

  const respondersByNode = useMemo(() => {
    const grouped = new Map<string, Responder[]>()
    for (const res of worldState?.responders ?? []) {
      const list = grouped.get(res.node_id) ?? []
      list.push(res)
      grouped.set(res.node_id, list)
    }
    return grouped
  }, [worldState])

  const closedRoadCount = useMemo(
    () => (worldState?.edges ?? []).filter((e) => e.is_closed || e.status === 'closed').length,
    [worldState]
  )

  return (
    <section
      aria-labelledby="city-map-heading"
      className={
        fullScreen
          ? 'relative h-full w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-950'
          : 'overflow-hidden rounded-xl border border-slate-800 bg-slate-900'
      }
    >
      {!fullScreen && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2">
            <MapIcon className="h-4 w-4 text-sky-400" aria-hidden="true" />
            <h2 id="city-map-heading" className="text-base font-semibold text-white">
              Live Tactical Grid Map
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 bg-slate-500" />
              Open Road
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 border-b-2 border-dashed border-rose-500" />
              Closed ({closedRoadCount})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-1 w-4 rounded bg-cyan-400" />
              Active Routes ({activeRoutes.length})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-rose-500" />
              Incident
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" />
              Responder
            </span>
          </div>
        </div>
      )}

      <div className={fullScreen ? 'relative h-full w-full bg-slate-950' : 'relative bg-slate-950'}>
        <MapContainer
          center={BHUBANESWAR_CENTER}
          zoom={13}
          scrollWheelZoom
          style={{ height: fullScreen ? '100%' : '460px', width: '100%' }}
        >
          
<TileLayer
  attribution='&copy; OpenStreetMap contributors'
  url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
/>
          <MapBoundsSync nodes={worldState?.nodes ?? []} />

          {/* Layer 1: Road network edges (solid slate for open, dashed red for closed) */}
          {worldState?.edges.map((edge) => {
            const sourceNode = nodesById.get(edge.source)
            const targetNode = nodesById.get(edge.target)
            if (!sourceNode || !targetNode) return null

            const isClosed = Boolean(edge.is_closed) || edge.status === 'closed'
            return (
              <Polyline
                key={`${edge.source}-${edge.target}-${edge.road_name}`}
                positions={[
                  [sourceNode.lat, sourceNode.lng],
                  [targetNode.lat, targetNode.lng],
                ]}
                pathOptions={
                  isClosed
                    ? {
                        color: '#ef4444',
                        weight: 4,
                        opacity: 0.9,
                        dashArray: '8 8',
                      }
                    : {
                        color: '#64748b',
                        weight: 3,
                        opacity: 0.75,
                      }
                }
              >
                <Tooltip sticky>
                  <div className="text-xs">
                    <div className="font-semibold">
                      {edge.road_name} ({edge.source} ↔ {edge.target})
                    </div>
                    <div>
                      {isClosed ? 'CLOSED — Blocked' : `Open · ${edge.travel_time_min} min · ${edge.distance_km} km`}
                    </div>
                  </div>
                </Tooltip>
              </Polyline>
            )
          })}

          {/* Layer 2: Active unit routes */}
          {activeRoutes.map((item) => {
            const positions = item.route
              .map((nodeId) => nodesById.get(nodeId))
              .filter((node): node is RoadNode => Boolean(node))
              .map((node) => [node.lat, node.lng] as [number, number])

            if (positions.length < 2) return null

            return (
              <Polyline
                key={`route-${item.responderId}`}
                positions={positions}
                pathOptions={{
                  color: item.color,
                  weight: 5,
                  opacity: 0.95,
                }}
              >
                <Tooltip sticky>
                  <div className="text-xs">
                    <div className="font-semibold">
                      {item.callsign} ({formatUnitType(item.unitType)})
                    </div>
                    <div>Route: {item.route.join(' → ')}</div>
                  </div>
                </Tooltip>
              </Polyline>
            )
          })}

          {/* Layer 3A: Intersection nodes */}
          {worldState?.nodes.map((node) => (
            <CircleMarker
              key={`node-${node.id}`}
              center={[node.lat, node.lng]}
              radius={6}
              eventHandlers={{
                click: () => onSelect?.({ kind: 'node', node }),
              }}
              pathOptions={{
                color: '#cbd5e1',
                weight: 1.5,
                fillColor: '#334155',
                fillOpacity: 0.95,
              }}
            >
              <Tooltip>
                <div className="text-xs">
                  <div className="font-semibold">
                    {node.id}: {node.name}
                  </div>
                  <div>Zone: {node.zone || 'City Grid'}</div>
                </div>
              </Tooltip>
            </CircleMarker>
          ))}

          {/* Layer 3B: Active incidents (color-coded by severity) */}
          {worldState?.incidents.map((incident) => {
            const node = nodesById.get(incident.node_id)
            if (!node) return null

            const group = incidentsByNode.get(incident.node_id) ?? [incident]
            const idx = group.findIndex((item) => item.id === incident.id)
            const position = getOffsetPosition(node, Math.max(0, idx), group.length, 0.0009)
            const colors = SEVERITY_COLORS[incident.severity] ?? SEVERITY_COLORS.low
            const assignedUnit = incident.assigned_responder_id
              ? respondersById.get(incident.assigned_responder_id)
              : null

            return (
              <CircleMarker
                key={`incident-${incident.id}`}
                center={position}
                radius={9}
                eventHandlers={{
                  click: () => onSelect?.({ kind: 'incident', incident }),
                }}
                pathOptions={{
                  color: colors.stroke,
                  weight: 2,
                  fillColor: colors.fill,
                  fillOpacity: 0.9,
                }}
              >
                <Tooltip>
                  <div className="text-xs">
                    <div className="font-semibold">
                      {incident.id} · {incident.title}
                    </div>
                    <div>
                      Severity: <span className="uppercase">{incident.severity}</span> · Status:{' '}
                      {incident.status}
                    </div>
                    <div>Needs: {formatUnitType(incident.required_unit_type)}</div>
                    {assignedUnit && (
                      <div>
                        Assigned: {assignedUnit.callsign}
                        {incident.eta_minutes !== null ? ` (ETA ${incident.eta_minutes} min)` : ''}
                      </div>
                    )}
                  </div>
                </Tooltip>
              </CircleMarker>
            )
          })}

          {/* Layer 3C: Responder units */}
          {worldState?.responders.map((responder) => {
            const node = nodesById.get(responder.node_id)
            if (!node) return null

            const group = respondersByNode.get(responder.node_id) ?? [responder]
            const idx = group.findIndex((item) => item.id === responder.id)
            const position = getOffsetPosition(node, Math.max(0, idx), group.length, -0.0009)
            const colors = RESPONDER_STATUS_COLORS[responder.status] ?? RESPONDER_STATUS_COLORS.available

            return (
              <CircleMarker
                key={`responder-${responder.id}`}
                center={position}
                radius={7}
                eventHandlers={{
                  click: () => onSelect?.({ kind: 'responder', responder }),
                }}
                pathOptions={{
                  color: colors.stroke,
                  weight: 2,
                  fillColor: colors.fill,
                  fillOpacity: 0.95,
                }}
              >
                <Tooltip>
                  <div className="text-xs">
                    <div className="font-semibold">
                      {responder.id} ({responder.callsign})
                    </div>
                    <div>Type: {formatUnitType(responder.unit_type)}</div>
                    <div>Status: {responder.status.toUpperCase()}</div>
                    {responder.assigned_incident_id && (
                      <div>Assigned Incident: {responder.assigned_incident_id}</div>
                    )}
                  </div>
                </Tooltip>
              </CircleMarker>
            )
          })}
        </MapContainer>
      </div>
    </section>
  )
}
