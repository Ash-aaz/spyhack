import { useState } from 'react'
import type { Check } from '../state/useCheck.ts'
import { ACCEPT, callModel, FALLBACK, fileProblem, isImage, isPdf, type ExtractResult, type ModelReply } from '../lib/model.ts'
import { reportFromExtract, reportFromPdf } from '../lib/intake.ts'
import { NO_SOURCE } from '../engine/types.ts'

function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result).replace(/^data:[^,]*,/, ''))
    r.onerror = () => reject(r.error)
    r.onabort = () => reject(r.error)
    r.readAsDataURL(file)
  })
}

/** A small JPEG preview made in the browser, so the stored session stays small. */
async function thumbnail(file: File): Promise<string | undefined> {
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, 160 / Math.max(bmp.width, bmp.height))
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(bmp.width * scale))
    c.height = Math.max(1, Math.round(bmp.height * scale))
    try {
      c.getContext('2d')?.drawImage(bmp, 0, 0, c.width, c.height)
    } finally {
      bmp.close()
    }
    return c.toDataURL('image/jpeg', 0.7)
  } catch {
    return undefined
  }
}

/** Read a link, an image or a clip with the model, then file the text so our rules read it like any pasted report. */
export function Intake({ check, onFiled, mode }: { check: Check; onFiled: (id: string) => void; mode?: 'link' | 'media' }) {
  const [url, setUrl] = useState('')
  const [caption, setCaption] = useState('')
  const [file, setFile] = useState<File | undefined>()
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')

  const pick = (f: File | undefined) => {
    if (!f || busy) return
    const problem = fileProblem(f.type, f.size)
    if (problem) {
      setMessage(problem)
      setFile(undefined)
      return
    }
    setMessage('')
    setFile(f)
  }

  const readLink = async () => {
    const u = url.trim()
    if (!/^https?:\/\//i.test(u)) {
      setMessage('The link needs to start with http:// or https://.')
      return
    }
    setBusy('Reading the link.')
    setMessage('')
    const reply = await callModel<ExtractResult>({ task: 'extract', url: u })
    setBusy('')
    if (!reply.ok) {
      setMessage(`${FALLBACK} ${reply.reason} Paste the article's text under Paste text and our rules will read it.`)
      return
    }
    const [id] = check.file([reportFromExtract(reply.result, reply.model, { url: u })], 'read from a link by the model')
    setUrl('')
    onFiled(id)
  }

  const readPdf = async (f: File) => {
    setBusy('Reading the PDF.')
    setMessage('')
    const data = await readBase64(f)
    const reply = await callModel<ExtractResult>({ task: 'extract', media: { mime_type: 'application/pdf', data } })
    setBusy('')
    if (!reply.ok) {
      setMessage(`We couldn't read this PDF. ${reply.reason} Paste its text under Paste text and our rules will read it.`)
      return
    }
    const [id] = check.file([reportFromPdf(reply.result, reply.model, f.name)], 'a PDF read by our server')
    setFile(undefined)
    onFiled(id)
  }

  const readFile = async () => {
    if (!file) return
    if (isPdf(file.type)) return readPdf(file)
    setBusy(isImage(file.type) ? 'Reading the image.' : 'Reading the clip.')
    setMessage('')
    let reply: ModelReply<ExtractResult>
    let thumb: string | undefined
    try {
      const data = await readBase64(file)
      if (isImage(file.type)) thumb = await thumbnail(file)
      reply = await callModel<ExtractResult>({ task: 'extract', media: { mime_type: file.type, data }, ...(caption.trim() ? { caption: caption.trim() } : {}) })
    } catch {
      setMessage("We couldn't read the file. Try again or choose another file.")
      return
    } finally {
      setBusy('')
    }
    if (!reply.ok) {
      if (caption.trim()) {
        const [id] = check.file([{ text: caption.trim(), source: NO_SOURCE, url: '', origin: 'pasted' }], 'caption typed by the analyst, model unavailable')
        onFiled(id)
      }
      setMessage(`${FALLBACK} ${reply.reason}${caption.trim() ? ' We filed the caption as text so our rules could read it.' : ''}`)
      return
    }
    const [id] = check.file([reportFromExtract(reply.result, reply.model, { caption: caption.trim() || undefined, mime: file.type, thumb })], `${isImage(file.type) ? 'an image' : 'a clip'} read by the model`)
    setFile(undefined)
    setCaption('')
    onFiled(id)
  }

  return (
    <div
      className="add-intake"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        pick(e.dataTransfer.files[0])
      }}
      onPaste={(e) => {
        const f = [...e.clipboardData.files][0]
        if (f) pick(f)
      }}
    >
      {mode !== 'media' && (
        <>
          <label className="field">
            <span>Link to the report</span>
            <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" />
          </label>
          <p className="note machine">We send the link to our server, which reads the page itself and doesn't keep it. Pasted text never leaves this browser.</p>
          <div className="add-actions">
            <button type="button" className="btn btn-primary" disabled={!!busy || !url.trim()} onClick={readLink}>
              Read it
            </button>
          </div>
        </>
      )}
      {mode !== 'link' && (
        <>
          <label className="field">
            <span>Image, clip or PDF (you can also drop or paste one here)</span>
            <input type="file" disabled={!!busy} accept={ACCEPT} onChange={e => {
              pick(e.currentTarget.files?.[0])
              e.currentTarget.value = ''
            }} />
          </label>
          {file && <p className="note">Ready to send: {file.name}, {(file.size / 1024).toFixed(0)} KB.</p>}
          {!(file && isPdf(file.type)) && (
            <label className="field">
              <span>Caption or claimed context (optional)</span>
              <input value={caption} disabled={!!busy} onChange={(e) => setCaption(e.target.value)} />
            </label>
          )}
          <p className="note machine">We send an image or clip to Google's Gemini model to read it. A PDF is sent to our server, which reads its text and doesn't keep the file. A scanned PDF with no text layer comes back empty, so paste the text instead. Pasted text never leaves this browser.</p>
          <div className="add-actions">
            <button type="button" className="btn btn-primary" disabled={!!busy || !file} onClick={readFile}>
              Read it
            </button>
          </div>
        </>
      )}
      {busy && <p className="note">{busy}</p>}
      {message && (
        <p role="alert" className="note">
          {message}
        </p>
      )}
    </div>
  )
}
