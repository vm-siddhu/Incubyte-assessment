import cors from 'cors';
import express, { Express } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { createAuthMiddleware } from './middleware/authMiddleware';
import { errorHandler } from './middleware/errorHandler';
import { UserRepository } from './repositories/userRepository';
import { EventRepository } from './repositories/eventRepository';
import { createAuthRouter } from './routes/authRoutes';
import { createEventRouter } from './routes/eventRoutes';
import { AuthService } from './services/authService';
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
  const authService = new AuthService(userRepository, jwtSecret);
  const eventService = new EventService(eventRepository);
  const authenticate = createAuthMiddleware(authService);

  app.use('/api/auth', createAuthRouter(authService));
  app.use('/api/events', authenticate, createEventRouter(eventService));

  app.use(errorHandler);
  return app;
}
