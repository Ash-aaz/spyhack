import { describe, expect, it } from 'vitest'
import { isScreenshot, recordFromPost } from './screenshot'

describe('screenshots of posts', () => {
  it('turns a read post into one social record with its account', () => {
    expect(recordFromPost({ post: 'College is selling the east car park.\n\nShare before this gets taken down.', author: 'Tidewater Student Voice', handle: '@tw_student_voice', text: 'ignored when post is present' }))
      .toEqual({ text: 'College is selling the east car park. Share before this gets taken down.', type: 'social', source: 'Tidewater Student Voice', handle: '@tw_student_voice' })
  })
  it('falls back to all visible text and leaves out a handle that is not one', () => {
    expect(recordFromPost({ text: 'A post with no account shown', handle: 'not a handle' })).toEqual({ text: 'A post with no account shown', type: 'social' })
  })
  it('refuses an image with no words', () => {
    expect(() => recordFromPost({ text: '  ', post: '' })).toThrow(/couldn\'t read any words/)
  })
  it('recognises image files by type or name', () => {
    expect(isScreenshot(new File(['x'], 'post.PNG', { type: '' }))).toBe(true)
    expect(isScreenshot(new File(['x'], 'case.json', { type: 'application/json' }))).toBe(false)
  })
})
