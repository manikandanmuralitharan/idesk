import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
  StreamableFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiTags } from '@nestjs/swagger';
import { createReadStream } from 'node:fs';
import { createGunzip } from 'node:zlib';
import type { Response } from 'express';
import {
  type AuthUser,
  Permission,
  type RequestCommentItem,
} from '@idesk/shared';
import { CurrentUser } from '../authentication/decorators/current-user.decorator';
import { SessionAuthGuard } from '../authentication/guards/session-auth.guard';
import { RequirePermissions } from '../permissions/permissions.decorator';
import { PermissionsGuard } from '../permissions/permissions.guard';
import {
  CommentsService,
  type UploadedCommentFile,
} from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';

@ApiTags('Comments')
@Controller('requests/:id/comments')
@UseGuards(SessionAuthGuard, PermissionsGuard)
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Get()
  @RequirePermissions(Permission.REQUEST_READ_OWN)
  list(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() actor: AuthUser,
  ): Promise<RequestCommentItem[]> {
    return this.commentsService.listComments(id, actor);
  }

  @Post()
  @RequirePermissions(Permission.COMMENT_CREATE_OWN)
  @UseInterceptors(
    FilesInterceptor('files', 4, {
      limits: { fileSize: 15 * 1024 * 1024 },
    }),
  )
  create(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: CreateCommentDto,
    @CurrentUser() actor: AuthUser,
    @UploadedFiles() files?: UploadedCommentFile[],
  ): Promise<RequestCommentItem> {
    return this.commentsService.addComment(id, body, actor, files ?? []);
  }

  @Get('attachments/:attachmentId')
  @RequirePermissions(Permission.REQUEST_READ_OWN)
  async downloadAttachment(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('attachmentId', new ParseUUIDPipe()) attachmentId: string,
    @CurrentUser() actor: AuthUser,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const att = await this.commentsService.getAttachment(
      id,
      attachmentId,
      actor,
    );
    const isImage = att.mimeType.startsWith('image/');
    res.set({
      'Content-Type': att.mimeType,
      'Content-Disposition': `${isImage ? 'inline' : 'attachment'}; filename="${att.fileName}"`,
      'X-Content-Type-Options': 'nosniff',
    });
    const stream = att.isGzipped
      ? createReadStream(att.filePath).pipe(createGunzip())
      : createReadStream(att.filePath);
    return new StreamableFile(stream);
  }
}
