import { describe, expect, it } from 'vitest';
import { CryptoConfigError, decryptDocument, encryptDocument, loadKey, sniffMime } from './document-crypto';
import {
  applyAction, assignParticipant, createRoom, deleteOwnerRoom, downloadDocument, exportOwnerRoom, parseAction, ServiceError, uploadDocument, viewRoom,
  type RoomStore, type StoredRoom,
} from './transaction-room-service';
import type { EncryptedBlob } from './document-crypto';

const KEY = Buffer.alloc(32, 7);
process.env['DOCUMENT_ENCRYPTION_KEY'] = KEY.toString('hex');
const PDF = Buffer.from('%PDF-1.4 confidential-contents');

function memoryStore(): RoomStore & { blobs: Map<string, EncryptedBlob & { mimeType: string; fileName: string }> } {
  const rooms = new Map<string, StoredRoom>();
  const blobs = new Map<string, EncryptedBlob & { mimeType: string; fileName: string }>();
  const emails = new Map([['insurer@example.com', 'u-insurer'], ['counsel@example.com', 'u-counsel'], ['escrow@example.com', 'u-escrow']]);
  const clone = (r: StoredRoom): StoredRoom => ({ ...r, room: structuredClone(r.room), participants: [...r.participants] });
  return {
    blobs,
    async insertRoom(room, ownerUserId) { rooms.set(room.id, { room: structuredClone(room), ownerUserId, participants: [] }); },
    async getRoom(id) { const r = rooms.get(id); return r ? clone(r) : null; },
    async listRoomsFor() { return []; },
    async saveRoom(room, mutation) {
      if (mutation?.kind === 'document') {
        const { docId, blob, mimeType } = mutation;
        const fileName = room.documents.find((document) => document.id === docId)?.fileName ?? docId;
        blobs.set(`${room.id}/${docId}`, { ...blob, mimeType, fileName });
      }
      if (mutation?.kind === 'participant') {
        const participants = rooms.get(room.id)!.participants;
        rooms.get(room.id)!.participants = [...participants.filter(({ userId }) => userId !== mutation.userId), { userId: mutation.userId, role: mutation.role }];
      }
      rooms.get(room.id)!.room = structuredClone(room);
    },
    async getBlob(roomId, docId) {
      const b = blobs.get(`${roomId}/${docId}`);
      const name = rooms.get(roomId)!.room.documents.find((d) => d.id === docId)?.fileName ?? docId;
      return b ? { blob: b, mimeType: b.mimeType, fileName: name } : null;
    },
    async findUserIdByEmail(email) { return emails.get(email) ?? null; },
    async deleteRoom(id) { rooms.delete(id); },
  };
}

const owner = { userId: 'u-owner', isAdmin: false };
const other = { userId: 'u-other', isAdmin: false };
const admin = { userId: 'u-admin', isAdmin: true };
const insurer = { userId: 'u-insurer', isAdmin: false };
const counsel = { userId: 'u-counsel', isAdmin: false };
const escrow = { userId: 'u-escrow', isAdmin: false };

async function setup() {
  const store = memoryStore();
  const { id } = await createRoom(store, owner, 'Demo aircraft');
  return { store, id };
}
const status = async (fn: () => Promise<unknown>) => { try { await fn(); return 200; } catch (e) { return e instanceof ServiceError ? e.status : -1; } };

describe('document encryption', () => {
  it('round-trips, never stores plaintext, and binds ciphertext to its room and document', () => {
    const blob = encryptDocument(PDF, 'room-1', 'doc-1', KEY);
    expect(blob.ciphertext.includes(Buffer.from('confidential'))).toBe(false);
    expect(decryptDocument(blob, 'room-1', 'doc-1', KEY).equals(PDF)).toBe(true);
    expect(() => decryptDocument(blob, 'room-1', 'doc-2', KEY)).toThrow();
    expect(() => decryptDocument({ ...blob, ciphertext: Buffer.concat([blob.ciphertext, Buffer.from([1])]) }, 'room-1', 'doc-1', KEY)).toThrow();
    expect(() => decryptDocument(blob, 'room-1', 'doc-1', Buffer.alloc(32, 9))).toThrow();
  });

  it('fails closed without a valid key and rejects content that is not PDF/PNG/JPEG', () => {
    expect(() => loadKey({})).toThrowError(CryptoConfigError);
    expect(() => loadKey({ DOCUMENT_ENCRYPTION_KEY: 'short' })).toThrowError(CryptoConfigError);
    expect(sniffMime(PDF)).toBe('application/pdf');
    expect(sniffMime(Buffer.from('MZ\x90\x00 executable'))).toBeNull();
  });
});

