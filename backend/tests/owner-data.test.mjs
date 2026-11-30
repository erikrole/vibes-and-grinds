import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { sqliteAdapter } from '../../shared/sqlite-adapter.mjs';
import { ownerSession, authorizeWrite, hash, isOwner, mutationRequiresOwner } from '../../shared/auth.mjs';
import { resolveShop, sameLocation } from '../../shared/shops.mjs';
import { visitRoute, ownerDataRoute } from '../../shared/visits.mjs';
import { vestRoute } from '../../shared/vest.mjs';
import { onRequestGet as autocomplete } from '../../functions/api/places-autocomplete.js';
import { onRequestGet as details } from '../../functions/api/places-details.js';
import { onRequestGet as gameStats } from '../../functions/api/vest/game-stats/[eventId].js';
const require = createRequire(import.meta.url);
const { open } = require('sqlite');
const sqlite3 = require('sqlite3');
const key = 'isolated-test-key';
const origin = 'https://coffee.example.test';
const req = (path, method = 'GET', body, cookie = '', requestOrigin = origin) => new Request(origin + path, {
  method, headers: { Origin: requestOrigin, Cookie: cookie, 'Content-Type': 'application/json' }, body: body == null ? undefined : JSON.stringify(body),
});
async function fixture() {
  const db = await open({ filename: ':memory:', driver: sqlite3.Database });
  await db.exec(await readFile(new URL('../../schema.sql', import.meta.url), 'utf8'));
  return { db, DB: sqliteAdapter(db), OWNER_KEY_HASH: await hash(key) };
}
async function login(env) {
  const response = await ownerSession(req('/api/owner/session', 'POST', { key }), env);
  assert.equal(response.status, 200);
  return response.headers.get('Set-Cookie').split(';')[0];
}
const visit = { date: '2026-10-04', coffee_shop_name: 'Main Street Coffee', city: 'Madison, WI', coffee_shop_address: '123 Main Street', coffee_shop_place_id: 'google:one', coffee_shop_lat: 43.07, coffee_shop_lng: -89.4, vibe_rating: 0, coffee_rating: 8.6, visit_type: 'road' };

test('anonymous mutations are rejected', async () => {
  const env = await fixture();
  try {
    const writes = [
      ['POST', '/api/visits'],
      ['PUT', '/api/visits/1'],
      ['PATCH', '/api/visits/1'],
      ['DELETE', '/api/visits/1'],
      ['POST', '/api/upload'],
      ['PUT', '/api/vest/games'],
      ['POST', '/api/owner/backfill'],
      ['POST', '/api/owner/trash/1'],
      ['DELETE', '/api/owner/export'],
    ];
    for (const [method, path] of writes) {
      assert.equal(mutationRequiresOwner(method, path), true, `${method} ${path}`);
      const denied = await authorizeWrite(req(path, method, {}), env);
      assert.equal(denied.status, 401, `${method} ${path}`);
      assert.equal((await denied.json()).error, 'Sign in as the owner to make changes.');
    }
    assert.equal(mutationRequiresOwner('GET', '/api/visits'), false);
    assert.equal(mutationRequiresOwner('HEAD', '/api/vest/games'), false);
    assert.equal(mutationRequiresOwner('OPTIONS', '/api/upload'), false);
    assert.equal(mutationRequiresOwner('POST', '/api/owner/session'), false);
    assert.equal(mutationRequiresOwner('DELETE', '/api/owner/session'), false);
    const unconfigured = await authorizeWrite(req('/api/visits', 'DELETE', {}), { ...env, OWNER_KEY_HASH: '' });
    assert.equal(unconfigured.status, 401);
    const offsite = await authorizeWrite(req('/api/visits', 'POST', visit, '', 'https://evil.test'), env);
    assert.equal(offsite.status, 403);
  } finally { await env.db.close(); }
});

