import { ORGS } from './orgs.js';
const know = Object.fromEntries(ORGS.map(o => [o.name, o.know]));
const scam = (id, org, tactic, difficulty, channel, from, subject, body, cues, advice) =>
  ({ id, org, know: know[org], isScam: true, tactic, difficulty, channel, from, subject, body, advice,
     cues: cues.map(([tactic, quote, why]) => ({ tactic, quote, why })) });
const real = (id, org, difficulty, channel, from, subject, body, advice) =>
  ({ id, org, know: know[org], isScam: false, tactic: null, difficulty, channel, from, subject, body, advice, cues: [] });

export const LIBRARY = [
  scam('s1', 'Northlark Bank', 'pressure', 1, 'text', 'Northlark Alerts', '',
    'Northlark Bank: unusual activity found on your account.\nYour card will be blocked in 30 minutes unless you act. Confirm your details at northlark-secure.example/verify.',
    [['pressure', 'blocked in 30 minutes', 'A short countdown pushes you to act before you check.'],
     ['lookalike', 'northlark-secure.example', 'The real site is northlark.example. Extra words make it a different address.']],
    'Open your bank app yourself, or call the number printed on your card.'),
  scam('s2', 'Oakline Studio', 'authority', 2, 'email', 'Dana Reyes <dana.reyes@oakline-office.example>', 'Quick favour',
    'Hi, are you at your desk?\nI need this done personally by you, as your manager. Please pay the attached supplier invoice before I land at 4. I am in meetings, so email only.',
    [['authority', 'as your manager', 'It leans on rank so that questioning the request feels rude.'],
     ['lookalike', 'oakline-office.example', 'Dana writes from oakline.example, not this address.'],
     ['secrecy', 'email only', 'It closes off the one call that would expose the trick.']],
    'Contact Dana another way, such as a phone number you already have.'),
  scam('s3', 'Oakline Studio', 'secrecy', 2, 'text', 'Unknown number', '',
    'Hey, it is Dana from Oakline, this is my new number.\nWe are planning a surprise for the team. Please do not mention it to anyone in the office yet. Can you pick up four gift cards and send me photos of the backs?',
    [['secrecy', 'do not mention it to anyone', 'A secret keeps you from asking someone who would spot the scam.'],
     ['payment', 'four gift cards', 'Once someone has the numbers on a gift card, the money is gone.']],
    'Call Dana on the number you already have before doing anything.'),
  scam('s4', 'Brightmoor Energy', 'payment', 1, 'email', 'Brightmoor Billing <billing@brightmoor.example>', 'Balance overdue',
    'Dear customer,\nYour last payment failed. To avoid a visit from our team, settle the balance of $86 today. Our card system is offline, so please pay with prepaid vouchers and reply with the codes.',
    [['payment', 'pay with prepaid vouchers', 'Real companies do not collect bills in vouchers. Sender names and addresses can also be faked.'],
     ['pressure', 'To avoid a visit from our team', 'A vague threat makes paying feel like the safe choice.']],
    'Sign in to your account the usual way and check whether anything is owed.'),
  scam('s5', 'Parcelwing', 'lookalike', 3, 'text', 'Parcelwing', '',
    'Parcelwing: we could not deliver your parcel today because the address label was damaged.\nPlease check your address at parcelwinq.example/redeliver. We will try again on the next working day.',
    [['lookalike', 'parcelwinq.example', 'Look at the last letter: it is a q, not a g.']],
    'Type parcelwing.example yourself, or use the tracking link from your order.'),
  scam('s6', 'Tidepool Video', 'codes', 2, 'text', 'Tidepool Support', '',
    'Hi, this is Tidepool support. Someone tried to sign in to your account from another city and we stopped them.\nWe just sent you a 6-digit code. Reply with that code so we can keep your account locked.',
    [['codes', 'Reply with that code', 'The code is what lets them in. No real support team needs it.']],
    'Never share a sign-in code. Change your password from the real app.'),
  scam('s7', 'Hollin College', 'reward', 1, 'email', 'Student Grants <grants@hollin-awards.example>', 'You have been selected',
    'Congratulations!\nYou have been awarded a $2,400 grant you did not need to apply for. Pay the $35 release fee to receive it. Places are held until midnight.',
    [['reward', 'you did not need to apply for', 'Money for nothing is the bait. Real grants involve an application.'],
     ['payment', '$35 release fee', 'Paying to receive money is a classic advance-fee scam.'],
     ['lookalike', 'hollin-awards.example', 'College staff write from hollin.example.'],
     ['pressure', 'held until midnight', 'The deadline is there to stop you asking the college.']],
    'Ask the student finance office directly.'),
  scam('s8', 'Oakline Studio', 'reward', 3, 'text', 'Unknown number', '',
    'Hello, I found your profile through a friend at Oakline and we have a weekend role that suits you.\nIt is two hours a day rating products from home, and new starters usually make $300 a day. You add a small deposit to unlock tasks and it is returned with your first payout.',
    [['reward', 'usually make $300 a day', 'The pay is far above what two easy hours are worth.'],
     ['payment', 'add a small deposit', 'A real job pays you. You never pay to start work.']],
    'Stop replying. Look up the employer yourself and never pay to get a job.'),
  scam('s9', 'Northlark Bank', 'codes', 3, 'email', 'Northlark Bank <service@northlark.example>', 'Your new card is ready',
    'Hello,\nYour replacement card has been printed and will be posted this week. For your protection we activate cards before they leave us. Please reply with your current PIN so that it can be carried over.',
    [['codes', 'reply with your current PIN', 'A bank never asks for your PIN, however normal the rest looks. Sender addresses can be faked.']],
    'Do not reply. Contact the bank through its app or the number on your card.'),
  real('g1', 'Parcelwing', 1, 'text', 'Parcelwing', '',
    'Parcelwing: your parcel arrives tomorrow between 10:00 and 12:00.\nNo need to be home. Track it at parcelwing.example/track.',
    'It uses the real address and asks for nothing.'),
  real('g2', 'Northlark Bank', 2, 'text', 'Northlark Bank', '',
    'Northlark Bank: your sign-in code is 402 118. It expires in 10 minutes.\nNever share this code with anyone, including our staff. If you did not request it, open the app and change your password.',
    'A short expiry is normal for codes. It asks you to keep the code private, not send it.'),
  real('g3', 'Hollin College', 3, 'email', 'Library <library@hollin.example>', 'Two books due Friday',
    'Hello,\nTwo of your loans are due this Friday. Late fees of $0.50 a day apply after that. You can renew at hollin.example/library or at the front desk.',
    'There is a deadline and a fee, but the address is right and you have easy ways to check.'),
  real('g4', 'Oakline Studio', 2, 'email', 'Dana Reyes <dana@oakline.example>', 'Rota for next week',
    'Hi all,\nThe rota for next week is on the noticeboard and in the shared calendar. Please tell me by Thursday if you need to swap a shift. Come and find me if anything looks wrong.',
    'It comes from the address you know, and Dana invites you to talk in person.'),
  real('g5', 'Tidepool Video', 3, 'email', 'Tidepool Video <billing@tidepool.example>', 'Your payment did not go through',
    'Hello,\nWe could not take this month\'s payment, so we will try again in three days. If your card has changed, open the Tidepool app and update it under Account. Your plan stays active in the meantime.',
    'Payment problems do happen. This one gives you time and sends you to the app, not a link.')
];

export function pickFromLibrary({ isScam, tactic, difficulty }, seen = []) {
  let pool = LIBRARY.filter(s => s.isScam === isScam);
  const fresh = pool.filter(s => !seen.includes(s.id));
  if (fresh.length) pool = fresh;
  // Once everything has been used, prefer the message seen longest ago.
  const score = s => (s.tactic === tactic ? 0 : s.cues.some(c => c.tactic === tactic) ? 2 : 6)
    + Math.abs(s.difficulty - difficulty) + (fresh.length ? 0 : (seen.lastIndexOf(s.id) + 1) / 2);
  return { ...pool.sort((a, b) => score(a) - score(b))[0], source: 'library' };
}
