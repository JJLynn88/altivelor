/**
 * Insurance intake, document management, renewal reminders and counsel/escrow/title handoff (Directive 050 / #28).
 *
 * Demonstration core only. It does not issue insurance, bind coverage, hold funds, give title assurance or imply
 * that any named company participates. Roles carry neutral labels; a real provider is attached only after written
 * agreements, licensing checks and legal review. Documents are tracked as metadata (no file bytes are stored here).
 * Each participant sees only the documents explicitly shared with their role.
 */

export type RoomRole = 'owner' | 'insurance-intake' | 'counsel' | 'escrow-provider' | 'title-provider' | 'admin';

export const ROLE_LABEL: Record<RoomRole, string> = {
  owner: 'Aircraft owner',
  'insurance-intake': 'Insurance intake partner (demo)',
  counsel: 'Transaction counsel (demo)',
  'escrow-provider': 'Independent escrow provider (to be confirmed)',
  'title-provider': 'Independent title provider (to be confirmed)',
  admin: 'Altivelor administrator',
};

export type DocumentKind =
  | 'registration' | 'airworthiness' | 'logbooks' | 'pilot-qualifications' | 'hull-value' | 'usage-statement' | 'lienholder'
  | 'purchase-agreement' | 'title-search' | 'escrow-instructions';

export const INSURANCE_CHECKLIST: { kind: DocumentKind; label: string; required: boolean }[] = [
  { kind: 'registration', label: 'Aircraft registration certificate', required: true },
  { kind: 'airworthiness', label: 'Airworthiness certificate', required: true },
  { kind: 'logbooks', label: 'Logbook summary (airframe, engines, last inspection)', required: true },
  { kind: 'pilot-qualifications', label: 'Pilot qualifications and recent experience', required: true },
  { kind: 'hull-value', label: 'Requested hull value basis', required: true },
  { kind: 'usage-statement', label: 'Intended use and geographic area', required: true },
  { kind: 'lienholder', label: 'Lienholder or loss-payee details', required: false },
];

export type DocumentStatus = 'requested' | 'provided' | 'accepted' | 'rejected';

export interface RoomDocument {
  id: string;
  kind: DocumentKind;
  status: DocumentStatus;
  fileName?: string;
  sizeBytes?: number;
  /** Roles allowed to see this document beyond the owner and admins. */
  sharedWith: RoomRole[];
  uploadedAt?: string;
}

export type HandoffTarget = 'insurance-intake' | 'counsel' | 'escrow-provider' | 'title-provider';
export type HandoffStatus = 'not-started' | 'requested' | 'acknowledged' | 'in-progress' | 'completed' | 'declined';

export interface Handoff {
  target: HandoffTarget;
  status: HandoffStatus;
  /** Owner must consent before anything is disclosed to this target. */
  consented: boolean;
}

export interface RoomEvent {
  at: string;
  actor: string;
  action: string;
}

export interface TransactionRoom {
  id: string;
  ownerId: string;
  aircraftLabel: string;
  documents: RoomDocument[];
  handoffs: Handoff[];
  events: RoomEvent[];
}

export class RoomError extends Error {
  constructor(public code: 'forbidden' | 'no-consent' | 'invalid' | 'not-found', message: string) {
    super(message);
  }
}

export interface Actor { role: RoomRole; id: string }

const now = () => new Date().toISOString();
const label = (actor: Actor) => `${actor.role}:${actor.id}`;
const log = (room: TransactionRoom, actor: Actor, action: string, at = now()) => room.events.push({ at, actor: label(actor), action });

export function createRoom(ownerId: string, aircraftLabel: string, at = now()): TransactionRoom {
  const room: TransactionRoom = {
    id: `room-${ownerId}`,
    ownerId,
    aircraftLabel,
    documents: INSURANCE_CHECKLIST.map((item, index) => ({ id: `doc-${index + 1}`, kind: item.kind, status: 'requested', sharedWith: [] })),
    handoffs: (['insurance-intake', 'counsel', 'escrow-provider', 'title-provider'] as HandoffTarget[]).map((target) => ({ target, status: 'not-started', consented: false })),
    events: [],
  };
  log(room, { role: 'owner', id: ownerId }, 'room created', at);
  return room;
}

const isOwner = (room: TransactionRoom, actor: Actor) => actor.role === 'owner' && actor.id === room.ownerId;
const handoffOf = (room: TransactionRoom, target: HandoffTarget) => room.handoffs.find((h) => h.target === target)!;

/** Documents a given actor may see: owner and admin see all; others only documents shared with their role after consent. */
export function visibleDocuments(room: TransactionRoom, actor: Actor): RoomDocument[] {
  if (isOwner(room, actor) || actor.role === 'admin') return room.documents;
  if (actor.role === 'owner') return [];
  const target = actor.role as HandoffTarget;
  const handoff = room.handoffs.find((h) => h.target === target);
  if (!handoff?.consented || handoff.status === 'declined') return [];
  return room.documents.filter((doc) => doc.status !== 'requested' && doc.sharedWith.includes(actor.role));
}

const ALLOWED_TYPES = ['application/pdf', 'image/png', 'image/jpeg'];
const MAX_BYTES = 10 * 1024 * 1024;

