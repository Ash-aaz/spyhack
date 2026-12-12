const COLUMNS = ['text', 'source', 'type', 'reliability', 'url', 'handle', 'time']

function invalidRow(row: number, reason: string): never {
  if (row === 1) throw new Error('CSV header ' + reason)
  // The editor indexes records from zero and excludes the header.
  throw Object.assign(new Error('CSV row ' + row + ' ' + reason), { recordIndex: row - 2 })
}

/** Yield logical rows so the header and each row's width are checked before reading the next one. */
function* csvRows(csv: string): Generator<string[]> {
  let row = 1
  let cells: string[] = []
  let field = ''
  let state: 'plain' | 'quoted' | 'closed' = 'plain'

  for (let i = 0; i <= csv.length; i++) {
    // Treat EOF as a line break so the last row needs no special handling.
    const char = csv[i] ?? '\n'
    if (state === 'quoted') {
      if (char !== '"') {
        field += char
      } else if (csv[i + 1] === '"') {
        field += '"'
        i++
      } else {
        state = 'closed'
      }
      continue
    }

    const lineBreak = char === '\r' || char === '\n'
    if (!lineBreak && char !== ',') {
      if (state === 'closed') invalidRow(row, 'has characters after a quoted field.')
      if (char === '"') {
        if (field) invalidRow(row, 'contains an unexpected quote.')
        state = 'quoted'
      } else {
        field += char
      }
      continue
    }

    if (char === '\r' && csv[i + 1] === '\n') i++
    // Ignore blank lines. A quoted empty field still counts as a record.
    if (lineBreak && !cells.length && !field && state === 'plain') continue
    cells.push(field)
    field = ''
    state = 'plain'
    if (lineBreak) {
      yield cells
      cells = []
      row++
    }
  }
  if (state === 'quoted') invalidRow(row, 'has an unclosed quote.')
}

function readHeaders(cells: string[]): string[] {
  const headers = cells.map(cell => cell.trim().toLowerCase())
  if (!headers.includes('text') || headers.some(name => !COLUMNS.includes(name))) {
    throw new Error('CSV needs a text column. Supported headers are ' + COLUMNS.join(', ') + '.')
  }
  if (new Set(headers).size !== headers.length) throw new Error('CSV headers must be unique.')
  return headers
}

/** Decode the table first. Record values use the same validation as text and JSON imports. */
export function csvRecords(text: string): Record<string, string>[] {
  const records: Record<string, string>[] = []
  let headers: string[] | undefined
  for (const cells of csvRows(text.replace(/^\uFEFF/, ''))) {
    if (!headers) {
      headers = readHeaders(cells)
      continue
    }
    if (cells.length !== headers.length) {
      invalidRow(records.length + 2, 'must contain ' + headers.length + ' fields.')
    }
    records.push(Object.fromEntries(headers.map((name, index) => [name, cells[index]])))
  }
  return records
}
