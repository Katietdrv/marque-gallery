// The letters MARQUE sends by itself. The key lives only in Netlify, as the environment variable RESEND_API_KEY.
import { getStore } from '@netlify/blobs';
import { createHash } from 'node:crypto';
import { paykey } from './door.mjs';

const HOME = 'https://marque.gallery', US = 'hello@marque.gallery';
export const store = () => getStore({ name: 'house', consistency: 'strong' });
export const THING = {
  posts3: ['3 posts', '3 to 4 working days'], posts6: ['6 posts', '4 to 5 working days'], posts9: ['9 posts', '5 to 6 working days'],
  reel5: ['5 second reel', '4 to 5 working days'], reel10: ['10 second reel', '5 to 6 working days'], reel15: ['15 second reel', '6 to 7 working days'],
  website: ['Website design', '5 to 7 working days']
};
// which of our seven things a Whop product is, by its name
export const thingOf = name => {
  const s = String(name || '').toLowerCase(), m = /\b(\d+)\s*(posts?|sec)/.exec(s);
  const k = /website/.test(s) ? 'website' : m ? (m[2][0] === 'p' ? 'posts' : 'reel') + m[1] : '';
  return THING[k] ? k : '';
};
export const tariff = async s => (await s.get('list', { type: 'json' }))?.shop || {};
export const price = (shop, k) => { const n = shop.p?.[k]; return n || n === 0 && n !== '' ? `${shop.cur || '€'}${Number.isInteger(+n) ? +n : (+n).toFixed(2)}` : '' };
export const days = (shop, k) => shop.d?.[k] || THING[k][1];
export const link = (shop, k) => /^https:\/\/([\w-]+\.)?whop\.com\//.test(shop.w?.[k] || '') ? shop.w[k] : '';
// the payment plan of each thing on Whop. A checkout link in Backstage comes first
const PLAN = { posts3: 'plan_MENFbsPPfF3H4', posts6: 'plan_ldKBxQf9F5n19', posts9: 'plan_AxOGoOFDC18hR', reel5: 'plan_PRelQw8p82Xe6', reel10: 'plan_9KA7lMvKAgIl3', reel15: 'plan_VXSVcv4K9DQSI', website: 'plan_6eSNrvrSrwqqf' };
export const planOf = (shop, k) => (/\bplan_\w{8,40}/.exec(shop.w?.[k] || '') || [])[0] || PLAN[k] || '';
export const payUrl = id => `${HOME}/pay?o=${id}&k=${paykey(id)}`;

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
// words from strangers: never a link in a letter that carries our name
const calm = (s, n) => String(s ?? '').replace(/\b(https?:\/\/|www\.)\S+/gi, '').replace(/\b[\w-]+(\.[\w-]+)*\.[a-z]{2,}(\/\S*)?/gi, '').replace(/[ \t]+/g, ' ').trim().slice(0, n);
export const isMail = a => /^[^\s@<>,;:"()[\]\\]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(a || '') && a.length <= 120;

const P = (t, s = '') => `<p style="margin:0 0 16px;font:16px/1.6 Helvetica,Arial,sans-serif;color:#1b1113;${s}">${t}</p>`;
const row = (a, b, c = '') => `<tr><td style="padding:14px 0;border-top:1px solid #eadfe1;font:16px/1.5 Helvetica,Arial,sans-serif;color:#1b1113"><b>${a}</b>${b ? `<br><span style="font-size:14px;color:#6d585c">${b}</span>` : ''}</td><td align="right" style="padding:14px 0 14px 12px;border-top:1px solid #eadfe1;font:16px/1.5 Helvetica,Arial,sans-serif;color:#1b1113;white-space:nowrap">${c}</td></tr>`;
const button = (t, u) => `<a href="${esc(u)}" style="display:inline-block;padding:9px 20px;border-radius:99px;background:#8d1431;color:#ffffff;text-decoration:none;font:italic 16px/1.3 Georgia,serif">${t}</a>`;
const sheet = (title, first, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title></head><body style="margin:0;background:#f3eced"><div style="display:none;max-height:0;overflow:hidden">${first}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3eced"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden">
<tr><td style="background:#1a0509"><a href="${HOME}"><img src="${HOME}/art/letter.jpg" width="560" alt="MARQUE" style="display:block;width:100%;height:auto;border:0;color:#ffffff;font:28px Georgia,serif"></a></td></tr>
<tr><td style="padding:32px 30px 14px"><h1 style="margin:0 0 20px;font:400 30px/1.2 'Bodoni Moda',Didot,Georgia,serif;color:#1b1113">${title}</h1>${body}</td></tr>
<tr><td style="padding:0 30px 30px;font:13px/1.6 Helvetica,Arial,sans-serif;color:#6d585c">MARQUE<br><a href="${HOME}" style="color:#8d1431">marque.gallery</a><br><a href="mailto:${US}" style="color:#8d1431">${US}</a></td></tr></table></td></tr></table></body></html>`;
const plain = h => h.replace(/<head[\s\S]*?<\/head>/, '').replace(/<div style="display:none[\s\S]*?<\/div>/, '').replace(/<a [^>]*href="(https[^"]+whop[^"]+)"[^>]*>([^<]*)<\/a>/g, '$2: $1').replace(/<br>|<\/(p|h1|td)>/g, '\n').replace(/<[^>]+>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
const hello = n => { const c = calm(n, 40).split('\n')[0]; return P(c ? `Hello ${esc(c)},` : 'Hello,') };
const end = P('If you have a question or want to add something, just answer this email.') ;

// --- the letters to the customer
const lines = (shop, a) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px">${a.it.filter(i => THING[i.k]).map(i => { const q = calm(i.q, 300);
  return row(THING[i.k][0], [`Estimate: ${esc(days(shop, i.k))}`, q && `Your idea: ${esc(q)}`].filter(Boolean).join('<br>'), i.paid ? 'Paid' : esc(price(shop, i.k))) }).join('')}</table>`;
// they ordered but did not pay yet. It goes out a little later, and only when nothing was paid
export function orderLetter(shop, a) {
  return { subject: 'Your order is waiting', html: sheet('Your order is waiting', 'We kept your idea. Only the payment is missing.', hello(a.name) + P('Thank you for choosing MARQUE. We have your order and your idea. Only the payment is missing, and then we begin.') +
    lines(shop, a) + P(button('Pay and let us begin', payUrl(a.id))) + P('You pay safely on our site, and Whop takes care of the payment. If you changed your mind, you do not have to do anything.') + end) };
}
// everything is paid: one letter with the whole order
export const allPaidLetter = (shop, a) => ({ subject: `We got your order and your payment ${a.no}`.trim(), html: sheet('We got your order', 'Your payment arrived and we are starting.', hello(a.name) + P('Thank you for choosing MARQUE. Your order and your payment arrived, and we are starting now.') +
  lines(shop, a) + P('We count the working days from the moment we have everything from you. We send the finished work to this email.') +
  (a.yes ? P(`When you ordered, you accepted our <a href="${HOME}/terms" style="color:#a81c3f">terms and privacy</a> of ${esc(a.yes)} and asked us to begin right away. Everything is made specially for you, so there is no money back if you change your mind.`) : '') + end) });
// they paid on Whop first and we do not have their idea yet
export function paidLetter(shop, name, k) {
  const t = THING[k][0].toLowerCase();
  return { subject: 'We got your payment', html: sheet('We got your payment', `We have your payment for your ${t}.`, hello(name) + P(`Thank you. Your payment for your ${t} arrived. We only need your idea now.`) + P('Open our shop, choose what you like and send us your order <b>with this same email</b>. You do not pay again.') + P(button('Send us your idea', HOME)) + P('You can also just answer this email and tell us in a few words.')) };
}
// what to write after a payment: the whole order when everything is paid, nothing while something is still open
export async function thanks_(s, a) {
  if (a.it.some(i => THING[i.k] && !i.paid)) return false;
  const went = await send(s, a.email, allPaidLetter(await tariff(s), a), 'all-' + a.id);
  if (went) await edit(s, 'asks/' + a.id, x => { x.wrote = { ...x.wrote, paid: Date.now() } });
  return went;
}
// --- the letters to ourselves
export const newLetter = a => ({ subject: `New order from ${calm(a.name, 40) || a.email}`, reply: a.email, html: sheet('A new order', `${esc(a.no)}`, P(`<b>${esc(a.name)}</b><br>${esc(a.email)}`) + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px">${a.it.map(i => row(esc(i.t), [i.d, i.q && 'Idea: ' + i.q, ...(i.ln || []), i.f?.length && `${i.f.length} ${i.f.length > 1 ? 'files' : 'file'} attached`].filter(Boolean).map(esc).join('<br>'), i.paid ? 'Paid' : esc(i.p))).join('')}</table>` + (a.note ? P('Also: ' + esc(a.note)) : '') + P(button('Open Backstage', HOME + '/backstage'))) });
export const cameLetter = (p, a) => ({ subject: `Payment received: ${p.amt} ${p.what}`.trim(), reply: isMail(p.email) ? p.email : undefined, html: sheet('A payment came in', esc(p.what), P(`<b>${esc(p.what || 'A product we do not know')}</b><br>${esc(p.amt)}<br>${esc(p.name)} ${esc(p.email)}`) + P(a ? `It belongs to the order ${esc(a.no)} from ${esc(a.name || a.email)}. You can start.` : p.k ? 'No order with this email yet. We asked them to send us their idea. If they ordered with another email, mark that order as paid in Backstage.' : 'This does not look like one of our seven products, so nothing was sent to the customer.') + P(button('Open Backstage', HOME + '/backstage'))) });

/* send one letter. Never stops the order when something goes wrong here.
   A stranger can type any address into the form, so one address gets at most 6 letters a day and the whole house 80. */
export async function send(s, to, l, once) {
  const key = Netlify.env.get('RESEND_API_KEY') || '';
  if (!key || (to && !isMail(to))) return false;
  try {
    const day = new Date().toISOString().slice(0, 10), who = createHash('sha256').update((to || 'us').toLowerCase()).digest('hex').slice(0, 16), { blobs } = await s.list({ prefix: 'sent/' });
    const now = blobs.filter(b => b.key.startsWith(`sent/${day}/`)), old = blobs.filter(b => !b.key.startsWith(`sent/${day}/`)).slice(0, 80);
    if (now.length >= (to ? 80 : 95) || (to && now.filter(b => b.key.includes(`/${who}-`)).length >= 6)) return false;
    await Promise.all([s.set(`sent/${day}/${who}-${createHash('sha256').update(once).digest('hex').slice(0, 16)}`, '1'), ...old.map(b => s.delete(b.key))]);
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(6000), headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json', 'idempotency-key': once.slice(0, 200) }, body: JSON.stringify({ from: `MARQUE <${US}>`, to: [to || US], reply_to: l.reply || US, subject: l.subject.replace(/[\r\n]+/g, ' ').slice(0, 140), html: l.html, text: plain(l.html) }) });
    if (!r.ok) console.error('Resend', r.status, (await r.text()).slice(0, 300));
    return r.ok;
  } catch (e) { console.error('Resend', e?.message); return false }
}

// payments that still look for their order
export async function lonely(s, email) {
  const { blobs } = await s.list({ prefix: 'pay/' }), l = await Promise.all(blobs.slice(-200).map(b => s.get(b.key, { type: 'json' })));
  return l.filter(p => p && !p.ask && (!email || p.email?.toLowerCase() === email.toLowerCase())).sort((a, b) => b.at - a.at);
}
// change one order safely
export async function edit(s, key, fn) {
  for (let i = 0; i < 5; i++) {
    const e = await s.getWithMetadata(key, { type: 'json' }); if (!e?.data) return null;
    if (fn(e.data) === false) return null;
    const r = await s.setJSON(key, e.data, { onlyIfMatch: e.etag }); if (r?.modified !== false) return e.data;
  }
  return null;
}
