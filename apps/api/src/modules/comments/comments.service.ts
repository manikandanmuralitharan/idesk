import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';

const gzipAsync = promisify(gzip);
import {
  AuditAction,
  type AuthUser,
  type CreateCommentInput,
  Permission,
  type RequestCommentItem,
  type RoleName,
} from '@idesk/shared';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { RequestsService } from '../requests/requests.service';

export interface UploadedCommentFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const BLOCKED_CODE_EXTENSIONS = new Set([
  '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.py', '.rb', '.php',
  '.java', '.c', '.cpp', '.cc', '.h', '.hpp', '.cs', '.go', '.rs',
  '.sh', '.bash', '.zsh', '.ps1', '.bat', '.cmd', '.exe', '.dll',
  '.msi', '.html', '.htm', '.css', '.scss', '.sass', '.less', '.sql',
  '.svg', '.xml', '.json', '.yaml', '.yml', '.vb', '.vbs',
]);

const BLOCKED_CODE_MIME_TYPES = new Set([
  'text/javascript',
  'application/javascript',
  'application/x-javascript',
  'text/typescript',
  'application/typescript',
  'text/html',
  'text/css',
  'image/svg+xml',
  'application/json',
  'application/xml',
  'text/xml',
  'application/x-sh',
  'application/x-csh',
  'application/x-msdownload',
  'application/x-executable',
  'text/x-python',
  'application/x-python-code',
  'text/x-php',
  'application/x-httpd-php',
  'text/x-java-source',
  'text/x-c',
  'text/x-c++',
  'application/sql',
]);

const MAX_STORED_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB after compression

@Injectable()
export class CommentsService {
  private readonly uploadDir = path.resolve(
    process.cwd(),
    'uploads',
    'comments',
  );

  constructor(
    private readonly prisma: PrismaService,
    private readonly requestsService: RequestsService,
    private readonly audit: AuditService,
  ) {}

  async listComments(
    requestId: string,
    actor: AuthUser,
  ): Promise<RequestCommentItem[]> {
    const req = await this.prisma.serviceRequest.findUnique({
      where: { id: requestId },
      select: { id: true, createdById: true, assignedToId: true },
    });
    if (!req) {
      throw new NotFoundException('Service request not found');
    }

    this.requestsService.assertCanRead(req.createdById, actor, req.assignedToId);

    const rows = await this.prisma.requestComment.findMany({
      where: { requestId },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            role: { select: { name: true } },
          },
        },
        attachments: {
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return rows.map((row) => this.toItem(requestId, row));
  }

  async addComment(
    requestId: string,
    input: Partial<CreateCommentInput>,
    actor: AuthUser,
    files: UploadedCommentFile[] = [],
  ): Promise<RequestCommentItem> {
    const content = (input.content ?? '').trim();
    if (!content && files.length === 0) {
      throw new BadRequestException(
        'Comment must include text or at least one attachment',
      );
    }

    for (const file of files) {
      const ext = path.extname(file.originalname).toLowerCase();
      if (
        BLOCKED_CODE_EXTENSIONS.has(ext) ||
        BLOCKED_CODE_MIME_TYPES.has(file.mimetype.toLowerCase())
      ) {
        throw new BadRequestException(
          `Code or executable files are not allowed: ${file.originalname}`,
        );
      }
    }

    const req = await this.prisma.serviceRequest.findUnique({
      where: { id: requestId },
      select: { id: true, createdById: true, assignedToId: true, reference: true },
    });
    if (!req) {
      throw new NotFoundException('Service request not found');
    }

    this.requestsService.assertCanRead(req.createdById, actor, req.assignedToId);

    const savedFiles: Array<{
      fileName: string;
      mimeType: string;
      sizeBytes: number;
      storageKey: string;
    }> = [];

    if (files.length > 0) {
      await fs.mkdir(this.uploadDir, { recursive: true });
      for (const file of files) {
        const safeBase = path
          .basename(file.originalname)
          .replace(/[^a-zA-Z0-9._-]/g, '_');

        // Always gzip-compress non-image files (above or below 5 MB)
        const shouldGzip = !file.mimetype.startsWith('image/');
        const dataToWrite = shouldGzip
          ? await gzipAsync(file.buffer, { level: 6 })
          : file.buffer;

        if (dataToWrite.length > MAX_STORED_FILE_SIZE_BYTES) {
          throw new BadRequestException(
            `File ${file.originalname} exceeds 5 MB compressed limit`,
          );
        }

        const storageKey = `${randomUUID()}-${safeBase}${shouldGzip ? '.gz' : ''}`;
        await fs.writeFile(path.join(this.uploadDir, storageKey), dataToWrite);
        savedFiles.push({
          fileName: safeBase,
          mimeType: file.mimetype,
          sizeBytes: dataToWrite.length,
          storageKey,
        });
      }
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const comment = await tx.requestComment.create({
        data: {
          requestId,
          authorId: actor.id,
          content,
          ...(savedFiles.length > 0
            ? {
                attachments: {
                  create: savedFiles,
                },
              }
            : {}),
        },
        include: {
          author: {
            select: {
              id: true,
              name: true,
              email: true,
              role: { select: { name: true } },
            },
          },
          attachments: {
            orderBy: { createdAt: 'asc' },
          },
        },
      });

      await this.audit.recordEvent(tx, {
        actorId: actor.id,
        requestId,
        action: AuditAction.COMMENT_ADDED,
        payload: {
          reference: req.reference,
          commentId: comment.id,
          attachmentCount: savedFiles.length,
        },
      });

      return comment;
    });

    return this.toItem(requestId, created);
  }

