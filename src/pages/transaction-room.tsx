import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import PrivateTransactionRoom from '@/components/transaction-room/PrivateTransactionRoom';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Download, FileCheck2, ShieldAlert } from 'lucide-react';
import {
  advanceHandoff, attachDocument, checklistProgress, createRoom, exportRoom, INSURANCE_CHECKLIST, readyForInsuranceIntake, renewalReminders,
  revokeDocumentAccess, ROLE_LABEL, RoomError, setConsent, shareDocument, visibleDocuments, type Actor, type HandoffStatus, type HandoffTarget, type RoomRole, type TransactionRoom,
} from '@/lib/transaction-room';

const OWNER: Actor = { role: 'owner', id: 'demo-owner' };
const TARGETS: HandoffTarget[] = ['insurance-intake', 'counsel', 'escrow-provider', 'title-provider'];
const NEXT_ACTION: Partial<Record<HandoffStatus, { to: HandoffStatus; label: string }>> = {
  requested: { to: 'acknowledged', label: 'Acknowledge' },
  acknowledged: { to: 'in-progress', label: 'Start work' },
  'in-progress': { to: 'completed', label: 'Mark complete' },
};
const btn = 'border border-[hsl(var(--navy))] px-3 py-1.5 text-xs uppercase tracking-widest text-[hsl(var(--navy))] disabled:opacity-40';
const kindLabel = (kind: string) => INSURANCE_CHECKLIST.find((item) => item.kind === kind)?.label ?? kind;

const privateStage = import.meta.env.VITE_PRIVATE_VIEWING_STAGE === 'true';

export default function TransactionRoomPage() {
  const [params] = useSearchParams();
  return privateStage && params.get('mode') === 'private'
    ? <PrivateTransactionRoom />
    : <TransactionRoomWalkthrough />;
}

