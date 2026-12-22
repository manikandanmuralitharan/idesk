import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Prisma } from '@prisma/client';
import type { AuditAction, AuditLogItem, PaginatedResponse } from '@idesk/shared';
import { PrismaService } from '../../database/prisma.service';
import { CryptographyService } from '../cryptography/cryptography.service';

export interface RecordAuditParams {
  actorId: string | null;
  requestId?: string | null;
  action: AuditAction;
  payload: Record<string, unknown>;
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (value !== null && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(obj).sort()) {
      sorted[key] = canonicalize(obj[key]);
    }
    return sorted;
  }
  return value;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptographyService,
    private readonly config: ConfigService,
  ) {}

  async recordEvent(
    tx: Prisma.TransactionClient,
    params: RecordAuditParams,
  ): Promise<void> {
    const timestamp = new Date().toISOString();
    const fullPayload: Record<string, unknown> = {
      actorId: params.actorId,
      requestId: params.requestId ?? null,
      action: params.action,
      timestamp,
      data: params.payload,
    };

    const canonicalJson = JSON.stringify(canonicalize(fullPayload));
    const payloadHash = this.crypto.hashPayload(canonicalJson);

    const latest = await tx.auditLog.findFirst({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: { payloadHash: true },
    });

    const failClosed = this.config.get<boolean>('AUDIT_FAIL_CLOSED', true);

    let signature = 'DEGRADED_UNSIGNED';
    let signatureKeyId = 'UNAVAILABLE';
    let signatureAlgorithm = 'NONE';

    try {
      const signed = await this.crypto.signAuditHash(payloadHash);
      signature = signed.signature;
      signatureKeyId = signed.keyId;
      signatureAlgorithm = signed.algorithm;
    } catch (err) {
      this.logger.error(
        `Audit signing failed for action=${params.action}: ${(err as Error).message}`,
      );
      if (failClosed) {
        throw new ServiceUnavailableException(
          'Audit signing infrastructure unavailable; operation aborted',
        );
      }
    }

    await tx.auditLog.create({
      data: {
        actorId: params.actorId,
        requestId: params.requestId ?? null,
        action: params.action,
        eventPayload: fullPayload as Prisma.InputJsonValue,
        payloadHash,
        previousHash: latest?.payloadHash ?? null,
        signature,
        signatureKeyId,
        signatureAlgorithm,
      },
    });
  }

  async listAuditLogs(query: {
    page?: number;
    pageSize?: number;
    action?: string;
    requestId?: string;
  }): Promise<PaginatedResponse<AuditLogItem>> {
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 20));
    const where: Prisma.AuditLogWhereInput = {
      ...(query.action ? { action: query.action } : {}),
      ...(query.requestId ? { requestId: query.requestId } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        include: {
          actor: { select: { name: true } },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    const items: AuditLogItem[] = await Promise.all(
      rows.map(async (row) => {
        const signatureVerified =
          row.signatureKeyId === 'UNAVAILABLE'
            ? false
            : await this.crypto.verifyAuditSignature(
                row.signatureKeyId,
                row.payloadHash,
                row.signature,
              );

        return {
          id: row.id,
          actorId: row.actorId,
          actorName: row.actor?.name ?? null,
          requestId: row.requestId,
          action: row.action as AuditAction,
          eventPayload: row.eventPayload as Record<string, unknown>,
          payloadHash: row.payloadHash,
          previousHash: row.previousHash,
          signature: row.signature,
          signatureKeyId: row.signatureKeyId,
          signatureAlgorithm: row.signatureAlgorithm,
          signatureVerified,
          createdAt: row.createdAt.toISOString(),
        };
      }),
    );

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }
}
