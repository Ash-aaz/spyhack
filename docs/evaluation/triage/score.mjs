#!/usr/bin/env node
// Scoring helpers for the blind evaluation of ECHO Triage. Plain Node, no dependencies.
//
//   node score.mjs score    answers.json output.json [heldout.json]  pair counts, wrong pairs, top group
//   node score.mjs shuffle  heldout.json SEED                         same reports, ids kept, array order shuffled
//   node score.mjs renumber heldout.json SEED OUT_INPUT OUT_MAP       same reports, new ids (map old->new written)
//   node score.mjs compare  outA.json outB.json [map.json]            identical partition and order? (map renames A ids)
import { readFileSync, writeFileSync } from 'node:fs';

const load = (p) => JSON.parse(readFileSync(p, 'utf8'));
const rng = (seed) => { let s = Number(seed) >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const shuffle = (arr, seed) => { const r = rng(seed); const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const groupOf = (groups) => { const m = new Map(); groups.forEach((g, i) => g.forEach((id) => m.set(id, i))); return m; };

function pairs(groups) {
  const out = new Set();
  for (const g of groups) { const s = [...g].sort((a, b) => a - b); for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) out.add(`${s[i]}-${s[j]}`); }
  return out;
}

const [cmd, ...args] = process.argv.slice(2);

if (cmd === 'score') {
  const ans = load(args[0]); const out = load(args[1]); const input = args[2] ? load(args[2]) : [];
  const byId = new Map(input.map((r) => [r.id, r]));
  const label = (id) => { const r = byId.get(id); return r ? `${id} [${r.subject || r.text.slice(0, 50)}] <${r.sender || '-'}> ${r.destination || '-'}` : String(id); };
  const toolGroups = out.groups.map((g) => g.ids);
  const toolIds = toolGroups.flat();
  const ansIds = ans.groups.flat();
  const missing = ansIds.filter((id) => !toolIds.includes(id));
  const tp = pairs(toolGroups); const ap = pairs(ans.groups);
  const falseM = [...tp].filter((p) => !ap.has(p));
  const missedM = [...ap].filter((p) => !tp.has(p));
  const ansOf = groupOf(ans.groups);
  const top = toolGroups[0] ? [...toolGroups[0]].sort((a, b) => a - b) : [];
  const expTop = [...ans.top].sort((a, b) => a - b);
  const res = {
    reportsIn: ansIds.length, reportsGrouped: toolIds.length, notGrouped: missing, rejected: out.rejected,
    toolGroupCount: toolGroups.length, answerGroupCount: ans.groups.length,
    falseMerges: { n: falseM.length, d: tp.size, pairs: falseM },
    missedMerges: { n: missedM.length, d: ap.size, pairs: missedM },
    topCorrect: JSON.stringify(top) === JSON.stringify(expTop),
    // for every expected multi-report campaign: the tool groups its reports landed in
    campaigns: ans.groups.filter((g) => g.length > 1).map((g) => {
      const toolOf = groupOf(toolGroups); const frags = {};
      for (const id of g) (frags[toolOf.get(id)] ||= []).push(id);
      const fragments = Object.values(frags);
      return { expected: g, fragments, fullyRecovered: fragments.length === 1 && toolGroups[toolOf.get(g[0])].length === g.length };
    }),
    firstThree: out.groups.slice(0, 3).map((g) => ({ ids: g.ids, level: g.level, decisive: g.decisive, reason: g.reason })),
  };
  console.log(JSON.stringify(res, null, 1));
  const describe = (list) => list.map((p) => { const [a, b] = p.split('-').map(Number); return `  ${p}: answer groups ${ansOf.get(a)} / ${ansOf.get(b)}\n    ${label(a)}\n    ${label(b)}`; }).join('\n');
  if (falseM.length) console.error('FALSE MERGES\n' + describe(falseM));
  if (missedM.length) console.error('MISSED MERGES\n' + describe(missedM));
} else if (cmd === 'shuffle') {
  process.stdout.write(JSON.stringify(shuffle(load(args[0]), args[1])) + '\n');
} else if (cmd === 'renumber') {
  const input = load(args[0]);
  const used = new Set(input.map((r) => r.id));
  // new ids drawn from 1..999 avoiding every old id, so a renamed id never collides with an old one
  const pool = shuffle([...Array(999).keys()].map((i) => i + 1).filter((i) => !used.has(i)), args[1]);
  const map = {}; input.forEach((r, i) => { map[r.id] = pool[i]; });
  writeFileSync(args[2], JSON.stringify(input.map((r) => ({ ...r, id: map[r.id] }))) + '\n');
  writeFileSync(args[3], JSON.stringify(map) + '\n');
} else if (cmd === 'compare') {
  const a = load(args[0]); const b = load(args[1]); const map = args[2] ? load(args[2]) : null;
  const ren = (id) => (map ? map[id] : id);
  const norm = (out, f) => out.groups.map((g) => ({ ids: g.ids.map(f).sort((x, y) => x - y), level: g.level, decisive: [].concat(g.decisive).map(f).sort((x, y) => x - y) }));
  const A = norm(a, ren); const B = norm(b, (x) => x);
  const sortedKey = (G) => G.map((g) => g.ids.join(',')).sort().join('|');
  const samePartition = sortedKey(A) === sortedKey(B);
  const sameOrder = JSON.stringify(A.map((g) => g.ids)) === JSON.stringify(B.map((g) => g.ids));
  const sameLevelsDecisive = JSON.stringify(A) === JSON.stringify(B);
  const sameTop = JSON.stringify(A[0]?.ids) === JSON.stringify(B[0]?.ids);
  console.log(JSON.stringify({ samePartition, sameOrder, sameTop, sameLevelsAndDecisive: sameLevelsDecisive, groupsA: A.length, groupsB: B.length }));
} else {
  console.error('usage: score|shuffle|renumber|compare (see header)'); process.exit(2);
}
