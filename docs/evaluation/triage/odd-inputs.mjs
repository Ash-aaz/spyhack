#!/usr/bin/env node
// Odd-input runs for the blind evaluation of ECHO Triage. Plain Node, no dependencies.
//   node odd-inputs.mjs /path/to/triage  > odd-results.json
// Each case is piped to `npm run --silent evaluate` with a 20 s timeout. Most cases carry one valid
// control row (id 2) so we can see whether only the odd row or the whole batch is refused.
import { spawnSync } from 'node:child_process';

const dir = process.argv[2];
const ok = (id, extra = {}) => ({ id, channel: 'Email', impact: 'unknown', subject: 'Test subject', sender: 'a@b.example', destination: 'b.example/x', text: 'A report.', ...extra });
const control = ok(2, { subject: 'Control row', sender: 'control@c.example', destination: 'c.example/ok' });
const many = Array.from({ length: 500 }, (_, i) => ok(i + 1, {
  impact: i === 250 ? 'paid' : i % 5 === 0 ? 'opened' : 'unknown', // 37 campaigns, one paid report (id 251)
  sender: `s${i % 37}@camp${i % 37}.example`, destination: `camp${i % 37}.example/p`, subject: `Notice ${i % 37}`, text: `Report number ${i} about campaign ${i % 37}.`,
}));

const cases = [
  ['empty array', '[]'],
  ['empty stdin', ''],
  ['not JSON', 'this is not json {'],
  ['object instead of array', JSON.stringify(ok(1))],
  ['empty text', JSON.stringify([ok(1, { text: '' }), control])],
  ['missing fields (only id and text)', JSON.stringify([{ id: 1, text: 'Only id and text.' }, control])],
  ['duplicated id', JSON.stringify([ok(1), ok(1, { subject: 'Other', sender: 'z@z.example', destination: 'z.example' }), control])],
  ['id 0', JSON.stringify([ok(0), control])],
  ['id 1000', JSON.stringify([ok(1000), control])],
  ['id as string "5"', JSON.stringify([ok('5'), control])],
  ['unknown channel "Fax"', JSON.stringify([ok(1, { channel: 'Fax' }), control])],
  ['unknown impact "clicked"', JSON.stringify([ok(1, { impact: 'clicked' }), control])],
  ['50,000-character text', JSON.stringify([ok(1, { text: 'x'.repeat(50000) }), control])],
  ['HTML/script in text and subject', JSON.stringify([ok(1, { subject: '<img src=x onerror=alert(2)>', text: 'See <script>alert(1)</script> and <img src=x onerror="alert(3)">' }), control])],
  ['Polish and Arabic text', JSON.stringify([
    ok(1, { subject: 'Pilne: potwierdź dane do wypłaty', sender: 'kadry@plac-wyplaty.example', destination: 'plac-wyplaty.example/logowanie', text: 'Dostałam dziwny e-mail z prośbą o potwierdzenie danych konta. Kliknęłam link i wpisałam hasło.' }),
    ok(3, { subject: 'تحديث بيانات الراتب', sender: 'hr@rawatib-portal.example', destination: 'rawatib-portal.example/login', text: 'وصلتني رسالة تطلب تحديث بيانات الحساب المصرفي. أدخلت كلمة المرور.' }),
    control])],
  ['500 reports', JSON.stringify(many)],
  ['200 reports (the cap found by the 500 run)', JSON.stringify(many.slice(0, 200))],
  ['201 reports', JSON.stringify(many.slice(0, 201))],
];

const results = [];
for (const [name, input] of cases) {
  const t0 = process.hrtime.bigint();
  const r = spawnSync('npm', ['run', '--silent', 'evaluate'], { cwd: dir, input, timeout: 20000, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const ms = Number((process.hrtime.bigint() - t0) / 1000000n);
  let parsed = null; try { parsed = JSON.parse(r.stdout); } catch {}
  results.push({
    case: name, exit: r.status, signal: r.signal, timedOut: r.error?.code === 'ETIMEDOUT' || r.signal === 'SIGTERM', ms,
    jsonOut: parsed !== null,
    accepted: parsed?.accepted, rejected: parsed?.rejected, groupCount: parsed?.groups?.length,
    groups: parsed && parsed.groups.length <= 5 ? parsed.groups : undefined,
    firstGroups: parsed && parsed.groups.length > 5 ? parsed.groups.slice(0, 3) : undefined,
    stdoutHead: parsed ? undefined : r.stdout.slice(0, 400),
    stderrHead: r.stderr.slice(0, 400),
    stdoutBytes: r.stdout.length,
    rawHtmlInStdout: /<script>|<img /.test(r.stdout),
  });
}
console.log(JSON.stringify(results, null, 1));
