import { getStore } from '@netlify/blobs';

/* The guestbook.
   Netlify Blobs, so there is no external service, no API key to leak, and
   nothing for the visitor to sign up for. One JSON document holds the board;
   it is small and append-only, and a public board needs guard rails more than
   it needs throughput. */

const KEY = 'board';
const MAX_ENTRIES = 500;      // what is kept
const MAX_TEXT = 140;
const MAX_NAME = 16;
const MIN_GAP_MS = 4000;      // one post per visitor per few seconds

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'access-control-allow-origin': '*',
      'access-control-allow-headers': 'content-type',
      'access-control-allow-methods': 'GET,POST,OPTIONS'
    }
  });

// Strip anything that could become markup when the page renders it. The client
// escapes too; doing it here as well means a bad entry never reaches storage.
const clean = (s, max) =>
  String(s ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, max);

export default async (req) => {
  if (req.method === 'OPTIONS') return json({ ok: true });
  const store = getStore({ name: 'guestbook', consistency: 'strong' });

  if (req.method === 'GET') {
    const board = (await store.get(KEY, { type: 'json' })) || [];
    return json({ ok: true, entries: board.slice(-120) });
  }

  if (req.method !== 'POST') return json({ ok: false, error: 'method' }, 405);

  let body;
  try { body = await req.json(); } catch { return json({ ok: false, error: 'bad json' }, 400); }

  const text = clean(body.text, MAX_TEXT);
  const who = clean(body.who, MAX_NAME);
  if (!text) return json({ ok: false, error: 'empty' }, 400);

  // A rough per-visitor throttle. Netlify gives us the client IP; it is only
  // ever hashed, never stored, so the board holds no addresses.
  const ip = req.headers.get('x-nf-client-connection-ip') || '0';
  let hash = 0;
  for (let i = 0; i < ip.length; i++) hash = (hash * 31 + ip.charCodeAt(i)) | 0;
  const tag = String(hash >>> 0);

  const board = (await store.get(KEY, { type: 'json' })) || [];
  const now = Date.now();
  const last = [...board].reverse().find(e => e.t === tag);
  if (last && now - last.at < MIN_GAP_MS) {
    return json({ ok: false, error: 'slow down' }, 429);
  }
  // identical consecutive posts are almost always a stuck button
  if (board.length && board[board.length - 1].text === text) {
    return json({ ok: true, entries: board.slice(-120) });
  }

  board.push({ who, text, at: now, t: tag });
  await store.setJSON(KEY, board.slice(-MAX_ENTRIES));
  return json({ ok: true, entries: board.slice(-120) });
};

export const config = { path: '/api/guestbook' };
