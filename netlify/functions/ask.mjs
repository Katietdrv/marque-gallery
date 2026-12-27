// Orders with their photos and videos. Anyone can hand one in, only Backstage can open them.
import { getStore } from '@netlify/blobs';
import { randomUUID } from 'node:crypto';
import { isAdmin, fromHere, json, ready, stamp, stampIsRight, paykey, paykeyIsRight } from '../lib/door.mjs';
import { THING, tariff, planOf, price, days, link, newLetter, send, lonely, edit, thanks_ } from '../lib/post.mjs';

const ID = /^[0-9a-z]{8,11}-[0-9a-f-]{36}$/, TYPE = /^(image\/(jpeg|png|webp)|video\/(mp4|webm|quicktime))$/;
const PIECE = 4.4e6, FILES = 60, PIECES = 20, ROOM = 700, WAITING = 400; // at most about 3 GB of files at a time
const store = () => getStore({ name: 'house', consistency: 'strong' });
const text = (s, n) => String(s ?? '').replace(/[\u0000-\u0009\u000b-\u001f<>]/g, ' ').trim().slice(0, n);

export default async req => {
  const url = new URL(req.url), what = url.pathname.split('/')[3], s = store();
  if (!fromHere(req)) return json({ error: 'Wrong address.' }, 403);
  if (!ready()) return json({ error: 'setup' }, 503);
  if (what === 'start') {
    // maintenance mode: no new orders, except our own tests
    if ((await s.get('list', { type: 'json' }))?.closed && !isAdmin(req)) return json({ error: 'closed' }, 503);
    const [a, b] = await Promise.all([s.list({ prefix: 'askfile/' }), s.list({ prefix: 'asks/' })]);
    if (a.blobs.length > ROOM || b.blobs.length > WAITING) return json({ error: 'full' }, 409);
    const id = Date.now().toString(36) + '-' + randomUUID();
    return json({ id, sig: stamp(id) });
  }
  // a request can only be filled by the visitor who started it, for two hours, and never changed afterwards
  const open = async (id, sig) => ID.test(id || '') && stampIsRight(id, sig) && Date.now() - parseInt(id, 36) < 72e5 && !(await s.getMetadata('asks/' + id));
  if (what === 'file') {
    const q = url.searchParams, id = q.get('id'), n = Number(q.get('n')), i = Number(q.get('i'));
    if (!(await open(id, q.get('sig'))) || !Number.isInteger(n) || !Number.isInteger(i) || n < 0 || i < 0 || n >= FILES || i >= PIECES) return json({ error: 'Not possible.' }, 400);
    const b = await req.arrayBuffer();
    if (!b.byteLength || b.byteLength > PIECE) return json({ error: 'This piece is too big.' }, 413);
    await s.set(`askfile/${id}/${n}~${i}`, b);
    return json({ ok: true });
  }
  if (what === 'done') {
    let b; try { b = JSON.parse((await req.text()).slice(0, 6e4)) } catch { return json({ error: 'Not possible.' }, 400) }
    if (!(await open(b.id, b.sig))) return json({ error: 'Not possible.' }, 400);
    const files = (Array.isArray(b.files) ? b.files : []).slice(0, FILES).map(f => ({ type: TYPE.test(f?.type) ? f.type : 'application/octet-stream', k: Math.min(PIECES, Math.max(1, parseInt(f?.k, 10) || 1)), size: Math.max(0, Number(f?.size) || 0) }));
    const it = (Array.isArray(b.it) ? b.it : []).slice(0, 20).map(x => ({ k: THING[x?.k] ? x.k : '', t: text(x?.t, 60), d: text(x?.d, 400), q: text(x?.q, 800), p: text(x?.p, 20), ln: (Array.isArray(x?.ln) ? x.ln : []).slice(0, 3).map(l => text(l, 200)), f: (Array.isArray(x?.f) ? x.f : []).filter(n => Number.isInteger(n) && n >= 0 && n < files.length).slice(0, FILES) }));
    if (!it.length || !text(b.email, 120)) return json({ error: 'Not possible.' }, 400);
    const ask = { id: b.id, at: Date.now(), no: text(b.no, 20).replace(/[^\w-]/g, ''), name: text(b.name, 80), email: text(b.email, 120), note: text(b.note, 1500), total: text(b.total, 20), yes: b.yes === true ? '28 December 2026' : '', it, files }; // yes: the date of the terms this customer accepted
    // whoever paid on Whop first and orders after it: the payment finds its order here
    const free = await lonely(s, ask.email).catch(() => []), used = [];
    for (const i of it) { const n = i.k ? free.findIndex(p => p.k === i.k) : -1; if (n >= 0) { const [p] = free.splice(n, 1); i.paid = { at: p.at, amt: p.amt, id: p.id }; used.push(p) } }
    if ((await s.setJSON('asks/' + b.id, ask, { onlyIfNew: true }))?.modified === false) return json({ ok: true });
    await Promise.all(used.map(p => edit(s, 'pay/' + p.id, x => { x.ask = b.id })));
    // the order is safe. Now the letters
    let mail = false;
    try {
      // nobody waits for an email to pay. The reminder in remind.mjs writes to whoever left without paying
      if (it.some(i => i.k) && it.every(i => !i.k || i.paid)) mail = await thanks_(s, ask);
      await send(s, '', newLetter(ask), 'new-' + b.id);
    } catch (e) { console.error(e?.message) }
    const shop = await tariff(s);
    return json({ ok: true, mail, pay: it.some(i => i.k && !i.paid && planOf(shop, i.k)) ? `/pay?o=${b.id}&k=${paykey(b.id)}` : '' });
  }
  // the payment page asks what is on this order. Only the customer has the key
  if (what === 'bill') {
    let b; try { b = JSON.parse((await req.text()).slice(0, 2e3)) } catch { return json({ error: 'Not possible.' }, 400) }
    if (!ID.test(b.id || '') || !paykeyIsRight(b.id, b.k)) return json({ error: 'Not found' }, 404);
    const a = await s.get('asks/' + b.id, { type: 'json' }), shop = a && await tariff(s);
    if (!a) return json({ error: 'Not found' }, 404);
    return json({ no: a.no, name: a.name, email: a.email, it: a.it.filter(i => i.k).map(i => ({ k: i.k, t: THING[i.k][0], q: i.q, days: days(shop, i.k), price: price(shop, i.k), plan: i.paid ? '' : planOf(shop, i.k), link: i.paid ? '' : link(shop, i.k), paid: !!i.paid })) });
  }
  return json({ error: 'Not found' }, 404);
};

export const config = {
  path: ['/api/ask/start', '/api/ask/file', '/api/ask/done', '/api/ask/bill'],
  method: 'POST',
  rateLimit: { action: 'rate_limit', aggregateBy: ['ip', 'domain'], windowSize: 60, windowLimit: 120 }
};