test('owner sessions fail closed, enforce origin, reject forged cookies and expire on logout', async () => {
  const env = await fixture();
  try {
    assert.equal((await authorizeWrite(req('/api/visits', 'POST', visit), env)).status, 401);
    assert.equal((await ownerSession(req('/api/owner/session', 'POST', { key }, '', 'https://evil.test'), env)).status, 403);
    assert.equal((await ownerSession(req('/api/owner/session', 'POST', { key: 'wrong' }), env)).status, 401);
    const response = await ownerSession(req('/api/owner/session', 'POST', { key }), env);
    assert.match(response.headers.get('Set-Cookie'), /__Host-vg_owner=.*HttpOnly; SameSite=Strict; Max-Age=43200; Secure/);
    const cookie = response.headers.get('Set-Cookie').split(';')[0];
    assert.equal(await authorizeWrite(req('/api/upload', 'POST', {}, cookie), env), null);
    assert.equal((await authorizeWrite(req('/api/upload', 'POST', {}, cookie, 'https://evil.test'), env)).status, 403);
    assert.equal(await isOwner(req('/api/owner/session', 'GET', null, '__Host-vg_owner=' + 'f'.repeat(64)), env), false);
    assert.equal(await isOwner(req('/api/owner/session', 'GET', null, cookie), { ...env, OWNER_KEY_HASH: await hash('rotated-key') }), false);
    await ownerSession(req('/api/owner/session', 'DELETE', null, cookie), env);
    assert.equal(await isOwner(req('/api/owner/session', 'GET', null, cookie), env), false);
    assert.equal(await isOwner(req('/api/owner/session', 'GET', null, cookie), { ...env, OWNER_KEY_HASH: '' }), false);
  } finally { await env.db.close(); }
});

test('sign-in throttling is persistent and concurrent batches remain valid', async () => {
  const env = await fixture();
  try {
    for (let n = 0; n < 8; n++) assert.equal((await ownerSession(req('/api/owner/session', 'POST', { key: 'wrong' }), env)).status, 401);
    assert.equal((await ownerSession(req('/api/owner/session', 'POST', { key }), env)).status, 429);
    await env.db.run('DELETE FROM owner_login_attempts');
    const responses = await Promise.all([ownerSession(req('/api/owner/session', 'POST', { key }), env), ownerSession(req('/api/owner/session', 'POST', { key }), env)]);
    assert.deepEqual(responses.map((response) => response.status), [200, 200]);
  } finally { await env.db.close(); }
});

test('provider aliases converge, concurrent saves share identity, and branches stay separate', async () => {
  const env = await fixture();
  try {
    const ids = await Promise.all([resolveShop(env.DB, visit), resolveShop(env.DB, visit)]);
    assert.equal(ids[0], ids[1]);
    const apple = await resolveShop(env.DB, { ...visit, coffee_shop_place_id: 'apple:new', coffee_shop_address: '123 Main St' });
    assert.equal(apple, ids[0]);
    const branch = { ...visit, coffee_shop_place_id: 'apple:other', city: 'Chicago, IL', coffee_shop_lat: 41.88, coffee_shop_lng: -87.63 };
    assert.equal(sameLocation(branch, visit), false);
    assert.notEqual(await resolveShop(env.DB, branch), apple);
    assert.notEqual(await resolveShop(env.DB, { ...branch, city: visit.city, coffee_shop_place_id: 'apple:conflict' }), apple);
    const manual = { ...visit, coffee_shop_address: null, coffee_shop_lat: null, coffee_shop_lng: null, coffee_shop_place_id: null };
    assert.notEqual(await resolveShop(env.DB, manual), apple);
  } finally { await env.db.close(); }
});

test('create, edit, soft delete, restore and export preserve IDs and original records', async () => {
  const env = await fixture();
  try {
    const cookie = await login(env);
    assert.equal((await visitRoute(req('/api/visits', 'POST', { ...visit, date: '2026-02-31' }), env.DB)).status, 400);
    const created = await (await visitRoute(req('/api/visits', 'POST', visit), env.DB)).json();
    assert.equal(created.vibe_rating, 0); assert.equal(created.coffee_rating, 8.6);
    assert.ok(created.shop_id);
    const edited = await (await visitRoute(req('/api/visits/' + created.id, 'PUT', { ...created, notes: 'Saved note' }), env.DB, created.id)).json();
    assert.equal(edited.shop_id, created.shop_id);
    assert.equal((await visitRoute(req('/api/visits/' + created.id, 'DELETE'), env.DB, created.id)).status, 204);
    assert.equal((await visitRoute(req('/api/visits/' + created.id), env.DB, created.id)).status, 404);
    assert.equal((await ownerDataRoute(req('/api/owner/trash'), env)).status, 401);
    const trash = await (await ownerDataRoute(req('/api/owner/trash', 'GET', null, cookie), env)).json();
    assert.equal(trash[0].notes, 'Saved note');
    const restored = await (await ownerDataRoute(req('/api/owner/trash/' + created.id, 'POST', {}, cookie), env, created.id)).json();
    assert.equal(restored.id, created.id); assert.equal(restored.shop_id, created.shop_id);
    const snapshot = await (await ownerDataRoute(req('/api/owner/export', 'GET', null, cookie), env)).json();
    assert.equal(snapshot.coffee_visits.length, 1); assert.equal(snapshot.owner_sessions, undefined);
  } finally { await env.db.close(); }
});

