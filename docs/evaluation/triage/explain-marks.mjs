#!/usr/bin/env node
// Written AFTER the sealed run, from reading triage/src/rules.ts at 725813a. Not used for scoring.
//   node explain-marks.mjs heldout.json score-result.json output.json
// re-implementation of compare() from rules.ts, for explaining misses only
import { readFileSync } from 'node:fs';
const [inp, sc, out] = process.argv.slice(2);
const rows = new Map(JSON.parse(readFileSync(inp)).map(r => [r.id, r]));
const host = v => { const n = v.toLowerCase().replace(/\.$/, ''); const p = n.split('.'); if (n.length > 253 || p.length < 2 || !/^[a-z]{2,63}$/.test(p.at(-1))) return ''; return p.every(x => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(x)) ? n : ''; };
const mailbox = v => { const p = v.trim().split('@'); const l = p[0]; if (p.length !== 2 || !/^[a-zA-Z0-9_+.-]{1,64}$/.test(l) || /^\.|\.\.|\.$/.test(l)) return ''; const d = host(p[1]); return d ? l + '@' + d : ''; };
const dest = v => { const r = v.trim(); if (/\s|\\/.test(r)) return ''; return host(r.replace(/^https?:\/\//i, '').split(/[/?#]/, 1)[0]); };
const words = r => new Set(((r.subject || r.text).toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(w => w.length >= 3).slice(0, 40));
const sig = r => ({ s: mailbox(r.sender), d: dest(r.destination), w: words(r) });
const cmp = (a, b) => { const m = []; if (a.s && a.s === b.s) m.push('sender'); if (a.d && a.d === b.d) m.push('destination'); let c = 0; for (const w of a.w) if (b.w.has(w)) c++; const u = a.w.size + b.w.size - c; if (c >= 3 && 3 * c >= 2 * u) m.push('wording'); return m; };
const s = JSON.parse(readFileSync(sc)); const hist = {};
for (const p of s.missedMerges.pairs) { const [a, b] = p.split('-').map(Number); const m = cmp(sig(rows.get(a)), sig(rows.get(b))); console.log('missed', p, m.join('+') || 'none'); hist['missed ' + m.length] = (hist['missed ' + m.length] || 0) + 1; }
const o = JSON.parse(readFileSync(out));
for (const g of o.groups) for (let i = 0; i < g.ids.length; i++) for (let j = i + 1; j < g.ids.length; j++) { const m = cmp(sig(rows.get(g.ids[i])), sig(rows.get(g.ids[j]))); hist['joined ' + m.length] = (hist['joined ' + m.length] || 0) + 1; }
console.log(hist);