describe('room access control', () => {
  it('hides a room from strangers (404) and exposes it to the owner', async () => {
    const { store, id } = await setup();
    expect(await status(() => viewRoom(store, other, id))).toBe(404);
    expect((await viewRoom(store, owner, id)).yourRole).toBe('owner');
    expect(await status(() => viewRoom(store, owner, 'missing'))).toBe(404);
  });

  it('rejects uploads that are not real PDF/PNG/JPEG, oversize, or from non-owners', async () => {
    const { store, id } = await setup();
    expect(await status(() => uploadDocument(store, owner, id, 'doc-1', 'x.pdf', Buffer.from('MZ not a pdf')))).toBe(400);
    expect(await status(() => uploadDocument(store, owner, id, 'doc-1', 'x.pdf', Buffer.alloc(11 * 1024 * 1024, 1)))).toBe(413);
    expect(await status(() => uploadDocument(store, other, id, 'doc-1', 'x.pdf', PDF))).toBe(404);
    expect(await status(() => uploadDocument(store, owner, id, 'doc-1', 'x.pdf', PDF))).toBe(200);
  });

  it('stores only ciphertext and returns the original bytes to the owner', async () => {
    const { store, id } = await setup();
    await uploadDocument(store, owner, id, 'doc-1', '../../evil name.pdf', PDF);
    const stored = store.blobs.get(`${id}/doc-1`)!;
    expect(stored.ciphertext.includes(Buffer.from('confidential'))).toBe(false);
    expect((await downloadDocument(store, owner, id, 'doc-1')).bytes.equals(PDF)).toBe(true);
    expect((await viewRoom(store, owner, id)).documents[0].fileName).not.toMatch(/[\\/]/);
  });
});

