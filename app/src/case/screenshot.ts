/** Read a screenshot of a social media post. The image goes to Google's Gemini model through our server. */
const MAX_BYTES = 3 * 1024 * 1024
const TYPES = ['image/png', 'image/jpeg', 'image/webp']

export type PostRecord = { text: string; source?: string; handle?: string; type: 'social' }

export function isScreenshot(file: File) {
  return TYPES.includes(file.type.toLowerCase()) || /\.(png|jpe?g|webp)$/i.test(file.name)
}

/** One line per record: a screenshot's line breaks would otherwise split it into several records. */
export function recordFromPost(result: { text?: unknown; post?: unknown; author?: unknown; handle?: unknown; publisher?: unknown }): PostRecord {
  const str = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '')
  const text = str(result.post) || str(result.text)
  if (!text) throw new ScreenshotError("We couldn't read any words in that image. Paste the text of the post instead.")
  // Use the handle the model reported, or failing that the first @handle written in the image.
  const handle = /^@[A-Za-z0-9_.]{1,40}$/.test(str(result.handle)) ? str(result.handle) : /@[A-Za-z0-9_.]{2,40}/.exec(text)?.[0]
  const source = str(result.author) || handle || str(result.publisher) || undefined
  return { text: text.slice(0, 4000), type: 'social', ...(source && { source: source.slice(0, 100) }), ...(handle && { handle }) }
}

export async function readScreenshot(file: File, signal?: AbortSignal): Promise<PostRecord> {
  if (!isScreenshot(file)) throw new Error('Choose a PNG, JPEG or WebP image.')
  if (!file.size) throw new Error('This image is empty. Choose another file.')
  if (file.size > MAX_BYTES) throw new Error('Choose an image of 3 MB or less.')
  if (location.protocol === 'file:') throw new Error('Reading a screenshot needs the online desk. Paste the text instead.')
  signal?.throwIfAborted()
  const bytes = new Uint8Array(await file.arrayBuffer())
  const chunks: string[] = []
  for (let i = 0; i < bytes.length; i += 16384) chunks.push(String.fromCharCode(...bytes.subarray(i, i + 16384)))
  const mime = TYPES.includes(file.type.toLowerCase()) ? file.type.toLowerCase() : /\.png$/i.test(file.name) ? 'image/png' : /\.webp$/i.test(file.name) ? 'image/webp' : 'image/jpeg'
  const controller = new AbortController()
  const cancel = () => controller.abort()
  signal?.addEventListener('abort', cancel, { once: true })
  const timer = setTimeout(cancel, 40000)
  try {
    const base = (import.meta.env.VITE_API_BASE ?? '').replace(/\/$/, '')
    const response = await fetch(base + '/api/model/', {
      method: 'POST', credentials: 'omit', redirect: 'error', signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task: 'extract', media: { mime_type: mime, data: btoa(chunks.join('')) }, caption: 'A screenshot of a social media post.' }),
    })
    const body = await response.json()
    if (!response.ok || body?.ok !== true) {
      const reason = typeof body?.reason === 'string' ? body.reason.trim().split(/\r?\n/)[0].slice(0, 240) : ''
      throw new ScreenshotError(reason || 'The model could not read this image. Paste the text of the post instead.')
    }
    return recordFromPost(body.result ?? {})
  } catch (error) {
    signal?.throwIfAborted()
    if (error instanceof ScreenshotError) throw error
    if (controller.signal.aborted) throw new Error('Reading the screenshot took too long. Try again or paste the text.')
    throw new Error('The screenshot reader is unavailable. Try again or paste the text.')
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', cancel)
  }
}

class ScreenshotError extends Error {}