/** Record an uploaded document's metadata. Only the owner may upload; type and size are validated. */
export function attachDocument(room: TransactionRoom, actor: Actor, docId: string, file: { name: string; type: string; size: number }, at = now()): RoomDocument {
  if (!isOwner(room, actor)) throw new RoomError('forbidden', 'Only the owner can upload documents.');
  const doc = room.documents.find((d) => d.id === docId);
  if (!doc) throw new RoomError('not-found', 'Unknown document slot.');
  if (!ALLOWED_TYPES.includes(file.type)) throw new RoomError('invalid', 'Only PDF, PNG or JPEG files are accepted.');
  if (file.size <= 0 || file.size > MAX_BYTES) throw new RoomError('invalid', 'Files must be between 1 byte and 10 MB.');
  // Strip any path and unsafe characters from the stored name.
  doc.fileName = file.name.split(/[\\/]/).pop()!.replace(/[^\w.\- ]/g, '_').slice(0, 80);
  doc.sizeBytes = file.size;
  doc.status = 'provided';
  doc.uploadedAt = at;
  log(room, actor, `uploaded ${doc.kind}`, at);
  return doc;
}

/** Owner grants a role access to one document. Requires prior consent to that handoff target. */
export function shareDocument(room: TransactionRoom, actor: Actor, docId: string, role: HandoffTarget, at = now()): void {
  if (!isOwner(room, actor)) throw new RoomError('forbidden', 'Only the owner can share documents.');
  if (!handoffOf(room, role).consented) throw new RoomError('no-consent', 'Consent to this handoff is required before sharing.');
  const doc = room.documents.find((d) => d.id === docId);
  if (!doc) throw new RoomError('not-found', 'Unknown document.');
  if (doc.status === 'requested') throw new RoomError('invalid', 'Upload the document before sharing it.');
  if (!doc.sharedWith.includes(role)) doc.sharedWith.push(role);
  log(room, actor, `shared ${doc.kind} with ${role}`, at);
}

/** Revoke a single grant while preserving consent and access to other documents. */
export function revokeDocumentAccess(room: TransactionRoom, actor: Actor, docId: string, role: HandoffTarget, at = now()): void {
  if (!isOwner(room, actor)) throw new RoomError('forbidden', 'Only the owner can revoke document access.');
  const doc = room.documents.find((document) => document.id === docId);
  if (!doc) throw new RoomError('not-found', 'Unknown document.');
  if (!doc.sharedWith.includes(role)) return;
  doc.sharedWith = doc.sharedWith.filter((recipient) => recipient !== role);
  log(room, actor, `revoked ${role} access to ${doc.kind} (${doc.id})`, at);
}

/** Owner consents to a handoff and requests it. Revoking consent clears all sharing with that target. */
export function setConsent(room: TransactionRoom, actor: Actor, target: HandoffTarget, consented: boolean, at = now()): Handoff {
  if (!isOwner(room, actor)) throw new RoomError('forbidden', 'Only the owner can change consent.');
  const handoff = handoffOf(room, target);
  handoff.consented = consented;
  if (consented && handoff.status === 'not-started') handoff.status = 'requested';
  if (!consented) {
    handoff.status = 'not-started';
    for (const doc of room.documents) doc.sharedWith = doc.sharedWith.filter((role) => role !== target);
  }
  log(room, actor, consented ? `consented to ${target} handoff` : `withdrew consent for ${target}`, at);
  return handoff;
}

const NEXT: Record<HandoffStatus, HandoffStatus[]> = {
  'not-started': [],
  requested: ['acknowledged', 'declined'],
  acknowledged: ['in-progress', 'declined'],
  'in-progress': ['completed', 'declined'],
  completed: [],
  declined: [],
};

/** A provider advances its own handoff. Providers cannot act without owner consent or on other targets. */
export function advanceHandoff(room: TransactionRoom, actor: Actor, to: HandoffStatus, at = now()): Handoff {
  const target = actor.role as HandoffTarget;
  const handoff = room.handoffs.find((h) => h.target === target);
  if (!handoff) throw new RoomError('forbidden', 'This role has no handoff in the room.');
  if (!handoff.consented) throw new RoomError('no-consent', 'The owner has not consented to this handoff.');
  if (!NEXT[handoff.status].includes(to)) throw new RoomError('invalid', `Cannot move ${handoff.status} to ${to}.`);
  handoff.status = to;
  log(room, actor, `${target} handoff ${to}`, at);
  return handoff;
}

export function checklistProgress(room: TransactionRoom) {
  const required = INSURANCE_CHECKLIST.filter((item) => item.required).map((item) => item.kind);
  const done = room.documents.filter((doc) => required.includes(doc.kind) && doc.status !== 'requested' && doc.status !== 'rejected').length;
  return { done, total: required.length, complete: done === required.length };
}

/** Insurance intake may only be requested once the required checklist is provided; this never binds coverage. */
export function readyForInsuranceIntake(room: TransactionRoom): boolean {
  return checklistProgress(room).complete;
}

export interface Reminder { daysBefore: number; dueOn: string; status: 'upcoming' | 'due' | 'overdue' }

const REMINDER_DAYS = [90, 60, 30, 7];
const DAY = 86_400_000;

/** Renewal reminders for a user-entered policy expiry. Returns nothing unless the owner opted in. */
export function renewalReminders(expiryIso: string, todayIso: string, optedIn: boolean): Reminder[] {
  if (!optedIn) return [];
  const expiry = Date.parse(`${expiryIso}T00:00:00Z`);
  const today = Date.parse(`${todayIso}T00:00:00Z`);
  if (Number.isNaN(expiry) || Number.isNaN(today)) throw new RoomError('invalid', 'Dates must be YYYY-MM-DD.');
  return REMINDER_DAYS.map((daysBefore) => {
    const due = expiry - daysBefore * DAY;
    const status: Reminder['status'] = today > expiry ? 'overdue' : today >= due ? 'due' : 'upcoming';
    return { daysBefore, dueOn: new Date(due).toISOString().slice(0, 10), status };
  });
}

/** Export of the owner's room: every document record, handoff state and audit event. */
export const exportRoom = (room: TransactionRoom, actor: Actor) => {
  if (!isOwner(room, actor)) throw new RoomError('forbidden', 'Only the owner can export the room.');
  return { exportedAt: now(), room };
};
