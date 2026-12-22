import { ForbiddenException, Injectable } from '@nestjs/common';
import { RequestPriority as PrismaPriority, RequestStatus as PrismaStatus } from '@prisma/client';
import {
  type AuthUser,
  type DashboardSummary,
  type DashboardTrendPoint,
  RequestPriority,
  RequestStatus,
  RoleName,
  type ServiceRequestItem,
} from '@idesk/shared';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(actor: AuthUser): Promise<DashboardSummary> {
    if (actor.role === RoleName.EMPLOYEE) {
      throw new ForbiddenException('Dashboard is not available for employees');
    }

    const baseWhere =
      actor.role === RoleName.ADMIN
        ? {}
        : { OR: [{ assignedToId: actor.id }, { createdById: actor.id }] };

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setHours(0, 0, 0, 0);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    const [total, open, inProgress, resolved, recentRows, trendRows] =
      await Promise.all([
        this.prisma.serviceRequest.count({ where: baseWhere }),
        this.prisma.serviceRequest.count({
          where: { ...baseWhere, status: PrismaStatus.OPEN },
        }),
        this.prisma.serviceRequest.count({
          where: { ...baseWhere, status: PrismaStatus.IN_PROGRESS },
        }),
        this.prisma.serviceRequest.count({
          where: { ...baseWhere, status: PrismaStatus.RESOLVED },
        }),
        this.prisma.serviceRequest.findMany({
          where: baseWhere,
          include: {
            createdBy: { select: { id: true, name: true, email: true } },
            assignedTo: { select: { id: true, name: true, email: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: 5,
        }),
        this.prisma.serviceRequest.findMany({
          where: {
            ...baseWhere,
            OR: [
              { createdAt: { gte: sevenDaysAgo } },
              { resolvedAt: { gte: sevenDaysAgo } },
            ],
          },
          select: { createdAt: true, resolvedAt: true },
        }),
      ]);

    const trend = this.buildSevenDayTrend(sevenDaysAgo, trendRows);

    const recentRequests: ServiceRequestItem[] = recentRows.map((row) => ({
      id: row.id,
      reference: row.reference,
      title: row.title,
      description: row.description,
      priority: row.priority as RequestPriority,
      status: row.status as RequestStatus,
      createdBy: row.createdBy,
      assignedTo: row.assignedTo,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      resolvedAt: row.resolvedAt ? row.resolvedAt.toISOString() : null,
      resolutionNote: row.resolutionNote ?? null,
    }));

    if (actor.role === RoleName.SUPPORT_AGENT) {
      const [assignedToMe, unassigned] = await Promise.all([
        this.prisma.serviceRequest.count({
          where: { assignedToId: actor.id },
        }),
        this.prisma.serviceRequest.count({
          where: { assignedToId: null },
        }),
      ]);

      return {
        role: actor.role,
        counts: { total, open, inProgress, resolved, assignedToMe, unassigned },
        trend,
        recentRequests,
      };
    }

    if (actor.role === RoleName.ADMIN) {
      const [low, medium, high, critical, users] = await Promise.all([
        this.prisma.serviceRequest.count({
          where: { priority: PrismaPriority.LOW },
        }),
        this.prisma.serviceRequest.count({
          where: { priority: PrismaPriority.MEDIUM },
        }),
        this.prisma.serviceRequest.count({
          where: { priority: PrismaPriority.HIGH },
        }),
        this.prisma.serviceRequest.count({
          where: { priority: PrismaPriority.CRITICAL },
        }),
        this.prisma.user.findMany({ include: { role: true } }),
      ]);

      const usersByRole: Record<RoleName, number> = {
        EMPLOYEE: 0,
        SUPPORT_AGENT: 0,
        ADMIN: 0,
      };
      for (const u of users) {
        const roleName = u.role.name as RoleName;
        if (roleName in usersByRole) {
          usersByRole[roleName] += 1;
        }
      }

      return {
        role: actor.role,
        counts: { total, open, inProgress, resolved },
        byPriority: {
          LOW: low,
          MEDIUM: medium,
          HIGH: high,
          CRITICAL: critical,
        },
        usersByRole,
        trend,
        recentRequests,
      };
    }

    return {
      role: actor.role,
      counts: { total, open, inProgress, resolved },
      trend,
      recentRequests,
    };
  }

  private buildSevenDayTrend(
    startDate: Date,
    rows: Array<{ createdAt: Date; resolvedAt: Date | null }>,
  ): DashboardTrendPoint[] {
    const map = new Map<string, { created: number; resolved: number }>();
    const keys: string[] = [];

    for (let i = 0; i < 7; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      keys.push(key);
      map.set(key, { created: 0, resolved: 0 });
    }

    for (const row of rows) {
      const createdKey = row.createdAt.toISOString().slice(0, 10);
      const createdBucket = map.get(createdKey);
      if (createdBucket) {
        createdBucket.created += 1;
      }
      if (row.resolvedAt) {
        const resolvedKey = row.resolvedAt.toISOString().slice(0, 10);
        const resolvedBucket = map.get(resolvedKey);
        if (resolvedBucket) {
          resolvedBucket.resolved += 1;
        }
      }
    }

    return keys.map((date) => ({
      date,
      created: map.get(date)?.created ?? 0,
      resolved: map.get(date)?.resolved ?? 0,
    }));
  }
}
