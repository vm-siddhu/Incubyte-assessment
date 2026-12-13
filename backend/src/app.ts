import cors from 'cors';
import express, { Express } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { createAuthMiddleware } from './middleware/authMiddleware';
import { errorHandler } from './middleware/errorHandler';
import { BookingRepository } from './repositories/bookingRepository';
import { EventRepository } from './repositories/eventRepository';
import { UserRepository } from './repositories/userRepository';
import { createAuthRouter } from './routes/authRoutes';
import { createBookingRouter } from './routes/bookingRoutes';
import { createEventRouter } from './routes/eventRoutes';
import { AuthService } from './services/authService';
import { BookingService } from './services/bookingService';
import { EventService } from './services/eventService';

export interface AppDependencies {
  db: DatabaseSync;
  jwtSecret: string;
  corsOrigin: string;
}

/**
 * Composes and configures the Express application with injected dependencies.
 */
export function createApp({ db, jwtSecret, corsOrigin }: AppDependencies): Express {
  const app = express();

  app.use(cors({ origin: corsOrigin === '*' ? true : corsOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  const userRepository = new UserRepository(db);
  const eventRepository = new EventRepository(db);
  const bookingRepository = new BookingRepository(db);
  const authService = new AuthService(userRepository, jwtSecret);
  const eventService = new EventService(eventRepository);
  const bookingService = new BookingService(db, bookingRepository, eventRepository);
  const authenticate = createAuthMiddleware(authService);

  app.use('/api/auth', createAuthRouter(authService));
  app.use('/api/events', authenticate, createEventRouter(eventService, bookingService));
  app.use('/api/bookings', authenticate, createBookingRouter(bookingService));

  app.use(errorHandler);
  return app;
}
