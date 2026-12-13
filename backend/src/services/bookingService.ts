import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { runInTransaction } from '../db/database';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../errors/AppError';
import { BookingRepository } from '../repositories/bookingRepository';
import { EventRepository } from '../repositories/eventRepository';
import { BookingRecord, BookingWithEvent, EventRecord } from '../types/domain';

export interface BookTicketsResult {
  booking: BookingRecord;
  event: EventRecord;
}

/**
 * Enforces transactional ticket booking and cancellation business rules.
 */
export class BookingService {
  constructor(
    private readonly db: DatabaseSync,
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
  ) {}

  listUserBookings(userId: string): BookingWithEvent[] {
    return this.bookings.findByUserWithEvents(userId);
  }

  bookTickets(userId: string, eventId: string, tickets: number): BookTicketsResult {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new BadRequestError(
        'Tickets must be a whole number of at least 1',
        'INVALID_TICKET_COUNT',
      );
    }

    return runInTransaction(this.db, () => {
      const event = this.events.findById(eventId);
      if (!event) {
        throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
      }

      const now = new Date();
      if (new Date(event.dateTime).getTime() <= now.getTime()) {
        throw new BadRequestError(
          'Cannot book tickets for an event that has already started or passed',
          'PAST_EVENT',
        );
      }

      if (tickets > event.seatsAvailable) {
        throw new BadRequestError(
          `Only ${event.seatsAvailable} seat(s) available for this event`,
          'INSUFFICIENT_SEATS',
        );
      }

      const nowIso = now.toISOString();
      const updatedSeats = event.seatsAvailable - tickets;
      this.events.updateSeats(event.id, updatedSeats, nowIso);

      const booking = this.bookings.create({
        id: crypto.randomUUID(),
        userId,
        eventId: event.id,
        tickets,
        totalPrice: Number((event.ticketPrice * tickets).toFixed(2)),
        bookedAt: nowIso,
        status: 'confirmed',
      });

      return {
        booking,
        event: {
          ...event,
          seatsAvailable: updatedSeats,
          updatedAt: nowIso,
        },
      };
    });
  }

  cancelBooking(userId: string, bookingId: string): BookTicketsResult {
    return runInTransaction(this.db, () => {
      const booking = this.bookings.findById(bookingId);
      if (!booking) {
        throw new NotFoundError('Booking not found', 'BOOKING_NOT_FOUND');
      }

      if (booking.userId !== userId) {
        throw new ForbiddenError(
          'You can only cancel your own bookings',
          'BOOKING_OWNER_REQUIRED',
        );
      }

      if (booking.status === 'cancelled') {
        throw new ConflictError('Booking has already been cancelled', 'ALREADY_CANCELLED');
      }

      const event = this.events.findById(booking.eventId);
      if (!event) {
        throw new NotFoundError('Associated event not found', 'EVENT_NOT_FOUND');
      }

      const now = new Date();
      if (new Date(event.dateTime).getTime() <= now.getTime()) {
        throw new BadRequestError(
          'Cannot cancel a booking after the event has started or passed',
          'EVENT_ALREADY_STARTED',
        );
      }

      const nowIso = now.toISOString();
      const restoredSeats = event.seatsAvailable + booking.tickets;
      this.bookings.updateStatus(booking.id, 'cancelled');
      this.events.updateSeats(event.id, restoredSeats, nowIso);

      return {
        booking: {
          ...booking,
          status: 'cancelled',
        },
        event: {
          ...event,
          seatsAvailable: restoredSeats,
          updatedAt: nowIso,
        },
      };
    });
  }
}
