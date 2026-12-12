import { useEcho } from './state/useEcho'

// Placeholder shell. The screens land in the next commit.
export default function App() {
  const echo = useEcho()
  return (
    <div className="bg-sheet p-4 typed">
      <p className="stamp">FICTIONAL EXERCISE</p>
      <p>{echo.caseFile.question}</p>
      {echo.current.assessment.findings.map((f) => (
        <p key={f.claimId}>
          {f.short}: {f.mentions.length} mentions, {f.tracedOrigins} traced origins, {f.unresolvedLinks} unresolved links
        </p>
      ))}
    </div>
  )
}
