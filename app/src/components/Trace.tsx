import { useEffect, useMemo, useRef, useState } from 'react'
import { EdgeLabelRenderer, Handle, Position, ReactFlow, ReactFlowProvider, useReactFlow, type Edge, type EdgeProps, type Node, type NodeProps } from '@xyflow/react'
import { presetItems } from '../case'
import { matchClaims } from '../engine/assess'
import { shortDtg } from '../engine/dtg'
import type { Echo } from '../state/useEcho'
import { IdLink } from './common'
import { GHOST_H, H, layoutTrace, W, type GhostNode, type SlipNode, type TraceEdge, MAX_FANNED_COPIES } from './traceLayout'

type SlipData = SlipNode & { selected: boolean; expanded: boolean; toggle: () => void; exclusion?: { at: string; initials: string } }

function Slip({ data }: NodeProps) {
  const d = data as unknown as SlipData
  return (
    <div className="relative" style={{ width: W, height: H }}>
      {[3, 2, 1]
        .filter((k) => k <= d.stack)
        .map((k) => (
          <div key={k} className="absolute inset-0 border border-ink bg-sheet" style={{ transform: `translate(${k * 6}px, ${k * 6}px)` }} />
        ))}
      <div className="absolute inset-0 overflow-hidden border border-ink bg-sheet px-2 py-1" style={d.selected ? { outline: '2px solid var(--color-ink)', outlineOffset: -2 } : undefined}>
        <div className="flex justify-between text-[15px] leading-5">
          <b className="font-semibold">{d.item.id}</b>
          <span className="text-desk tabular-nums">{shortDtg(d.item.time)}</span>
        </div>
        <div className="truncate font-medium">{d.item.source.name === '[unknown]' ? d.item.text : d.item.source.name}</div>
        <div className="label">{d.roleText}</div>
        {d.copies > 0 && (
          <button type="button" className="nodrag nopan relative z-10 cursor-pointer font-semibold underline underline-offset-4"
            aria-label={(d.expanded ? 'Hide ' : 'Show ') + d.copies + (d.copies === 1 ? ' copy' : ' copies') + ' of ' + d.item.id}
            aria-expanded={d.expanded} onClick={event => { event.stopPropagation(); d.toggle() }}>
            {d.expanded ? 'Hide ' : 'Show '}<span>{d.copies} {d.copies === 1 ? 'copy' : 'copies'}</span>
          </button>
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
    <div className="flex items-center border border-desk bg-sheet px-2 text-[15px] text-desk" style={{ width: W, height: GHOST_H, lineHeight: '20px' }}>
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
      <path d={path} fill="none" stroke={possible ? 'var(--color-machine)' : d.kind === 'analyst' ? 'var(--color-pencil)' : 'var(--color-ink)'} strokeWidth={d.open ? 3 : 1.5} strokeDasharray={possible ? '7 5' : d.kind === 'analyst' ? '3 3' : undefined} />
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
  onEditClaims: () => void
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

function TraceInner({ echo, claimId, onClaim, selected, onSelect, onOpen, onEditClaims }: Props) {
  const { assessment, derived } = echo.current
  const finding = assessment.findings.find((f) => f.claimId === claimId) ?? assessment.findings[0]
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set())
  const stacks = finding.origins.filter(o => o.copies.length).map(o => o.id)
  const fanned = stacks.some(id => expanded.has(id))
  const allOpen = stacks.length > 0 && stacks.every(id => expanded.has(id))
  const focusStack = useRef<string | undefined>(undefined)
  const toggle = (id: string) => {
    focusStack.current = expanded.has(id) ? undefined : id
    const next = new Set(expanded)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setExpanded(next)
    setReason(undefined)
  }
  const [reason, setReason] = useState<{ edge: TraceEdge; x: number; y: number } | undefined>()
  const canvas = useRef<HTMLDivElement>(null)

  const layout = useMemo(() => layoutTrace(finding, derived.items, expanded), [finding, derived.items, expanded])
  const shape = layout.nodes.map(n => n.id + ':' + n.x + ',' + n.y).join()
  const flow = useReactFlow()
  // Refit on a projector resize or a new set of slips. Preserve manual zoom on unrelated edits.
  useEffect(() => {
    if (!canvas.current || !flow.viewportInitialized) return
    let frame: number
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const origin = flow.getNode(focusStack.current ?? '')
        if (origin && fanned && canvas.current) {
          // Fit the selected origin and its first rows at readable type size. Fit all remains available.
          const zoom = Math.min(1, Math.max(0.8, canvas.current.clientWidth / (2 * W + 96)))
          void flow.setViewport({ x: canvas.current.clientWidth / 2 - (origin.position.x + W / 2) * zoom,
            y: 20 - origin.position.y * zoom, zoom })
        } else void flow.fitView(fitOptions)
      })
    })
    observer.observe(canvas.current)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [shape, flow, fanned])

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
    data: (n.kind === 'slip' ? { ...n, expanded: expanded.has(n.id), toggle: () => toggle(n.id),
      selected: n.id === selected, exclusion: derived.exclusions[n.id] } : n) as unknown as Record<string, unknown>,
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
    setExpanded(new Set())
    focusStack.current = undefined
    setReason(undefined)
  }

  const item = selected ? derived.items.find((i) => i.id === selected) : undefined
  const inTrace = item && finding.roles[item.id]
  const hasCopies = stacks.length > 0

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="cable-controls trace-claims">
        <span className="label">Trace for</span>
        {assessment.findings.map((f) => (
          <button key={f.claimId} type="button" className="min-h-6 text-left wrap-anywhere aria-pressed:font-semibold aria-pressed:underline aria-pressed:decoration-2 aria-pressed:underline-offset-4" aria-pressed={f.claimId === finding.claimId} onClick={() => { onClaim(f.claimId); setReason(undefined) }}>
            {f.short}
          </button>
        ))}
        <span className="flex-1" />
        {echo.custom && <button type="button" className="link min-h-6" onClick={onEditClaims}>Edit claims</button>}
        {hasCopies && (
          <button type="button" className="link min-h-6" aria-pressed={allOpen} onClick={() => {
            focusStack.current = allOpen ? undefined : stacks[0]
            setExpanded(new Set(allOpen ? [] : stacks))
            setReason(undefined)
          }}>
            {allOpen ? 'Stack copies' : 'Fan out copies'}
          </button>
        )}
      </div>

      <div ref={canvas} className="trace-canvas relative min-h-0 flex-1">
        {nodes.length === 0 && <div className="absolute inset-0 grid place-items-center px-8">
          <p className="max-w-[38ch] p-5">No records in this finding yet. Check the terms or open a first-hand record in the inbox to review it.</p>
        </div>}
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
          onNodeClick={(_, n) => {
            if (n.type === 'slip') {
              onSelect(n.id)
              if (stacks.includes(n.id)) toggle(n.id)
            } else {
              const edge = layout.edges.find(e => e.to === n.id)
              if (edge) openReason(edge, { x: 0, y: 0 })
            }
          }}
          onNodeDoubleClick={(_, n) => n.type === 'slip' && onOpen(n.id)}
          onEdgeClick={(ev, e) => openReason(e.data as unknown as TraceEdge, { x: ev.clientX, y: ev.clientY })}
          onPaneClick={() => setReason(undefined)}
        />

        {reason && layout.edges.some(edge => edge.id === reason.edge.id) && <ReasonSlip edge={reason.edge} x={reason.x} y={reason.y} onClose={() => setReason(undefined)} onOpen={onOpen} />}
      </div>

      {layout.edges.length > 0 && <div className="label flex flex-wrap items-center gap-x-4 gap-y-1 pt-2">
        {layout.edges.some(e => e.kind === 'explicit' && !e.ghostFor) && <span className="flex items-center gap-2">
          <svg width="36" height="4" aria-hidden="true"><line x1="0" y1="2" x2="36" y2="2" stroke="var(--color-ink)" strokeWidth="1.5" /></svg>
          Recorded reference
        </span>}
        {finding.links.some(e => e.kind === 'analyst') && <span className="pencil">Blue dashes · Analyst link</span>}
        {layout.edges.some(e => e.kind === 'possible') && <span className="machine flex items-center gap-2">
          <svg width="36" height="4" aria-hidden="true"><line x1="0" y1="2" x2="36" y2="2" stroke="var(--color-machine)" strokeWidth="1.5" strokeDasharray="7 5" /></svg>
          Possible link, machine suggestion
        </span>}
        {fanned && hasCopies && (
          <span className="ml-auto flex gap-4 text-ink">
            <button type="button" className="link min-h-6" onClick={() => void flow.fitView(fitOptions)}>Fit all</button>
            <button type="button" className="link min-h-6" onClick={() => {
              const target = layout.nodes.find(n => n.id === item?.id) ?? layout.nodes.find(n => n.kind === 'slip')
              if (target) void flow.setCenter(target.x + W / 2, target.y + H / 2, { zoom: 1 })
            }}>100%</button>
          </span>
        )}
      </div>}

      {item && inTrace && (
        <div className="pt-2">
          <div className="cable-controls">
            <span className="min-w-0 flex-1 truncate">
              <b className="font-semibold">{item.id}</b> {item.source.name}
            </span>
            <button type="button" className="link min-h-6" onClick={() => onOpen(item.id)}>
              Open item
            </button>
            {derived.excluded.has(item.id) ? (
              <button type="button" className="link min-h-6" onClick={() => echo.act({ kind: 'restore', itemId: item.id })}>
                Restore
              </button>
            ) : (
              <button type="button" className="link min-h-6" onClick={() => echo.act({ kind: 'exclude', itemId: item.id })}>
                Exclude from assessment
              </button>
            )}
          </div>
          <p className="typed line-clamp-2 wrap-anywhere">{item.text.replace(/^Statement\s*\n+/, '')}</p>
        </div>
      )}
      <div className="cable-controls trace-foot">
        <span className="min-w-28 flex-1">
          {fanned && layout.undrawn
            ? `Showing the first ${MAX_FANNED_COPIES} copies. The other ${layout.undrawn} are counted on the stack but not drawn, which keeps the page responsive.`
            : fanned ? 'Drag to pan. Select a copy to read it.' : echo.custom && !finding.links.length
            ? 'No written references found. Records may still share a source. English rules only, without outside verification.'
            : layout.edges.length ? 'Select a slip or line to inspect it.' : 'Separate records have no recorded link.'}
        </span>
        {copiesPreset && (
          <button type="button" className={copiesAdded ? 'link' : 'btn btn-small btn-primary'} onClick={() => add('copies')}>
            {copiesAdded ? 'Add 10 more copies' : copiesPreset.label}
          </button>
        )}
        {recordPreset && (
          <button type="button" className={copiesAdded && !recordFiled ? 'btn btn-small btn-primary' : 'link disabled:no-underline'} disabled={recordFiled} onClick={() => add(recordPreset.id)}>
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
    <div className={`absolute w-[340px] max-w-[calc(100%-16px)] max-h-[90%] overflow-auto border bg-sheet p-3 ${possible ? 'border-dashed border-machine' : 'border-ink'}`} style={{ left: x, top: y }} role="dialog" aria-label="Reason for this line">
      <div className="flex items-start justify-between gap-2">
        {possible ? <span className="machine font-semibold">Possible link</span> : <span className={edge.kind === 'analyst' ? 'pencil' : 'label'}>{edge.kind === 'analyst' ? 'Analyst link' : 'Recorded reference'}</span>}
        <button type="button" className="link min-h-6" onClick={onClose}>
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
            <IdLink id={edge.ghostFor!} onSelect={onOpen} /> is the last source we can trace
          </p>
          <p className="mt-1">We cannot trace this item any further because it gives no reference we can check. It may have copied an earlier report.</p>
        </>
      )}
    </div>
  )
}

export type { GhostNode }
