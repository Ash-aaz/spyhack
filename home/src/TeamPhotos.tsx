import { useRef, useState } from 'react'
import './team-photos.css'

const photos = import.meta.glob<string>('../../response/src/assets/{olli.jpg,anni.png,ashaaz.png}', {
  eager: true,
  import: 'default',
  query: '?url',
})
const files = [
  { number: '01', name: 'Olli', src: photos['../../response/src/assets/olli.jpg'] },
  { number: '02', name: 'Anni', src: photos['../../response/src/assets/anni.png'] },
  { number: '03', name: 'Ashaaz', src: photos['../../response/src/assets/ashaaz.png'] },
]

export function TeamPhotos({ variant }: { variant: 'wordmark' | 'stamp' }) {
  const trigger = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState<number | null>(null)
  const className = variant === 'wordmark' ? 'cover-wordmark' : 'cover-file'
  const label = variant === 'wordmark' ? 'ECHO' : 'Staff file 01'
  if (!files[0].src) return <span className={className}>{label}</span>

  const file = index === null ? null : files[index]
  const next = index !== null && files[index + 1]?.src ? index + 1 : 0
  return (
    <>
      <button
        ref={trigger}
        className={className}
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setIndex(0)
          dialog.current?.showModal()
        }}
      >
        {label}
      </button>
      <dialog
        ref={dialog}
        className="team-photos"
        aria-label="Staff photograph"
        onClick={event => {
          if (event.target === event.currentTarget) event.currentTarget.close()
        }}
        onClose={() => {
          if (dialog.current?.open) return
          setIndex(null)
          trigger.current?.focus({ preventScroll: true })
        }}
      >
        <div className="team-photos-sheet">
          <div className="team-photos-row">
            <span>Staff file {file?.number}</span>
            <button type="button" onClick={() => dialog.current?.close()}>Close</button>
          </div>
          {file && <img key={file.number} src={file.src} alt={'Portrait of ' + file.name} />}
          <div className="team-photos-row">
            <strong aria-live="polite">{file?.name}</strong>
            {index !== null && index > 0 && index - 1 !== next && (
              <button type="button" onClick={() => setIndex(index - 1)}>File {files[index - 1].number}</button>
            )}
            {index !== null && next !== index && (
              <button type="button" onClick={() => setIndex(next)}>File {files[next].number}</button>
            )}
          </div>
        </div>
      </dialog>
    </>
  )
}
