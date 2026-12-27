import { passwordIsRight, cookie, ready, fromHere, json } from '../lib/door.mjs';

export default async req => {
  if (!fromHere(req)) return json({ error: 'Wrong address.' }, 403);
  let body = {};
  try { body = await req.json() } catch {}
  if (body.out) return json({ ok: true }, 200, { 'set-cookie': cookie(false) });
  if (!ready()) return json({ error: 'setup' }, 503);
  if (!passwordIsRight(body.password)) {
    await new Promise(r => setTimeout(r, 700));
    return json({ error: 'wrong' }, 401);
  }
  return json({ ok: true }, 200, { 'set-cookie': cookie(true) });
};

export const config = {
  path: '/api/login',
  method: 'POST',
  rateLimit: { action: 'rate_limit', aggregateBy: ['ip', 'domain'], windowSize: 60, windowLimit: 8 }
};
