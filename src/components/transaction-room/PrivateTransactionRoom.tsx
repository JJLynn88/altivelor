import { useEffect, useState, type FormEvent } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link, useSearchParams } from 'react-router';
import {
  HANDOFF_TARGETS, INSURANCE_CHECKLIST, ROLE_LABEL, type Handoff, type HandoffStatus,
  type RoomDocument, type RoomEvent, type RoomRole,
} from '@/lib/transaction-room';

type RoomSummary = { id: string; aircraftLabel: string; role: RoomRole };
type PrivateRoom = {
  id: string;
  aircraftLabel: string;
  yourRole: RoomRole;
  documents: RoomDocument[];
  handoffs: Handoff[];
  events: RoomEvent[];
};

const path = '/api/transaction-rooms';
const roomPath = '/transaction-room?mode=private';
const actionButton = 'min-h-11 border border-[hsl(var(--navy)/0.45)] px-3 py-2 text-sm disabled:opacity-50';
const field = 'min-h-11 w-full border border-[hsl(var(--navy)/0.35)] bg-white px-3 text-sm';
const statusLabels: Record<HandoffStatus, string> = {
  'not-started': 'Ready to request', requested: 'Requested', acknowledged: 'Acknowledged',
  'in-progress': 'In review', completed: 'Review completed', declined: 'Declined',
};
const nextStatus: Partial<Record<HandoffStatus, { to: HandoffStatus; label: string }>> = {
  requested: { to: 'acknowledged', label: 'Acknowledge request' },
  acknowledged: { to: 'in-progress', label: 'Start sandbox review' },
  'in-progress': { to: 'completed', label: 'Complete sandbox review' },
};
const documentLabel = (doc: RoomDocument) => INSURANCE_CHECKLIST.find((item) => item.kind === doc.kind)?.label ?? doc.kind;
const roomUrl = (id: string) => `${roomPath}&room=${encodeURIComponent(id)}`;

class RequestError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...options, cache: 'no-store' });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new RequestError(response.status, typeof data.error === 'string' ? data.error : 'The room request failed.');
  }
  return data as T;
}

