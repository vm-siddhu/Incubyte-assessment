import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Express } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { createDatabase } from '../../src/db/database';
import { createApp } from '../../src/app';

export interface TestContext {
  app: Express;
  db: DatabaseSync;
  dbPath: string;
  jwtSecret: string;
  cleanup: () => void;
}

export function createTestContext(): TestContext {
  const dbPath = path.join(os.tmpdir(), `stagepass-test-${crypto.randomUUID()}.sqlite`);
  const db = createDatabase(dbPath);
  const jwtSecret = 'test-jwt-secret-key';
  const app = createApp({ db, jwtSecret, corsOrigin: '*' });

  const cleanup = () => {
    db.close();
    for (const suffix of ['', '-wal', '-shm', '-journal']) {
      const target = `${dbPath}${suffix}`;
      if (fs.existsSync(target)) {
        fs.rmSync(target, { force: true });
      }
    }
  };

  return { app, db, dbPath, jwtSecret, cleanup };
}

export function seedAdminUser(
  db: DatabaseSync,
  overrides: Partial<{ id: string; name: string; email: string; password: string }> = {},
) {
  const id = overrides.id ?? crypto.randomUUID();
  const name = overrides.name ?? 'Admin User';
  const email = (overrides.email ?? 'admin@stagepass.dev').toLowerCase();
  const password = overrides.password ?? 'AdminPass123!';
  const passwordHash = bcrypt.hashSync(password, 8);
  const createdAt = new Date().toISOString();

  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, 'ADMIN', ?)`,
  ).run(id, name, email, passwordHash, createdAt);

  return { id, name, email, password, role: 'ADMIN' as const };
}
