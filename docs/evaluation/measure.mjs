// FICTIONAL EXERCISE. Run from any directory after npm ci in app/.
// Use the same public case/state functions as the UI, without changing its live log.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { isDeepStrictEqual as equal } from 'node:util'

const root = fileURLToPath(new URL('../../app/', import.meta.url))
const require = createRequire(new URL('../../app/package.json', import.meta.url))
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
const mode = process.argv[2] ?? 'report'
if (!['report', 'register-1', 'register-2', 'register-3'].includes(mode)) {
  throw new Error('Use report or register-1, register-2, register-3')
}

function printRegister(question, items) {
  console.log('FICTIONAL EXERCISE\n' + question)
  for (const item of items) {
    const fields = [item.id, item.time, item.type, item.source.name, item.source.reliability, item.handle, item.url]
    console.log('\n' + fields.filter(Boolean).join(' | ') + '\n' + item.text)
  }
  console.log('\nFICTIONAL EXERCISE')
}

const { createServer } = await import(pathToFileURL(require.resolve('vite')).href)
const server = await createServer({
  root, configFile: false, appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})

try {
  const { echoCase, presetItems } = await server.ssrLoadModule('/src/case/index.ts')
  const { view } = await server.ssrLoadModule('/src/state/log.ts')
  const at = Date.parse('2026-12-12T10:34:00Z')
  const citations = p => p.text.match(/E-\d{3,}/g) ?? []
  const finding = (v, id = 'C1') => v.assessment.findings.find(f => f.claimId === id)
  const counts = f => [f.mentions.length, f.tracedOrigins, f.unresolvedLinks]
  const exclude = { kind: 'exclude', itemId: 'E-001' }
  const restore = { kind: 'restore', itemId: 'E-001' }
  const approve = v => ({ kind: 'approve', signature: v.signature })

  // A new session is a fresh replay, with fixed clocks to make comparisons reproducible.
  function session(file = echoCase) {
    const entries = []
    let current = view(file, entries)
    return (action) => {
      if (!action) return current
      const now = new Date(at + entries.length * 60000)
      let act = action
      if (action === 'undo') {
        act = { kind: 'undo', target: entries.at(-1).id }
      } else if (typeof action === 'string') {
        const preset = file.presets.find(p => p.id === action)
        if (!preset) throw new Error('Missing case preset ' + action)
        const items = presetItems(file, preset, current.derived.items, now)
        act = { kind: 'add', items, label: preset.logLabel }
      }
      entries.push({ id: entries.length + 1, at: now.toISOString(), initials: 'AJ', act })
      current = view(file, entries)
      return current
    }
  }

  const run = session()
  const opening = run()
  // Inspect the link in the trace. Selecting it on screen is a separate UI check.
  const inspected = run()
  const link = finding(inspected).links.find(l => l.from === 'E-017' && l.to === 'E-001' && l.kind === 'explicit')
  const excluded = run(exclude)
  const undone = run('undo')
  const copies = run('copies')
  const excludedAgain = run(exclude)
  const restored = run(restore)
  const filed = run('statement')
  const withdrawn = run('undo')
  const first = session()('statement')
  const states = [opening, inspected, excluded, undone, copies, excludedAgain, restored, filed, withdrawn, first]

  const afterApproval = preset => {
    const act = session()
    const signed = act(approve(act()))
    if (!signed.approved) throw new Error('Could not approve opening brief')
    return act(preset)
  }
  const diff = (a, b) => [...new Set([...a.brief, ...b.brief].map(p => p.key))].filter(key =>
    a.brief.find(p => p.key === key)?.text !== b.brief.find(p => p.key === key)?.text)
  const levels = v => v.assessment.findings.map(f => f.confidence.level)
  const toRow = (v, i) => {
    const ids = new Set(v.derived.items.map(item => item.id))
    return {
      step: i + 1, inbox: v.derived.items.length,
      allegation: counts(finding(v)), replacement: counts(finding(v, 'C2')),
      dependentOnExcluded: finding(v).dependOnExcluded.length,
      missingCitations: v.brief.flatMap(citations).filter(id => !ids.has(id)),
    }
  }

  // Controls have their own records. No source relationship is supplied to the engine.
  const record = (n, type, text) => ({
    id: 'E-' + (100 + n), type, text, time: new Date(at + n * 1000).toISOString(),
    source: { name: 'Exercise unit ' + n, reliability: 'B' },
  })
  const input = items => ({ ...echoCase, items })
  function repeat(type, text, n) {
    const original = { ...record(1, type, text), url: 'registry.example/notice' }
    const shares = Array.from({ length: n }, (_, i) => record(i + 2, 'social', text + ' See ' + original.url))
    return [original, ...shares]
  }
  const reports = repeat('article', 'The staff portal may have been compromised.', 19)
  const observations = ['North', 'South', 'West'].map((unit, i) =>
    record(i + 1, 'internal', unit + ' office observed unauthorised access to the staff portal before the morning shift.'))
  const notice = repeat('statement', 'The Registry has scheduled a replacement staff portal for next month.', 10)
  const one = session(input(notice.slice(0, 1)))()
  const shared = session(input(notice))()
  const describe = f => ({
    counts: counts(f),
    origins: f.origins.filter(o => o.counted).map(o => o.id),
    copies: f.origins.flatMap(o => o.copies).length,
  })
  const confidence = (claimId, level) => session()({
    kind: 'confidence', claimId, claimShort: finding(opening, claimId).short, level,
  })
  const secondReceipt = record(1, 'internal', 'A second office received a message announcing a replacement staff portal. Authorisation is unknown.')
  const decision = v => ({
    judgement: v.brief.find(p => p.key === 'judgement').text,
    action: v.assessment.nextAction,
    openGaps: v.assessment.findings.flatMap(f => f.gaps.filter(g => g.open).map(g => g.text)),
  })
  const statementOnly = session()
  statementOnly('statement')
  const repost = record(1, 'social', 'I heard that Northbridge Registry has authorised no replacement staff portal.')
  const reportedDenial = session(input([...echoCase.items, repost]))
  const unverified = reportedDenial()
  reportedDenial('statement')
  const withdrawnDenial = reportedDenial('undo')

  // Consult the separate key only after the inputs have been processed.
  const key = JSON.parse(readFileSync(new URL('../../app/src/case/answer-key.json', import.meta.url), 'utf8'))
  const expected = Object.entries(key.directReferences).flatMap(([from, ids]) => ids.map(id => from + '>' + id))
  const edges = opening.assessment.findings.flatMap(f => f.links.filter(l => l.kind === 'explicit'))
  const observed = new Set(edges.map(l => l.from + '>' + l.to))
  const report = {
    commit: git('rev-parse', 'HEAD'),
    appTree: git('rev-parse', 'HEAD:app'),
    appClean: !git('status', '--porcelain', '--', '.'),
    states: states.map(toRow),
    explicitLinks: {
      expected: expected.length, found: observed.size,
      missing: expected.filter(pair => !observed.has(pair)),
      extra: [...observed].filter(pair => !expected.includes(pair)),
    },
    explicitReferenceFromE017: link?.to ?? null,
    unresolved: finding(opening).unresolved.map(l => l.from),
    copies: {
      changedParagraphs: diff(undone, copies),
      sameJudgement: undone.assessment.judgement === copies.assessment.judgement,
      sameCitations: equal(undone.brief.map(citations), copies.brief.map(citations)),
      sameLevels: equal(levels(undone), levels(copies)),
      sameAction: undone.assessment.nextAction === copies.assessment.nextAction,
      approvalRetained: afterApproval('copies').approved,
    },
    intervention: {
      otherFindingUnchanged: equal(finding(opening, 'C2'), finding(excluded, 'C2')) && equal(finding(copies, 'C2'), finding(excludedAgain, 'C2')),
      undoRecorded: undone.derived.undone.has(1),
      originalRestored: equal(opening.assessment, undone.assessment) && equal(copies.assessment, restored.assessment),
      allegationUnchanged: equal(finding(restored), finding(filed)),
      noStaleStatement: equal(withdrawn.brief, restored.brief) && !withdrawn.brief.flatMap(citations).includes('E-025'),
      sameAdviceEitherOrder: filed.assessment.nextAction === first.assessment.nextAction && filed.assessment.judgement === first.assessment.judgement,
      statementClearsApproval: !afterApproval('statement').approved,
      before: decision(opening), after: decision(filed),
    },
    controls: {
      twenty: describe(finding(session(input(reports))())),
      three: describe(finding(session(input(observations))())),
      shared: describe(finding(shared, 'C2')),
      sameAdvice: one.assessment.nextAction === shared.assessment.nextAction,
      sameLevels: equal(levels(one), levels(shared)),
      sharedDecision: decision(shared),
    },
    evidenceChallenges: {
      moderateAllegation: decision(confidence('C1', 'moderate')),
      highReplacement: decision(confidence('C2', 'high')),
      receiptWithoutDenial: decision(session(input([...echoCase.items, secondReceipt]))()),
      denialWithoutReceipt: decision(statementOnly({ kind: 'exclude', itemId: 'E-023' })),
      socialReportOnly: decision(unverified),
      socialReportAfterUndo: decision(withdrawnDenial),
    },
  }

  if (mode === 'report') console.log(JSON.stringify(report, null, 2))
  else {
    const snapshot = { 'register-1': opening, 'register-2': copies, 'register-3': filed }[mode]
    printRegister(echoCase.question, snapshot.derived.items)
  }
} finally {
  await server.close()
}
