// Local integration check for the transaction-room API using real accounts against the dev server + MySQL.
// Usage: node --env-file=.env scripts/verify-transaction-room-api.mjs   (dev server running, local docker MySQL)
// Creates throwaway accounts with random passwords, promotes one to admin in the LOCAL database, and prints no credentials.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { createConnection } from 'mysql2/promise';

const mysql = async (sql) => {
  if (process.env.TEST_MYSQL_SOCKET) {
    const connection = await createConnection({
      socketPath: process.env.TEST_MYSQL_SOCKET,
      user: 'root',
      database: process.env.DB_NAME ?? 'altivelor_dev',
    });
    try {
      const [rows] = await connection.query({ sql, rowsAsArray: true });
      return Array.isArray(rows) ? rows[0]?.[0] ?? '' : '';
    } finally {
      await connection.end();
    }
  }
  return execFileSync('docker', ['exec', '-e', `MYSQL_PWD=${process.env.MYSQL_ROOT_PASSWORD ?? ''}`, 'altivelor-db-1', 'mysql', '-uroot', '-N', process.env.DB_NAME ?? 'altivelor_dev', '-e', sql], { encoding: 'utf8' });
};

const BASE = process.env.BASE_URL ?? 'http://localhost:5173';
const PASSWORD = `Pw-${randomBytes(9).toString('hex')}`;
const stamp = Date.now();
let failed = 0;
const check = (ok, label) => { console.log(ok ? 'PASS' : 'FAIL', label); if (!ok) failed++; };

async function account(email, signUp = true) {
  let cookie = '';
  const call = async (path, init = {}) => {
    const res = await fetch(BASE + path, { ...init, headers: { Origin: BASE, Cookie: cookie, ...(init.headers ?? {}) } });
    const set = res.headers.getSetCookie?.() ?? [];
    if (set.length) cookie = set.map((c) => c.split(';')[0]).join('; ');
    return res;
  };
  const json = (body) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const path = signUp ? '/api/auth/sign-up/email' : '/api/auth/sign-in/email';
  const credentials = json({ email, password: PASSWORD, name: 'QA' });
  let r = await call(path, credentials);
  if (r.status === 429) {
    const retryAfter = Number(r.headers.get('retry-after')) || 11;
    if (retryAfter <= 30) {
      await delay((retryAfter + 1) * 1000);
      r = await call(path, credentials);
    }
  }
  if (!r.ok) throw new Error(`auth failed for ${email.split('@')[0]}: ${r.status}`);
  return { email, call, json };
}

const pdf = Buffer.from('%PDF-1.4 integration-secret-contents');
const owner = await account(`owner-${stamp}@example.com`);
const stranger = await account(`stranger-${stamp}@example.com`);
const insurer = await account(`insurer-${stamp}@example.com`);
const admin = await account(`admin-${stamp}@example.com`);
await mysql(`UPDATE user SET is_admin = 1 WHERE email = 'admin-${stamp}@example.com'`);
const anon = await fetch(`${BASE}/api/transaction-rooms`);
check(anon.status === 401, 'unauthenticated list is 401');

const created = await owner.call('/api/transaction-rooms', owner.json({ aircraftLabel: 'Integration aircraft (synthetic)' }));
const { id } = await created.json();
check(created.status === 201 && id, 'owner creates a room');
check((await stranger.call(`/api/transaction-rooms/${id}`)).status === 404, 'stranger gets 404 for the room');

const bad = await owner.call(`/api/transaction-rooms/${id}/documents/doc-1`, { method: 'PUT', headers: { 'Content-Type': 'application/pdf', 'X-File-Name': 'x.pdf' }, body: Buffer.from('MZ not a pdf') });
check(bad.status === 400, 'non-PDF content is rejected even with a PDF content-type');
const up = await owner.call(`/api/transaction-rooms/${id}/documents/doc-1`, { method: 'PUT', headers: { 'Content-Type': 'application/pdf', 'X-File-Name': encodeURIComponent('../reg cert.pdf') }, body: pdf });
check(up.status === 200, 'owner uploads a PDF');
check((await stranger.call(`/api/transaction-rooms/${id}/documents/doc-1`, { method: 'PUT', headers: { 'Content-Type': 'application/pdf' }, body: pdf })).status === 404, 'stranger cannot upload');
const dl = await owner.call(`/api/transaction-rooms/${id}/documents/doc-1`);
check(dl.status === 200 && Buffer.from(await dl.arrayBuffer()).equals(pdf), 'owner downloads identical bytes (decrypted)');
check(dl.headers.get('x-content-type-options') === 'nosniff' && dl.headers.get('content-disposition')?.startsWith('attachment'), 'download is attachment + nosniff');

check((await insurer.call(`/api/transaction-rooms/${id}`)).status === 404, 'unassigned provider gets 404');
const view = await (await owner.call(`/api/transaction-rooms/${id}`)).json();
check(Array.isArray(view.events) && view.events.length >= 2, 'owner sees audit events');
const exp = await owner.call(`/api/transaction-rooms/${id}/actions`, owner.json({ action: 'export' }));
check(exp.status === 200, 'owner exports the room');
check((await stranger.call(`/api/transaction-rooms/${id}/actions`, stranger.json({ action: 'export' }))).status === 404, 'stranger cannot export');
check((await owner.call(`/api/transaction-rooms/${id}/participants`, owner.json({ email: insurer.email, role: 'insurance-intake' }))).status === 403, 'owner cannot self-assign a provider');
const list = await (await owner.call('/api/transaction-rooms')).json();
check(list.some((r) => r.id === id), 'owner lists the room');
check((await (await stranger.call('/api/transaction-rooms')).json()).length === 0, 'stranger lists nothing');

