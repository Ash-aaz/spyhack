interface Props {
  ids: string[]
  inspect: (id: string) => void
  label?: string
  current?: string
}

export function ReportRefs({ ids, inspect, label, current }: Props) {
  if (!ids.length) return null
  return (
    <div className={current ? 'refs ruled' : 'refs'}>
      {label && <span className="label">{label}</span>}
      {ids.map(id => (
        <button key={id} className="link typed" aria-current={id === current || undefined}
          onClick={() => inspect(id)}>{id}</button>
      ))}
    </div>
  )
}
