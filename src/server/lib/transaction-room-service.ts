import { randomUUID } from 'node:crypto';
import {
  advanceHandoff, attachDocument, createRoom as createDomainRoom, exportRoom, HANDOFF_TARGETS, revokeDocumentAccess, RoomError, setConsent, shareDocument, visibleDocuments,
  type Actor, type HandoffStatus, type HandoffTarget, type RoomDocument, type TransactionRoom,
} from '../../lib/transaction-room.js';
import { decryptDocument, encryptDocument, sniffMime, type EncryptedBlob } from './document-crypto.js';

/**
 * Server-side transaction-room service. Identity always comes from the authenticated session (never the request
 * body). A room is invisible (404) to anyone who is neither its owner nor an administrator-assigned participant.
 * Providers see only documents the owner consented to share with their role; every read of document bytes and
 * every change is appended to the audit log. Does not issue insurance, hold funds or give title assurance.
 */

export class ServiceError extends Error {
  constructor(public status: 400 | 401 | 403 | 404 | 409 | 413, message: string) {
    super(message);
  }
}

export interface Principal { userId: string; isAdmin: boolean }
export interface StoredRoom { room: TransactionRoom; ownerUserId: string; participants: { userId: string; role: HandoffTarget }[] }

export type RoomMutation =
  | { kind: 'document'; docId: string; blob: EncryptedBlob; mimeType: string }
  | { kind: 'participant'; userId: string; role: HandoffTarget; assignedBy: string };

export interface RoomStore {
  insertRoom(room: TransactionRoom, ownerUserId: string): Promise<void>;
  getRoom(id: string): Promise<StoredRoom | null>;
  listRoomsFor(userId: string): Promise<{ id: string; aircraftLabel: string; role: string }[]>;
  /** Persist document metadata, handoffs and any events not yet stored. Must run atomically. */
  saveRoom(room: TransactionRoom, mutation?: RoomMutation): Promise<void>;
  getBlob(roomId: string, docId: string): Promise<{ blob: Pick<EncryptedBlob, 'ciphertext' | 'iv' | 'authTag'>; mimeType: string; fileName: string } | null>;
  findUserIdByEmail(email: string): Promise<string | null>;
  deleteRoom(id: string): Promise<void>;
}

const guard = <T>(fn: () => T): T => {
  try {
    return fn();
  } catch (error) {
    if (error instanceof RoomError) {
      throw new ServiceError(error.code === 'forbidden' || error.code === 'no-consent' ? 403 : error.code === 'not-found' ? 404 : 400, error.message);
    }
    throw error;
  }
};

/** Resolve the caller's role in a room from the session. Unknown rooms and strangers both yield 404. */
async function open(store: RoomStore, p: Principal, roomId: string) {
  const stored = await store.getRoom(roomId);
  if (!stored) throw new ServiceError(404, 'Room not found.');
  let actor: Actor | null = null;
  if (stored.ownerUserId === p.userId) actor = { role: 'owner', id: stored.room.ownerId };
  else {
    const participant = stored.participants.find((x) => x.userId === p.userId);
    if (participant) actor = { role: participant.role, id: p.userId };
    else if (p.isAdmin) actor = { role: 'admin', id: p.userId };
  }
  if (!actor) throw new ServiceError(404, 'Room not found.');
  return { ...stored, actor };
}

const MAX_BYTES = 10 * 1024 * 1024;

export async function createRoom(store: RoomStore, p: Principal, aircraftLabel: unknown) {
  const label = typeof aircraftLabel === 'string' ? aircraftLabel.trim() : '';
  if (!label || label.length > 120) throw new ServiceError(400, 'aircraftLabel is required (max 120 characters).');
  const room = createDomainRoom(p.userId, label);
  room.id = randomUUID();
  await store.insertRoom(room, p.userId);
  return { id: room.id };
}

export const listRooms = (store: RoomStore, p: Principal) => store.listRoomsFor(p.userId);

export async function viewRoom(store: RoomStore, p: Principal, roomId: string) {
  const { room, actor } = await open(store, p, roomId);
  const owner = actor.role === 'owner' || actor.role === 'admin';
  const documents = visibleDocuments(room, actor).map((doc) => publicDocument(
    owner ? doc : { ...doc, sharedWith: [actor.role] },
  ));
  return {
    id: room.id,
    aircraftLabel: room.aircraftLabel,
    yourRole: actor.role,
    documents,
    // Providers see only their own handoff; the owner and admins see all.
    handoffs: room.handoffs.filter((h) => owner || h.target === actor.role),
    events: owner ? room.events : [],
  };
}

const publicDocument = (d: RoomDocument) => ({ id: d.id, kind: d.kind, status: d.status, fileName: d.fileName, sizeBytes: d.sizeBytes, sharedWith: d.sharedWith, uploadedAt: d.uploadedAt });

