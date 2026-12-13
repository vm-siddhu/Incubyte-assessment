import { createApp } from './app';
import { env } from './config/env';
import { createDatabase } from './db/database';

const db = createDatabase(env.databasePath);
const app = createApp({
  db,
  jwtSecret: env.jwtSecret,
  corsOrigin: env.corsOrigin,
});

app.listen(env.port, () => {
  console.log(`StagePass API listening on http://localhost:${env.port}`);
});