test('Vest saves validate all rows, reject stale revisions, preserve metadata and allow recovery', async () => {
  const env = await fixture();
  try {
    const cookie = await login(env);
    const game = { id: 1, opponent: 'Opponent', date: '2026-03-01', location: 'vs', outfit: 'Red Vest', result: 'W', espn_event_id: '123' };
    assert.equal((await vestRoute(req('/api/vest/games', 'PUT', { games: [game], revision: 0 }), env.DB)).status, 200);
    assert.equal((await vestRoute(req('/api/vest/games', 'PUT', { games: [{}], revision: 1 }), env.DB)).status, 400);
    assert.equal((await vestRoute(req('/api/vest/games', 'PUT', { games: [], revision: 0 }), env.DB)).status, 409);
    const responses = await Promise.all([vestRoute(req('/api/vest/games', 'PUT', { games: [{ ...game, outfit: 'Gray' }], revision: 1 }), env.DB), vestRoute(req('/api/vest/games', 'PUT', { games: [], revision: 1 }), env.DB)]);
    assert.deepEqual(responses.map((response) => response.status).sort(), [200, 409]);
    const current = await (await vestRoute(req('/api/vest/games'), env.DB)).json();
    assert.equal(current.revision, 2);
    const history = await (await ownerDataRoute(req('/api/owner/vest-history', 'GET', null, cookie), env)).json();
    assert.equal(history[0].game_count, 1);
    assert.equal((await ownerDataRoute(req('/api/owner/vest-history/' + history[0].id, 'POST', {}, cookie), env, history[0].id)).status, 200);
    const restored = await (await vestRoute(req('/api/vest/games'), env.DB)).json();
    assert.equal(restored.games[0].espn_event_id, '123'); assert.equal(restored.games[0].outfit, 'Red Vest');
  } finally { await env.db.close(); }
});

const espnEvent = (id, date, { opponent, completed = false, wi = 70, opp = 60, period = 2 }) => ({
  id, date, competitions: [{ neutralSite: false, status: { period, type: { completed } }, competitors: [
    { team: { id: '275', location: 'Wisconsin' }, homeAway: 'home', score: completed ? { value: wi } : {} },
    { team: { id: '9', location: opponent }, homeAway: 'away', score: completed ? { value: opp } : {} },
  ] }],
});
const espnStub = (events, calls = []) => async (url) => {
  calls.push(url);
  if (String(url).includes('seasontype=3')) return new Response(JSON.stringify({ events: [] }));
  return new Response(JSON.stringify({ events }));
};

