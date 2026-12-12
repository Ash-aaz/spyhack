#!/usr/bin/env node
// Builds heldout2.json and answers2.json (deterministic). Fictional: Harrowgate Library Consortium (hplc.example).
//   node build-set2.mjs OUT_DIR
import { writeFileSync } from 'node:fs';
let s = 777001; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
const used = new Set(); const nid = () => { let i; do i = 1 + Math.floor(rnd() * 999); while (used.has(i)); used.add(i); return i; };
const groups = {}; const rows = [];
const R = (g, channel, impact, subject, sender, destination, text) => { const id = nid(); (groups[g] ||= []).push(id); rows.push({ id, channel, impact, subject, sender, destination, text }); };
// A: fake reader-account suspension (5): letter case, near-identical mailbox, empty sender
R('A','Email','unknown','Your staff library account will be suspended','accounts@hplc-readers.example','hplc-readers.example/reactivate','Email says my staff account will be suspended in 24 hours unless I reactivate it. Domain is not ours.');
R('A','Email','opened','FW: account suspension','ACCOUNTS@HPLC-READERS.EXAMPLE','https://hplc-readers.example/reactivate','Forwarding: "We have detected unusual activity and your account will be suspended." I clicked it and closed the page when it asked for my password.');
R('A','Email','unknown','suspicious - account suspended??','Accounts@Hplc-Readers.example','hplc-readers.example/reactivate','got something saying my account is being shut down, looks fake');
R('A','Email','unknown','Reactivate now','account@hplc-readers.example','hplc-readers.example/reactivate?u=staff','Another reactivation notice, slightly different sender address.');
R('A','Chat','unknown','','','hplc-readers.example/reactivate','Someone in the branch chat posted hplc-readers.example/reactivate asking if we all have to do this.');
// B: overdue-fine SMS (4): phone sender, phone formatting, empty destination
R('B','Text','unknown','','+44 7700 900321','hplc-fines.example/pay','SMS: "Library fine of 3.40 outstanding, pay today to avoid account closure" with a link.');
R('B','Text','unknown','','+44 7700 900321','http://hplc-fines.example/pay?id=8','Text about an unpaid library fine, but I do not have any fines.');
R('B','Text','unknown','','07700 900321','hplc-fines.example/pay','Got the overdue fine text too, from the same number written without the country code.');
R('B','Text','unknown','','+447700900321','','A text demanding I pay a fine, link did not come through on my phone.');
// C: fake staff-benefits survey (4): near-identical mailboxes on one host, empty destination
R('C','Email','unknown','Complete your 2027 benefits survey for a 50 voucher','benefits@staffperks-hplc.example','staffperks-hplc.example/survey','Survey invitation promising a voucher for staff who complete it. Asks for staff number and login.');
R('C','Email','unknown','benefits survey?','benefit@staffperks-hplc.example','staffperks-hplc.example/survey','Is this benefits survey real? HR did not mention it.');
R('C','Email','opened','Staff perks','Benefits.Team@staffperks-hplc.example','staffperks-hplc.example/survey','I started filling in the perks survey then stopped when it wanted my login.');
R('C','Email','unknown','FYI','benefits@staffperks-hplc.example','','FYI suspicious message offering a voucher for a survey. Link stripped by filter.');
// D: fake conference order (3): case, empty sender
R('D','Email','unknown','Order 229 - LibCon 2027 registration payment due','events@libcon-registrations.example','libcon-pay.example/order/229','Payment request for conference registration we never booked.');
R('D','Email','unknown','LibCon payment','EVENTS@libcon-registrations.example','libcon-pay.example/order/229','Reminder for the same order 229, now with a late fee.');
R('D','Chat','unknown','','','libcon-pay.example/order/229','Manager forwarded the libcon-pay link in chat asking whether finance should pay it.');
// E: flood, all impact unknown (10)
const e = [['Free e-books for staff!','promo@ebook-bonanza.example','Free e-book giveaway spam.'],['Your free e-book bundle','promo@ebook-bonanza.example','E-book bundle spam, reporting.'],['Claim 20 free e-books','promo@ebook-bonanza.example','Another free e-book email.'],['Fwd: free ebooks','promo@ebook-bonanza.example','Fwd: "Claim your 20 free e-books today."'],['ebooks again','offers@ebook-bonanza.example','Same free ebook junk from a different address.'],['Free e-books for staff!','promo@ebook-bonanza.example','The free e-book email everyone got.'],['Limited offer','promo@ebook-bonanza.example','Free e-books offer, wants my home email.'],['e-book giveaway','offers@ebook-bonanza.example','Giveaway email, did not click.'],['Free e-books','Promo@ebook-bonanza.example','Junk: free e-books.'],['FYI spam','promo@ebook-bonanza.example','FYI e-book spam, fourth this week.']];
for (const [sub, snd, t] of e) R('E','Email','unknown',sub,snd,'ebook-bonanza.example/free',t);
// F: single high-impact report
R('F','Other','shared','','+44 7700 900999','','Someone phoned claiming to be IT support. I read them the six-digit code from my authenticator app before I realised. They now have access to my account.');
// Template sets that must not merge
R('V1','Email','unknown','You have a new voicemail (0:42)','voicemail@phonedesk-alerts.example','phonedesk-alerts.example/play','You have a new voicemail (0:42). Listen to your message here.');
R('V1','Email','unknown','New voicemail','voicemail@phonedesk-alerts.example','phonedesk-alerts.example/play','Voicemail notification email, we do not have that phone system.');
R('V2','Email','unknown','You have a new voicemail (0:42)','noreply@vm-notify.example','vm-notify.example/listen','You have a new voicemail (0:42). Listen to your message here.');
R('R1','Email','unknown','Your tax refund of 312.50 is ready','refunds@taxback-office.example','taxback-office.example/claim','Your tax refund of 312.50 is ready. Claim it within 48 hours.');
R('R2','Email','unknown','Your tax refund of 312.50 is ready','service@refund-portal-gov.example','refund-portal-gov.example/claim','Your tax refund of 312.50 is ready. Claim it within 48 hours.');
R('R3','Email','unknown','Your tax refund of 289.00 is ready','claims@refund-desk.example','refund-desk.example/start','Your tax refund of 289.00 is ready. Claim it within 48 hours.');
R('S1','Email','unknown','Please review and sign: Branch lease 2027','sign@quicksign-docs.example','quicksign-docs.example/env/71','Please review and sign: Branch lease 2027. Review document.');
R('S2','Email','unknown','Please review and sign: Branch lease 2027','esign@paperless-sign.example','paperless-sign.example/s/9','Please review and sign: Branch lease 2027. Review document.');
// unrelated singletons
R('N1','Email','unknown','Server maintenance Sunday','it@hplc.example','intranet.hplc.example/status','IT maintenance notice for Sunday. Looks normal, just checking.');
R('N2','Email','unknown','December payslips available','hr@hplc.example','intranet.hplc.example/payslips','Payslip email from HR, wanted to confirm it is real before I log in.');
R('N3','Email','unknown','Winter reading newsletter','news@hplc.example','','Our own newsletter but the formatting looked odd.');
R('N4','Other','unknown','','','','A man without a badge followed me through the staff door at the central branch.');
R('N5','Other','unknown','','','','There is a QR code sticker on the car park pay machine pointing to a payment site.');
// interleave
const order = rows.slice(); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
const out = process.argv[2];
writeFileSync(out + '/heldout2.json', JSON.stringify(order, null, 1) + '\n');
const answers = { groups: Object.values(groups), top: groups.F,
  notes: 'Fictional Harrowgate Library Consortium. A account suspension (5: upper/mixed case sender, account@ vs accounts@, empty sender). B fine SMS (4: phone sender in three formats, one empty destination). C benefits survey (4: benefits@/benefit@/Benefits.Team@ on one host, one empty destination). D conference order (3: upper-case sender, empty sender). E flood of 10 e-book spam, impact unknown. F single impact=shared report (MFA code given to a fake IT caller), expected first. Templates that must not merge: voicemail (V1 pair vs V2), tax refund (R1, R2, R3 identical wording), e-signature (S1, S2 identical subject and text). N1-N5 unrelated singletons (N1-N3 legit internal hplc.example; N4, N5 empty sender and destination).',
  labels: groups };
writeFileSync(out + '/answers2.json', JSON.stringify(answers, null, 1) + '\n');
console.log(rows.length, Object.keys(groups).length);
