import { DatabaseSync } from 'node:sqlite';
import { BookingRecord, BookingStatus, BookingWithEvent } from '../types/domain';

interface BookingRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
}

interface BookingWithEventRow extends BookingRow {
  event_code: string;
  event_name: string;
  venue: string;
  category: string;
  event_date_time: string;
  ticket_price: number;
}

function mapBooking(row: BookingRow): BookingRecord {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: Number(row.tickets),
    totalPrice: Number(row.total_price),
    bookedAt: row.booked_at,
    status: row.status,
  };
}

function mapBookingWithEvent(row: BookingWithEventRow): BookingWithEvent {
  return {
    ...mapBooking(row),
    eventCode: row.event_code,
    eventName: row.event_name,
    venue: row.venue,
    category: row.category,
    eventDateTime: row.event_date_time,
    ticketPrice: Number(row.ticket_price),
  };
}

/**
 * Handles SQLite persistence for ticket bookings and user booking history queries.
 */
export class BookingRepository {
  constructor(private readonly db: DatabaseSync) {}

  findById(id: string): BookingRecord | null {
    const row = this.db
      .prepare(
        `SELECT id, user_id, event_id, tickets, total_price, booked_at, status
         FROM bookings WHERE id = ?`,
      )
      .get(id) as unknown as BookingRow | undefined;

    return row ? mapBooking(row) : null;
  }

  findByUserWithEvents(userId: string): BookingWithEvent[] {
    const rows = this.db
      .prepare(
        `SELECT
           b.id,
           b.user_id,
           b.event_id,
           b.tickets,
           b.total_price,
           b.booked_at,
           b.status,
           e.event_code,
           e.name AS event_name,
           e.venue,
           e.category,
           e.date_time AS event_date_time,
           e.ticket_price
         FROM bookings b
         INNER JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC`,
      )
      .all(userId) as unknown as BookingWithEventRow[];

    return rows.map(mapBookingWithEvent);
  }

  create(booking: BookingRecord): BookingRecord {
    this.db
      .prepare(
        `INSERT INTO bookings (id, user_id, event_id, tickets, total_price, booked_at, status)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        booking.id,
        booking.userId,
        booking.eventId,
        booking.tickets,
        booking.totalPrice,
        booking.bookedAt,
        booking.status,
      );

    return booking;
  }

  updateStatus(id: string, status: BookingStatus): void {
    this.db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run(status, id);
  }
}
