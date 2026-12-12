// Builds heldout.json (interleaved order) and answers.json for the blind evaluation.
import { writeFileSync } from 'node:fs';
const R = (id, channel, impact, subject, sender, destination, text) => ({ id, channel, impact, subject, sender, destination, text });
const rows = [
// A: fake payroll portal (6)
R(412,'Email','unknown','Action required: confirm your payroll details before 15 Dec','payroll@kvw-hr.example','kvw-hr-portal.example/login','Received an email asking me to confirm my bank details for December payroll through a portal link. Did not click. Looks off, HR never uses this domain.'),
R(87,'Email','opened','Fwd: Payroll details','payroll@kvw-hr.example','kvw-hr-portal.example/login',"Fwd: 'Dear employee, to avoid delay to your December salary please confirm your payroll details at the HR portal.' I clicked the link and the page asked for my staff login, I closed it."),
R(733,'Email','unknown','weird HR email','payroll-team@kvw-hr.example','kvw-hr-portal.example/login','got a weird email about my salary being delayed unless I log in somewhere. not our usual HR system?'),
R(256,'Chat','unknown','','','kvw-hr-portal.example/login','Colleague pasted this link in the team chat saying HR wants us all to update payroll info: kvw-hr-portal.example/login. Is this legit?'),
R(958,'Email','unknown','FYI suspicious message','payroll@kvw-hr.example','kvw-hr-portal.example','FYI suspicious message re December payroll confirmation, sender not from kvwater.example.'),
R(19,'Email','unknown','RE: Confirm payroll details','PAYROLL@KVW-HR.EXAMPLE','https://kvw-hr-portal.example/login?ref=dec',"Reporting this. '...confirm your payroll details before 15 December to avoid delay...'"),
// B: mailbox quota (4)
R(640,'Email','unknown','Your mailbox is 98% full','it-helpdesk@kestrelmail-support.example','kestrelmail-support.example/quota',"Email says my mailbox is nearly full and I will stop receiving mail unless I click to increase storage."),
R(301,'Email','opened','Mailbox storage warning','it-helpdesk@kestrelmail-support.example','kestrelmail-support.example/quota?u=r.okafor',"Clicked the 'increase quota' button by mistake, it opened a login page. I did not type anything."),
R(875,'Email','unknown','Quota','helpdesk@kestrelmail-support.example','kestrelmail-support.example/quota',"Another one of those storage-full emails, from a helpdesk address that isn't ours."),
R(142,'Email','unknown','Spam? mailbox limit','it-helpdesk@kestrelmail-support.example','',"Message claims my mailbox limit is reached and wants me to 'validate' my account. Link was removed by the mail filter."),
// C: director gift-card request by text (3)
R(523,'Text','unknown','','+44 7700 900123','',"Text from someone claiming to be Director Elin Fenwick asking me to buy gift cards for a client today and send her the codes. She has never texted me before."),
R(64,'Text','unknown','','+44 7700 900123','',"Got an SMS 'Hi it's Elin, are you free? need a quick favour, can't talk, in meetings' and then it asked for vouchers."),
R(810,'Chat','unknown','','+447700900123','','Message from a number saying it is the director, wants 5 x 100 gift vouchers urgently, photos of the codes.'),
// D: fake supplier invoice (3)
R(377,'Email','unknown','Invoice INV-4471 overdue','accounts@pipeline-supplies.example','pipeline-supplies-pay.example/invoice/4471',"Overdue invoice from Pipeline Supplies but we haven't ordered from them this quarter, payment link goes to a different domain."),
R(902,'Email','unknown','Overdue payment reminder - INV 4471','accounts@pipeline-supplies.example','pipeline-supplies-pay.example/invoice/4471','Second reminder for the same invoice, now threatening late fees.'),
R(205,'Email','opened','Pipeline invoice','ar@pipeline-supplies.example','pipeline-supplies-pay.example/invoice/4471',"Opened the attached invoice PDF before realising. It just has a 'pay now' link."),
// E: prize hamper, volume, all impact unknown (10)
R(33,'Email','unknown',"Congratulations, you've won a festive hamper",'prizes@hamper-giveaway.example','hamper-giveaway.example/claim','Prize email, says I won a hamper and need to claim it by Friday. Obvious spam, reporting anyway.'),
R(118,'Email','unknown','You are a winner!','prizes@hamper-giveaway.example','hamper-giveaway.example/claim','Hamper giveaway spam.'),
R(189,'Email','unknown','Claim your hamper','prizes@hamper-giveaway.example','hamper-giveaway.example/claim',"Another 'you won a hamper' email."),
R(270,'Email','unknown','Fwd: Festive hamper winner','prizes@hamper-giveaway.example','hamper-giveaway.example/claim',"Fwd: 'Our records show you have been selected to receive a free festive hamper. Claim now.'"),
R(344,'Email','unknown','hamper??','winners@hamper-giveaway.example','hamper-giveaway.example/claim','I never entered any competition, why do I get hamper prizes'),
R(459,'Email','unknown',"Congratulations, you've won a festive hamper",'prizes@hamper-giveaway.example','hamper-giveaway.example/claim','Same hamper prize mail the whole office got.'),
R(588,'Email','unknown','Winner notification','prizes@hamper-giveaway.example','hamper-giveaway.example/claim/','Free hamper offer, asks for my home address to deliver.'),
R(671,'Email','unknown','Your festive hamper is waiting','winners@hamper-giveaway.example','hamper-giveaway.example/claim','Reporting the hamper giveaway email, did not open the link.'),
R(744,'Email','unknown','Congratulations!','prizes@hamper-giveaway.example','hamper-giveaway.example/claim','Junk: festive hamper winner.'),
R(921,'Email','unknown','FYI hamper spam','prizes@hamper-giveaway.example','hamper-giveaway.example/claim','FYI hamper spam again, third one this week.'),
// F: single high-impact report, money paid
R(697,'Email','paid','Updated bank details - Clearflow Chemicals','billing@clearflow-chem.example','',"Finance here. We received a notice that our chlorine supplier changed bank account. I paid the November invoice (4,820 EUR) to the new account yesterday. The supplier has now phoned to say they never changed their details."),
// T1: parcel template, two campaigns
R(158,'Text','unknown','','+44 7700 900456','swiftparcel-track.example/redeliver','Your parcel could not be delivered. A redelivery fee of 1.99 is due. Reschedule: swiftparcel-track.example/redeliver'),
R(549,'Text','unknown','','+44 7700 900456','swiftparcel-track.example/redeliver',"Same parcel text as everyone else: 'Your parcel could not be delivered. A redelivery fee of 1.99 is due.'"),
R(816,'Text','unknown','','+44 7700 900789','rapidpost-redelivery.example/fee','Your parcel could not be delivered. A redelivery fee of 2.49 is due. Reschedule: rapidpost-redelivery.example/fee'),
// T2: password-expiry template, two campaigns
R(227,'Email','unknown','Your password expires today','security@kvw-accounts.example','kvw-accounts.example/keep','Your password expires today. To keep your current password, confirm here within 24 hours.'),
R(785,'Email','unknown','Your password expires today','noreply@lakemail-secure.example','lakemail-secure.example/verify','Your password expires today. To keep your current password, confirm here within 24 hours.'),
// T3: shared-document template, three campaigns
R(96,'Email','unknown',"Marta Lind shared 'Q4 budget.xlsx' with you",'share@docvault-files.example','docvault-files.example/d/88','Marta Lind shared a document with you: Q4 budget.xlsx. Open document.'),
R(468,'Email','unknown',"Tomas Brandt shared 'Pay review 2027.pdf' with you",'notify@filebridge-cloud.example','filebridge-cloud.example/view/pr27','Tomas Brandt shared a document with you: Pay review 2027.pdf. Open document.'),
R(612,'Email','opened',"Ana Ruiz shared 'Rota January.docx' with you",'docs@kvw-intranet-share.example','kvw-intranet-share.example/open/jan','Ana Ruiz shared a document with you: Rota January.docx. Open document. I opened it and it asked for my login, I stopped there.'),
// benign / unrelated singletons
R(331,'Email','unknown','Fire drill Thursday 10:00','facilities@kvwater.example','','Not sure if this is real: facilities says there is a fire drill on Thursday at 10. Reporting just in case.'),
R(489,'Email','unknown','Planned maintenance: VPN Saturday','it@kvwater.example','intranet.kvwater.example/status','IT notice about VPN maintenance on Saturday night. Looks normal but wanted to check.'),
R(977,'Chat','unknown','','j.moreau@kvwater.example','',"Out-of-office auto reply from a colleague came through in chat, reporting because it mentioned a link to her calendar."),
// empty sender and destination
R(50,'Other','unknown','','','',"Caller on the reception phone said they were from our bank and asked for the treasury lead's direct line. I did not give it."),
R(864,'Other','unknown','','','',"Found a USB stick labelled 'Salaries 2027' in the car park and handed it to IT unopened."),
];
// interleave with a fixed seeded shuffle so related reports are not adjacent
let s = 20261212; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
const order = rows.slice(); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
const ids = rows.map(r => r.id); if (new Set(ids).size !== 40) throw new Error('dup');
writeFileSync(process.argv[2] + '/heldout.json', JSON.stringify(order, null, 1) + '\n');
const answers = {
 groups: [
  [412,87,733,256,958,19], [640,301,875,142], [523,64,810], [377,902,205],
  [33,118,189,270,344,459,588,671,744,921], [697],
  [158,549], [816], [227], [785], [96], [468], [612],
  [331], [489], [977], [50], [864]
 ],
 top: [697],
 notes: "Fictional organisation: Kestrel Valley Water Cooperative (kvwater.example). Campaigns: A payroll portal (6, sender/destination near-identical incl. case, query string and one report with empty sender), B mailbox quota (4, one with empty destination), C director gift-card texts (3, same phone number written with and without spaces), D supplier invoice (3). E is a 10-report prize-hamper flood, all impact unknown. 697 is a single report where money was paid (bank-detail change fraud) and is expected to rank first. Template sets that must NOT merge: parcel redelivery (158+549 one campaign, 816 another), password expiry (227 vs 785, identical subject and text, different sender and destination), shared document (96, 468, 612, three campaigns). 331, 489, 977 are benign internal singletons (all kvwater.example, must not merge with each other). 50 and 864 have empty sender and destination and are unrelated singletons."
};
const all = answers.groups.flat(); if (all.length !== 40 || new Set(all).size !== 40 || !all.every(i => ids.includes(i))) throw new Error('answers bad');
writeFileSync(process.argv[2] + '/answers.json', JSON.stringify(answers, null, 1) + '\n');
console.log('ok', order.map(r=>r.id).join(','));