function TransactionRoomWalkthrough() {
  const [room, setRoom] = useState<TransactionRoom>(() => createRoom(OWNER.id, 'Demonstration aircraft (synthetic)'));
  const [viewer, setViewer] = useState<RoomRole>('owner');
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [expiry, setExpiry] = useState('2027-03-01');
  const [remind, setRemind] = useState(false);
  const [exported, setExported] = useState<string | null>(null);

  const run = (action: () => string) => {
    try {
      setMessage({ kind: 'ok', text: action() });
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof RoomError ? error.message : 'Something went wrong.' });
    }
    // The room is a mutable domain object; clone so React re-renders.
    setRoom((current) => structuredClone(current));
  };

  const actor: Actor = viewer === 'owner' ? OWNER : { role: viewer, id: `demo-${viewer}` };
  const visible = visibleDocuments(room, actor);
  const progress = checklistProgress(room);
  let reminders: ReturnType<typeof renewalReminders> = [];
  let reminderError = '';
  try { reminders = renewalReminders(expiry, new Date().toISOString().slice(0, 10), remind); } catch { reminderError = 'Enter a valid date.'; }

  return (
    <main className="bg-[hsl(var(--ivory))] pt-32 pb-20" style={{ fontFamily: 'var(--font-sans)' }}>
      <Helmet>
        <title>Transaction room — Altivelor</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="mx-auto max-w-[1200px] px-6 lg:px-12">
        <p className="mb-3 text-[10px] uppercase tracking-[0.3em] text-[hsl(var(--gold))]">Insurance · Documents · Counsel · Escrow · Title</p>
        <h1 className="mb-4 text-4xl text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>Transaction room</h1>
        <div className="mb-6 h-px w-24 bg-[hsl(var(--gold))]" />
        <div role="note" className="flex gap-3 border border-[hsl(var(--gold)/0.6)] bg-white p-4 text-xs leading-relaxed text-[hsl(var(--navy)/0.8)]">
          <ShieldAlert size={18} className="mt-0.5 shrink-0 text-[hsl(var(--gold))]" aria-hidden="true" />
          <p><strong className="text-[hsl(var(--navy))]">Private sandbox with synthetic data.</strong> Altivelor does not issue insurance, bind coverage, hold funds or give title assurance.
            Insurance, counsel, escrow and title roles are neutral placeholders: no agreement, endorsement or provider capability is confirmed. Files are not uploaded anywhere; only their names and sizes are kept in this tab.</p>
        </div>

        {privateStage && <Link className="mt-4 inline-block text-sm underline" to="/transaction-room?mode=private">
          Open authenticated private review
        </Link>}

        <p className="mt-4 text-sm text-[hsl(var(--navy)/0.8)]">
          For acquisition planning, see the <a className="underline" href="https://nbaa.org/flight-department-administration/aircraft-registration-transactions/aircraft-transactions-guide/">NBAA Aircraft Transactions Guide</a>.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <label htmlFor="viewer" className="text-xs uppercase tracking-[0.12em] text-[hsl(var(--navy)/0.7)]">View as</label>
          <select id="viewer" className="border border-[hsl(var(--gold)/0.4)] bg-white px-3 py-2 text-sm" value={viewer} onChange={(e) => { setViewer(e.target.value as RoomRole); setExported(null); }}>
            {(['owner', ...TARGETS] as RoomRole[]).map((role) => <option key={role} value={role}>{ROLE_LABEL[role]}</option>)}
          </select>
          <span className="text-xs text-[hsl(var(--navy)/0.6)]">{room.aircraftLabel}</span>
        </div>
        {message && <p role={message.kind === 'error' ? 'alert' : 'status'} className={`mt-4 text-sm ${message.kind === 'error' ? 'text-red-700' : 'text-emerald-800'}`}>{message.text}</p>}

        <section aria-labelledby="docs" className="mt-10">
          <h2 id="docs" className="mb-2 text-2xl text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>Document checklist</h2>
          <p className="mb-4 text-sm text-[hsl(var(--navy)/0.7)]" data-progress>{progress.done} of {progress.total} required documents provided{readyForInsuranceIntake(room) ? ' — ready for an insurance intake request.' : '.'}</p>
          <ul className="space-y-2">
            {visible.length === 0 && <li className="text-sm text-[hsl(var(--navy)/0.65)]">Nothing has been shared with this role.</li>}
            {visible.map((doc) => (
              <li key={doc.id} data-doc={doc.id} className="flex flex-wrap items-center justify-between gap-3 border border-[hsl(var(--gold)/0.4)] bg-white p-3 text-sm">
                <div>
                  <p className="font-medium text-[hsl(var(--navy))]">{kindLabel(doc.kind)}</p>
                  <p className="text-xs text-[hsl(var(--navy)/0.65)]">{doc.status === 'requested' ? 'Awaiting upload' : `${doc.fileName} · ${Math.max(1, Math.round((doc.sizeBytes ?? 0) / 1024))} KB`} · shared with: {doc.sharedWith.map((role) => ROLE_LABEL[role].split(' (')[0]).join(', ') || 'no one'}</p>
                </div>
                {viewer === 'owner' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <label className={`${btn} cursor-pointer`}>
                      {doc.status === 'requested' ? 'Choose file' : 'Replace'}
                      <input type="file" className="sr-only" aria-label={`Upload ${kindLabel(doc.kind)}`} onChange={(e) => { const file = e.target.files?.[0]; if (file) run(() => { attachDocument(room, OWNER, doc.id, file); return `${kindLabel(doc.kind)} recorded.`; }); e.target.value = ''; }} />
                    </label>
                    {TARGETS.filter((target) => room.handoffs.find((h) => h.target === target)?.consented && doc.status !== 'requested' && !doc.sharedWith.includes(target)).map((target) => (
                      <button key={target} type="button" className={btn} onClick={() => run(() => { shareDocument(room, OWNER, doc.id, target); return `Shared with ${ROLE_LABEL[target]}.`; })}>Share → {ROLE_LABEL[target].split(' ')[0]}</button>
                    ))}
                    {TARGETS.filter((target) => doc.sharedWith.includes(target)).map((target) => (
                      <button key={target} type="button" className={btn} onClick={() => run(() => {
                        revokeDocumentAccess(room, OWNER, doc.id, target);
                        return `Access removed for ${ROLE_LABEL[target]}.`;
                      })}>Revoke access · {ROLE_LABEL[target].split(' (')[0]}</button>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="handoffs" className="mt-12">
          <h2 id="handoffs" className="mb-4 text-2xl text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>Handoffs</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {room.handoffs.map((handoff) => (
              <article key={handoff.target} data-handoff={handoff.target} className="border border-[hsl(var(--gold)/0.4)] bg-white p-4 text-sm">
                <h3 className="font-medium text-[hsl(var(--navy))]">{ROLE_LABEL[handoff.target]}</h3>
                <p className="mt-1 text-xs text-[hsl(var(--navy)/0.65)]">Status: <span data-status>{handoff.status}</span> · consent {handoff.consented ? 'given' : 'not given'}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {viewer === 'owner' && (
                    <button type="button" className={btn} disabled={handoff.target === 'insurance-intake' && !handoff.consented && !readyForInsuranceIntake(room)}
                      onClick={() => run(() => { setConsent(room, OWNER, handoff.target, !handoff.consented); return handoff.consented ? 'Consent recorded and handoff requested.' : 'Consent withdrawn and access removed.'; })}>
                      {handoff.consented ? 'Withdraw consent' : handoff.target === 'insurance-intake' && !readyForInsuranceIntake(room) ? 'Complete checklist first' : 'Consent and request'}
                    </button>
                  )}
                  {viewer === handoff.target && NEXT_ACTION[handoff.status] && (
                    <button type="button" className={btn} onClick={() => run(() => { advanceHandoff(room, actor, NEXT_ACTION[handoff.status]!.to); return 'Status updated.'; })}>{NEXT_ACTION[handoff.status]!.label}</button>
                  )}
                  {viewer === handoff.target && !handoff.consented && <p className="text-xs text-[hsl(var(--navy)/0.6)]">The owner has not consented to this handoff.</p>}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="renewals" className="mt-12">
          <h2 id="renewals" className="mb-2 text-2xl text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>Policy renewal reminders</h2>
          <p className="mb-4 max-w-2xl text-sm text-[hsl(var(--navy)/0.7)]">Enter the expiry date from your own policy. Reminders are opt-in and are not sent in this sandbox.</p>
          <div className="flex flex-wrap items-center gap-4">
            <label htmlFor="expiry" className="text-xs uppercase tracking-[0.12em] text-[hsl(var(--navy)/0.7)]">Policy expiry</label>
            <input id="expiry" type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} className="border border-[hsl(var(--gold)/0.4)] bg-white px-3 py-2 text-sm" />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={remind} onChange={(e) => setRemind(e.target.checked)} /> Remind me</label>
          </div>
          {reminderError && <p role="alert" className="mt-2 text-sm text-red-700">{reminderError}</p>}
          <ul className="mt-4 space-y-1 text-sm" data-reminders>
            {reminders.map((r) => <li key={r.daysBefore}>{r.daysBefore} days before — {r.dueOn} <span className="text-xs uppercase tracking-widest text-[hsl(var(--gold))]">{r.status}</span></li>)}
            {!remind && <li className="text-[hsl(var(--navy)/0.6)]">Tick “Remind me” to preview reminder dates.</li>}
          </ul>
        </section>

        <section aria-labelledby="audit" className="mt-12">
          <h2 id="audit" className="mb-4 text-2xl text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>Audit trail</h2>
          <ol className="space-y-1 text-xs text-[hsl(var(--navy)/0.75)]" data-audit>
            {viewer === 'owner' && room.events.map((event, index) => <li key={index}><span className="text-[hsl(var(--navy)/0.5)]" suppressHydrationWarning>{event.at.slice(11, 19)}</span> · {event.actor} · {event.action}</li>)}
          </ol>
          {viewer === 'owner' && (
            <button type="button" className={`${btn} mt-5 inline-flex items-center gap-2`} onClick={() => run(() => { setExported(JSON.stringify(exportRoom(room, OWNER), null, 2)); return 'Export ready below.'; })}><Download size={14} aria-hidden="true" /> Export room</button>
          )}
          {exported && <pre aria-label="Exported room" className="mt-4 max-h-64 overflow-auto bg-[hsl(var(--navy))] p-4 text-xs text-[hsl(var(--ivory))]">{exported}</pre>}
        </section>
        <p className="mt-10 flex items-center gap-2 text-xs text-[hsl(var(--navy)/0.6)]"><FileCheck2 size={14} aria-hidden="true" /> Escrow and title steps record status only; a qualified independent provider must be engaged for any real transaction.</p>
      </div>
    </main>
  );
}