  async getAttachment(
    requestId: string,
    attachmentId: string,
    actor: AuthUser,
  ): Promise<{
    filePath: string;
    fileName: string;
    mimeType: string;
    isGzipped: boolean;
  }> {
    const req = await this.prisma.serviceRequest.findUnique({
      where: { id: requestId },
      select: { id: true, createdById: true, assignedToId: true },
    });
    if (!req) {
      throw new NotFoundException('Service request not found');
    }

    this.requestsService.assertCanRead(req.createdById, actor, req.assignedToId);

    const attachment = await this.prisma.commentAttachment.findFirst({
      where: {
        id: attachmentId,
        comment: { requestId },
      },
    });
    if (!attachment) {
      throw new NotFoundException('Attachment not found');
    }

    const safeKey = path.basename(attachment.storageKey);
    const filePath = path.join(this.uploadDir, safeKey);
    try {
      await fs.access(filePath);
    } catch {
      throw new NotFoundException('Attachment file not found on disk');
    }

    return {
      filePath,
      fileName: attachment.fileName,
      mimeType: attachment.mimeType,
      isGzipped: safeKey.endsWith('.gz'),
    };
  }

  private toItem(
    requestId: string,
    row: {
      id: string;
      requestId: string;
      content: string;
      createdAt: Date;
      updatedAt: Date;
      author: {
        id: string;
        name: string;
        email: string;
        role: { name: string };
      };
      attachments: Array<{
        id: string;
        fileName: string;
        mimeType: string;
        sizeBytes: number;
        createdAt: Date;
      }>;
    },
  ): RequestCommentItem {
    return {
      id: row.id,
      requestId: row.requestId,
      content: row.content,
      author: {
        id: row.author.id,
        name: row.author.name,
        email: row.author.email,
        role: row.author.role.name as RoleName,
      },
      attachments: row.attachments.map((att) => ({
        id: att.id,
        fileName: att.fileName,
        mimeType: att.mimeType,
        sizeBytes: att.sizeBytes,
        url: `/api/v1/requests/${requestId}/comments/attachments/${att.id}`,
        createdAt: att.createdAt.toISOString(),
      })),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
