import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import {
  AuditAction,
  type CreateUserInput,
  type RoleName,
  type UpdateUserInput,
  type UserSummary,
} from '@idesk/shared';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { SessionsService } from '../sessions/sessions.service';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
    private readonly sessions: SessionsService,
  ) {}

  async listUsers(roleFilter?: RoleName): Promise<UserSummary[]> {
    const users = await this.prisma.user.findMany({
      where: roleFilter ? { role: { name: roleFilter } } : undefined,
      include: { role: true },
      orderBy: { createdAt: 'desc' },
    });
    return users.map(this.toSummary);
  }

  async getUserById(id: string): Promise<UserSummary> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return this.toSummary(user);
  }

  async createUser(
    input: CreateUserInput,
    actorId: string,
  ): Promise<UserSummary> {
    const email = input.email.toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('A user with this email already exists');
    }

    const role = await this.prisma.role.findUnique({
      where: { name: input.role },
    });
    if (!role) {
      throw new BadRequestException(`Role ${input.role} does not exist`);
    }

    const saltRounds = this.config.get<number>('BCRYPT_SALT_ROUNDS', 12);
    const passwordHash = await bcrypt.hash(input.password, saltRounds);

    const created = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: input.name,
          email,
          passwordHash,
          roleId: role.id,
        },
        include: { role: true },
      });

      await this.audit.recordEvent(tx, {
        actorId,
        action: AuditAction.USER_CREATED,
        payload: {
          targetUserId: user.id,
          email: user.email,
          role: user.role.name,
        },
      });

      return user;
    });

    return this.toSummary(created);
  }

  async updateUser(
    id: string,
    input: UpdateUserInput,
    actorId: string,
  ): Promise<UserSummary> {
    const existing = await this.prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });
    if (!existing) {
      throw new NotFoundException('User not found');
    }

    let roleId = existing.roleId;
    if (input.role) {
      const role = await this.prisma.role.findUnique({
        where: { name: input.role },
      });
      if (!role) {
        throw new BadRequestException(`Role ${input.role} does not exist`);
      }
      roleId = role.id;
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
          roleId,
        },
        include: { role: true },
      });

      await this.audit.recordEvent(tx, {
        actorId,
        action: AuditAction.USER_UPDATED,
        payload: {
          targetUserId: user.id,
          changes: input,
        },
      });

      return user;
    });

    if (input.isActive === false || input.role !== undefined) {
      await this.sessions.revokeAllUserSessions(id);
    }

    return this.toSummary(updated);
  }

  private toSummary(user: {
    id: string;
    name: string;
    email: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    role: { name: string };
  }): UserSummary {
    return {
      id: user.id,
      name: user.email ? user.name : user.name,
      email: user.email,
      role: user.role.name as RoleName,
      isActive: user.isActive,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }
}
