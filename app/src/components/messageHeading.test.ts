import { describe, expect, it } from 'vitest'
import { echoCase } from '../case'
import { extractReferences } from '../engine/references'
import { messageHeading } from './messageHeading'

const article = echoCase.items.find(item => item.id === 'E-001')!
const read = (text: string, name = '[unknown]') =>
  messageHeading({ ...article, text, source: { ...article.source, name } })

describe('messageHeading', () => {
  it('shows the Wire North headline once and keeps the Gazette reference in the body', () => {
    const original = article.text
    const { sender, subject, body } = messageHeading(article)
    expect(sender).toBe('Wire North')
    expect(subject).toBe('Northbridge staff portal may have been compromised')
    expect(subject + '\n\n' + body).toBe(original)
    expect(article.text).toBe(original)
    const link = extractReferences(echoCase.items).find(link => link.from === 'E-001' && link.to === 'E-003')!
    expect(body).toContain(link.matches[0])
  })

  it('keeps the other headers, line endings and repeated subject in the body', () => {
    const headers = 'From: Desk\r\nTo: Editors\r\n'
    const body = '\r\nSubject: Report\r\nReport\r\n  Details  '
    expect(read(headers + 'Subject: Report\r\n' + body)).toEqual({
      sender: 'Desk', subject: 'Report', body: headers + body,
    })
  })

  it('promotes the actual subject field when its value matches an earlier line', () => {
    expect(read('From: Desk\nSubject: From: Desk\n\nDetails')).toEqual({
      sender: 'Desk', subject: 'From: Desk', body: 'From: Desk\n\nDetails',
    })
  })

  it('reads a subject-like line after a blank as literal message text', () => {
    expect(read('From: Desk\n \nSubject: Quoted\nFrom: Someone else\nDetails')).toEqual({
      sender: 'Desk', subject: 'Subject: Quoted', body: 'From: Desk\n \nFrom: Someone else\nDetails',
    })
  })

  it('keeps a one-line message visible once, even without a sender', () => {
    expect(read('Only line')).toEqual({ sender: 'Unknown sender', subject: 'Only line', body: '' })
  })

  it('uses the filed sender and leaves a header-only message intact', () => {
    const text = 'From: Office\nSubject: \n'
    expect(read(text, 'Archive')).toEqual({ sender: 'Archive', subject: 'No subject', body: text })
  })

  it('moves only the first meaningful line, keeping any later matches', () => {
    expect(read('\n  Headline  \r\n\r\nFirst\r\nHeadline\nLast').body).toBe('First\r\nHeadline\nLast')
  })
})