test('quick Vest writes take results from ESPN and only touch unplayed games', async () => {
  const env = await fixture();
  try {
    const cookie = await login(env);
    const events = [
      espnEvent('901', '2026-02-01T01:00:00Z', { opponent: 'Iowa', completed: true, wi: 80, opp: 70, period: 3 }),
      espnEvent('902', '2026-02-05T01:00:00Z', { opponent: 'Ohio State', completed: true, wi: 60, opp: 71 }),
      espnEvent('903', '2099-03-01T01:00:00Z', { opponent: 'Indiana' }),
    ];
    const calls = [];
    const post = async (body, fetcher = espnStub(events, calls)) => vestRoute(req('/api/vest/games', 'POST', body), env.DB, fetcher);
    const pendingLinked = { id: 1, opponent: 'Ohio State', date: '2026-02-04', location: 'vs', outfit: 'Red Vest', result: '', espn_event_id: '902' };
    const pendingManual = { id: 2, opponent: 'Scrimmage', date: '2026-01-02', location: 'vs', outfit: '', result: '' };
    assert.equal((await vestRoute(req('/api/vest/games', 'PUT', { games: [pendingLinked, pendingManual], revision: 0 }), env.DB)).status, 200);

    assert.equal((await post({ add: { opponent: '  ', date: '2026-03-01' } })).status, 400);
    assert.equal((await post({})).status, 400);
    assert.equal((await post({ add: { opponent: 'Ohio State', date: '2026-02-04', espn_event_id: '902', outfit: 'Red Vest' } })).status, 409);
    // Future and unfinished games cannot be added.
    assert.equal((await post({ add: { opponent: 'Indiana', date: '2099-02-28', espn_event_id: '903', outfit: 'Red Vest' } })).status, 400);
    assert.equal((await post({ add: { opponent: 'Exhibition', date: '2099-01-01', result: 'W', outfit: 'Red Vest' } })).status, 400);
    assert.equal((await post({ add: { opponent: 'Exhibition', date: '2026-01-01', result: '', outfit: 'Red Vest' } })).status, 400);
    // ESPN down: nothing is saved.
    assert.equal((await post({ add: { opponent: 'Iowa', date: '2026-01-31', espn_event_id: '901' } })).status, 400, 'an outfit is required');
    assert.equal((await post({ add: { opponent: 'Iowa', date: '2026-01-31', espn_event_id: '901', outfit: 'Gray Zip' } }, async () => new Response('', { status: 503 }))).status, 502);

    // The client's result is ignored; ESPN's final and overtime win.
    const added = await (await post({ add: { id: 77, opponent: ' Iowa ', date: '2026-01-31', location: 'vs', ranking: '12', espn_event_id: '901', result: 'L', outfit: 'Gray Zip' } })).json();
    const iowa = added.games.find((game) => game.opponent === 'Iowa');
    assert.equal(iowa.id, 3, 'the server assigns IDs');
    assert.equal(iowa.result, 'W'); assert.equal(iowa.overtime, true); assert.equal(iowa.ranking, 12); assert.equal(iowa.outfit, 'Gray Zip');
    assert.ok(calls.some((url) => url.includes('season=2026')), 'looks up the game season by end year');

    // Linked results come from ESPN, never from a tap.
    assert.equal((await post({ log: { id: 1, result: 'W' } })).status, 400);
    const outfit = await (await post({ log: { id: 1, outfit: 'Blue Vest' } })).json();
    assert.equal(outfit.games.find((game) => game.id === 1).outfit, 'Blue Vest');
    const synced = await (await post({ sync: true })).json();
    const ohioState = synced.games.find((game) => game.id === 1);
    assert.equal(ohioState.result, 'L'); assert.equal(ohioState.outfit, 'Blue Vest'); assert.equal(ohioState.overtime, false);
    const again = await post({ sync: true });
    assert.equal((await again.json()).revision, synced.revision, 'a sync with nothing new does not write');

    // A game ESPN does not list can still be logged by hand while it has no result.
    const manual = await (await post({ log: { id: 2, result: 'W', overtime: true } })).json();
    assert.equal(manual.games.find((game) => game.id === 2).result, 'W');
    assert.equal((await post({ log: { id: 2, result: 'L' } })).status, 403);
    assert.equal((await post({ log: { id: 99, outfit: 'x' } })).status, 404);

    const history = await (await ownerDataRoute(req('/api/owner/vest-history', 'GET', null, cookie), env)).json();
    assert.equal(history.length, 5, 'every quick write leaves a recovery snapshot');
  } finally { await env.db.close(); }
});

test('contributor key can only add visits, photos, and Vest games', async () => {
  const env = { ...(await fixture()), CONTRIB_KEY_HASH: await hash('aj') };
  try {
    const wrong = await ownerSession(req('/api/owner/session', 'POST', { key: 'nope' }), env);
    assert.equal(wrong.status, 401);
    const signIn = await ownerSession(req('/api/owner/session', 'POST', { key: ' aj ' }), env);
    assert.equal(signIn.status, 200);
    assert.deepEqual(await signIn.json(), { owner: false, contributor: true });
    const cookie = signIn.headers.get('Set-Cookie').split(';')[0];
    const allowed = async (method, path) => (await authorizeWrite(req(path, method, {}, cookie), env)) === null;
    assert.equal(await allowed('POST', '/api/visits'), true);
    assert.equal(await allowed('POST', '/api/upload'), true);
    assert.equal(await allowed('POST', '/api/vest/games'), true);
    for (const [method, path] of [['PUT', '/api/visits/1'], ['DELETE', '/api/visits/1'], ['POST', '/api/owner/backfill'], ['PUT', '/api/vest/games'], ['DELETE', '/api/vest/games'], ['POST', '/api/owner/trash/1'], ['POST', '/api/owner/vest-history/1']]) {
      assert.equal(await allowed(method, path), false, `${method} ${path}`);
    }
    assert.equal(await isOwner(req('/api/visits', 'POST', {}, cookie), env), false);
    const status = await (await ownerSession(req('/api/owner/session', 'GET', null, cookie), env)).json();
    assert.deepEqual(status, { owner: false, contributor: true, configured: true });
    await ownerSession(req('/api/owner/session', 'DELETE', null, cookie), env);
    assert.equal(await allowed('POST', '/api/visits'), false);
    // No contributor key configured: the contributor path is closed.
    const closed = await ownerSession(req('/api/owner/session', 'POST', { key: 'aj' }), await fixture());
    assert.equal(closed.status, 401);
  } finally { await env.db.close(); }
});

