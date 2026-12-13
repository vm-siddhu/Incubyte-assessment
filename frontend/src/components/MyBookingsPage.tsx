import { Calendar, CheckCircle2, MapPin, Ticket, XCircle } from 'lucide-react';
import { BookingItem } from '../types/api';
import { canCancelBooking, formatCurrency, formatDateTime, getCategoryStyle } from '../utils/format';

interface MyBookingsPageProps {
  bookings: BookingItem[];
  loading: boolean;
  cancellingId: string | null;
  onCancelBooking: (bookingId: string) => void;
  onBrowseEvents: () => void;
}

export function MyBookingsPage({
  bookings,
  loading,
  cancellingId,
  onCancelBooking,
  onBrowseEvents,
}: MyBookingsPageProps) {
  const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
  const totalTickets = confirmedBookings.reduce((sum, b) => sum + b.tickets, 0);
  const totalSpent = confirmedBookings.reduce((sum, b) => sum + b.totalPrice, 0);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-10 text-center text-slate-400">
        Loading your bookings...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Active Bookings
          </span>
          <p className="mt-2 text-3xl font-extrabold text-white">{confirmedBookings.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Confirmed Tickets
          </span>
          <p className="mt-2 text-3xl font-extrabold text-indigo-400">{totalTickets}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Total Active Spend
          </span>
          <p className="mt-2 text-3xl font-extrabold text-emerald-400">
            {formatCurrency(totalSpent)}
          </p>
        </div>
      </div>

      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center">
          <Ticket className="mx-auto h-10 w-10 text-slate-500" />
          <h3 className="mt-3 text-lg font-semibold text-white">No bookings yet</h3>
          <p className="mt-1 text-sm text-slate-400">
            Explore upcoming concerts, conferences, sports, and theatre shows to book your seats.
          </p>
          <button
            type="button"
            onClick={onBrowseEvents}
            className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            Browse Upcoming Events
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const cancellable = canCancelBooking(booking);
            const isCancelling = cancellingId === booking.id;

            return (
              <div
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-lg sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getCategoryStyle(
                        booking.category,
                      )}`}
                    >
                      {booking.category}
                    </span>
                    <span className="rounded-md bg-slate-950 px-2 py-0.5 font-mono text-xs text-slate-400">
                      {booking.eventCode}
                    </span>
                    {booking.status === 'confirmed' ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirmed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold text-rose-300">
                        <XCircle className="h-3.5 w-3.5" />
                        Cancelled
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-bold text-white">{booking.eventName}</h3>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-indigo-400" />
                      {booking.venue}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-violet-400" />
                      Event: {formatDateTime(booking.eventDateTime)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Booked on {formatDateTime(booking.bookedAt)}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-6 border-t border-slate-800 pt-4 sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <div className="text-xs text-slate-400">
                      {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </div>
                    <div className="text-xl font-extrabold text-white">
                      {formatCurrency(booking.totalPrice)}
                    </div>
                  </div>

                  {cancellable && (
                    <button
                      type="button"
                      disabled={isCancelling}
                      onClick={() => onCancelBooking(booking.id)}
                      className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      {isCancelling ? 'Cancelling...' : 'Cancel Booking'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
