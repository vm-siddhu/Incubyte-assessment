import crypto from 'node:crypto';
import { BadRequestError, ConflictError, NotFoundError } from '../errors/AppError';
import { EventRepository, EventSearchFilters } from '../repositories/eventRepository';
import { EventRecord } from '../types/domain';

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export type UpdateEventInput = Partial<CreateEventInput>;

function parseCanonicalIso(value: string, fieldName = 'dateTime'): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestError(`Invalid ${fieldName} timestamp`, 'INVALID_DATE');
  }
  return parsed.toISOString();
}

/**
 * Encapsulates event catalog business rules, uniqueness checks, and search orchestration.
 */
export class EventService {
  constructor(private readonly events: EventRepository) {}

  listUpcoming(includePast = false): EventRecord[] {
    return this.events.findAllUpcoming(new Date().toISOString(), includePast);
  }

  getById(id: string): EventRecord {
    const event = this.events.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }
    return event;
  }

  search(filters: Omit<EventSearchFilters, 'nowIso'>): EventRecord[] {
    return this.events.search({
      ...filters,
      startDate: filters.startDate ? parseCanonicalIso(filters.startDate, 'startDate') : undefined,
      endDate: filters.endDate ? parseCanonicalIso(filters.endDate, 'endDate') : undefined,
      nowIso: new Date().toISOString(),
    });
  }

  create(input: CreateEventInput): EventRecord {
    const normalizedCode = input.eventCode.trim();
    const existingWithCode = this.events.findByCodeIgnoreCase(normalizedCode);
    if (existingWithCode) {
      throw new ConflictError(
        `Event code "${normalizedCode}" is already in use`,
        'DUPLICATE_EVENT_CODE',
      );
    }

    const nowIso = new Date().toISOString();
    return this.events.create({
      id: crypto.randomUUID(),
      eventCode: normalizedCode,
      name: input.name.trim(),
      venue: input.venue.trim(),
      category: input.category.trim().toLowerCase(),
      dateTime: parseCanonicalIso(input.dateTime),
      ticketPrice: input.ticketPrice,
      seatsAvailable: input.seatsAvailable,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  update(id: string, input: UpdateEventInput): EventRecord {
    const existing = this.getById(id);

    const nextCode = input.eventCode !== undefined ? input.eventCode.trim() : existing.eventCode;
    if (nextCode.toLowerCase() !== existing.eventCode.toLowerCase()) {
      const codeOwner = this.events.findByCodeIgnoreCase(nextCode);
      if (codeOwner && codeOwner.id !== id) {
        throw new ConflictError(
          `Event code "${nextCode}" is already in use`,
          'DUPLICATE_EVENT_CODE',
        );
      }
    }

    const updated: EventRecord = {
      ...existing,
      eventCode: nextCode,
      name: input.name !== undefined ? input.name.trim() : existing.name,
      venue: input.venue !== undefined ? input.venue.trim() : existing.venue,
      category: input.category !== undefined ? input.category.trim().toLowerCase() : existing.category,
      dateTime: input.dateTime !== undefined ? parseCanonicalIso(input.dateTime) : existing.dateTime,
      ticketPrice: input.ticketPrice !== undefined ? input.ticketPrice : existing.ticketPrice,
      seatsAvailable: input.seatsAvailable !== undefined ? input.seatsAvailable : existing.seatsAvailable,
      updatedAt: new Date().toISOString(),
    };

    return this.events.update(updated);
  }

  addSeats(id: string, seatsToAdd: number): EventRecord {
    if (!Number.isInteger(seatsToAdd) || seatsToAdd < 1) {
      throw new BadRequestError('Seats to add must be a whole number of at least 1', 'INVALID_SEATS');
    }

    const existing = this.getById(id);
    const updatedAt = new Date().toISOString();
    const newTotal = existing.seatsAvailable + seatsToAdd;
    this.events.updateSeats(id, newTotal, updatedAt);

    return {
      ...existing,
      seatsAvailable: newTotal,
      updatedAt,
    };
  }

  delete(id: string): void {
    const deleted = this.events.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }
  }
}
