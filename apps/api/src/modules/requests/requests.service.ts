import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Prisma,
  RequestPriority as PrismaPriority,
  RequestStatus as PrismaStatus,
} from '@prisma/client';
import { randomInt } from 'node:crypto';
import {
  AuditAction,
  type AuditLogItem,
  type AssignRequestInput,
  type AuthUser,
  canTransitionStatus,
  type CreateRequestInput,
  type PaginatedResponse,
  Permission,
  RequestPriority,
  RequestStatus,
  RoleName,
  type ServiceRequestItem,
  type UpdateRequestStatusInput,
} from '@idesk/shared';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';

export interface ListRequestsQuery {
  search?: string;
  status?: RequestStatus;
  priority?: RequestPriority;
  sortOrder?: 'asc' | 'desc';
  assignedToMe?: boolean;
  unassignedOnly?: boolean;
  page?: number;
  pageSize?: number;
}

@Injectable()
export class RequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async createRequest(
    input: CreateRequestInput,
    actor: AuthUser,
  ): Promise<ServiceRequestItem> {
    let targetCreatedById = actor.id;
    if (input.createdById && input.createdById !== actor.id) {
      if (
        actor.role !== RoleName.ADMIN &&
        actor.role !== RoleName.SUPPORT_AGENT
      ) {
        throw new ForbiddenException(
          'Only support agents and administrators can create requests for other users',
        );
      }
      const targetUser = await this.prisma.user.findUnique({
        where: { id: input.createdById },
        select: { id: true, isActive: true },
      });
      if (!targetUser || !targetUser.isActive) {
        throw new BadRequestException(
          'Selected requester does not exist or is inactive',
        );
      }
      targetCreatedById = targetUser.id;
    }

    const year = new Date().getFullYear();
    const suffix = String(randomInt(1000, 9999));
    const count = await this.prisma.serviceRequest.count();
    const reference = `SR-${year}-${String(count + 1).padStart(4, '0')}-${suffix.slice(0, 2)}`;

    const created = await this.prisma.$transaction(async (tx) => {
      const req = await tx.serviceRequest.create({
        data: {
          reference,
          title: input.title,
          description: input.description,
          priority: input.priority as PrismaPriority,
          status: PrismaStatus.OPEN,
          createdById: targetCreatedById,
        },
        include: {
          createdBy: { select: { id: true, name: true, email: true } },
          assignedTo: { select: { id: true, name: true, email: true } },
        },
      });

      await this.audit.recordEvent(tx, {
        actorId: actor.id,
        requestId: req.id,
        action: AuditAction.REQUEST_CREATED,
        payload: {
          reference: req.reference,
          title: req.title,
          priority: req.priority,
          status: req.status,
          ...(targetCreatedById !== actor.id
            ? { onBehalfOfUserId: targetCreatedById }
            : {}),
        },
      });

      return req;
    });

    return this.toItem(created);
  }

  async listRequests(
    query: ListRequestsQuery,
    actor: AuthUser,
  ): Promise<PaginatedResponse<ServiceRequestItem>> {
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 10));
    const where: Prisma.ServiceRequestWhereInput = {};
    const andConditions: Prisma.ServiceRequestWhereInput[] = [];

    if (actor.role === RoleName.ADMIN) {
      if (query.assignedToMe) {
        where.assignedToId = actor.id;
      } else if (query.unassignedOnly) {
        where.assignedToId = null;
      }
    } else if (actor.role === RoleName.SUPPORT_AGENT) {
      andConditions.push({
        OR: [{ assignedToId: actor.id }, { createdById: actor.id }],
      });
    } else {
      where.createdById = actor.id;
    }

    if (query.status) {
      where.status = query.status as PrismaStatus;
    }

    if (query.priority) {
      where.priority = query.priority as PrismaPriority;
    }

    if (query.search && query.search.trim().length > 0) {
      const term = query.search.trim();
      andConditions.push({
        OR: [
          { title: { contains: term } },
          { reference: { contains: term } },
        ],
      });
    }

    if (andConditions.length > 0) {
      where.AND = andConditions;
    }

    const orderDir: Prisma.SortOrder =
      query.sortOrder === 'asc' ? 'asc' : 'desc';

    const [total, rows] = await Promise.all([
      this.prisma.serviceRequest.count({ where }),
      this.prisma.serviceRequest.findMany({
        where,
        include: {
          createdBy: { select: { id: true, name: true, email: true } },
          assignedTo: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: orderDir },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      items: rows.map(this.toItem),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  async getRequestById(
    id: string,
    actor: AuthUser,
  ): Promise<ServiceRequestItem> {
    const req = await this.prisma.serviceRequest.findUnique({
      where: { id },
      include: {
        createdBy: { select: { id: true, name: true, email: true } },
        assignedTo: { select: { id: true, name: true, email: true } },
      },
    });

    if (!req) {
      throw new NotFoundException('Service request not found');
    }

    this.assertCanRead(req.createdById, actor, req.assignedToId);
    return this.toItem(req);
  }

  async getRequestAuditLogs(
    id: string,
    actor: AuthUser,
  ): Promise<PaginatedResponse<AuditLogItem>> {
    const req = await this.prisma.serviceRequest.findUnique({
      where: { id },
      select: { id: true, createdById: true, assignedToId: true },
    });

    if (!req) {
      throw new NotFoundException('Service request not found');
    }

    this.assertCanRead(req.createdById, actor, req.assignedToId);
    return this.audit.listAuditLogs({ requestId: id, page: 1, pageSize: 50 });
  }

  async updateStatus(
    id: string,
    input: UpdateRequestStatusInput,
    actor: AuthUser,
  ): Promise<ServiceRequestItem> {
    const existing = await this.prisma.serviceRequest.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Service request not found');
    }

    if (
      actor.role === RoleName.SUPPORT_AGENT &&
      existing.assignedToId !== actor.id
    ) {
      throw new ForbiddenException(
        'You can only update status for requests assigned to you',
      );
    }

    const currentStatus = existing.status as RequestStatus;
    const nextStatus = input.status;

    if (!canTransitionStatus(currentStatus, nextStatus)) {
      throw new BadRequestException({
        error: 'INVALID_STATUS_TRANSITION',
        message: `Cannot transition request from ${currentStatus} to ${nextStatus}`,
      });
    }

    const trimmedResolution = input.resolutionNote?.trim();
    if (
      nextStatus === RequestStatus.RESOLVED &&
      (!trimmedResolution || trimmedResolution.length < 5)
    ) {
      throw new BadRequestException({
        error: 'VALIDATION_ERROR',
        message:
          'Resolution note (at least 5 characters) is required when resolving a request',
      });
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const req = await tx.serviceRequest.update({
        where: { id },
        data: {
          status: nextStatus as PrismaStatus,
          resolvedAt:
            nextStatus === RequestStatus.RESOLVED ? new Date() : existing.resolvedAt,
          ...(nextStatus === RequestStatus.RESOLVED
            ? { resolutionNote: trimmedResolution }
            : {}),
        },
        include: {
          createdBy: { select: { id: true, name: true, email: true } },
          assignedTo: { select: { id: true, name: true, email: true } },
        },
      });

      await this.audit.recordEvent(tx, {
        actorId: actor.id,
        requestId: req.id,
        action: AuditAction.REQUEST_STATUS_UPDATED,
        payload: {
          reference: req.reference,
          fromStatus: currentStatus,
          toStatus: nextStatus,
          ...(trimmedResolution ? { resolutionNote: trimmedResolution } : {}),
        },
      });

      return req;
    });

    return this.toItem(updated);
  }

  async assignRequest(
    id: string,
    input: AssignRequestInput,
    actor: AuthUser,
  ): Promise<ServiceRequestItem> {
    const existing = await this.prisma.serviceRequest.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Service request not found');
    }

    if (
      actor.role === RoleName.SUPPORT_AGENT &&
      existing.assignedToId !== actor.id
    ) {
      throw new ForbiddenException(
        'You can only update status for requests assigned to you',
      );
    }

    if (input.assignedToId !== null) {
      const assignee = await this.prisma.user.findUnique({
        where: { id: input.assignedToId },
        include: { role: true },
      });
      if (!assignee || !assignee.isActive) {
        throw new BadRequestException('Selected assignee does not exist or is inactive');
      }
      if (assignee.role.name !== RoleName.SUPPORT_AGENT) {
        throw new BadRequestException(
          'Requests can only be assigned to an active SUPPORT_AGENT',
        );
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const req = await tx.serviceRequest.update({
        where: { id },
        data: { assignedToId: input.assignedToId },
        include: {
          createdBy: { select: { id: true, name: true, email: true } },
          assignedTo: { select: { id: true, name: true, email: true } },
        },
      });

      await this.audit.recordEvent(tx, {
        actorId: actor.id,
        requestId: req.id,
        action: AuditAction.REQUEST_ASSIGNED,
        payload: {
          reference: req.reference,
          previousAssignedToId: existing.assignedToId,
          assignedToId: input.assignedToId,
        },
      });

      return req;
    });

    return this.toItem(updated);
  }

  assertCanRead(
    createdById: string,
    actor: AuthUser,
    assignedToId?: string | null,
  ): void {
    if (actor.role === RoleName.ADMIN) {
      return;
    }
    if (actor.role === RoleName.SUPPORT_AGENT) {
      if (assignedToId === actor.id || createdById === actor.id) {
        return;
      }
      throw new ForbiddenException(
        'This request is not assigned to you',
      );
    }
    if (createdById !== actor.id) {
      throw new ForbiddenException(
        'You do not have permission to access this service request',
      );
    }
  }

  private toItem(row: {
    id: string;
    reference: string;
    title: string;
    description: string;
    priority: string;
    status: string;
    createdBy: { id: string; name: string; email: string };
    assignedTo: { id: string; name: string; email: string } | null;
    createdAt: Date;
    updatedAt: Date;
    resolvedAt: Date | null;
    resolutionNote: string | null;
  }): ServiceRequestItem {
    return {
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
    };
  }
}