export async function uploadDocument(store: RoomStore, p: Principal, roomId: string, docId: string, fileName: string, bytes: Buffer) {
  const { room, actor } = await open(store, p, roomId);
  if (bytes.length === 0 || bytes.length > MAX_BYTES) throw new ServiceError(413, 'Files must be between 1 byte and 10 MB.');
  const mime = sniffMime(bytes);
  if (!mime) throw new ServiceError(400, 'Only PDF, PNG or JPEG content is accepted.');
  const doc = guard(() => attachDocument(room, actor, docId, { name: fileName, type: mime, size: bytes.length }));
  await store.saveRoom(room, { kind: 'document', docId, blob: encryptDocument(bytes, roomId, docId), mimeType: mime });
  return publicDocument(doc);
}

export async function downloadDocument(store: RoomStore, p: Principal, roomId: string, docId: string) {
  const { room, actor } = await open(store, p, roomId);
  if (actor.role === 'admin') throw new ServiceError(403, 'Administrators can manage a room but cannot read document contents.');
  // Same visibility rule as the room view: consent plus explicit sharing for providers.
  if (!visibleDocuments(room, actor).some((d) => d.id === docId && d.status !== 'requested')) throw new ServiceError(404, 'Document not found.');
  const stored = await store.getBlob(roomId, docId);
  if (!stored) throw new ServiceError(404, 'Document not found.');
  const bytes = decryptDocument(stored.blob, roomId, docId);
  room.events.push({ at: new Date().toISOString(), actor: `${actor.role}:${actor.id}`, action: `downloaded ${docId}` });
  await store.saveRoom(room);
  return { bytes, mimeType: stored.mimeType, fileName: stored.fileName };
}

export type RoomAction =
  | { action: 'consent'; target: HandoffTarget; consented: boolean }
  | { action: 'revoke'; docId: string; target: HandoffTarget }
  | { action: 'share'; docId: string; target: HandoffTarget }
  | { action: 'advance'; to: HandoffStatus };

const STATUSES: HandoffStatus[] = ['requested', 'acknowledged', 'in-progress', 'completed', 'declined'];

export function parseAction(body: unknown): RoomAction {
  const b = (body ?? {}) as Record<string, unknown>;
  if (b['action'] === 'consent' && HANDOFF_TARGETS.includes(b['target'] as HandoffTarget) && typeof b['consented'] === 'boolean') {
    return { action: 'consent', target: b['target'] as HandoffTarget, consented: b['consented'] };
  }
  if ((b['action'] === 'share' || b['action'] === 'revoke') && typeof b['docId'] === 'string' && HANDOFF_TARGETS.includes(b['target'] as HandoffTarget)) {
    return { action: b['action'], docId: b['docId'], target: b['target'] as HandoffTarget };
  }
  if (b['action'] === 'advance' && STATUSES.includes(b['to'] as HandoffStatus)) return { action: 'advance', to: b['to'] as HandoffStatus };
  throw new ServiceError(400, 'Unrecognised action.');
}

export async function applyAction(store: RoomStore, p: Principal, roomId: string, input: RoomAction) {
  const { room, actor } = await open(store, p, roomId);
  guard(() => {
    if (input.action === 'consent') setConsent(room, actor, input.target, input.consented);
    else if (input.action === 'share') shareDocument(room, actor, input.docId, input.target);
    else if (input.action === 'revoke') revokeDocumentAccess(room, actor, input.docId, input.target);
    else advanceHandoff(room, actor, input.to);
  });
  await store.saveRoom(room);
  return viewRoom(store, p, roomId);
}

/** Only an administrator can attach a provider account to a room; the grant is audited. */
export async function assignParticipant(store: RoomStore, p: Principal, roomId: string, email: unknown, role: unknown) {
  if (!p.isAdmin) throw new ServiceError(403, 'Administrator access required.');
  if (typeof email !== 'string' || !HANDOFF_TARGETS.includes(role as HandoffTarget)) throw new ServiceError(400, 'email and a valid role are required.');
  const stored = await store.getRoom(roomId);
  if (!stored) throw new ServiceError(404, 'Room not found.');
  const userId = await store.findUserIdByEmail(email.trim().toLowerCase());
  if (!userId) throw new ServiceError(404, 'No account with that email.');
  if (userId === stored.ownerUserId) throw new ServiceError(409, 'The owner cannot also be a provider.');
  stored.room.events.push({ at: new Date().toISOString(), actor: `admin:${p.userId}`, action: `assigned ${role} participant` });
  await store.saveRoom(stored.room, { kind: 'participant', userId, role: role as HandoffTarget, assignedBy: p.userId });
}

export async function exportOwnerRoom(store: RoomStore, p: Principal, roomId: string) {
  const { room, actor } = await open(store, p, roomId);
  return guard(() => exportRoom(room, actor));
}

export async function deleteOwnerRoom(store: RoomStore, p: Principal, roomId: string) {
  const { ownerUserId } = await open(store, p, roomId);
  if (ownerUserId !== p.userId) throw new ServiceError(403, 'Only the owner can delete a room.');
  await store.deleteRoom(roomId);
}
