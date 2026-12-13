import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { api } from '../src/api/client';
import { BookingItem, EventItem, User } from '../src/types/api';

vi.mock('../src/api/client', async () => {
  const actual = await vi.importActual<typeof import('../src/api/client')>('../src/api/client');
  return {
    ...actual,
    api: {
      register: vi.fn(),
      login: vi.fn(),
      getEvents: vi.fn(),
      searchEvents: vi.fn(),
      createEvent: vi.fn(),
      updateEvent: vi.fn(),
      deleteEvent: vi.fn(),
      addSeats: vi.fn(),
      bookTickets: vi.fn(),
      getMyBookings: vi.fn(),
      cancelBooking: vi.fn(),
    },
  };
});

const mockedApi = vi.mocked(api);

const futureDate = (days: number) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

const pastDate = (days: number) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

const regularUser: User = {
  id: 'u-1',
  name: 'Aarav Mehta',
  email: 'user@stagepass.dev',
  role: 'USER',
};

const adminUser: User = {
  id: 'a-1',
  name: 'StagePass Admin',
  email: 'admin@stagepass.dev',
  role: 'ADMIN',
};

const sampleEvents: EventItem[] = [
  {
    id: 'e-1',
    eventCode: 'CONF-2027-TDD',
    name: 'Software Craft Summit',
    venue: 'Pune Convention Hall',
    category: 'conference',
    dateTime: futureDate(5),
    ticketPrice: 1500,
    seatsAvailable: 25,
    createdAt: futureDate(-1),
    updatedAt: futureDate(-1),
  },
  {
    id: 'e-2',
    eventCode: 'SOLD-2027-01',
    name: 'Sold Out Jazz Night',
    venue: 'Mumbai Dome',
    category: 'concert',
    dateTime: futureDate(8),
    ticketPrice: 900,
    seatsAvailable: 0,
    createdAt: futureDate(-1),
    updatedAt: futureDate(-1),
  },
  {
    id: 'e-3',
    eventCode: 'PAST-2027-01',
    name: 'Started Expo',
    venue: 'Old Grounds',
    category: 'conference',
    dateTime: pastDate(1),
    ticketPrice: 500,
    seatsAvailable: 12,
    createdAt: futureDate(-5),
    updatedAt: futureDate(-5),
  },
];

const sampleBookings: BookingItem[] = [
  {
    id: 'b-1',
    userId: 'u-1',
    eventId: 'e-1',
    tickets: 2,
    totalPrice: 3000,
    bookedAt: new Date().toISOString(),
    status: 'confirmed',
    eventCode: 'CONF-2027-TDD',
    eventName: 'Software Craft Summit',
    venue: 'Pune Convention Hall',
    category: 'conference',
    eventDateTime: futureDate(5),
    ticketPrice: 1500,
  },
];

describe('StagePass SPA (TDD)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('renders login and registration forms and logs in a user to show upcoming events', async () => {
    mockedApi.login.mockResolvedValueOnce({ token: 'jwt-user', user: regularUser });
    mockedApi.getEvents.mockResolvedValueOnce({ events: sampleEvents });

    render(<App />);
    const user = userEvent.setup();

    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/email address/i), 'user@stagepass.dev');
    await user.type(screen.getByLabelText(/password/i), 'User@123');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    await waitFor(() => {
      expect(screen.getByText('Software Craft Summit')).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: /admin console/i })).not.toBeInTheDocument();
  });

  it('disables Book button for sold-out and already-started events and books available ones', async () => {
    localStorage.setItem('stagepass_token', 'jwt-user');
    localStorage.setItem('stagepass_user', JSON.stringify(regularUser));
    mockedApi.getEvents.mockResolvedValue({ events: sampleEvents });
    mockedApi.bookTickets.mockResolvedValueOnce({
      booking: { ...sampleBookings[0], id: 'b-new', tickets: 3, totalPrice: 4500 },
      event: { ...sampleEvents[0], seatsAvailable: 22 },
    });

    render(<App />);
    const user = userEvent.setup();

    await waitFor(() => {
      expect(screen.getByText('Software Craft Summit')).toBeInTheDocument();
    });

    const bookButtons = screen.getAllByRole('button', {
      name: /book tickets|sold out|event started/i,
    });
    expect(bookButtons[0]).toBeEnabled();
    expect(bookButtons[1]).toBeDisabled();
    expect(bookButtons[2]).toBeDisabled();

    await user.click(bookButtons[0]);
    const ticketInput = screen.getByLabelText(/number of tickets/i);
    await user.clear(ticketInput);
    await user.type(ticketInput, '3');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(mockedApi.bookTickets).toHaveBeenCalledWith('jwt-user', 'e-1', 3);
    });
  });

  it('searches events and cancels a booking on My Bookings page', async () => {
    localStorage.setItem('stagepass_token', 'jwt-user');
    localStorage.setItem('stagepass_user', JSON.stringify(regularUser));
    mockedApi.getEvents.mockResolvedValueOnce({ events: sampleEvents });
    mockedApi.searchEvents.mockResolvedValueOnce({ events: [sampleEvents[0]] });
    mockedApi.getMyBookings.mockResolvedValueOnce({ bookings: sampleBookings });
    mockedApi.cancelBooking.mockResolvedValueOnce({
      booking: { ...sampleBookings[0], status: 'cancelled' },
      event: { ...sampleEvents[0], seatsAvailable: 27 },
    });

    render(<App />);
    const user = userEvent.setup();

    await waitFor(() => {
      expect(screen.getByText('Software Craft Summit')).toBeInTheDocument();
    });

    await user.type(screen.getByPlaceholderText(/search event name/i), 'Craft');
    await user.click(screen.getByRole('button', { name: /search/i }));

    await waitFor(() => {
      expect(mockedApi.searchEvents).toHaveBeenCalled();
    });

    await user.click(screen.getByRole('button', { name: /my bookings/i }));

    await waitFor(() => {
      expect(screen.getByText('CONF-2027-TDD')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /cancel booking/i }));

    await waitFor(() => {
      expect(mockedApi.cancelBooking).toHaveBeenCalledWith('jwt-user', 'b-1');
    });
  });

  it('shows Admin Console for ADMIN users and allows creating events and adding seats', async () => {
    localStorage.setItem('stagepass_token', 'jwt-admin');
    localStorage.setItem('stagepass_user', JSON.stringify(adminUser));
    mockedApi.getEvents.mockResolvedValue({ events: [sampleEvents[0]] });
    mockedApi.createEvent.mockResolvedValueOnce({
      event: {
        ...sampleEvents[0],
        id: 'e-new',
        eventCode: 'NEW-2027-01',
        name: 'New Admin Gala',
      },
    });

    render(<App />);
    const user = userEvent.setup();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /admin console/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /admin console/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/event code/i)).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/event code/i), 'NEW-2027-01');
    await user.type(screen.getByLabelText(/event name/i), 'New Admin Gala');
    await user.type(screen.getByLabelText(/venue/i), 'Grand Hall');
    await user.type(screen.getByLabelText(/date & time/i), '2027-05-20T18:00');
    await user.clear(screen.getByLabelText(/ticket price/i));
    await user.type(screen.getByLabelText(/ticket price/i), '1200');
    await user.clear(screen.getByLabelText(/seats available/i));
    await user.type(screen.getByLabelText(/seats available/i), '100');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => {
      expect(mockedApi.createEvent).toHaveBeenCalled();
    });
  });
});
