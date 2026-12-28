// The pictures and reels that were added backstage: listing, uploading, changing, deleting and showing them.
import { getStore } from '@netlify/blobs';
import { randomUUID } from 'node:crypto';
import { isAdmin, fromHere, json } from '../lib/door.mjs';
import { lonely, edit } from '../lib/post.mjs';

const ASK = /^[0-9a-z]{8,11}-[0-9a-f-]{36}$/;
const ID = /^[0-9a-f-]{36}$/, FILE = /^(wall\.jpg|full\.jpg|strip\.jpg|c[0-9a-z]{6,10}\.jpg|loop|s[0-9a-z]{6,10}|v\d{1,2})$/;
const MAX_PART = 4.4e6, MAX_PARTS = 24, MAX_ITEMS = 300, KINDS = ['poster', 'film', 'site', 'sreel', 'spost']; // the last two are only for the shop
const WFILE = /^[\w\-.()@+,~ ]{1,90}$/, MAXW = 5; // website files: pieces of at most 4.4 MB
const MIME = { html: 'text/html; charset=utf-8', htm: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', gif: 'image/gif', ico: 'image/x-icon', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', mp3: 'audio/mpeg', wav: 'audio/wav', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf', glb: 'model/gltf-binary', gltf: 'model/gltf+json', wasm: 'application/wasm', txt: 'text/plain; charset=utf-8', hdr: 'application/octet-stream', bin: 'application/octet-stream' };
// w/<version>/<folder>/<file>, or null when the path is not one we would write ourselves
const wpath = a => {
  let p; try { p = a.map(decodeURIComponent) } catch { return null }
  if (p.length < 2 || p.length > 9 || !/^[a-z0-9]{6}$/.test(p[0]) || p.some(x => !WFILE.test(x) || /^\.+$/.test(x))) return null;
  return MIME[p.at(-1).split('.').pop().toLowerCase()] ? p.join('/') : null;
};
const store = () => getStore({ name: 'house', consistency: 'strong' });
const text = (s, n) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);

async function read(s) {
  const e = await s.getWithMetadata('list', { type: 'json' });
  return { list: { items: [], hide: [], order: {}, shop: null, noshop: [], gone: [], closed: 0, ...(e?.data || {}) }, etag: e?.etag };
}
// change the list safely, also when two windows are open
async function change(s, fn) {
  for (let i = 0; i < 5; i++) {
    const { list, etag } = await read(s), out = fn(list);
    if (out?.error) return out;
    const r = await s.setJSON('list', list, etag ? { onlyIfMatch: etag } : { onlyIfNew: true });
    if (r?.modified !== false) return { list };
  }
  return { error: 'Busy. Please try again.' };
}
const wipe = async (s, id) => {
  const { blobs } = await s.list({ prefix: `file/${id}/` });
  await Promise.all(blobs.map(b => s.delete(b.key)));
};

