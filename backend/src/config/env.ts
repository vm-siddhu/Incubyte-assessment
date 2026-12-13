import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

export const env = {
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? 'dev-secret-change-in-production',
  databasePath: process.env.DATABASE_PATH ?? path.resolve(__dirname, '../../data/events.sqlite'),
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
};
