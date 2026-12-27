// Who may go backstage. The password lives only in Netlify, as the environment variable ADMIN_PASSWORD.
import { createHmac, createHash, timingSafeEqual } from 'node:crypto';

const DAYS = 7, NAME = 'mq_backstage';
const secret = () => Netlify.env.get('ADMIN_PASSWORD') || '';
export const ready = () => secret().length >= 12;
const hash = s => createHash('sha256').update(String(s)).digest();
const same = (a, b) => timingSafeEqual(hash(a), hash(b));
const sign = until => createHmac('sha256', hash('marque-backstage:' + secret())).update(String(until)).digest('base64url');

// a stamp for one visitor's request
export const stamp = id => createHmac('sha256', hash('marque-ask:' + secret())).update(String(id)).digest('base64url');
export const stampIsRight = (id, sig) => ready() && typeof sig === 'string' && same(sig, stamp(id));

// the key in a customer's own payment link
export const paykey = id => createHmac('sha256', hash('marque-pay:' + secret())).update(String(id)).digest('base64url').slice(0, 24);
export const paykeyIsRight = (id, k) => ready() && typeof k === 'string' && same(k, paykey(id));

export const passwordIsRight = p => ready() && typeof p === 'string' && same(p, secret());
export const cookie = on => {
  const until = Date.now() + DAYS * 864e5;
  return `${NAME}=${on ? until + '.' + sign(until) : ''}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${on ? DAYS * 86400 : 0}`;
};
export const isAdmin = req => {
  if (!ready()) return false;
  const c = (req.headers.get('cookie') || '').split(/;\s*/).find(x => x.startsWith(NAME + '='));
  const [until, sig] = (c || '').slice(NAME.length + 1).split('.');
  return !!sig && Number(until) > Date.now() && same(sig, sign(until));
};
// changes are only accepted from our own page
export const fromHere = req => {
  try { return new URL(req.headers.get('origin')).host === new URL(req.url).host } catch { return false }
};
export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });
