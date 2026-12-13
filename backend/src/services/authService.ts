import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ConflictError, UnauthorizedError } from '../errors/AppError';
import { UserRepository } from '../repositories/userRepository';
import { PublicUser, UserRecord, UserRole } from '../types/domain';

export interface AuthPayload {
  sub: string;
  email: string;
  role: UserRole;
  name: string;
}

export interface AuthResult {
  token: string;
  user: PublicUser;
}

function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

/**
 * Coordinates user registration, credential verification, and JWT issuance.
 */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly jwtSecret: string,
  ) {}

  async register(input: { name: string; email: string; password: string }): Promise<AuthResult> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = this.users.findByEmail(normalizedEmail);
    if (existing) {
      throw new ConflictError('An account with this email already exists', 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const created = this.users.create({
      id: crypto.randomUUID(),
      name: input.name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'USER',
      createdAt: new Date().toISOString(),
    });

    return {
      token: this.signToken(created),
      user: toPublicUser(created),
    };
  }

  async login(input: { email: string; password: string }): Promise<AuthResult> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const user = this.users.findByEmail(normalizedEmail);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const isMatch = await bcrypt.compare(input.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    return {
      token: this.signToken(user),
      user: toPublicUser(user),
    };
  }

  verifyToken(token: string): AuthPayload {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as AuthPayload;
      if (!decoded?.sub || !decoded?.role) {
        throw new UnauthorizedError('Invalid authentication token', 'INVALID_TOKEN');
      }
      return decoded;
    } catch {
      throw new UnauthorizedError('Invalid or expired authentication token', 'INVALID_TOKEN');
    }
  }

  private signToken(user: UserRecord): string {
    const payload: AuthPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    };

    return jwt.sign(payload, this.jwtSecret, { expiresIn: '24h' });
  }
}
