import { useEffect, useMemo, useRef, useState } from 'react'
import { EdgeLabelRenderer, Handle, Position, ReactFlow, ReactFlowProvider, useReactFlow, type Edge, type EdgeProps, type Node, type NodeProps } from '@xyflow/react'
import { presetItems } from '../case'
import { matchClaims } from '../engine/assess'
import { shortDtg } from '../engine/dtg'
import type { Echo } from '../state/useEcho'
import { IdLink } from './common'
import { GHOST_H, H, layoutTrace, W, type GhostNode, type SlipNode, type TraceEdge } from './traceLayout'

type SlipData = SlipNode & { selected: boolean; exclusion?: { at: string; initials: string } }

function Slip({ data }: NodeProps) {
  const d = data as unknown as SlipData
  return (
    <div className="relative" style={{ width: W, height: H }}>
      {[3, 2, 1]
        .filter((k) => k <= d.stack)
        .map((k) => (
          <div key={k} className="absolute inset-0 border border-ink bg-sheet" style={{ transform: `translate(${k * 6}px, ${k * 6}px)` }} />
        ))}
      <div className="absolute inset-0 overflow-hidden border border-ink bg-sheet px-2 py-1" style={d.selected ? { outline: '3px solid var(--color-ink)', outlineOffset: 2 } : undefined}>
        <div className="typed flex justify-between">
          <b>{d.item.id}</b>
          <span>{shortDtg(d.item.time)}</span>
        </div>
        <div className="label truncate font-medium">{d.item.source.name}</div>
        <div className="label">{d.roleText}</div>
        {d.copies > 0 && (
          <div className="typed font-bold">
            {d.copies} {d.copies === 1 ? 'copy' : 'copies'}
          </div>
        )}
        {d.exclusion && (
          <>
            <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden="true">
              <line x1="0" y1="100" x2="100" y2="0" stroke="var(--color-pencil)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            </svg>
            <div className="pencil label absolute bottom-1 right-1 bg-sheet px-1">
              Excluded {d.exclusion.initials} {shortDtg(d.exclusion.at)}
            </div>
          </>
        )}
      </div>
      <Handle type="target" position={Position.Top} isConnectable={false} />
      <Handle type="source" position={Position.Bottom} isConnectable={false} />
    </div>
  )
}

function Ghost() {
  return (
    <div className="typed flex items-center border border-ink bg-folder px-2" style={{ width: W, height: GHOST_H, lineHeight: '20px' }}>
      [earlier source not established]
      <Handle type="target" position={Position.Top} isConnectable={false} />
      <Handle type="source" position={Position.Bottom} isConnectable={false} />
    </div>
  )
}

type LineData = TraceEdge & { open: boolean; onOpen: (e: TraceEdge, at: { x: number; y: number }) => void }

function Line({ data }: EdgeProps) {
  const d = data as unknown as LineData
  const path = d.path ?? `M ${d.sx} ${d.sy} L ${d.tx} ${d.ty}`
  const possible = d.kind === 'possible'
  return (
    <>
      <path d={path} fill="none" stroke={possible ? 'var(--color-machine)' : 'var(--color-ink)'} strokeWidth={d.open ? 3 : 1.5} strokeDasharray={possible ? '7 5' : undefined} />
      <path d={path} fill="none" stroke="transparent" strokeWidth={20} />
      {possible && (
        <EdgeLabelRenderer>
          <button
            type="button"
            className="machine label nodrag nopan absolute border border-dashed border-machine bg-sheet px-1"
            style={{ transform: `translate(-50%, -50%) translate(${d.labelX ?? (d.sx + d.tx) / 2}px, ${d.labelY ?? (d.sy + d.ty) / 2}px)`, pointerEvents: 'all' }}
            onClick={(ev) => d.onOpen(d, { x: ev.clientX, y: ev.clientY })}
          >
            Possible link
          </button>
        </EdgeLabelRenderer>
      )}
    </>
  )
}

const nodeTypes = { slip: Slip, ghost: Ghost }
const edgeTypes = { line: Line }

const fitOptions = { padding: '14px', maxZoom: 1 } as const

interface Props {
  echo: Echo
  claimId: string
  onClaim: (id: string) => void
  selected?: string
  onSelect: (id?: string) => void
  onOpen: (id: string) => void
}

export function Trace(props: Props) {
  return (
    <ReactFlowProvider>
      <TraceInner {...props} />
    </ReactFlowProvider>
  )
}