function post(body: object): RequestInit {
  return { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}

export default function PrivateTransactionRoom() {
  const [params] = useSearchParams();
  const roomId = params.get('room') ?? '';

  return (
    <main className="bg-[hsl(var(--ivory))] px-5 pb-20 pt-32 text-[hsl(var(--navy))] md:px-10">
      <Helmet>
        <title>Private transaction review — Altivelor</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 border-b border-[hsl(var(--gold))] pb-5">
          <div className="mb-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
            <Link className="underline" to="/transaction-room">Open local walkthrough</Link>
            {roomId && <Link className="underline" to={roomPath}>All my rooms</Link>}
          </div>
          <h1 className="font-heading text-4xl md:text-5xl">Private transaction review</h1>
          <p className="mt-3 max-w-2xl text-sm">Use synthetic accounts and sample files. Sandbox referrals stay inside this room. Altivelor holds no funds and issues no quotes, settlement instructions or legal advice.</p>
        </header>
        <RoomPanel key={roomId} roomId={roomId} />
      </div>
    </main>
  );
}

function RoomPanel({ roomId }: { roomId: string }) {
  const [params, setParams] = useSearchParams();
  const [room, setRoom] = useState<PrivateRoom>();
  const [rooms, setRooms] = useState<RoomSummary[]>();
  const [loadVersion, setLoadVersion] = useState(0);
  const [error, setError] = useState<RequestError>();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const currentPath = roomId ? `${path}/${encodeURIComponent(roomId)}` : path;

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    const load = roomId
      ? request<PrivateRoom>(currentPath, options).then(setRoom)
      : request<RoomSummary[]>(currentPath, options).then(setRooms);
    void load.catch((failure: unknown) => {
      if (!controller.signal.aborted) setError(failure instanceof RequestError ? failure : new RequestError(0, 'Unable to load the room.'));
    });
    return () => controller.abort();
  }, [currentPath, roomId, loadVersion]);

  async function run(action: () => Promise<void>, success: string) {
    setBusy(true);
    setMessage('');
    setError(undefined);
    try {
      await action();
      setMessage(success);
    } catch (failure) {
      setError(failure instanceof RequestError ? failure : new RequestError(0, 'Unable to complete the room request.'));
    } finally {
      setBusy(false);
    }
  }

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const aircraftLabel = new FormData(event.currentTarget).get('aircraftLabel');
    void run(async () => {
      const result = await request<{ id: string }>(path, post({ aircraftLabel }));
      setParams({ mode: 'private', room: result.id });
    }, 'Room created.');
  }

  function selectRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const openRoomId = String(new FormData(event.currentTarget).get('roomId') ?? '').trim();
    if (openRoomId) setParams({ mode: 'private', room: openRoomId });
  }

  const apply = (body: object, result: string) => {
    void run(async () => setRoom(await request<PrivateRoom>(`${currentPath}/actions`, post(body))), result);
  };

  function upload(doc: RoomDocument, file: File) {
    void run(async () => {
      await request(`${currentPath}/documents/${encodeURIComponent(doc.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': file.type, 'X-File-Name': encodeURIComponent(file.name) },
        body: file,
      });
      setRoom(await request<PrivateRoom>(currentPath));
    }, `${documentLabel(doc)} uploaded.`);
  }

  function assign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    void run(async () => {
      await request(`${currentPath}/participants`, post({ email: fields.get('email'), role: fields.get('role') }));
      setRoom(await request<PrivateRoom>(currentPath));
    }, 'Sandbox participant assigned.');
  }

  if (error?.status === 401) {
    return <p role="status"><Link className="underline" to={`/client-login?from=${encodeURIComponent(`/transaction-room?${params}`)}`}>Sign in</Link> to open the private transaction review.</p>;
  }

  return (
    <>
      {error && <div role="alert" className="mb-4 border border-red-700 p-3 text-sm text-red-800">
        {error.message}{' '}
        <button type="button" className="underline" onClick={() => {
          setError(undefined);
          setLoadVersion((value) => value + 1);
        }}>Refresh</button>
      </div>}
      <p role="status" className="mb-4 text-sm text-emerald-900">{busy ? 'Saving…' : message}</p>
      {!rooms && !room && !error && <p>Loading private room records…</p>}
      {rooms && (
        <div className="grid gap-6 md:grid-cols-2">
          <section className="border border-[hsl(var(--gold)/0.45)] bg-white p-4">
            <h2 className="mb-3 font-heading text-2xl">My rooms</h2>
            {rooms.length === 0 ? <p className="text-sm">No owned or assigned rooms yet.</p> : (
              <ul className="space-y-3">
                {rooms.map((item) => <li key={item.id}><Link className="underline" to={roomUrl(item.id)}>{item.aircraftLabel}</Link> · {ROLE_LABEL[item.role]}</li>)}
              </ul>
            )}
            <form onSubmit={selectRoom} className="mt-5 grid gap-2">
              <label>Room reference<input name="roomId" className={field} required maxLength={64} /></label>
              <button className={actionButton} type="submit">Open room</button>
            </form>
          </section>
          <form onSubmit={create} className="grid content-start gap-3 border border-[hsl(var(--gold)/0.45)] bg-white p-4">
            <h2 className="font-heading text-2xl">Create a sandbox room</h2>
            <label>Sample aircraft label<input className={field} name="aircraftLabel" required maxLength={120} placeholder="Synthetic aircraft" /></label>
            <button className={actionButton} type="submit" disabled={busy}>Create private room</button>
          </form>
        </div>
      )}
      {room && (
        <div className="space-y-7">
          <header className="break-words">
            <h2 className="font-heading text-3xl">{room.aircraftLabel}</h2>
            <p className="text-sm">{ROLE_LABEL[room.yourRole]} · Room {room.id}</p>
          </header>
          <section aria-labelledby="private-handoffs">
            <h2 id="private-handoffs" className="mb-3 font-heading text-2xl">Sandbox referrals</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {room.handoffs.map((handoff) => {
                const next = nextStatus[handoff.status];
                const isParticipant = room.yourRole === handoff.target;
                return <article key={handoff.target} className="border border-[hsl(var(--gold)/0.45)] bg-white p-4">
                  <h3 className="font-medium">{ROLE_LABEL[handoff.target]}</h3>
                  <p className="mb-3 text-sm">{statusLabels[handoff.status]} · {handoff.consented ? 'Consent recorded' : 'Awaiting consent'}</p>
                  {room.yourRole === 'owner' && (
                    <button type="button" className={actionButton} disabled={busy} onClick={() => apply(
                      { action: 'consent', target: handoff.target, consented: !handoff.consented },
                      handoff.consented ? 'Consent withdrawn and access removed.' : 'Sandbox referral requested. Share individual files below.',
                    )}>{handoff.consented ? 'Withdraw consent' : 'Consent and request sandbox referral'}</button>
                  )}
                  {isParticipant && handoff.consented && next && (
                    <button type="button" className={actionButton} disabled={busy} onClick={() => apply({ action: 'advance', to: next.to }, 'Sandbox referral updated.')}>{next.label}</button>
                  )}
                </article>;
              })}
            </div>
          </section>
          {room.yourRole === 'admin' && (
            <form className="grid gap-3 border border-[hsl(var(--gold)/0.45)] bg-white p-4" onSubmit={assign}>
              <h2 className="font-heading text-2xl">Assign a sandbox participant</h2>
              <label>Existing staging account email<input className={field} name="email" required type="email" /></label>
              <label>Provider role<select className={field} name="role">{HANDOFF_TARGETS.map((target) => <option key={target} value={target}>{ROLE_LABEL[target]}</option>)}</select></label>
              <button className={actionButton} type="submit" disabled={busy}>Assign participant</button>
            </form>
          )}
          <section aria-labelledby="private-docs">
            <h2 id="private-docs" className="mb-3 font-heading text-2xl">Room documents</h2>
            {room.documents.length === 0 && <p className="text-sm">No documents are available to this account.</p>}
            <ul className="space-y-3">
              {room.documents.map((doc) => (
                <li key={doc.id} className="break-words border border-[hsl(var(--gold)/0.45)] bg-white p-4">
                  <h3 className="font-medium">{documentLabel(doc)}</h3>
                  <p className="mb-3 text-sm">{doc.fileName ?? 'Awaiting a sample file'}</p>
                  <div className="flex flex-wrap gap-2">
                    {doc.fileName && room.yourRole !== 'admin' && <a className={actionButton} href={`${currentPath}/documents/${encodeURIComponent(doc.id)}`}>Download</a>}
                    {room.yourRole === 'owner' && (
                      <>
                        <label className={`${actionButton} cursor-pointer focus-within:outline`}>
                          {doc.fileName ? 'Replace sample' : 'Upload sample'}
                          <input className="sr-only" type="file" disabled={busy} accept="application/pdf,image/png,image/jpeg" aria-label={`Upload ${documentLabel(doc)}`} onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) upload(doc, file);
                            event.target.value = '';
                          }} />
                        </label>
                        {doc.fileName && room.handoffs.filter((handoff) => handoff.consented && handoff.status !== 'declined').map(({ target }) => {
                          const shared = doc.sharedWith.includes(target);
                          return <button key={target} type="button" className={actionButton} disabled={busy} onClick={() => apply(
                            { action: shared ? 'revoke' : 'share', docId: doc.id, target },
                            shared ? 'Document access removed.' : 'Document shared.',
                          )}>{shared ? 'Revoke' : 'Share with'} {ROLE_LABEL[target]}</button>;
                        })}
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
          {room.events.length > 0 && (
            <section aria-labelledby="private-audit">
              <h2 id="private-audit" className="mb-3 font-heading text-2xl">Room audit history</h2>
              <ol className="space-y-2 text-sm">
                {room.events.map((event, index) => <li key={index}>{event.at.slice(0, 19).replace('T', ' ')} UTC · {event.action}</li>)}
              </ol>
            </section>
          )}
        </div>
      )}
    </>
  );
}
