import { useRef, useState } from 'react'
import './team-photos.css'

const photos = import.meta.glob<string>('../../response/src/assets/{olli.jpg,anni.png}', {
  eager: true,
  import: 'default',
  query: '?url',
})
const olli = photos['../../response/src/assets/olli.jpg']
const anni = photos['../../response/src/assets/anni.png']

export function TeamPhotos({ variant }: { variant: 'wordmark' | 'stamp' }) {
  const trigger = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [file, setFile] = useState<1 | 2 | null>(null)
  const className = variant === 'wordmark' ? 'cover-wordmark' : 'cover-file'
  const label = variant === 'wordmark' ? 'ECHO' : 'Staff file 01'
  if (!olli) return <span className={className}>{label}</span>

  const name = file === 2 ? 'Anni' : 'Olli'
  const other = file === 2 ? 1 : 2
  return (
    <>
      <button
        ref={trigger}
        className={className}
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setFile(1)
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
          setFile(null)
          trigger.current?.focus({ preventScroll: true })
        }}
      >
        <div className="team-photos-sheet">
          <div className="team-photos-row">
            <span>Staff file 0{file ?? 1}</span>
            <button type="button" onClick={() => dialog.current?.close()}>Close</button>
          </div>
          {file && <img key={file} src={file === 2 ? anni : olli} alt={'Portrait of ' + name} />}
          <div className="team-photos-row">
            <strong aria-live="polite">{name}</strong>
            {anni && <button type="button" onClick={() => setFile(other)}>File 0{other}</button>}
          </div>
        </div>
      </dialog>
    </>
  )
}
