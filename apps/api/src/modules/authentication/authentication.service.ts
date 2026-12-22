import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import {
  AuditAction,
  type AuthUser,
  type LoginInput,
  type Permission,
  type RoleName,
} from '@idesk/shared';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { SessionsService, type CreatedSession } from '../sessions/sessions.service';

@Injectable()
export class AuthenticationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionsService,
    private readonly audit: AuditService,
    private readonly config: ConfigService,
  ) {}

  async login(
    input: LoginInput,
  ): Promise<{ user: AuthUser; session: CreatedSession }> {
    const email = input.email.toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { role: true },
    });

    if (!user || !user.isActive) {
      await this.prisma.$transaction(async (tx) => {
        await this.audit.recordEvent(tx, {
          actorId: user?.id ?? null,
          action: AuditAction.AUTH_LOGIN_FAILED,
          payload: { email, reason: 'invalid_credentials_or_inactive' },
        });
      });
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await bcrypt.compare(input.password, user.passwordHash);
    if (!valid) {
      await this.prisma.$transaction(async (tx) => {
        await this.audit.recordEvent(tx, {
          actorId: user.id,
          action: AuditAction.AUTH_LOGIN_FAILED,
          payload: { email, reason: 'invalid_password' },
        });
      });
      throw new UnauthorizedException('Invalid email or password');
    }

    const configuredRounds = this.config.get<number>('BCRYPT_SALT_ROUNDS', 12);
    if (bcrypt.getRounds(user.passwordHash) !== configuredRounds) {
      const upgradedHash = await bcrypt.hash(input.password, configuredRounds);
      await this.prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: upgradedHash },
      });
    }

    const session = await this.sessions.createSession(user.id);

    await this.prisma.$transaction(async (tx) => {
      await this.audit.recordEvent(tx, {
        actorId: user.id,
        action: AuditAction.AUTH_LOGIN_SUCCESS,
        payload: { email: user.email, role: user.role.name },
      });
    });

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role.name as RoleName,
        permissions: user.role.permissions as Permission[],
        isActive: user.isActive,
        csrfToken: session.csrfToken,
      },
      session,
    };
  }

  async logout(rawToken: string, actorId: string): Promise<void> {
    await this.sessions.revokeSession(rawToken);
    await this.prisma.$transaction(async (tx) => {
      await this.audit.recordEvent(tx, {
        actorId,
        action: AuditAction.AUTH_LOGOUT,
        payload: {},
      });
    });
  }
}