function TraceInner({ echo, claimId, onClaim, selected, onSelect, onOpen }: Props) {
  const { assessment, derived } = echo.current
  const finding = assessment.findings.find((f) => f.claimId === claimId) ?? assessment.findings[0]
  const [fanned, setFanned] = useState(false)
  const [reason, setReason] = useState<{ edge: TraceEdge; x: number; y: number } | undefined>()
  const canvas = useRef<HTMLDivElement>(null)

  const layout = useMemo(() => layoutTrace(finding, derived.items, fanned), [finding, derived.items, fanned])
  const shape = layout.nodes.map(n => n.id).join()
  const flow = useReactFlow()
  // Refit on a projector resize or a new set of slips. Preserve manual zoom on unrelated edits.
  useEffect(() => {
    if (!canvas.current || !flow.viewportInitialized) return
    let frame: number
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => void flow.fitView(fitOptions))
    })
    observer.observe(canvas.current)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [shape, flow])

  const openReason = (edge: TraceEdge, at: { x: number; y: number }) => {
    const box = canvas.current?.getBoundingClientRect()
    if (!box) return
    setReason({ edge, x: Math.max(8, Math.min(at.x - box.left + 12, box.width - 348)), y: Math.max(8, Math.min(at.y - box.top + 12, box.height - 230)) })
  }

  const nodes: Node[] = layout.nodes.map((n) => ({
    id: n.id,
    type: n.kind,
    position: { x: n.x, y: n.y },
    width: W,
    height: n.kind === 'ghost' ? GHOST_H : H,
    draggable: false,
    connectable: false,
    data: (n.kind === 'slip' ? { ...n, selected: n.id === selected, exclusion: derived.exclusions[n.id] } : n) as unknown as Record<string, unknown>,
  }))
  const edges: Edge[] = layout.edges.map((e) => ({
    id: e.id,
    source: e.from,
    target: e.to,
    type: 'line',
    data: { ...e, open: reason?.edge.id === e.id, onOpen: openReason } as unknown as Record<string, unknown>,
  }))

  const copiesPreset = echo.caseFile.presets.find((p) => p.id === 'copies')
  const recordPreset = echo.caseFile.presets.find((p) => p.fixedId)
  const recordFiled = !!recordPreset && derived.items.some((i) => i.id === recordPreset.fixedId)
  const copiesAdded = echo.entries.some(e => e.act.kind === 'add' && e.act.items.length > 1 && !derived.undone.has(e.id))
  const add = (presetId: string) => {
    const preset = echo.caseFile.presets.find((p) => p.id === presetId)
    if (!preset) return
    const items = presetItems(echo.caseFile, preset, derived.items, new Date(), echo.issued)
    echo.act({ kind: 'add', items, label: preset.logLabel })
    // Follow the evidence even when the analyst was inspecting a different question.
    const match = items.flatMap(item => matchClaims(item, echo.caseFile.claims))[0]
    if (match) onClaim(match.claimId)
    onSelect(items.length === 1 ? items[0].id : undefined)
    setFanned(false)
    setReason(undefined)
  }

  const item = selected ? derived.items.find((i) => i.id === selected) : undefined
  const inTrace = item && finding.roles[item.id]
  const hasCopies = Object.values(finding.roles).includes('copy')

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-ink bg-sheet p-2">
        <span className="label">Trace for</span>
        {assessment.findings.map((f) => (
          <button key={f.claimId} type="button" className={`btn btn-small ${f.claimId === finding.claimId ? 'btn-primary' : ''}`} aria-pressed={f.claimId === finding.claimId} onClick={() => { onClaim(f.claimId); setReason(undefined) }}>
            {f.short}
          </button>
        ))}
        <span className="flex-1" />
        {hasCopies && (
          <button type="button" className="btn btn-small" aria-pressed={fanned} onClick={() => { setFanned(!fanned); setReason(undefined) }}>
            {fanned ? 'Stack copies' : 'Fan out copies'}
          </button>
        )}
      </div>

      <div ref={canvas} className="relative min-h-0 flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          nodesDraggable={false}
          nodesConnectable={false}
          minZoom={0.2}
          maxZoom={1.5}
          fitView
          fitViewOptions={fitOptions}
          proOptions={{ hideAttribution: true }}
          onNodeClick={(_, n) => { if (n.type === 'slip') onSelect(n.id); else openReason(layout.edges.find((e) => e.to === n.id)!, { x: 0, y: 0 }) }}
          onNodeDoubleClick={(_, n) => n.type === 'slip' && onOpen(n.id)}
          onEdgeClick={(ev, e) => openReason(e.data as unknown as TraceEdge, { x: ev.clientX, y: ev.clientY })}
          onPaneClick={() => setReason(undefined)}
        />

        {reason && layout.edges.some(edge => edge.id === reason.edge.id) && <ReasonSlip edge={reason.edge} x={reason.x} y={reason.y} onClose={() => setReason(undefined)} onOpen={onOpen} />}
      </div>

      {layout.edges.length > 0 && <div className="label flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-ink bg-sheet px-2 py-1">
        <span className="flex items-center gap-2">
          <svg width="36" height="4" aria-hidden="true"><line x1="0" y1="2" x2="36" y2="2" stroke="var(--color-ink)" strokeWidth="1.5" /></svg>
          Recorded reference
        </span>
        {layout.edges.some(e => e.kind === 'possible') && <span className="machine flex items-center gap-2">
          <svg width="36" height="4" aria-hidden="true"><line x1="0" y1="2" x2="36" y2="2" stroke="var(--color-machine)" strokeWidth="1.5" strokeDasharray="7 5" /></svg>
          Possible link, machine suggestion
        </span>}
        {fanned && hasCopies && (
          <span className="ml-auto flex gap-1">
            <button type="button" className="btn btn-small" onClick={() => void flow.fitView(fitOptions)}>Fit all</button>
            <button type="button" className="btn btn-small" onClick={() => {
              const target = layout.nodes.find(n => n.id === item?.id) ?? layout.nodes.find(n => n.kind === 'slip')
              if (target) void flow.setCenter(target.x + W / 2, target.y + H / 2, { zoom: 1 })
            }}>100%</button>
          </span>
        )}
      </div>}

      {item && inTrace && (
        <div className="border-t border-ink bg-sheet px-2 py-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="typed min-w-0 flex-1 truncate">
              <b>{item.id}</b> {item.source.name}
            </span>
            <button type="button" className="btn btn-small" onClick={() => onOpen(item.id)}>
              Open item
            </button>
            {derived.excluded.has(item.id) ? (
              <button type="button" className="btn btn-small" onClick={() => echo.act({ kind: 'restore', itemId: item.id })}>
                Restore
              </button>
            ) : (
              <button type="button" className="btn btn-small" onClick={() => echo.act({ kind: 'exclude', itemId: item.id })}>
                Exclude from assessment
              </button>
            )}
          </div>
          <p className="typed line-clamp-2 wrap-anywhere">{item.text.replace(/^Statement\s*\n+/, '')}</p>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 border-t border-ink bg-sheet p-2">
        <span className="label min-w-28 flex-1">
          {fanned ? 'Select a copy to read it. Scroll to zoom.' : layout.edges.length ? 'Select a slip or line to inspect it.' : 'Separate records have no recorded link.'}
        </span>
        {copiesPreset && (
          <button type="button" className={`btn btn-small ${copiesAdded ? '' : 'btn-primary'}`} onClick={() => add('copies')}>
            {copiesAdded ? 'Add 10 more copies' : copiesPreset.label}
          </button>
        )}
        {recordPreset && (
          <button type="button" className={`btn btn-small ${copiesAdded && !recordFiled ? 'btn-primary' : ''}`} disabled={recordFiled} onClick={() => add(recordPreset.id)}>
            {recordFiled ? `${recordPreset.fixedId} on file` : recordPreset.label}
          </button>
        )}
      </div>
    </div>
  )
}

