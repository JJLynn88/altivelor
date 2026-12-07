import { and, desc, eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { txDocuments, txEvents, txHandoffs, txParticipants, txRooms, user } from '../db/schema.js';
import type { RoomDocument, RoomRole, TransactionRoom } from '../../lib/transaction-room.js';
import { ServiceError, type RoomStore, type StoredRoom } from './transaction-room-service.js';

/** MySQL-backed RoomStore. Row order is preserved for events so the audit trail stays chronological. */
export const mysqlRoomStore: RoomStore = {
  async insertRoom(room, ownerUserId) {
    await db.transaction(async (tx) => {
      await tx.insert(txRooms).values({ id: room.id, ownerUserId, aircraftLabel: room.aircraftLabel });
      await tx.insert(txDocuments).values(room.documents.map((d) => ({ roomId: room.id, id: d.id, kind: d.kind, status: d.status, sharedWith: d.sharedWith })));
      await tx.insert(txHandoffs).values(room.handoffs.map((h) => ({ roomId: room.id, target: h.target, status: h.status, consented: h.consented })));
      await tx.insert(txEvents).values(room.events.map((e) => ({ roomId: room.id, at: e.at, actor: e.actor, action: e.action })));
    });
  },

  async getRoom(id): Promise<StoredRoom | null> {
    return db.transaction(async (tx) => {
      const [row] = await tx.select().from(txRooms).where(eq(txRooms.id, id)).limit(1);
      if (!row) return null;
      // Metadata only: ciphertext columns are deliberately never selected here.
      const docs = await tx.select({
        id: txDocuments.id, kind: txDocuments.kind, status: txDocuments.status, fileName: txDocuments.fileName,
        sizeBytes: txDocuments.sizeBytes, sharedWith: txDocuments.sharedWith, uploadedAt: txDocuments.uploadedAt,
      }).from(txDocuments).where(eq(txDocuments.roomId, id));
      const handoffs = await tx.select().from(txHandoffs).where(eq(txHandoffs.roomId, id));
      const events = await tx.select().from(txEvents).where(eq(txEvents.roomId, id)).orderBy(txEvents.id);
      const participants = await tx.select().from(txParticipants).where(eq(txParticipants.roomId, id));
      const room: TransactionRoom = {
        id: row.id,
        ownerId: row.ownerUserId,
        aircraftLabel: row.aircraftLabel,
        documents: docs.sort((a, b) => Number(a.id.slice(4)) - Number(b.id.slice(4))).map((d): RoomDocument => ({
          id: d.id, kind: d.kind as RoomDocument['kind'], status: d.status, sharedWith: (d.sharedWith ?? []) as RoomRole[],
          ...(d.fileName ? { fileName: d.fileName } : {}), ...(d.sizeBytes ? { sizeBytes: d.sizeBytes } : {}),
          ...(d.uploadedAt ? { uploadedAt: d.uploadedAt.toISOString() } : {}),
        })),
        handoffs: handoffs.map((h) => ({ target: h.target, status: h.status, consented: h.consented })),
        events: events.map((e) => ({ at: e.at, actor: e.actor, action: e.action })),
      };
      persistedEvents.set(room, { count: room.events.length, lastId: events.at(-1)?.id });
      return { room, ownerUserId: row.ownerUserId, participants: participants.map((p) => ({ userId: p.userId, role: p.role })) };
    });
  },

  async listRoomsFor(userId) {
    const owned = await db.select({ id: txRooms.id, aircraftLabel: txRooms.aircraftLabel }).from(txRooms).where(eq(txRooms.ownerUserId, userId));
    const shared = await db.select({ id: txRooms.id, aircraftLabel: txRooms.aircraftLabel, role: txParticipants.role })
      .from(txParticipants).innerJoin(txRooms, eq(txRooms.id, txParticipants.roomId)).where(eq(txParticipants.userId, userId));
    return [...owned.map((r) => ({ ...r, role: 'owner' })), ...shared];
  },

  async saveRoom(room, mutation) {
    const snapshot = persistedEvents.get(room);
    if (!snapshot) throw new ServiceError(409, 'Reload the room before making changes.');
    let lastId = snapshot.lastId;
    await db.transaction(async (tx) => {
      const [lockedRoom] = await tx.select({ id: txRooms.id }).from(txRooms).where(eq(txRooms.id, room.id)).for('update');
      if (!lockedRoom) throw new ServiceError(404, 'Room not found.');
      const [latest] = await tx.select({ id: txEvents.id }).from(txEvents).where(eq(txEvents.roomId, room.id)).orderBy(desc(txEvents.id)).limit(1).for('update');
      if (latest?.id !== snapshot.lastId) throw new ServiceError(409, 'Room changed. Reload it and retry.');
      if (mutation?.kind === 'document') {
        const { docId, blob, mimeType } = mutation;
        await tx.update(txDocuments).set({
          ciphertext: blob.ciphertext, iv: blob.iv.toString('hex'), authTag: blob.authTag.toString('hex'),
          keyVersion: blob.keyVersion, sha256: blob.sha256, mimeType,
        }).where(and(eq(txDocuments.roomId, room.id), eq(txDocuments.id, docId)));
      }
      if (mutation?.kind === 'participant') {
        const { userId, role, assignedBy } = mutation;
        await tx.insert(txParticipants).values({ roomId: room.id, userId, role, assignedBy }).onDuplicateKeyUpdate({ set: { role, assignedBy } });
      }
      for (const d of room.documents) {
        await tx.update(txDocuments).set({
          status: d.status, sharedWith: d.sharedWith, fileName: d.fileName ?? null, sizeBytes: d.sizeBytes ?? null,
          uploadedAt: d.uploadedAt ? new Date(d.uploadedAt) : null,
        }).where(and(eq(txDocuments.roomId, room.id), eq(txDocuments.id, d.id)));
      }
      for (const h of room.handoffs) {
        await tx.update(txHandoffs).set({ status: h.status, consented: h.consented }).where(and(eq(txHandoffs.roomId, room.id), eq(txHandoffs.target, h.target)));
      }
      const fresh = room.events.slice(snapshot.count);
      if (fresh.length) {
        const inserted = await tx.insert(txEvents).values(fresh.map((e) => ({ roomId: room.id, at: e.at, actor: e.actor, action: e.action }))).$returningId();
        lastId = inserted.at(-1)?.id;
      }
    });
    persistedEvents.set(room, { count: room.events.length, lastId });
  },

  async getBlob(roomId, docId) {
    const [row] = await db.select().from(txDocuments).where(and(eq(txDocuments.roomId, roomId), eq(txDocuments.id, docId))).limit(1);
    if (!row?.ciphertext || !row.iv || !row.authTag) return null;
    return { blob: { ciphertext: row.ciphertext, iv: Buffer.from(row.iv, 'hex'), authTag: Buffer.from(row.authTag, 'hex') }, mimeType: row.mimeType ?? 'application/octet-stream', fileName: row.fileName ?? docId };
  },

  async findUserIdByEmail(email) {
    const [row] = await db.select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1);
    return row?.id ?? null;
  },

  async deleteRoom(id) {
    await db.delete(txRooms).where(eq(txRooms.id, id));
  },
};

/** Number of events already stored for a loaded room, so saveRoom appends only new ones. */
const persistedEvents = new WeakMap<TransactionRoom, { count: number; lastId: number | undefined }>();
