import cors from 'cors';
import express, { Express } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { createAuthMiddleware } from './middleware/authMiddleware';
import { errorHandler } from './middleware/errorHandler';
import { UserRepository } from './repositories/userRepository';
import { createAuthRouter } from './routes/authRoutes';
import { AuthService } from './services/authService';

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
  const authService = new AuthService(userRepository, jwtSecret);
  const authenticate = createAuthMiddleware(authService);

  app.use('/api/auth', createAuthRouter(authService));

  // Protected route placeholder for Phase 2 JWT middleware verification; replaced by eventsRouter in Phase 3
  app.get('/api/events', authenticate, (_req, res) => {
    res.json({ events: [] });
  });

  app.use(errorHandler);
  return app;
}
