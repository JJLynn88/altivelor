import { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';

export type EventType = 'personal' | 'available' | 'maintenance' | 'confirmed_charter';

export interface CalendarEvent {
  id: string;
  type: EventType;
  title: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;
  notes?: string;
}

const EVENT_COLORS: Record<EventType, { bg: string; text: string; label: string }> = {
  personal: { bg: 'bg-[hsl(var(--navy))]', text: 'text-[hsl(var(--ivory))]', label: 'Personal Travel' },
  available: { bg: 'bg-[hsl(var(--success)/0.15)] border border-[hsl(var(--success)/0.4)]', text: 'text-[hsl(var(--success))]', label: 'Available for Charter' },
  maintenance: { bg: 'bg-[hsl(var(--warning)/0.15)] border border-[hsl(var(--warning)/0.4)]', text: 'text-[hsl(var(--warning))]', label: 'Maintenance' },
  confirmed_charter: { bg: 'bg-[hsl(var(--gold)/0.3)] border border-[hsl(var(--gold)/0.6)]', text: 'text-[hsl(var(--navy))]', label: 'Confirmed Charter' },
};

interface Props {
  events: CalendarEvent[];
  onAddEvent: (event: Omit<CalendarEvent, 'id'>) => void;
  onRemoveEvent: (id: string) => void;
}

function daysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function firstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

function dateStr(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function eventsOnDate(events: CalendarEvent[], date: string) {
  return events.filter((e) => e.startDate <= date && e.endDate >= date);
}

export default function CharterCalendar({ events, onAddEvent, onRemoveEvent }: Props) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<{ type: EventType; title: string; startDate: string; endDate: string; notes: string }>({
    type: 'available',
    title: '',
    startDate: '',
    endDate: '',
    notes: '',
  });

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear((y) => y - 1); }
    else setMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear((y) => y + 1); }
    else setMonth((m) => m + 1);
  };

  const days = daysInMonth(year, month);
  const firstDay = firstDayOfMonth(year, month);
  const monthName = new Date(year, month, 1).toLocaleString('en-US', { month: 'long' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.startDate || !form.endDate) return;
    onAddEvent({
      type: form.type,
      title: form.title || EVENT_COLORS[form.type].label,
      startDate: form.startDate,
      endDate: form.endDate,
      notes: form.notes || undefined,
    });
    setForm({ type: 'available', title: '', startDate: '', endDate: '', notes: '' });
    setShowForm(false);
  };

  return (
    <div>
      {/* Legend */}
      <div className="flex flex-wrap gap-3 mb-4">
        {(Object.entries(EVENT_COLORS) as [EventType, typeof EVENT_COLORS[EventType]][]).map(([type, c]) => (
          <div key={type} className="flex items-center gap-1.5">
            <div className={`w-3 h-3 ${c.bg}`} style={{ borderRadius: '1px' }} />
            <span className="text-[9px] text-[hsl(var(--navy)/0.6)]" style={{ fontFamily: 'var(--font-sans)' }}>{c.label}</span>
          </div>
        ))}
      </div>

      {/* Calendar header */}
      <div className="flex items-center justify-between mb-3">
        <button onClick={prevMonth} className="p-1.5 hover:bg-[hsl(var(--ivory))] transition-colors" style={{ borderRadius: '1px' }}>
          <ChevronLeft className="w-4 h-4 text-[hsl(var(--navy)/0.6)]" />
        </button>
        <p className="text-sm font-normal text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>
          {monthName} {year}
        </p>
        <button onClick={nextMonth} className="p-1.5 hover:bg-[hsl(var(--ivory))] transition-colors" style={{ borderRadius: '1px' }}>
          <ChevronRight className="w-4 h-4 text-[hsl(var(--navy)/0.6)]" />
        </button>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 mb-1">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
          <div key={d} className="text-center text-[8px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.4)] py-1" style={{ fontFamily: 'var(--font-sans)' }}>
            {d}
          </div>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-7 gap-px bg-[hsl(var(--gold)/0.2)]" style={{ borderRadius: '1px' }}>
        {/* Empty cells before first day */}
        {Array.from({ length: firstDay }).map((_, i) => (
          <div key={`empty-${i}`} className="bg-[hsl(var(--ivory))] min-h-[52px]" />
        ))}
        {/* Day cells */}
        {Array.from({ length: days }).map((_, i) => {
          const day = i + 1;
          const date = dateStr(year, month, day);
          const dayEvents = eventsOnDate(events, date);
          const isToday = date === dateStr(today.getFullYear(), today.getMonth(), today.getDate());
          return (
            <div
              key={day}
              className={['bg-white min-h-[52px] p-1 relative', isToday ? 'ring-1 ring-inset ring-[hsl(var(--navy))]' : ''].join(' ')}
            >
              <span className={['text-[9px] font-medium', isToday ? 'text-[hsl(var(--navy))]' : 'text-[hsl(var(--navy)/0.5)]'].join(' ')} style={{ fontFamily: 'var(--font-sans)' }}>
                {day}
              </span>
              <div className="mt-0.5 flex flex-col gap-0.5">
                {dayEvents.slice(0, 2).map((ev) => (
                  <div
                    key={ev.id}
                    className={`text-[7px] px-1 py-0.5 truncate ${EVENT_COLORS[ev.type].bg} ${EVENT_COLORS[ev.type].text}`}
                    style={{ borderRadius: '1px' }}
                    title={ev.title}
                  >
                    {ev.title}
                  </div>
                ))}
                {dayEvents.length > 2 && (
                  <span className="text-[7px] text-[hsl(var(--navy)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>+{dayEvents.length - 2}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add event */}
      <div className="mt-4">
        {!showForm ? (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.5)] hover:text-[hsl(var(--navy))] transition-colors"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            <Plus className="w-3.5 h-3.5" />
            Add calendar event
          </button>
        ) : (
          <form onSubmit={handleSubmit} className="border border-[hsl(var(--gold)/0.4)] p-4 bg-[hsl(var(--ivory))]" style={{ borderRadius: '2px' }}>
            <div className="flex items-center justify-between mb-3">
              <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>New event</p>
              <button type="button" onClick={() => setShowForm(false)}>
                <X className="w-3.5 h-3.5 text-[hsl(var(--navy)/0.4)]" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.5)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>Event type</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as EventType }))}
                  className="w-full border border-[hsl(var(--gold)/0.4)] bg-white px-2 py-1.5 text-xs text-[hsl(var(--navy))] focus:outline-none"
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                >
                  {(Object.entries(EVENT_COLORS) as [EventType, typeof EVENT_COLORS[EventType]][]).map(([type, c]) => (
                    <option key={type} value={type}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.5)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>Start date</label>
                <input
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                  required
                  className="w-full border border-[hsl(var(--gold)/0.4)] bg-white px-2 py-1.5 text-xs text-[hsl(var(--navy))] focus:outline-none"
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                />
              </div>
              <div>
                <label className="block text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.5)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>End date</label>
                <input
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                  required
                  className="w-full border border-[hsl(var(--gold)/0.4)] bg-white px-2 py-1.5 text-xs text-[hsl(var(--navy))] focus:outline-none"
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                />
              </div>
              <div className="col-span-2">
                <label className="block text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.5)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>Title (optional)</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Aspen ski trip, Annual inspection"
                  className="w-full border border-[hsl(var(--gold)/0.4)] bg-white px-2 py-1.5 text-xs text-[hsl(var(--navy))] focus:outline-none placeholder:text-[hsl(var(--navy)/0.3)]"
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                />
              </div>
            </div>
            <div className="mt-3 flex gap-2">
              <button
                type="submit"
                className="px-4 py-2 bg-[hsl(var(--navy))] text-[hsl(var(--ivory))] text-[9px] tracking-[0.1em] uppercase hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all"
                style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
              >
                Add event
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 border border-[hsl(var(--gold)/0.4)] text-[hsl(var(--navy)/0.6)] text-[9px] tracking-[0.1em] uppercase hover:border-[hsl(var(--navy))] transition-all"
                style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Event list */}
      {events.length > 0 && (
        <div className="mt-4">
          <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--navy)/0.4)] mb-2" style={{ fontFamily: 'var(--font-sans)' }}>Scheduled events</p>
          <div className="flex flex-col gap-1.5">
            {events.map((ev) => (
              <div key={ev.id} className={`flex items-center justify-between px-3 py-2 ${EVENT_COLORS[ev.type].bg}`} style={{ borderRadius: '1px' }}>
                <div>
                  <p className={`text-xs font-medium ${EVENT_COLORS[ev.type].text}`} style={{ fontFamily: 'var(--font-sans)' }}>{ev.title}</p>
                  <p className={`text-[9px] ${EVENT_COLORS[ev.type].text} opacity-70`} style={{ fontFamily: 'var(--font-sans)' }}>
                    {ev.startDate} → {ev.endDate}
                  </p>
                </div>
                <button onClick={() => onRemoveEvent(ev.id)} className="opacity-50 hover:opacity-100 transition-opacity">
                  <X className={`w-3.5 h-3.5 ${EVENT_COLORS[ev.type].text}`} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