// Ciphertext at rest: the stored column must not contain the plaintext.
const hex = (await mysql(`SELECT HEX(ciphertext) FROM tx_documents WHERE room_id = '${id}' AND id = 'doc-1'`)).trim();
check(hex.length > 0 && !Buffer.from(hex, 'hex').includes(Buffer.from('integration-secret')), 'database holds ciphertext, not plaintext');

// Provider flow: administrator assigns, owner consents and shares, provider reads only the shared document.
await owner.call(`/api/transaction-rooms/${id}/documents/doc-2`, { method: 'PUT', headers: { 'Content-Type': 'application/pdf', 'X-File-Name': 'second.pdf' }, body: pdf });
check((await admin.call(`/api/transaction-rooms/${id}/participants`, admin.json({ email: insurer.email, role: 'insurance-intake' }))).status === 204, 'admin assigns the provider');
const pv = await (await insurer.call(`/api/transaction-rooms/${id}`)).json();
check(pv.yourRole === 'insurance-intake' && pv.documents.length === 0, 'assigned provider sees no documents before consent');
check((await insurer.call(`/api/transaction-rooms/${id}/documents/doc-1`)).status === 404, 'provider cannot download before consent');
check((await owner.call(`/api/transaction-rooms/${id}/actions`, owner.json({ action: 'consent', target: 'insurance-intake', consented: true }))).status === 200, 'owner consents');
check((await owner.call(`/api/transaction-rooms/${id}/actions`, owner.json({ action: 'share', docId: 'doc-1', target: 'insurance-intake' }))).status === 200, 'owner shares doc-1 only');
const pv2 = await (await insurer.call(`/api/transaction-rooms/${id}`)).json();
check(pv2.documents.length === 1 && pv2.events.length === 0, 'provider sees one document and no audit log');
const pdl = await insurer.call(`/api/transaction-rooms/${id}/documents/doc-1`);
check(pdl.status === 200 && Buffer.from(await pdl.arrayBuffer()).equals(pdf), 'provider downloads the shared document');
check((await insurer.call(`/api/transaction-rooms/${id}/documents/doc-2`)).status === 404, 'provider cannot download the unshared document');
check((await admin.call(`/api/transaction-rooms/${id}/documents/doc-1`)).status === 403, 'admin cannot read document contents');
check((await admin.call(`/api/transaction-rooms/${id}`)).status === 200, 'admin can manage the room metadata');
check((await insurer.call(`/api/transaction-rooms/${id}/actions`, insurer.json({ action: 'advance', to: 'acknowledged' }))).status === 200, 'provider advances its handoff');
check((await insurer.call(`/api/transaction-rooms/${id}/actions`, insurer.json({ action: 'consent', target: 'insurance-intake', consented: false }))).status === 403, 'provider cannot change consent');
const actionPath = `/api/transaction-rooms/${id}/actions`;
const target = 'insurance-intake';
const revoke = { action: 'revoke', docId: 'doc-1', target };
check((await owner.call(actionPath, owner.json({ action: 'share', docId: 'doc-2', target }))).status === 200, 'owner grants a second document');
check((await insurer.call(actionPath, insurer.json(revoke))).status === 403, 'provider cannot revoke a grant');
check((await owner.call(actionPath, owner.json(revoke))).status === 200, 'owner revokes the first document');
check((await insurer.call(`/api/transaction-rooms/${id}/documents/doc-1`)).status === 404, 'first document can no longer be downloaded');
check((await insurer.call(`/api/transaction-rooms/${id}/documents/doc-2`)).status === 200, 'second document remains available');
await owner.call(`/api/transaction-rooms/${id}/actions`, owner.json({ action: 'consent', target: 'insurance-intake', consented: false }));
check((await insurer.call(`/api/transaction-rooms/${id}/documents/doc-1`)).status === 404, 'withdrawal revokes provider access');
const events = (await (await owner.call(`/api/transaction-rooms/${id}`)).json()).events.map((e) => e.action);
check(['assigned insurance-intake participant', 'downloaded doc-1', 'revoked insurance-intake access to registration (doc-1)', 'withdrew consent for insurance-intake'].every((a) => events.includes(a)), 'audit log records assignment, access and revocation');
check((await owner.call(`/api/transaction-rooms/${id}`, { method: 'DELETE' })).status === 204, 'owner deletes the room');
check((await owner.call(`/api/transaction-rooms/${id}`)).status === 404, 'deleted room is gone');
await mysql(`DELETE FROM user WHERE email IN ('owner-${stamp}@example.com','stranger-${stamp}@example.com','insurer-${stamp}@example.com','admin-${stamp}@example.com')`);
console.log(failed ? `${failed} check(s) FAILED` : 'all checks passed');
process.exit(failed ? 1 : 0);
