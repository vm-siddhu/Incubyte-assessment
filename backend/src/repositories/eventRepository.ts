import { DatabaseSync } from 'node:sqlite';
import { EventRecord } from '../types/domain';

interface EventRow {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

export interface EventSearchFilters {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
  nowIso: string;
}

function mapRow(row: EventRow): EventRecord {
  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    ticketPrice: Number(row.ticket_price),
    seatsAvailable: Number(row.seats_available),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Handles SQLite persistence and search queries for events.
 */
export class EventRepository {
  constructor(private readonly db: DatabaseSync) {}

  findById(id: string): EventRecord | null {
    const row = this.db
      .prepare(
        `SELECT id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
         FROM events WHERE id = ?`,
      )
      .get(id) as EventRow | undefined;

    return row ? mapRow(row) : null;
  }

  findByCodeIgnoreCase(eventCode: string): EventRecord | null {
    const row = this.db
      .prepare(
        `SELECT id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
         FROM events WHERE LOWER(event_code) = LOWER(?)`,
      )
      .get(eventCode.trim()) as EventRow | undefined;

    return row ? mapRow(row) : null;
  }

  findAllUpcoming(nowIso: string, includePast = false): EventRecord[] {
    const sql = includePast
      ? `SELECT id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
         FROM events ORDER BY date_time ASC`
      : `SELECT id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
         FROM events WHERE date_time > ? ORDER BY date_time ASC`;

    const rows = (includePast
      ? this.db.prepare(sql).all()
      : this.db.prepare(sql).all(nowIso)) as unknown as EventRow[];

    return rows.map(mapRow);
  }

  search(filters: EventSearchFilters): EventRecord[] {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (!filters.includePast) {
      conditions.push('date_time > ?');
      params.push(filters.nowIso);
    }

    if (filters.q) {
      const pattern = `%${filters.q.trim()}%`;
      conditions.push('(name LIKE ? OR venue LIKE ? OR category LIKE ? OR event_code LIKE ?)');
      params.push(pattern, pattern, pattern, pattern);
    }

    if (filters.name) {
      conditions.push('name LIKE ?');
      params.push(`%${filters.name.trim()}%`);
    }

    if (filters.venue) {
      conditions.push('venue LIKE ?');
      params.push(`%${filters.venue.trim()}%`);
    }

    if (filters.category) {
      conditions.push('LOWER(category) = LOWER(?)');
      params.push(filters.category.trim());
    }

    if (filters.startDate) {
      conditions.push('date_time >= ?');
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      conditions.push('date_time <= ?');
      params.push(filters.endDate);
    }

    if (filters.minPrice !== undefined) {
      conditions.push('ticket_price >= ?');
      params.push(filters.minPrice);
    }

    if (filters.maxPrice !== undefined) {
      conditions.push('ticket_price <= ?');
      params.push(filters.maxPrice);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
      FROM events
      ${whereClause}
      ORDER BY date_time ASC
    `;

    const rows = this.db.prepare(sql).all(...params) as unknown as EventRow[];
    return rows.map(mapRow);
  }

  create(event: EventRecord): EventRecord {
    this.db
      .prepare(
        `INSERT INTO events (id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        event.id,
        event.eventCode,
        event.name,
        event.venue,
        event.category,
        event.dateTime,
        event.ticketPrice,
        event.seatsAvailable,
        event.createdAt,
        event.updatedAt,
      );

    return event;
  }

  update(event: EventRecord): EventRecord {
    this.db
      .prepare(
        `UPDATE events
         SET event_code = ?, name = ?, venue = ?, category = ?, date_time = ?, ticket_price = ?, seats_available = ?, updated_at = ?
         WHERE id = ?`,
      )
      .run(
        event.eventCode,
        event.name,
        event.venue,
        event.category,
        event.dateTime,
        event.ticketPrice,
        event.seatsAvailable,
        event.updatedAt,
        event.id,
      );

    return event;
  }

  updateSeats(id: string, newSeatsAvailable: number, updatedAt: string): void {
    this.db
      .prepare('UPDATE events SET seats_available = ?, updated_at = ? WHERE id = ?')
      .run(newSeatsAvailable, updatedAt, id);
  }

  delete(id: string): boolean {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return Number(result.changes) > 0;
  }
}