const placesRoutes = [
  { handler: autocomplete, path: '/api/places-autocomplete?input=' },
  { handler: details, path: '/api/places-details?placeId=' },
];

test('Places routes reject anonymous requests before contacting Google', async (t) => {
  const upstream = t.mock.method(globalThis, 'fetch', () => Response.json({}));
  for (const { handler, path } of placesRoutes) {
    assert.equal((await handler({ request: req(path + 'abc'), env: {} })).status, 401);
  }
  assert.equal(upstream.mock.callCount(), 0);
});

for (const role of ['owner', 'contributor']) {
  test(`Places accepts the ${role} session and enforces both input bounds`, async (t) => {
    const env = await fixture();
    t.after(() => env.db.close());
    env.GOOGLE_MAPS_API_KEY = 'fixture-only';
    if (role === 'contributor') {
      env.CONTRIB_KEY_HASH = env.OWNER_KEY_HASH;
      env.OWNER_KEY_HASH = await hash('other-owner-key');
    }
    const cookie = await login(env);
    const upstream = t.mock.method(globalThis, 'fetch', () => Response.json({}));
    for (const { handler, path } of placesRoutes) {
      for (const [length, status] of [[2, 400], [3, 200], [200, 200], [201, 400]]) {
        const request = req(path + 'a'.repeat(length), 'GET', undefined, cookie);
        assert.equal((await handler({ request, env })).status, status, path + length);
      }
    }
    assert.equal(upstream.mock.callCount(), 4);
  });
}

test('Places shares a per-IP allowance across both routes', async (t) => {
  const env = await fixture();
  t.after(() => env.db.close());
  env.GOOGLE_MAPS_API_KEY = 'fixture-only';
  const cookie = await login(env);
  const upstream = t.mock.method(globalThis, 'fetch', () => Response.json({}));
  async function lookup(index, ip) {
    const { handler, path } = placesRoutes[index % placesRoutes.length];
    const request = req(path + 'abc' + index, 'GET', undefined, cookie);
    request.headers.set('CF-Connecting-IP', ip);
    return handler({ request, env });
  }
  for (let i = 0; i < 30; i++) assert.equal((await lookup(i, '192.0.2.1')).status, 200);
  assert.equal((await lookup(30, '192.0.2.1')).status, 429);
  assert.equal((await lookup(31, '192.0.2.2')).status, 200);
  assert.equal(upstream.mock.callCount(), 31);
});

test('Places omits upstream error details', async (t) => {
  const env = await fixture();
  t.after(() => env.db.close());
  env.GOOGLE_MAPS_API_KEY = 'fixture-only';
  const cookie = await login(env);
  t.mock.method(globalThis, 'fetch', () => Response.json({ error: { message: 'private upstream diagnostic' } }, { status: 403 }));
  for (const { handler, path } of placesRoutes) {
    const response = await handler({ request: req(path + 'abc', 'GET', undefined, cookie), env });
    assert.equal(response.status, 502);
    assert.doesNotMatch(await response.text(), /private upstream diagnostic/);
  }
});

test('Vest game stats rejects malformed event IDs before external or database access', async (t) => {
  const upstream = t.mock.method(globalThis, 'fetch', () => Response.json({}));
  for (const eventId of ['', '123a', '1234567890123', '1&event=2']) {
    assert.equal((await gameStats({ env: {}, params: { eventId } })).status, 400);
  }
  assert.equal(upstream.mock.callCount(), 0);
});
