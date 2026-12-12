import { useLayoutEffect, useRef } from 'react'
import portrait from './assets/roshan.png?inline'

export function EncoreDialog({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const stage = useRef<HTMLDivElement>(null)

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
        <button type="button" className="btn encore-close" onClick={close}>Close photo</button>
      </div>
    </dialog>
  )
}
