import type { Item } from '../engine/types'

/** Derive a reading title without editing the evidence or losing mail headers. */
export function messageHeading(item: Item): { sender: string; subject: string; body: string } {
  const { text } = item
  const name = item.source.name.trim()
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
  const headers = /^(?:from|to|cc|bcc|date|sent|subject|reply-to):/i
  const first = lines.findIndex(line => !headers.test(line))
  const mail = lines.slice(0, first < 0 ? lines.length : first)
  const from = mail.find(line => /^from:/i.test(line))?.slice('from:'.length).trim()
  const sender = name && name !== '[unknown]' ? name : from || 'Unknown sender'
  const explicit = mail.find(line => /^subject:/i.test(line))?.slice('subject:'.length).trim()
  const subject = explicit || lines[first] || lines[0] || 'No subject'

  // Only a standalone original headline may move out of the body. A preview
  // of a single-line report or a Subject field is never grounds to cut text.
  const headline = /^([^\r\n]+)\r?\n(?:[ \t]*\r?\n)+/.exec(text)
  const body = headline && headline[1] === subject ? text.slice(headline[0].length) : text
  return { sender, subject, body }
}
