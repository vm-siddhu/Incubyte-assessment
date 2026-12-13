import { FormEvent, useState } from 'react';
import { Edit3, Plus, PlusCircle, Trash2, X } from 'lucide-react';
import { EventItem } from '../types/api';
import { formatCurrency, formatDateTime, getCategoryStyle } from '../utils/format';

interface AdminConsoleProps {
  events: EventItem[];
  onCreateEvent: (payload: {
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
    ticketPrice: number;
    seatsAvailable: number;
  }) => Promise<void>;
  onUpdateEvent: (
    eventId: string,
    payload: {
      eventCode: string;
      name: string;
      venue: string;
      category: string;
      dateTime: string;
      ticketPrice: number;
      seatsAvailable: number;
    },
  ) => Promise<void>;
  onDeleteEvent: (eventId: string) => Promise<void>;
  onAddSeats: (eventId: string, seats: number) => Promise<void>;
}

const EMPTY_FORM = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'conference',
  dateTime: '',
  ticketPrice: '999',
  seatsAvailable: '50',
};

function toLocalDateTimeInput(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function AdminConsole({
  events,
  onCreateEvent,
  onUpdateEvent,
  onDeleteEvent,
  onAddSeats,
}: AdminConsoleProps) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [seatInputs, setSeatInputs] = useState<Record<string, string>>({});
  const [actionError, setActionError] = useState<string | null>(null);

  function startEdit(evt: EventItem) {
    setEditingId(evt.id);
    setFormError(null);
    setForm({
      eventCode: evt.eventCode,
      name: evt.name,
      venue: evt.venue,
      category: evt.category,
      dateTime: toLocalDateTimeInput(evt.dateTime),
      ticketPrice: String(evt.ticketPrice),
      seatsAvailable: String(evt.seatsAvailable),
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setFormError(null);
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    try {
      const payload = {
        eventCode: form.eventCode.trim(),
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: form.category,
        dateTime: new Date(form.dateTime).toISOString(),
        ticketPrice: Number(form.ticketPrice),
        seatsAvailable: Number(form.seatsAvailable),
      };

      if (editingId) {
        await onUpdateEvent(editingId, payload);
        setEditingId(null);
      } else {
        await onCreateEvent(payload);
      }
      setForm(EMPTY_FORM);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save event');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddSeatsSubmit(eventId: string) {
    setActionError(null);
    const seats = Number(seatInputs[eventId] ?? 25);
    try {
      await onAddSeats(eventId, seats);
      setSeatInputs((prev) => ({ ...prev, [eventId]: '' }));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to add seats');
    }
  }

  async function handleDelete(eventId: string) {
    setActionError(null);
    try {
      await onDeleteEvent(eventId);
      if (editingId === eventId) {
        cancelEdit();
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to delete event');
    }
  }

  const inputClass =
    'mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500';

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <section className="lg:col-span-5">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <PlusCircle className="h-5 w-5 text-indigo-400" />
              {editingId ? 'Update Event' : 'Create New Event'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
              >
                <X className="h-3.5 w-3.5" />
                Cancel Edit
              </button>
            )}
          </div>

          {formError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200"
            >
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="evt-code" className="block text-xs font-medium text-slate-300">
                  Event Code
                </label>
                <input
                  id="evt-code"
                  type="text"
                  required
                  value={form.eventCode}
                  onChange={(e) => setForm({ ...form, eventCode: e.target.value })}
                  placeholder="CONF-2027-01"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="evt-category" className="block text-xs font-medium text-slate-300">
                  Category
                </label>
                <select
                  id="evt-category"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className={inputClass}
                >
                  <option value="concert">Concert</option>
                  <option value="conference">Conference</option>
                  <option value="sports">Sports</option>
                  <option value="theatre">Theatre</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="evt-name" className="block text-xs font-medium text-slate-300">
                Event Name
              </label>
              <input
                id="evt-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Software Craft Summit"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="evt-venue" className="block text-xs font-medium text-slate-300">
                Venue
              </label>
              <input
                id="evt-venue"
                type="text"
                required
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                placeholder="Pune Convention Hall"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="evt-datetime" className="block text-xs font-medium text-slate-300">
                Date &amp; Time
              </label>
              <input
                id="evt-datetime"
                type="datetime-local"
                required
                value={form.dateTime}
                onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="evt-price" className="block text-xs font-medium text-slate-300">
                  Ticket Price (₹)
                </label>
                <input
                  id="evt-price"
                  type="number"
                  min={0}
                  step="1"
                  required
                  value={form.ticketPrice}
                  onChange={(e) => setForm({ ...form, ticketPrice: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="evt-seats" className="block text-xs font-medium text-slate-300">
                  Seats Available
                </label>
                <input
                  id="evt-seats"
                  type="number"
                  min={0}
                  step="1"
                  required
                  value={form.seatsAvailable}
                  onChange={(e) => setForm({ ...form, seatsAvailable: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : editingId ? 'Save Changes' : 'Create Event'}
            </button>
          </form>
        </div>
      </section>

      <section className="space-y-4 lg:col-span-7">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Manage Events ({events.length})</h2>
        </div>

        {actionError && (
          <div
            role="alert"
            className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-200"
          >
            {actionError}
          </div>
        )}

        <div className="space-y-3">
          {events.map((evt) => (
            <div
              key={evt.id}
              className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 transition hover:border-slate-700"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize ${getCategoryStyle(
                        evt.category,
                      )}`}
                    >
                      {evt.category}
                    </span>
                    <span className="font-mono text-xs text-slate-400">{evt.eventCode}</span>
                  </div>
                  <h3 className="mt-1.5 font-bold text-white">{evt.name}</h3>
                  <p className="text-xs text-slate-400">
                    {evt.venue} • {formatDateTime(evt.dateTime)} •{' '}
                    <span className="text-slate-200">{formatCurrency(evt.ticketPrice)}</span> •{' '}
                    <span className="text-emerald-300">{evt.seatsAvailable} seats</span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(evt)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-indigo-400" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(evt.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3">
                <span className="text-xs text-slate-400">Add capacity:</span>
                <input
                  type="number"
                  min={1}
                  aria-label={`Add seats for ${evt.name}`}
                  placeholder="25"
                  value={seatInputs[evt.id] ?? ''}
                  onChange={(e) => setSeatInputs({ ...seatInputs, [evt.id]: e.target.value })}
                  className="w-24 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleAddSeatsSubmit(evt.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/20 px-3 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-500/30 transition hover:bg-emerald-600/30"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Seats
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
