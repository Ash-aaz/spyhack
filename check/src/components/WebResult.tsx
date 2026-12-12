import { SOURCE_WORDS } from '../engine/decision.ts'
import type { VerifyResult } from '../lib/model.ts'

/** One source's web-search result. A model mark: violet, dashed and labelled, and it never changes a sentence's class. */
export function WebResult({ r }: { r: VerifyResult['sources'][number] }) {
  return (
    <div className="machine-box mt-1 px-2 py-1 font-form text-label">
      <div>Suggested by the model, from a web search: for {r.name}, {SOURCE_WORDS[r.status] ?? r.status}.</div>
      {r.evidence && <div>{r.evidence}</div>}
      {r.links?.length > 0 && (
        <ul>
          {r.links.slice(0, 3).map((l) => (
            <li key={l.url}>
              <a className="link" href={l.url} target="_blank" rel="noopener noreferrer">
                {l.title || l.url}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
