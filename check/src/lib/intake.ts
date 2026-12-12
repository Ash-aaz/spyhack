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
