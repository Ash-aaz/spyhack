import type { Report } from '../engine/types.ts'
import { NO_SOURCE } from '../engine/types.ts'
import type { ExtractResult } from './model.ts'

const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

/** Turn the model's extract result into a report ready to file. The text is read by our rules like any pasted text. */
export function reportFromExtract(r: ExtractResult, model: string, from: { url?: string; caption?: string; mime?: string; thumb?: string }): Omit<Report, 'id'> {
  const source = [r.publisher, r.date].filter(Boolean).join(', ') || (from.url ? host(from.url) : '') || NO_SOURCE
  const text = (r.text ?? '').trim()
  const titled = r.title && text && !text.startsWith(r.title) ? `${r.title}\n${text}` : text
  return {
    source,
    url: from.url ?? '',
    text: titled,
    origin: from.url ? 'link' : 'media',
    extracted: {
      description: r.description ?? '',
      title: r.title,
      publisher: r.publisher,
      date: r.date,
      notes: Array.isArray(r.notes) ? r.notes : [],
      model,
      caption: from.caption,
      mime: from.mime,
      thumb: from.thumb,
    },
  }
}

/** What a PDF's description says. The server reads the PDF's own text layer; no model is involved. */
export const PDF_DESCRIPTION = 'Read directly from the PDF file by our server. No model was involved.'

/** Turn the server's PDF reading into a report, filed the same way as a link's text. The title, if any, is the source name. */
export function reportFromPdf(r: ExtractResult, model: string, fileName?: string): Omit<Report, 'id'> {
  const text = (r.text ?? '').trim()
  return {
    source: r.title?.trim() || fileName || NO_SOURCE,
    url: '',
    text,
    origin: 'media',
    extracted: {
      description: PDF_DESCRIPTION,
      title: r.title,
      notes: Array.isArray(r.notes) ? r.notes : [],
      model,
      mime: 'application/pdf',
    },
  }
}
