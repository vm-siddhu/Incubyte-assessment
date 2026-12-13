import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { DatabaseSync } from 'node:sqlite';
import { env } from '../config/env';
import { createDatabase } from './database';

function futureDaysIso(days: number, hour = 19): string {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setUTCHours(hour, 0, 0, 0);
  return date.toISOString();
}

/**
 * Populates an empty database with demo Admin/User accounts and curated upcoming events.
 */
export function seedDatabase(db: DatabaseSync): void {
  const nowIso = new Date().toISOString();

  const existingAdmin = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get('admin@stagepass.dev');

  if (!existingAdmin) {
    db.prepare(
      `INSERT INTO users (id, name, email, password_hash, role, created_at)
       VALUES (?, ?, ?, ?, 'ADMIN', ?)`,
    ).run(
      crypto.randomUUID(),
      'StagePass Admin',
      'admin@stagepass.dev',
      bcrypt.hashSync('Admin@123', 10),
      nowIso,
    );
  }

  const existingUser = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get('user@stagepass.dev');

  if (!existingUser) {
    db.prepare(
      `INSERT INTO users (id, name, email, password_hash, role, created_at)
       VALUES (?, ?, ?, ?, 'USER', ?)`,
    ).run(
      crypto.randomUUID(),
      'Aarav Mehta',
      'user@stagepass.dev',
      bcrypt.hashSync('User@123', 10),
      nowIso,
    );
  }

  const sampleEvents = [
    {
      eventCode: 'CONF-2027-TDD',
      name: 'Software Craftsmanship & TDD Summit',
      venue: 'JW Marriott Convention Hall, Pune',
      category: 'conference',
      dateTime: futureDaysIso(5, 9),
      ticketPrice: 1999,
      seatsAvailable: 140,
    },
    {
      eventCode: 'CONC-2027-SYN',
      name: 'Midnight Synthwave Symphony Live',
      venue: 'NSCI Dome, Mumbai',
      category: 'concert',
      dateTime: futureDaysIso(9, 19),
      ticketPrice: 1499,
      seatsAvailable: 85,
    },
    {
      eventCode: 'SPRT-2027-DER',
      name: 'Champions T20 Night Clash',
      venue: 'Narendra Modi Stadium, Ahmedabad',
      category: 'sports',
      dateTime: futureDaysIso(14, 18),
      ticketPrice: 2499,
      seatsAvailable: 320,
    },
    {
      eventCode: 'THTR-2027-HAM',
      name: 'Modern Theatre: Glass Horizons',
      venue: 'Prithvi Cultural Stage, Bengaluru',
      category: 'theatre',
      dateTime: futureDaysIso(19, 19),
      ticketPrice: 899,
      seatsAvailable: 45,
    },
    {
      eventCode: 'CONF-2027-AIX',
      name: 'AI-Augmented Engineering Workshop',
      venue: 'Hyderabad HITEX Arena',
      category: 'conference',
      dateTime: futureDaysIso(24, 10),
      ticketPrice: 1299,
      seatsAvailable: 60,
    },
    {
      eventCode: 'CONC-2027-IND',
      name: 'Unplugged Indie Sessions (Final Seats)',
      venue: 'Blue Frog Courtyard, Pune',
      category: 'concert',
      dateTime: futureDaysIso(3, 20),
      ticketPrice: 750,
      seatsAvailable: 6,
    },
  ];

  for (const evt of sampleEvents) {
    const exists = db
      .prepare('SELECT id FROM events WHERE LOWER(event_code) = LOWER(?)')
      .get(evt.eventCode);

    if (!exists) {
      db.prepare(
        `INSERT INTO events (id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        crypto.randomUUID(),
        evt.eventCode,
        evt.name,
        evt.venue,
        evt.category,
        evt.dateTime,
        evt.ticketPrice,
        evt.seatsAvailable,
        nowIso,
        nowIso,
      );
    }
  }
}

if (require.main === module) {
  const db = createDatabase(env.databasePath);
  seedDatabase(db);
  db.close();
  console.log(`Seeded database at ${env.databasePath}`);
}
