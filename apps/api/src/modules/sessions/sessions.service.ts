import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'node:crypto';
import type { AuthUser, Permission, RoleName } from '@idesk/shared';
import { PrismaService } from '../../database/prisma.service';
import {
  CRYPTO_PROVIDER,
  type CryptoProvider,
} from '../cryptography/interfaces/crypto-provider.interface';

export interface CreatedSession {
  rawToken: string;
  csrfToken: string;
  expiresAt: Date;
}

@Injectable()
export class SessionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    @Inject(CRYPTO_PROVIDER) private readonly crypto: CryptoProvider,
  ) {}

  async createSession(userId: string): Promise<CreatedSession> {
    const rawToken = randomBytes(32).toString('base64url');
    const csrfToken = randomBytes(32).toString('base64url');
    const tokenDigest = this.crypto.sha384(rawToken);

    const ttlHours = this.config.get<number>('SESSION_TTL_HOURS', 24);
    const expiresAt = new Date(Date.now() + ttlHours * 3600 * 1000);

    await this.prisma.userSession.create({
      data: {
        userId,
        tokenDigest,
        csrfToken,
        expiresAt,
      },
    });

    return { rawToken, csrfToken, expiresAt };
  }

  async validateSession(rawToken: string): Promise<AuthUser | null> {
    if (!rawToken) {
      return null;
    }
    const tokenDigest = this.crypto.sha384(rawToken);
    const session = await this.prisma.userSession.findUnique({
      where: { tokenDigest },
      include: {
        user: {
          include: {
            role: true,
          },
        },
      },
    });

    if (!session) {
      return null;
    }
    if (session.revokedAt !== null) {
      return null;
    }
    if (session.expiresAt.getTime() <= Date.now()) {
      return null;
    }
    if (!session.user.isActive) {
      return null;
    }

    return {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      role: session.user.role.name as RoleName,
      permissions: session.user.role.permissions as Permission[],
      isActive: session.user.isActive,
      csrfToken: session.csrfToken,
    };
  }

  async revokeSession(rawToken: string): Promise<void> {
    if (!rawToken) return;
    const tokenDigest = this.crypto.sha384(rawToken);
    await this.prisma.userSession.updateMany({
      where: { tokenDigest, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllUserSessions(userId: string): Promise<void> {
    await this.prisma.userSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
