/** The one server endpoint for the Gemini model. Every failure becomes { ok: false, reason }. */
export interface ExtractResult {
  text: string
  description: string
  title?: string
  publisher?: string
  date?: string
  notes: string[]
}

export type SourceStatus = 'found' | 'different' | 'not_found'
export type ClaimStatus = 'supported' | 'disputed' | 'not_found'
export interface WebLink {
  url: string
  title: string
}
export interface VerifyResult {
  sources: { name: string; status: SourceStatus; evidence: string; links: WebLink[] }[]
  claim: { status: ClaimStatus; evidence: string; links: WebLink[] }
  searched?: { where: string; results: number; reached: boolean }
}

export type ModelReply<T> = { ok: true; model: string; result: T } | { ok: false; reason: string }

export const FALLBACK = "We couldn't reach the model, so this is the reading from our rules only."
export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024
export const TIMEOUT_MS = 25_000

type Fetch = (input: string, init?: RequestInit) => Promise<Response>

const base = (): string => {
  try {
    return (import.meta.env?.VITE_API_BASE as string | undefined) ?? ''
  } catch {
    return ''
  }
}

export async function callModel<T>(payload: unknown, fetchImpl: Fetch = fetch, timeoutMs = TIMEOUT_MS): Promise<ModelReply<T>> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetchImpl(`${base()}/api/model/`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctrl.signal })
    let body: unknown
    try {
      body = await res.json()
    } catch {
      return { ok: false, reason: `The model service answered with something that wasn't JSON (status ${res.status}).` }
    }
    const b = body as { ok?: boolean; reason?: string; model?: string; result?: T }
    if (b && b.ok === true && b.result !== undefined) return { ok: true, model: b.model ?? '[model not named]', result: b.result }
    return { ok: false, reason: typeof b?.reason === 'string' ? b.reason : `The model service returned an error (status ${res.status}).` }
  } catch (e) {
    return { ok: false, reason: ctrl.signal.aborted ? 'The model took longer than 25 seconds to answer.' : `The request failed (${e instanceof Error ? e.message : 'network error'}).` }
  } finally {
    clearTimeout(timer)
  }
}

const IMAGE = ['image/png', 'image/jpeg', 'image/webp']
const CLIP = ['video/mp4', 'video/webm', 'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/wave']
const PDF = ['application/pdf']
export const ACCEPT = [...IMAGE, ...CLIP, ...PDF, '.pdf'].join(',')
export const isImage = (mime: string) => IMAGE.includes(mime)
export const isPdf = (mime: string) => PDF.includes(mime)

/** Why a file can't be sent, or undefined if it can. */
export function fileProblem(mime: string, size: number): string | undefined {
  if (![...IMAGE, ...CLIP, ...PDF].includes(mime)) return `We can only read PNG, JPEG or WebP images, MP4, WebM, MP3 or WAV clips and PDFs, and this file is ${mime || 'of an unknown type'}.`
  if (size > MAX_UPLOAD_BYTES) return `This file is ${(size / 1024 / 1024).toFixed(1)} MB, but we can only send files under 3 MB to the model, so please use a smaller or shorter version.`
  return undefined
}
