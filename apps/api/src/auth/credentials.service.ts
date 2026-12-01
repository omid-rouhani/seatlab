import { Injectable } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { users } from '../database/auth.schema.js';
import type { AuthUser } from './auth.types.js';

@Injectable()
export class CredentialsService {
  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase,
    private readonly passwords: PasswordHasher,
  ) {}

  async verify(email: string, password: string): Promise<AuthUser | null> {
    const [row] = await this.db
      .select({
        id: users.id,
        email: users.email,
        displayName: users.displayName,
        passwordHash: users.passwordHash,
        enabled: users.enabled,
      })
      .from(users)
      .where(eq(users.email, email));

    // The native hasher also performs work when the account is unknown.
    const valid = await this.passwords.verify(password, row?.passwordHash);
    if (!valid || !row?.enabled) return null;

    return { id: row.id, email: row.email, displayName: row.displayName };
  }
}
