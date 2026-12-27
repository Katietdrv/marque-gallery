// Every half hour: whoever sent an order and left without paying gets one friendly letter with the payment link. Only one, ever.
import { store, THING, tariff, planOf, orderLetter, send, edit } from '../lib/post.mjs';

export default async () => {
  const s = store();
  if ((await s.get('list', { type: 'json' }))?.closed) return new Response('closed'); // maintenance mode: nobody is sent to a closed door
  const { blobs } = await s.list({ prefix: 'asks/' }), now = Date.now(), shop = await tariff(s);
  // the time is in the name of the order, so only the last day has to be opened
  const l = blobs.map(b => b.key).filter(k => { const age = now - parseInt(k.slice(5), 36); return age > 20 * 6e4 && age < 864e5 });
  for (const key of l.slice(0, 40)) {
    const a = await s.get(key, { type: 'json' });
    if (!a || a.done || a.wrote || !a.it.some(i => THING[i.k] && !i.paid && planOf(shop, i.k))) continue;
    // remember first, so nobody is ever written to twice
    if (!(await edit(s, key, x => { if (x.wrote || x.it.every(i => !i.k || i.paid)) return false; x.wrote = { order: now } }))) continue;
    await send(s, a.email, orderLetter(shop, a), 'order-' + a.id);
  }
  return new Response('ok');
};

export const config = { schedule: '*/30 * * * *' };
