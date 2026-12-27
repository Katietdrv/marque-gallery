// Whop tells us here that somebody paid. Every message is signed with WHOP_WEBHOOK_SECRET, which lives only in Netlify.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { json } from '../lib/door.mjs';
import { store, THING, thingOf, tariff, paidLetter, cameLetter, send, edit, isMail, thanks_ } from '../lib/post.mjs';

const text = (s, n) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);
function signed(req, raw) {
  const secret = (Netlify.env.get('WHOP_WEBHOOK_SECRET') || '').trim(), id = req.headers.get('webhook-id') || '', at = req.headers.get('webhook-timestamp') || '';
  if (secret.length < 12 || !id || !/^\d{9,12}$/.test(at) || Math.abs(Date.now() / 1000 - at) > 300) return false;
  const want = createHmac('sha256', secret).update(`${id}.${at}.${raw}`).digest();
  return (req.headers.get('webhook-signature') || '').split(' ').some(p => { const [v, x] = p.split(','); const got = Buffer.from(x || '', 'base64'); return v === 'v1' && got.length === want.length && timingSafeEqual(got, want) });
}
const SIGN = { eur: '€', usd: '$', gbp: '£' };
const money = (t, cur) => { const n = Number(t?.amount ?? t), c = String(t?.currency || cur || '').toLowerCase(); return Number.isFinite(n) ? `${SIGN[c] || c.toUpperCase() + ' '}${n.toFixed(2)}` : '' };

export default async req => {
  const raw = await req.text();
  if (raw.length > 3e5 || !signed(req, raw)) return json({ error: 'Not signed.' }, 401);
  let e; try { e = JSON.parse(raw) } catch { return json({ error: 'Empty.' }, 400) }
  if (e.type !== 'payment.succeeded') return json({ ok: true });
  const d = e.data || {}, s = store(), pay = text(d.id || e.id, 60).replace(/[^\w-]/g, '');
  if (!pay) return json({ ok: true });
  const names = [...(d.line_items || []).flatMap(l => [l?.product_title, l?.label]), d.product?.title, d.product?.name, d.plan?.title].filter(Boolean), ks = [...new Set((d.line_items?.length ? d.line_items.map(l => thingOf(l?.product_title) || thingOf(l?.label)) : names.map(thingOf)).filter(Boolean))];
  if (!ks.length) ks.push(names.map(thingOf).find(Boolean) || '');
  const email = text(d.customer_email || d.user?.email || d.member?.email, 120), name = text(d.billing_address?.name || d.user?.name, 80), shop = await tariff(s);
  // paid on our own page: the payment carries the number of its order, whatever email was used
  const own = text(d.metadata?.order_id, 60);
  if (/^[0-9a-z]{8,11}-[0-9a-f-]{36}$/.test(own) && await s.getMetadata('asks/' + own)) {
    const p = { id: pay, at: Date.now(), email, name, k: ks[0], what: ks.map(k => THING[k]?.[0]).filter(Boolean).join(', ') || text(names[0], 80), amt: money(d.total ?? d.final_amount, d.currency), ask: own };
    if ((await s.setJSON('pay/' + pay, p, { onlyIfNew: true }))?.modified === false) return json({ ok: true });
    const many = {}; for (const l of d.line_items || []) { const k = thingOf(l?.product_title) || thingOf(l?.label); if (k) many[k] = (many[k] || 0) + Math.max(1, parseInt(l.quantity, 10) || 1) }
    const ask = await edit(s, 'asks/' + own, a => { const left = { ...many }; let one = 0; for (const i of a.it) if (i.k && !i.paid && left[i.k] > 0) { left[i.k]--; i.paid = { at: p.at, amt: one++ ? '' : p.amt, id: pay } } });
    if (ask) { await thanks_(s, ask); await send(s, '', cameLetter(p, ask), 'came-' + pay); return json({ ok: true }) }
  }
  for (const [n, k] of ks.entries()) {
    const key = `pay/${pay}${n ? '-' + n : ''}`, p = { id: key.slice(4), at: Date.now(), email, name, k, what: text(names.find(x => thingOf(x) === k) || names[0], 80), amt: n ? '' : money(d.total ?? d.final_amount, d.currency), ask: '' };
    // Whop may tell us twice. The second time is ignored
    if ((await s.setJSON(key, p, { onlyIfNew: true }))?.modified === false) continue;
    let ask = null;
    if (k && email) {
      const { blobs } = await s.list({ prefix: 'asks/' });
      for (const b of blobs.map(b => b.key).sort().reverse().slice(0, 150)) {
        const a = await s.get(b, { type: 'json' });
        if (a?.email?.toLowerCase() !== email.toLowerCase() || !a.it.some(i => i.k === k && !i.paid)) continue;
        ask = await edit(s, b, a => { const i = a.it.find(i => i.k === k && !i.paid); if (!i) return false; i.paid = { at: p.at, amt: p.amt, id: p.id } });
        if (ask) break;
      }
      if (ask) await s.setJSON(key, { ...p, ask: ask.id });
    }
    if (ask) await thanks_(s, ask);
    else if (k && isMail(email)) await send(s, email, paidLetter(shop, name, k), 'paid-' + p.id);
    await send(s, '', cameLetter(p, ask), 'came-' + p.id);
  }
  return json({ ok: true });
};

export const config = { path: '/api/paid', method: 'POST', rateLimit: { action: 'rate_limit', aggregateBy: ['ip', 'domain'], windowSize: 60, windowLimit: 120 } };
