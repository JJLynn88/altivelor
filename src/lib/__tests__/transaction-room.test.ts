import { describe, expect, it } from 'vitest';
import {
  advanceHandoff, attachDocument, checklistProgress, createRoom, exportRoom, INSURANCE_CHECKLIST, readyForInsuranceIntake,
  renewalReminders, RoomError, setConsent, shareDocument, visibleDocuments, type Actor,
} from '../transaction-room';

const owner: Actor = { role: 'owner', id: 'o1' };
const pdf = { name: 'reg.pdf', type: 'application/pdf', size: 1000 };
const insurer: Actor = { role: 'insurance-intake', id: 'p1' };
const counsel: Actor = { role: 'counsel', id: 'c1' };

describe('document upload validation', () => {
  it('accepts allowed types, sanitises the name, and rejects bad type, size and non-owners', () => {
    const room = createRoom('o1', 'Demo aircraft');
    const doc = attachDocument(room, owner, 'doc-1', { ...pdf, name: '../../etc/pass wd<script>.pdf' });
    expect(doc.fileName).not.toMatch(/[\\/<>]/);
    expect(doc.status).toBe('provided');
    expect(() => attachDocument(room, owner, 'doc-2', { ...pdf, type: 'application/x-msdownload' })).toThrowError(/PDF, PNG or JPEG/);
    expect(() => attachDocument(room, owner, 'doc-2', { ...pdf, size: 11 * 1024 * 1024 })).toThrowError(/10 MB/);
    expect(() => attachDocument(room, counsel, 'doc-2', pdf)).toThrowError(/Only the owner/);
  });
});

describe('consent-gated sharing and isolation', () => {
  it('shows a provider nothing until the owner consents and shares, and only that provider’s documents', () => {
    const room = createRoom('o1', 'Demo aircraft');
    attachDocument(room, owner, 'doc-1', pdf);
    expect(() => shareDocument(room, owner, 'doc-1', 'insurance-intake')).toThrowError(/Consent/);
    setConsent(room, owner, 'insurance-intake', true);
    expect(visibleDocuments(room, insurer)).toHaveLength(0);
    shareDocument(room, owner, 'doc-1', 'insurance-intake');
    expect(visibleDocuments(room, insurer).map((d) => d.id)).toEqual(['doc-1']);
    expect(visibleDocuments(room, counsel)).toHaveLength(0);
    expect(visibleDocuments(room, { role: 'owner', id: 'someone-else' })).toHaveLength(0);
  });

  it('withdrawing consent removes all access and resets the handoff', () => {
    const room = createRoom('o1', 'Demo aircraft');
    attachDocument(room, owner, 'doc-1', pdf);
    setConsent(room, owner, 'insurance-intake', true);
    shareDocument(room, owner, 'doc-1', 'insurance-intake');
    setConsent(room, owner, 'insurance-intake', false);
    expect(visibleDocuments(room, insurer)).toHaveLength(0);
    expect(room.handoffs.find((h) => h.target === 'insurance-intake')?.status).toBe('not-started');
    expect(() => advanceHandoff(room, insurer, 'acknowledged')).toThrowError(RoomError);
  });

  it('refuses to share a document that has not been uploaded', () => {
    const room = createRoom('o1', 'Demo aircraft');
    setConsent(room, owner, 'counsel', true);
    expect(() => shareDocument(room, owner, 'doc-1', 'counsel')).toThrowError(/Upload/);
  });
});

describe('handoff state machine and audit trail', () => {
  it('follows requested → acknowledged → in-progress → completed and rejects skips', () => {
    const room = createRoom('o1', 'Demo aircraft');
    setConsent(room, owner, 'counsel', true);
    expect(() => advanceHandoff(room, counsel, 'completed')).toThrowError(/Cannot move/);
    advanceHandoff(room, counsel, 'acknowledged');
    advanceHandoff(room, counsel, 'in-progress');
    expect(advanceHandoff(room, counsel, 'completed').status).toBe('completed');
    expect(room.events.map((e) => e.action)).toEqual(expect.arrayContaining(['counsel handoff completed', 'consented to counsel handoff']));
  });

  it('does not let one provider move another provider’s handoff', () => {
    const room = createRoom('o1', 'Demo aircraft');
    setConsent(room, owner, 'counsel', true);
    expect(() => advanceHandoff(room, { role: 'owner', id: 'o1' }, 'acknowledged')).toThrowError(/no handoff/);
    expect(room.handoffs.find((h) => h.target === 'escrow-provider')?.status).toBe('not-started');
  });
});

describe('insurance checklist and renewal reminders', () => {
  it('is ready only when every required document is provided', () => {
    const room = createRoom('o1', 'Demo aircraft');
    expect(readyForInsuranceIntake(room)).toBe(false);
    INSURANCE_CHECKLIST.forEach((item, index) => { if (item.required) attachDocument(room, owner, `doc-${index + 1}`, pdf); });
    expect(checklistProgress(room)).toMatchObject({ done: 6, total: 6, complete: true });
    expect(readyForInsuranceIntake(room)).toBe(true);
  });

  it('returns no reminders without opt-in and classifies them by date otherwise', () => {
    expect(renewalReminders('2027-03-01', '2026-12-05', false)).toEqual([]);
    const reminders = renewalReminders('2027-03-01', '2026-12-05', true);
    expect(reminders.map((r) => r.dueOn)).toEqual(['2026-12-01', '2026-12-31', '2027-01-30', '2027-02-22']);
    expect(reminders.map((r) => r.status)).toEqual(['due', 'upcoming', 'upcoming', 'upcoming']);
    expect(renewalReminders('2026-11-01', '2026-12-05', true).every((r) => r.status === 'overdue')).toBe(true);
    expect(() => renewalReminders('soon', '2026-12-05', true)).toThrowError(/YYYY-MM-DD/);
  });

  it('exports only for the owner', () => {
    const room = createRoom('o1', 'Demo aircraft');
    expect(exportRoom(room, owner).room.id).toBe('room-o1');
    expect(() => exportRoom(room, insurer)).toThrowError(/Only the owner/);
  });
});