describe('partner access is assigned, consented and audited', () => {
  async function shared() {
    const { store, id } = await setup();
    await uploadDocument(store, owner, id, 'doc-1', 'reg.pdf', PDF);
    await uploadDocument(store, owner, id, 'doc-2', 'air.pdf', PDF);
    return { store, id };
  }

  it('lets only an administrator assign a provider', async () => {
    const { store, id } = await shared();
    expect(await status(() => assignParticipant(store, owner, id, 'insurer@example.com', 'insurance-intake'))).toBe(403);
    expect(await status(() => assignParticipant(store, admin, id, 'nobody@example.com', 'insurance-intake'))).toBe(404);
    expect(await status(() => assignParticipant(store, admin, id, 'insurer@example.com', 'insurance-intake'))).toBe(200);
  });

  it('shows the provider nothing until consent and sharing, then only the shared document', async () => {
    const { store, id } = await shared();
    await assignParticipant(store, admin, id, 'insurer@example.com', 'insurance-intake');
    expect((await viewRoom(store, insurer, id)).documents).toHaveLength(0);
    expect(await status(() => downloadDocument(store, insurer, id, 'doc-1'))).toBe(404);
    await applyAction(store, owner, id, parseAction({ action: 'consent', target: 'insurance-intake', consented: true }));
    await applyAction(store, owner, id, parseAction({ action: 'share', docId: 'doc-1', target: 'insurance-intake' }));
    const view = await viewRoom(store, insurer, id);
    expect(view.documents.map((d) => d.id)).toEqual(['doc-1']);
    expect(view.events).toEqual([]);
    expect(view.handoffs.map((h) => h.target)).toEqual(['insurance-intake']);
    expect((await downloadDocument(store, insurer, id, 'doc-1')).bytes.equals(PDF)).toBe(true);
    expect(await status(() => downloadDocument(store, insurer, id, 'doc-2'))).toBe(404);
    expect(await status(() => applyAction(store, insurer, id, parseAction({ action: 'consent', target: 'insurance-intake', consented: false })))).toBe(403);
  });

  it('revokes a single document grant without withdrawing consent or other grants', async () => {
    const { store, id } = await shared();
    const target = 'insurance-intake';
    await assignParticipant(store, admin, id, 'insurer@example.com', target);
    await applyAction(store, owner, id, { action: 'consent', target, consented: true });
    await applyAction(store, owner, id, { action: 'share', docId: 'doc-1', target });
    await applyAction(store, owner, id, { action: 'share', docId: 'doc-2', target });
    const revoke = parseAction({ action: 'revoke', docId: 'doc-1', target });

    expect(await status(() => applyAction(store, insurer, id, revoke))).toBe(403);
    await applyAction(store, owner, id, revoke);
    await applyAction(store, owner, id, revoke);
    expect(await status(() => downloadDocument(store, insurer, id, 'doc-1'))).toBe(404);
    expect((await downloadDocument(store, insurer, id, 'doc-2')).bytes.equals(PDF)).toBe(true);
    const view = await viewRoom(store, owner, id);
    expect(view.events.filter(({ action }) => action === 'revoked insurance-intake access to registration (doc-1)')).toHaveLength(1);
  });

  it('revokes access on consent withdrawal and records every access in the audit log', async () => {
    const { store, id } = await shared();
    await assignParticipant(store, admin, id, 'insurer@example.com', 'insurance-intake');
    await applyAction(store, owner, id, parseAction({ action: 'consent', target: 'insurance-intake', consented: true }));
    await applyAction(store, owner, id, parseAction({ action: 'share', docId: 'doc-1', target: 'insurance-intake' }));
    await downloadDocument(store, insurer, id, 'doc-1');
    await applyAction(store, owner, id, parseAction({ action: 'consent', target: 'insurance-intake', consented: false }));
    expect(await status(() => downloadDocument(store, insurer, id, 'doc-1'))).toBe(404);
    const actions = (await viewRoom(store, owner, id)).events.map((e) => e.action);
    expect(actions).toEqual(expect.arrayContaining(['assigned insurance-intake participant', 'downloaded doc-1', 'withdrew consent for insurance-intake']));
  });

  it('keeps escrow, legal and insurance referrals isolated through their own review stages', async () => {
    const { store, id } = await shared();
    const providers = [
      { email: 'insurer@example.com', target: 'insurance-intake', account: insurer },
      { email: 'counsel@example.com', target: 'counsel', account: counsel },
      { email: 'escrow@example.com', target: 'escrow-provider', account: escrow },
    ] as const;
    for (const { email, target, account } of providers) {
      await assignParticipant(store, admin, id, email, target);
      expect(await status(() => applyAction(store, account, id, { action: 'advance', to: 'acknowledged' }))).toBe(403);
      await applyAction(store, owner, id, { action: 'consent', target, consented: true });
      await applyAction(store, owner, id, { action: 'share', docId: 'doc-1', target });
    }

    for (const { target, account } of providers) {
      const referral = await viewRoom(store, account, id);
      expect(referral.handoffs).toEqual([{ target, status: 'requested', consented: true }]);
      expect(referral.documents.map(({ id: docId, sharedWith }) => ({ docId, sharedWith })))
        .toEqual([{ docId: 'doc-1', sharedWith: [target] }]);
      expect(referral.events).toEqual([]);
      expect(await status(() => downloadDocument(store, account, id, 'doc-2'))).toBe(404);
      expect(await status(() => applyAction(store, account, id, { action: 'advance', to: 'completed' }))).toBe(400);
    }

    for (const to of ['acknowledged', 'in-progress', 'completed'] as const) {
      await applyAction(store, escrow, id, { action: 'advance', to });
    }
    const review = await viewRoom(store, owner, id);
    expect(review.handoffs.find(({ target }) => target === 'escrow-provider')?.status).toBe('completed');
    expect(review.handoffs.find(({ target }) => target === 'counsel')?.status).toBe('requested');
    expect(review.handoffs.find(({ target }) => target === 'insurance-intake')?.status).toBe('requested');
    expect(review.events.at(-1)?.action).toBe('escrow-provider handoff completed');
  });

  it('lets administrators manage but not read document contents', async () => {
    const { store, id } = await shared();
    expect((await viewRoom(store, admin, id)).yourRole).toBe('admin');
    expect(await status(() => downloadDocument(store, admin, id, 'doc-1'))).toBe(403);
  });
});

describe('owner data rights', () => {
  it('exports for the owner only and deletes the room including ciphertext reachability', async () => {
    const { store, id } = await setup();
    await uploadDocument(store, owner, id, 'doc-1', 'reg.pdf', PDF);
    expect((await exportOwnerRoom(store, owner, id)).room.id).toBe(id);
    expect(await status(() => exportOwnerRoom(store, admin, id))).toBe(403);
    expect(await status(() => deleteOwnerRoom(store, admin, id))).toBe(403);
    await deleteOwnerRoom(store, owner, id);
    expect(await status(() => viewRoom(store, owner, id))).toBe(404);
  });

  it('rejects malformed actions', () => {
    expect(() => parseAction({ action: 'consent', target: 'bank', consented: true })).toThrowError(ServiceError);
    expect(() => parseAction({ action: 'drop table' })).toThrowError(/Unrecognised/);
  });
});
