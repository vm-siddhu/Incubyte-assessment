import { NextFunction, Request, Response, Router } from 'express';
import { z } from 'zod';
import { requireAdmin } from '../middleware/authMiddleware';
import { BookingService } from '../services/bookingService';
import { EventService } from '../services/eventService';

const createEventSchema = z.object({
  eventCode: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(160),
  venue: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(60),
  dateTime: z.string().min(1),
  ticketPrice: z.number().finite().min(0),
  seatsAvailable: z.number().int().min(0),
});

const updateEventSchema = createEventSchema.partial();

const addSeatsSchema = z.object({
  seats: z.number().int().min(1),
});

const bookTicketsSchema = z.object({
  tickets: z.number().int().min(1),
});

function parseOptionalNumber(val: unknown): number | undefined {
  if (val === undefined || val === null || val === '') return undefined;
  const num = Number(val);
  return Number.isFinite(num) ? num : undefined;
}

function getParam(value: string | string[]): string {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Creates protected Express router for event browsing, search, and admin management.
 */
export function createEventRouter(
  eventService: EventService,
  bookingService: BookingService,
): Router {
  const router = Router();

  router.get('/', (req: Request, res: Response, next: NextFunction) => {
    try {
      const includePast = req.query.includePast === 'true' && req.user?.role === 'ADMIN';
      const events = eventService.listUpcoming(includePast);
      res.json({ events });
    } catch (error) {
      next(error);
    }
  });

  // Must be registered before /:id so "search" is not treated as an event ID
  router.get('/search', (req: Request, res: Response, next: NextFunction) => {
    try {
      const includePast = req.query.includePast === 'true' && req.user?.role === 'ADMIN';
      const events = eventService.search({
        q: typeof req.query.q === 'string' ? req.query.q : undefined,
        name: typeof req.query.name === 'string' ? req.query.name : undefined,
        venue: typeof req.query.venue === 'string' ? req.query.venue : undefined,
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        startDate:
          typeof req.query.startDate === 'string'
            ? req.query.startDate
            : typeof req.query.from === 'string'
              ? req.query.from
              : undefined,
        endDate:
          typeof req.query.endDate === 'string'
            ? req.query.endDate
            : typeof req.query.to === 'string'
              ? req.query.to
              : undefined,
        minPrice: parseOptionalNumber(req.query.minPrice),
        maxPrice: parseOptionalNumber(req.query.maxPrice),
        includePast,
      });
      res.json({ events });
    } catch (error) {
      next(error);
    }
  });

  router.get('/:id', (req: Request, res: Response, next: NextFunction) => {
    try {
      const event = eventService.getById(getParam(req.params.id));
      res.json({ event });
    } catch (error) {
      next(error);
    }
  });

  router.post('/', requireAdmin, (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = createEventSchema.parse(req.body);
      const event = eventService.create(payload);
      res.status(201).json({ event });
    } catch (error) {
      next(error);
    }
  });

  router.put('/:id', requireAdmin, (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = updateEventSchema.parse(req.body);
      const event = eventService.update(getParam(req.params.id), payload);
      res.json({ event });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/:id', requireAdmin, (req: Request, res: Response, next: NextFunction) => {
    try {
      eventService.delete(getParam(req.params.id));
      res.json({ message: 'Event deleted successfully' });
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/add-seats', requireAdmin, (req: Request, res: Response, next: NextFunction) => {
    try {
      const { seats } = addSeatsSchema.parse(req.body);
      const event = eventService.addSeats(getParam(req.params.id), seats);
      res.json({ event });
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/book', (req: Request, res: Response, next: NextFunction) => {
    try {
      const { tickets } = bookTicketsSchema.parse(req.body);
      const result = bookingService.bookTickets(req.user!.sub, getParam(req.params.id), tickets);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
