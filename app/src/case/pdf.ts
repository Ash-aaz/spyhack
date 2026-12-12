/** Upload only a selected PDF. Other Registry imports stay local. */
const MAX_BYTES = 3 * 1024 * 1024
const SCANNED = 'No text was found. Choose a PDF with a text layer or paste the report.'

export function isPdf(file: File) {
  return /\.pdf$/i.test(file.name) || file.type.toLowerCase() === 'application/pdf'
}

export async function readPdf(file: File, signal?: AbortSignal): Promise<string> {
  if (!isPdf(file)) throw new Error('Choose a PDF file.')
  if (!file.size) throw new Error('This PDF is empty. Choose another file.')
  if (file.size > MAX_BYTES) throw new Error('Choose a PDF of 3 MB or less.')
  if (location.protocol === 'file:') throw new Error('PDF import needs the online desk. Paste the text instead.')
  signal?.throwIfAborted()
  const bytes = new Uint8Array(await file.arrayBuffer())
  signal?.throwIfAborted()
  if (!new TextDecoder().decode(bytes.subarray(0, 1024)).includes('%PDF-')) {
    throw new Error('This file does not look like a PDF. Choose another file.')
  }
  const chunks: string[] = []
  for (let i = 0; i < bytes.length; i += 16384) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + 16384)))
  }
  const controller = new AbortController()
  const cancel = () => controller.abort()
  signal?.addEventListener('abort', cancel, { once: true })
  const timer = setTimeout(cancel, 25000)
  try {
    const base = (import.meta.env.VITE_API_BASE ?? '').replace(/\/$/, '')
    const response = await fetch(base + '/api/model/', {
      method: 'POST', credentials: 'omit', redirect: 'error', signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task: 'extract', media: { mime_type: 'application/pdf', data: btoa(chunks.join('')) } }),
    })
    const body = await response.json()
    if (!response.ok || body?.ok !== true) {
      const reason = typeof body?.reason === 'string' ? body.reason.trim().split(/\r?\n/)[0].slice(0, 240) : ''
      throw new PdfError(reason || 'The server could not read this PDF. Paste the text instead.')
    }
    if (typeof body.result?.text !== 'string' || !body.result.text.trim()) throw new PdfError(SCANNED)
    return body.result.text
  } catch (error) {
    signal?.throwIfAborted()
    if (error instanceof PdfError) throw error
    if (controller.signal.aborted) throw new Error('Reading the PDF timed out. Try a smaller file or paste the text.')
    throw new Error('The PDF reader is unavailable. Please retry or paste the text.')
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', cancel)
  }
}

class PdfError extends Error {}