export default async req => {
  const url = new URL(req.url), way = url.pathname.split('/').filter(Boolean), s = store();

  // the files, for everyone
  if (way[0] === 'media' && way[2] === 'w') {
    const p = wpath(way.slice(3));
    if (req.method !== 'GET' || !ID.test(way[1] || '') || !p) return new Response('Not found', { status: 404 });
    const key = `file/${way[1]}/w/${p}`, e = await s.getWithMetadata(key, { type: 'arrayBuffer' });
    if (!e?.data) return new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });
    const n = Math.min(MAXW, Number(e.metadata?.n) || 1), type = MIME[p.split('.').pop().toLowerCase()];
    const body = n < 2 ? e.data : new ReadableStream({ i: 0, async pull(c) {
      const b = this.i ? await s.get(`${key}~${this.i}`, { type: 'arrayBuffer' }) : e.data;
      if (b) c.enqueue(new Uint8Array(b));
      if (++this.i >= n) c.close();
    } });
    // the page is a guest: it runs in its own box and cannot see our cookies, also when somebody opens it directly
    return new Response(body, { headers: {
      'content-type': type, 'x-content-type-options': 'nosniff', 'access-control-allow-origin': '*', 'x-robots-tag': 'noindex',
      ...(/html|svg/.test(type) ? { 'content-security-policy': 'sandbox allow-scripts allow-popups allow-forms allow-pointer-lock' } : {}),
      'cache-control': 'public, max-age=86400', 'netlify-cdn-cache-control': 'public, max-age=86400, durable'
    } });
  }
  if (way[0] === 'media') {
    const [, id, file] = way;
    if (req.method !== 'GET' || !ID.test(id || '') || !FILE.test(file || '')) return new Response('Not found', { status: 404 });
    const data = await s.get(`file/${id}/${file}`, { type: 'arrayBuffer' });
    if (!data) return new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });
    return new Response(data, { headers: {
      'content-type': file.endsWith('.jpg') ? 'image/jpeg' : 'application/octet-stream', 'x-content-type-options': 'nosniff',
      'cache-control': 'public, max-age=86400', 'netlify-cdn-cache-control': 'public, max-age=86400, durable'
    } });
  }

  const what = way[1];
  // what hangs in the house, for everyone
  if (what === 'house' && req.method === 'GET') {
    const { list } = await read(s);
    return json({ items: list.items, hide: [...list.hide, ...list.gone], order: list.order, shop: list.shop, noshop: list.noshop, closed: !!list.closed }, 200, { 'cache-control': 'public, max-age=0, must-revalidate', 'netlify-cdn-cache-control': 'public, max-age=20' });
  }

  // from here on: only backstage
  if (!isAdmin(req)) return json({ error: 'login' }, 401);
  if (what === 'backstage' && req.method === 'GET') return json((await read(s)).list);
  // what customers sent us
  if (what === 'asked' && req.method === 'GET') {
    const [a, f] = await Promise.all([s.list({ prefix: 'asks/' }), s.list({ prefix: 'askfile/' })]);
    const have = new Set(a.blobs.map(b => b.key.slice(5)));
    // pieces of orders that were never finished go away after three hours
    const old = f.blobs.filter(b => { const id = b.key.split('/')[1]; return !have.has(id) && Date.now() - parseInt(id, 36) > 108e5 }).slice(0, 60);
    await Promise.all(old.map(b => s.delete(b.key)));
    const l = await Promise.all([...have].sort().reverse().slice(0, 100).map(id => s.get('asks/' + id, { type: 'json' })));
    return json({ asks: l.filter(Boolean), pays: (await lonely(s)).slice(0, 50), posts: !!Netlify.env.get('RESEND_API_KEY'), whop: !!Netlify.env.get('WHOP_WEBHOOK_SECRET') });
  }
  if (what === 'askfile' && req.method === 'GET') {
    const [, , id, n, i] = way;
    if (!ASK.test(id || '') || !/^\d{1,2}$/.test(n || '') || !/^\d{1,2}$/.test(i || '')) return json({ error: 'Not found' }, 404);
    const d = await s.get(`askfile/${id}/${n}~${i}`, { type: 'arrayBuffer' });
    // always as plain bytes, so nothing a stranger sent can run on our address
    return d ? new Response(d, { headers: { 'content-type': 'application/octet-stream', 'content-disposition': 'attachment', 'x-content-type-options': 'nosniff', 'cache-control': 'private, max-age=3600' } }) : json({ error: 'Not found' }, 404);
  }
  if (req.method === 'GET') return json({ error: 'Not found' }, 404);
  if (!fromHere(req)) return json({ error: 'Wrong address.' }, 403);

  if (what === 'start') return json({ id: randomUUID() });

  if (what === 'file' && way[3] === 'w') {
    const p = wpath(way.slice(4)), n = Number(url.searchParams.get('n') || 1), i = Number(url.searchParams.get('i') || 0);
    if (!ID.test(way[2] || '') || !p) return json({ error: 'This kind of file cannot be used in a website.' }, 400);
    if (!Number.isInteger(n) || !Number.isInteger(i) || n < 1 || n > MAXW || i < 0 || i >= n) return json({ error: 'One file is too big. Keep each one under 18 MB.' }, 413);
    const b = await req.arrayBuffer();
    if (b.byteLength > MAX_PART) return json({ error: 'This piece is too big.' }, 413);
    await s.set(`file/${way[2]}/w/${p}${i ? '~' + i : ''}`, b, { metadata: { n } });
    return json({ ok: true });
  }
  if (what === 'file') {
    const [, , id, file] = way;
    if (!ID.test(id || '') || !FILE.test(file || '')) return json({ error: 'Wrong file.' }, 400);
    const b = await req.arrayBuffer(), h = new Uint8Array(b, 0, Math.min(3, b.byteLength));
    if (!b.byteLength || b.byteLength > MAX_PART) return json({ error: 'This piece is too big.' }, 413);
    if (file.endsWith('.jpg') && !(h[0] === 255 && h[1] === 216 && h[2] === 255)) return json({ error: 'Not a picture.' }, 415);
    await s.set(`file/${id}/${file}`, b);
    return json({ ok: true });
  }

  let b = {};
  try { b = await req.json() } catch { return json({ error: 'Empty.' }, 400) }
  const id = String(b.id || '');

  // the website itself: our own files, or a link
  const live = async () => {
    if (b.page === 'file') {
      const p = wpath(String(b.main || '').split('/').map(encodeURIComponent));
      if (!p || !/\.html?$/i.test(p) || !(await s.getMetadata(`file/${id}/w/${p}`))) return { error: 'The website did not arrive completely. Please try again.' };
      return { page: 'file', main: p.split('/').map(encodeURIComponent).join('/') };
    }
    if (b.page === 'link') {
      let u; try { u = new URL(String(b.u)) } catch {}
      if (!u || u.protocol !== 'https:' || u.host === url.host || u.href.length > 500) return { error: 'The link must start with https://' };
      return { page: 'link', u: u.href, ...(b.nf ? { nf: 1 } : {}) };
    }
    return {};
  };
  if (what === 'look') {
    let u; try { u = new URL(String(b.u)) } catch {}
    if (!u || u.protocol !== 'https:' || u.port || !/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(u.hostname) || /\.(internal|local|localhost)$/i.test(u.hostname)) return json({ error: 'The link must start with https://' }, 400);
    if (u.host === url.host) return json({ error: 'This is your own MARQUE site. Use the link of another website.' }, 400);
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(8000), headers: { accept: 'text/html', 'user-agent': 'Mozilla/5.0 (compatible; MARQUE)' } });
      if (!r.ok) return json({ error: `This website answers with an error (${r.status}). Check the link.` }, 400);
      const x = (r.headers.get('x-frame-options') || '').toLowerCase(), f = /frame-ancestors([^;]*)/i.exec(r.headers.get('content-security-policy') || '');
      const t = /<title[^>]*>([^<]{1,200})/i.exec((await r.text()).slice(0, 2e5));
      return json({ u: r.url || u.href, nf: /deny|sameorigin/.test(x) || (!!f && !/\*(\s|$)|https:(\s|$)/.test(f[1])), t: text((t?.[1] || '').replace(/&amp;/g, '&').split(/ [|\u2013\u2014-] /)[0], 40) });
    } catch { return json({ error: 'This website did not answer. Check the link.' }, 400) }
  }
  if (what === 'page') {
    const l = await live();
    if (l.error) return json(l, 400);
    const r = await change(s, q => { const x = q.items.find(x => x.id === id && x.k === 'site'); if (!x) return { error: 'It is gone already.' }; for (const k of ['page', 'main', 'u', 'nf']) delete x[k]; Object.assign(x, l) });
    if (!r.error) { const keep = l.page === 'file' ? `file/${id}/w/${l.main.split('/')[0]}/` : '-', { blobs } = await s.list({ prefix: `file/${id}/w/` }); await Promise.all(blobs.filter(q => !q.key.startsWith(keep)).map(q => s.delete(q.key))) }
    return json(r.error ? r : r.list, r.error ? 404 : 200);
  }

  if (what === 'add') {
    const l = b.k === 'site' ? await live() : {};
    if (l.error) return json(l, 400);
    const still = b.k === 'site' && l.page && !Number(b.parts), moving = b.k !== 'poster' && b.k !== 'spost' && !still, parts = moving ? Number(b.parts) : 0;
    if (!ID.test(id) || !KINDS.includes(b.k) || !Number.isInteger(parts) || parts < 0 || parts > MAX_PARTS || (moving && !parts)) return json({ error: 'Something is missing.' }, 400);
    const need = moving ? ['wall.jpg', ...(b.k === 'site' ? ['strip.jpg'] : []), ...Array.from({ length: parts }, (_, i) => 'v' + i)] : still ? ['wall.jpg'] : ['wall.jpg', 'full.jpg'];
    const there = new Set((await s.list({ prefix: `file/${id}/` })).blobs.map(x => x.key.split('/').pop()));
    if (need.some(n => !there.has(n))) return json({ error: 'The upload was not complete. Please try again.' }, 400);
    const item = { id, k: b.k, t: /^s(reel|post)$/.test(b.k) ? '' : text(b.t, 40) || 'Untitled', l: text(b.l, 90), at: Date.now(), ...l };
    if (parts) { item.parts = parts; item.type = b.type === 'video/webm' ? 'video/webm' : 'video/mp4'; if (there.has('loop') && ['video/mp4', 'video/webm'].includes(b.loop)) { item.loop = b.loop; if (b.q) item.lp = 'loop' } }
    const r = await change(s, l => { if (l.items.length >= MAX_ITEMS) return { error: 'The house is full. Delete something first.' }; if (!l.items.some(x => x.id === id)) l.items.unshift(item) });
    return json(r.error ? r : r.list, r.error ? 409 : 200);
  }
  if (what === 'text') {
    const r = await change(s, l => { const x = l.items.find(x => x.id === id); if (!x) return { error: 'It is gone already.' }; x.t = text(b.t, 40) || 'Untitled'; x.l = text(b.l, 90) });
    return json(r.error ? r : r.list, r.error ? 404 : 200);
  }
  // the cover of a reel: the picture that hangs on the cinema wall
  if (what === 'cover') {
    const f = String(b.f || '');
    if (!ID.test(id) || !/^c[0-9a-z]{6,10}\.jpg$/.test(f) || !(await s.getMetadata(`file/${id}/${f}`))) return json({ error: 'The picture did not arrive. Please try again.' }, 400);
    let old = '';
    const r = await change(s, l => { const x = l.items.find(x => x.id === id && x.k === 'film'); if (!x) return { error: 'It is gone already.' }; old = x.cv || ''; x.cv = f });
    if (!r.error && old && old !== f) await s.delete(`file/${id}/${old}`);
    return json(r.error ? r : r.list, r.error ? 404 : 200);
  }
  // a smoother small loop for a video that is already here
  if (what === 'loop') {
    const f = String(b.f || '');
    if (!ID.test(id) || !/^s[0-9a-z]{6,10}$/.test(f) || !(await s.getMetadata(`file/${id}/${f}`))) return json({ error: 'The loop did not arrive.' }, 400);
    let old = '';
    const r = await change(s, l => { const x = l.items.find(x => x.id === id && x.parts); if (!x) return { error: 'It is gone already.' }; old = x.lp || (x.loop ? 'loop' : ''); x.lp = f; x.loop = 'video/mp4' });
    if (!r.error && old && old !== f) await s.delete(`file/${id}/${old}`);
    return json(r.error ? r : r.list, r.error ? 404 : 200);
  }
  // one of the pictures that came with the house: gone for good
  if (what === 'gone') {
    const k = text(b.key, 80);
    if (!/^(poster|film|site):./.test(k)) return json({ error: 'Wrong picture.' }, 400);
    const r = await change(s, l => { if (!l.gone.includes(k)) l.gone = [...l.gone, k].slice(-200); l.hide = l.hide.filter(x => x !== k); l.noshop = l.noshop.filter(x => x !== k) });
    return json(r.error ? r : r.list, r.error ? 409 : 200);
  }
  if (what === 'order') {
    if (!KINDS.includes(b.k) || !Array.isArray(b.keys) || b.keys.length > 400) return json({ error: 'Wrong order.' }, 400);
    const keys = [...new Set(b.keys.map(x => text(x, 80)).filter(Boolean))], r = await change(s, l => { l.order = { ...l.order, [b.k]: keys } });
    return json(r.error ? r : r.list, r.error ? 409 : 200);
  }
  if (what === 'shop') {
    const K = ['posts3', 'posts6', 'posts9', 'reel5', 'reel10', 'reel15', 'name', 'website', 'all'], p = {}, w = {}, d = {};
    for (const k of K) {
      if (b.p?.[k] === undefined) { const o = (await read(s)).list.shop || {}; p[k] = o.p?.[k] ?? ''; w[k] = o.w?.[k] ?? ''; d[k] = o.d?.[k] ?? ''; continue }
      const n = Number(String(b.p?.[k] ?? '').replace(',', '.')), raw = String(b.p?.[k] ?? '').trim();
      if (raw && !(n >= 0 && n < 100000)) return json({ error: 'One price is not a number.' }, 400);
      p[k] = raw ? Math.round(n * 100) / 100 : '';
      const l = String(b.w?.[k] ?? '').trim();
      let host = ''; try { const u = new URL(l); if (u.protocol === 'https:') host = u.hostname } catch {}
      if (l && !(host === 'whop.com' || host.endsWith('.whop.com'))) return json({ error: 'A payment link must start with https://whop.com' }, 400);
      w[k] = l.slice(0, 300);
      d[k] = text(b.d?.[k], 40);
    }
    const tx = {}; for (const q of ['posts', 'reel', 'site']) tx[q] = { t: text(b.tx?.[q]?.t, 30), l: text(b.tx?.[q]?.l, 120), g: text(b.tx?.[q]?.g, 400), m: text(b.tx?.[q]?.m, 400) };
    const off = ['posts', 'reel', 'site'].filter(q => Array.isArray(b.off) && b.off.includes(q));
    const c = parseInt(b.changes, 10), shop = { tx, off, note: text(b.note, 160), cur: ['€', '$', '£', 'лв'].includes(b.cur) ? b.cur : '€', p, w, d, changes: c >= 0 && c < 20 ? c : '', refund: text(b.refund, 300) };
    const r = await change(s, l => { l.shop = shop });
    return json(r.error ? r : r.list, r.error ? 409 : 200);
  }
  // maintenance mode: visitors see the page soon.html instead of the house
  if (what === 'closed') {
    const r = await change(s, l => { l.closed = b.on ? l.closed || Date.now() : 0 });
    return json(r.error ? r : r.list, r.error ? 409 : 200);
  }
  // our own plan for an order: where it stands, when it should be ready and a note for us. The customer never sees it
  if (what === 'askplan') {
    const x = ASK.test(b.id || '') && await edit(s, 'asks/' + b.id, a => {
      const p = a.plan = { ...a.plan };
      if (['', 'do', 'work', 'sent', 'done'].includes(b.stage)) { a.done = b.stage === 'done'; p.stage = a.done ? '' : b.stage; p.at = Date.now() }
      if (b.due === '' || /^20\d\d-\d\d-\d\d$/.test(b.due || '')) p.due = b.due;
      if (typeof b.memo === 'string') p.memo = b.memo.replace(/[\u0000-\u0009\u000b-\u001f<>]/g, ' ').trim().slice(0, 1000);
    });
    return x ? json({ plan: x.plan, done: !!x.done }) : json({ error: 'Not found' }, 404);
  }
  if (what === 'askdone') {
    const k = 'asks/' + b.id, x = ASK.test(b.id || '') && await s.get(k, { type: 'json' });
    if (!x) return json({ error: 'Not found' }, 404);
    if (b.del) { const { blobs } = await s.list({ prefix: `askfile/${b.id}/` }); await Promise.all([s.delete(k), ...blobs.map(f => s.delete(f.key))]) }
    else await edit(s, k, a => { a.done = !!b.on });
    return json({ ok: true });
  }
  // a payment that came with another email: say by hand that this one is paid
  if (what === 'askpaid') {
    const n = Number(b.n), x = ASK.test(b.id || '') && await edit(s, 'asks/' + b.id, a => { const i = a.it[n]; if (!i) return false; if (b.on) i.paid ||= { at: Date.now(), amt: '', id: '' }; else delete i.paid });
    return x ? json({ it: x.it }) : json({ error: 'Not found' }, 404);
  }
  if (what === 'paygone') {
    if (!/^[\w-]{1,70}$/.test(b.id || '')) return json({ error: 'Not found' }, 404);
    return json({ ok: !!(await edit(s, 'pay/' + b.id, p => { p.ask = 'hand' })) });
  }
  if (what === 'show') {
    const key = text(b.key, 60), r = await change(s, l => { l.noshop = l.noshop.filter(x => x !== key); if (!b.on && key) l.noshop.push(key) });
    return json(r.error ? r : r.list, r.error ? 409 : 200);
  }
  if (what === 'hide') {
    const key = text(b.key, 60), r = await change(s, l => { l.hide = l.hide.filter(x => x !== key); if (b.on && key) l.hide.push(key) });
    return json(r.error ? r : r.list, r.error ? 409 : 200);
  }
  if (what === 'delete') {
    if (!ID.test(id)) return json({ error: 'Not found' }, 404);
    const r = await change(s, l => { l.items = l.items.filter(x => x.id !== id); for (const q of ['noshop', 'hide']) l[q] = l[q].filter(x => x !== 'u:' + id) });
    if (!r.error) await wipe(s, id);
    return json(r.error ? r : r.list, r.error ? 409 : 200);
  }
  return json({ error: 'Not found' }, 404);
};

export const config = { path: ['/api/house', '/api/backstage', '/api/start', '/api/add', '/api/text', '/api/order', '/api/hide', '/api/shop', '/api/show', '/api/look', '/api/page', '/api/delete', '/api/asked', '/api/askdone', '/api/askplan', '/api/closed', '/api/cover', '/api/loop', '/api/gone', '/api/askpaid', '/api/paygone', '/api/askfile/*', '/api/file/*', '/media/*'] };
