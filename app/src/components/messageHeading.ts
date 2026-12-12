import type { Item } from '../engine/types'

/** Move one line into the reading title without changing the filed evidence. */
export function messageHeading(item: Item): { sender: string; subject: string; body: string } {
  const name = item.source.name.trim()
  const lines = item.text.split(/(?<=\n)/)
  let from = ''
  let subject = ''
  let titleLine = -1
  let inHeaders = true

  for (const [index, line] of lines.entries()) {
    const header = inHeaders && /^(from|to|cc|bcc|date|sent|subject|reply-to):(.*)$/i.exec(line.trim())
    if (header) {
      const field = header[1].toLowerCase()
      if (field === 'from' && !from) from = header[2].trim()
      if (field === 'subject' && !subject && header[2].trim()) {
        subject = header[2].trim()
        titleLine = index
      }
      continue
    }

    // A blank line ends the headers, even if the body starts with "Subject:".
    inHeaders = false
    if (subject) break
    if (line.trim()) {
      subject = line.trim()
      titleLine = index
      break
    }
  }

  const sender = name && name !== '[unknown]' ? name : from || 'Unknown sender'
  if (titleLine < 0) return { sender, subject: 'No subject', body: item.text }
  lines.splice(titleLine, 1)
  const body = lines.join('').replace(/^(?:[ \t]*\r?\n)+/, '')
  return { sender, subject, body }
}