/** A small sheet beside a line: what the relationship is, why, and the words that support it. */
function ReasonSlip({ edge, x, y, onClose, onOpen }: { edge: TraceEdge; x: number; y: number; onClose: () => void; onOpen: (id: string) => void }) {
  const l = edge.link
  const possible = edge.kind === 'possible'
  return (
    <div className={`absolute w-[340px] border bg-sheet p-3 ${possible ? 'border-dashed border-machine' : 'border-ink'}`} style={{ left: x, top: y, outline: '3px solid var(--color-folder)' }} role="dialog" aria-label="Reason for this line">
      <div className="flex items-start justify-between gap-2">
        {possible ? <span className="stamp machine border border-dashed border-machine px-1">Possible link</span> : <span className="label">Recorded reference</span>}
        <button type="button" className="btn btn-small" onClick={onClose}>
          Close
        </button>
      </div>
      {l ? (
        <>
          <p className="heading mt-1">
            <IdLink id={l.from} onSelect={onOpen} /> {l.relation} <IdLink id={l.to} onSelect={onOpen} />
          </p>
          <p className="typed mt-1">“{l.quote}”</p>
          <p className={`mt-1 ${possible ? 'machine' : ''}`}>{l.reason}</p>
          {l.to !== edge.to && <p className="label mt-1">{l.to} is a copy in the stack behind {edge.to}.</p>}
        </>
      ) : (
        <>
          <p className="heading mt-1">
            <IdLink id={edge.ghostFor!} onSelect={onOpen} /> is the earliest item found
          </p>
          <p className="mt-1">We cannot trace this item any further because it gives no reference we can check. It may have copied an earlier report.</p>
        </>
      )}
    </div>
  )
}

export type { GhostNode }
