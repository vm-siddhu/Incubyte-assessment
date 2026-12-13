import { DatabaseSync } from 'node:sqlite';
import { UserRecord, UserRole } from '../types/domain';

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

function mapRow(row: UserRow): UserRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at,
  };
}

/**
 * Handles SQLite persistence for user accounts.
 */
export class UserRepository {
  constructor(private readonly db: DatabaseSync) {}

  findByEmail(email: string): UserRecord | null {
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?')
      .get(email.trim().toLowerCase()) as UserRow | undefined;

    return row ? mapRow(row) : null;
  }

  findById(id: string): UserRecord | null {
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ?')
      .get(id) as UserRow | undefined;

    return row ? mapRow(row) : null;
  }

  create(user: UserRecord): UserRecord {
    this.db
      .prepare(
        `INSERT INTO users (id, name, email, password_hash, role, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(user.id, user.name, user.email, user.passwordHash, user.role, user.createdAt);

    return user;
  }
}
