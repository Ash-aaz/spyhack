import { useLayoutEffect, useRef, useState } from 'react'
import portrait from './assets/roshan.png?inline'

export function EncoreDialog({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const [video, setVideo] = useState(() => navigator.onLine)

  useLayoutEffect(() => {
    const dialog = ref.current!
    const screen = stage.current!
    const trigger = document.activeElement
    dialog.showModal()
    // Native fullscreen needs an active gesture. The dialog also covers the viewport on its own.
    if (!document.fullscreenElement && document.fullscreenEnabled && navigator.userActivation?.isActive) {
      screen.requestFullscreen().catch(() => {})
    }
    const exit = () => {
      if (!document.fullscreenElement) close()
    }
    document.addEventListener('fullscreenchange', exit)
    return () => {
      document.removeEventListener('fullscreenchange', exit)
      if (document.fullscreenElement === screen) void document.exitFullscreen().catch(() => {})
      dialog.close()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true })
    }
  }, [close])

  return (
    <dialog className="encore" ref={ref} onCancel={close} aria-label="Surprise for Roshan">
      <div ref={stage} className="encore-stage">
        <img src={portrait} alt="Roshan" />
        <div className="encore-controls">
          <button type="button" className="btn" onClick={close}>{video ? 'Close both' : 'Close photo'}</button>
          {(video || navigator.onLine) && <button type="button" className="btn" onClick={() => setVideo(!video)}>
            {video ? 'Hide video' : 'Play video'}
          </button>}
        </div>
        {video && <div className="encore-player">
          <iframe
            title="Rick Astley – Never Gonna Give You Up (official video)"
            src="https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&playsinline=1"
            allow="autoplay; encrypted-media; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
          <a className="link" href="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
            target="_blank" rel="noopener noreferrer">Watch on YouTube</a>
        </div>}
      </div>
    </dialog>
  )
}
