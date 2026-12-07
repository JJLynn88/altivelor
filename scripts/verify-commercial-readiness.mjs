import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { createConnection } from 'mysql2/promise';

const base = 'http://127.0.0.1:8481';
if (process.env.DB_HOST !== '127.0.0.1' || process.env.DB_NAME !== 'altivelor_ci') {
  throw new Error('This smoke check requires the disposable CI database on loopback.');
}

for (let attempt = 0; attempt < 30; attempt++) {
  const healthy = await fetch(base + '/api/health').then(response => response.ok).catch(() => false);
  if (healthy) break;
  if (attempt === 29) throw new Error('Local server did not become healthy.');
  await delay(1000);
}

const db = await createConnection({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});
const suffix = randomBytes(12).toString('hex');
const adminEmail = `review-admin-${suffix}@example.invalid`;
const memberEmail = `review-member-${suffix}@example.invalid`;
const password = randomBytes(24).toString('hex');

async function authenticate(email, action) {
  const response = await fetch(base + '/api/auth/' + action + '/email', {
    method: 'POST',
    headers: { Origin: base, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, ...(action === 'sign-up' && { name: 'Synthetic review' }) }),
  });
  assert.ok(response.ok, `Authentication returned ${response.status}`);
  return response.headers.getSetCookie().map(cookie => cookie.split(';', 1)[0]).join('; ');
}

function readSnapshot(cookie) {
  return fetch(base + '/api/admin/commercial-readiness', {
    headers: { ...(cookie && { Cookie: cookie }), 'X-Review-Identity': 'reviewer' },
  });
}

try {
  assert.equal((await readSnapshot()).status, 401);
  const member = await authenticate(memberEmail, 'sign-up');
  assert.ok(member);
  assert.equal((await readSnapshot(member)).status, 403);

  await authenticate(adminEmail, 'sign-up');
  await db.execute('UPDATE user SET is_admin = TRUE WHERE email = ?', [adminEmail]);
  const admin = await authenticate(adminEmail, 'sign-in');
  const response = await readSnapshot(admin);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('cache-control') ?? '', /no-store/);
  const { observedAt, ...counts } = await response.json();
  assert.ok(Number.isFinite(Date.parse(observedAt)));
  assert.deepEqual(Object.keys(counts).sort(), [
    'brokerRecords', 'listingsAwaitingReview', 'qualifiedBuyerRecords', 'verifiedInventory',
  ]);
  assert.ok(Object.values(counts).every(value => Number.isSafeInteger(value) && value >= 0));
  console.log('Anonymous and member access denied. Admin received a non-cacheable aggregate snapshot from MySQL.');
} finally {
  await db.execute('DELETE FROM user WHERE email IN (?, ?)', [adminEmail, memberEmail]);
  await db.end();
}
