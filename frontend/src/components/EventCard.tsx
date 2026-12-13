import { Calendar, MapPin, Ticket, Users } from 'lucide-react';
import { EventItem } from '../types/api';
import { formatCurrency, formatDateTime, getCategoryStyle, isEventStarted } from '../utils/format';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
}

export function EventCard({ event, onBookClick }: EventCardProps) {
  const soldOut = event.seatsAvailable <= 0;
  const started = isEventStarted(event.dateTime);
  const disabled = soldOut || started;

  const buttonLabel = started ? 'Event Started' : soldOut ? 'Sold Out' : 'Book Tickets';

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-500/50 hover:shadow-indigo-500/10">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getCategoryStyle(
              event.category,
            )}`}
          >
            {event.category}
          </span>
          <span className="rounded-md bg-slate-950 px-2 py-0.5 font-mono text-xs text-slate-400">
            {event.eventCode}
          </span>
        </div>

        <h3 className="mt-3 text-lg font-bold text-white transition group-hover:text-indigo-300">
          {event.name}
        </h3>

        <div className="mt-3 space-y-2 text-sm text-slate-300">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-indigo-400" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-violet-400" />
            <span>{formatDateTime(event.dateTime)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              {soldOut ? (
                <span className="font-semibold text-rose-400">No seats remaining</span>
              ) : event.seatsAvailable <= 10 ? (
                <span className="font-semibold text-amber-300">
                  Only {event.seatsAvailable} seats left!
                </span>
              ) : (
                <span className="text-emerald-300">{event.seatsAvailable} seats available</span>
              )}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-4">
        <div>
          <span className="block text-[11px] uppercase tracking-wider text-slate-400">
            Per Ticket
          </span>
          <span className="text-xl font-extrabold text-white">
            {formatCurrency(event.ticketPrice)}
          </span>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onBookClick(event)}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/25 transition hover:from-indigo-500 hover:to-violet-500 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 disabled:shadow-none"
        >
          <Ticket className="h-4 w-4" />
          {buttonLabel}
        </button>
      </div>
    </article>
  );
}
