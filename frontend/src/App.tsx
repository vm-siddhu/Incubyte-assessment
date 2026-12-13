import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Sparkles } from 'lucide-react';
import { api } from './api/client';
import { AdminConsole } from './components/AdminConsole';
import { AuthScreen } from './components/AuthScreen';
import { BookingModal } from './components/BookingModal';
import { EventCard } from './components/EventCard';
import { MyBookingsPage } from './components/MyBookingsPage';
import { ActiveTab, Navbar } from './components/Navbar';
import { SearchBar } from './components/SearchBar';
import { AuthResponse, BookingItem, EventItem, EventSearchParams, User } from './types/api';

const TOKEN_KEY = 'stagepass_token';
const USER_KEY = 'stagepass_user';

function readStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<User | null>(() => readStoredUser());
  const [activeTab, setActiveTab] = useState<ActiveTab>('events');

  const [events, setEvents] = useState<EventItem[]>([]);
  const [adminEvents, setAdminEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);

  const [loadingEvents, setLoadingEvents] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 4000);
  };

  const loadUpcomingEvents = useCallback(async (authToken: string) => {
    setLoadingEvents(true);
    setErrorBanner(null);
    try {
      const data = await api.getEvents(authToken, false);
      setEvents(data.events);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoadingEvents(false);
    }
  }, []);

  const loadAdminEvents = useCallback(async (authToken: string) => {
    try {
      const data = await api.getEvents(authToken, true);
      setAdminEvents(data.events);
    } catch {
      // handled in UI if needed
    }
  }, []);

  const loadBookings = useCallback(async (authToken: string) => {
    setLoadingBookings(true);
    try {
      const data = await api.getMyBookings(authToken);
      setBookings(data.bookings);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setLoadingBookings(false);
    }
  }, []);

  useEffect(() => {
    if (!token || !user) return;
    loadUpcomingEvents(token);
  }, [token, user, loadUpcomingEvents]);

  useEffect(() => {
    if (!token || !user) return;
    if (activeTab === 'bookings') {
      loadBookings(token);
    } else if (activeTab === 'admin' && user.role === 'ADMIN') {
      loadAdminEvents(token);
    }
  }, [activeTab, token, user, loadBookings, loadAdminEvents]);

  function handleAuthSuccess(auth: AuthResponse) {
    localStorage.setItem(TOKEN_KEY, auth.token);
    localStorage.setItem(USER_KEY, JSON.stringify(auth.user));
    setLoadingEvents(true);
    setToken(auth.token);
    setUser(auth.user);
    setActiveTab('events');
  }

  function handleLogout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
    setEvents([]);
    setAdminEvents([]);
    setBookings([]);
    setSelectedEvent(null);
  }

  async function handleSearch(params: EventSearchParams) {
    if (!token) return;
    setLoadingEvents(true);
    setErrorBanner(null);
    try {
      const data = await api.searchEvents(token, params);
      setEvents(data.events);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setLoadingEvents(false);
    }
  }

  async function handleConfirmBooking(eventId: string, tickets: number) {
    if (!token) return;
    const result = await api.bookTickets(token, eventId, tickets);
    setEvents((prev) => prev.map((e) => (e.id === eventId ? result.event : e)));
    setSelectedEvent(null);
    showToast(`Confirmed ${tickets} ticket(s) for ${result.event.name}!`);
  }

  async function handleCancelBooking(bookingId: string) {
    if (!token) return;
    setCancellingId(bookingId);
    try {
      const result = await api.cancelBooking(token, bookingId);
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status: 'cancelled' } : b)),
      );
      setEvents((prev) => prev.map((e) => (e.id === result.event.id ? result.event : e)));
      showToast('Booking cancelled and seats restored.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Cancellation failed');
    } finally {
      setCancellingId(null);
    }
  }

  async function handleCreateEvent(payload: Parameters<typeof api.createEvent>[1]) {
    if (!token) return;
    const { event } = await api.createEvent(token, payload);
    setAdminEvents((prev) => [...prev, event]);
    await loadUpcomingEvents(token);
    showToast(`Created event "${event.name}".`);
  }

  async function handleUpdateEvent(
    eventId: string,
    payload: Parameters<typeof api.updateEvent>[2],
  ) {
    if (!token) return;
    const { event } = await api.updateEvent(token, eventId, payload);
    setAdminEvents((prev) => prev.map((e) => (e.id === eventId ? event : e)));
    await loadUpcomingEvents(token);
    showToast(`Updated event "${event.name}".`);
  }

  async function handleDeleteEvent(eventId: string) {
    if (!token) return;
    await api.deleteEvent(token, eventId);
    setAdminEvents((prev) => prev.filter((e) => e.id !== eventId));
    setEvents((prev) => prev.filter((e) => e.id !== eventId));
    showToast('Event deleted.');
  }

  async function handleAddSeats(eventId: string, seats: number) {
    if (!token) return;
    const { event } = await api.addSeats(token, eventId, seats);
    setAdminEvents((prev) => prev.map((e) => (e.id === eventId ? event : e)));
    setEvents((prev) => prev.map((e) => (e.id === eventId ? event : e)));
    showToast(`Added ${seats} seats to "${event.name}".`);
  }

  if (!token || !user) {
    return <AuthScreen onSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar
        user={user}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onLogout={handleLogout}
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {toast && (
          <div
            role="status"
            className="mb-6 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-sm font-medium text-emerald-200 shadow-lg"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            {toast}
          </div>
        )}

        {errorBanner && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
          >
            {errorBanner}
          </div>
        )}

        {activeTab === 'events' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-400">
                  <Sparkles className="h-3.5 w-3.5" />
                  Curated Lineup
                </div>
                <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-white">
                  Upcoming Events
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                  Filter by category, venue, date range, or ticket budget and reserve your spot.
                </p>
              </div>
              <span className="rounded-full border border-slate-800 bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-slate-300">
                Showing {events.length} {events.length === 1 ? 'event' : 'events'}
              </span>
            </div>

            <SearchBar
              onSearch={handleSearch}
              onReset={() => loadUpcomingEvents(token)}
              loading={loadingEvents}
            />

            {loadingEvents ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60"
                  />
                ))}
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center">
                <CalendarDays className="mx-auto h-10 w-10 text-slate-500" />
                <h3 className="mt-3 text-lg font-semibold text-white">No matching upcoming events</h3>
                <p className="mt-1 text-sm text-slate-400">
                  Try widening your price or date filters to explore more live shows.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {events.map((evt) => (
                  <EventCard key={evt.id} event={evt} onBookClick={setSelectedEvent} />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'bookings' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-white">My Bookings</h1>
              <p className="mt-1 text-sm text-slate-400">
                Review your ticket confirmations and cancel upcoming reservations anytime before
                showtime.
              </p>
            </div>

            <MyBookingsPage
              bookings={bookings}
              loading={loadingBookings}
              cancellingId={cancellingId}
              onCancelBooking={handleCancelBooking}
              onBrowseEvents={() => setActiveTab('events')}
            />
          </div>
        )}

        {activeTab === 'admin' && user.role === 'ADMIN' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-white">Admin Console</h1>
              <p className="mt-1 text-sm text-slate-400">
                Publish new events, update event details, expand venue seat capacity, or remove
                listings.
              </p>
            </div>

            <AdminConsole
              events={adminEvents}
              onCreateEvent={handleCreateEvent}
              onUpdateEvent={handleUpdateEvent}
              onDeleteEvent={handleDeleteEvent}
              onAddSeats={handleAddSeats}
            />
          </div>
        )}
      </main>

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onConfirm={handleConfirmBooking}
        />
      )}
    </div>
  );
}
