import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  type AuditLogItem,
  type AuthUser,
  type PaginatedResponse,
  Permission,
  RequestPriority,
  RequestStatus,
  type ServiceRequestItem,
} from '@idesk/shared';
import { CurrentUser } from '../authentication/decorators/current-user.decorator';
import { SessionAuthGuard } from '../authentication/guards/session-auth.guard';
import { RequirePermissions } from '../permissions/permissions.decorator';
import { PermissionsGuard } from '../permissions/permissions.guard';
import {
  AssignRequestDto,
  CreateRequestDto,
  UpdateRequestStatusDto,
} from './dto/request.dto';
import { RequestsService } from './requests.service';

@ApiTags('Requests')
@Controller('requests')
@UseGuards(SessionAuthGuard, PermissionsGuard)
export class RequestsController {
  constructor(private readonly requestsService: RequestsService) {}

  @Post()
  @RequirePermissions(Permission.REQUEST_CREATE)
  create(
    @Body() body: CreateRequestDto,
    @CurrentUser() actor: AuthUser,
  ): Promise<ServiceRequestItem> {
    return this.requestsService.createRequest(body, actor);
  }

  @Get()
  @RequirePermissions(Permission.REQUEST_READ_OWN)
  list(
    @CurrentUser() actor: AuthUser,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
    @Query('assignedToMe') assignedToMe?: string,
    @Query('unassignedOnly') unassignedOnly?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ): Promise<PaginatedResponse<ServiceRequestItem>> {
    if (
      status &&
      !Object.values(RequestStatus).includes(status as RequestStatus)
    ) {
      throw new BadRequestException('Invalid status filter');
    }
    if (
      priority &&
      !Object.values(RequestPriority).includes(priority as RequestPriority)
    ) {
      throw new BadRequestException('Invalid priority filter');
    }

    return this.requestsService.listRequests(
      {
        search,
        status: status as RequestStatus | undefined,
        priority: priority as RequestPriority | undefined,
        sortOrder,
        assignedToMe: assignedToMe === 'true',
        unassignedOnly: unassignedOnly === 'true',
        page: page ? Number(page) : undefined,
        pageSize: pageSize ? Number(pageSize) : undefined,
      },
      actor,
    );
  }

  @Get(':id')
  @RequirePermissions(Permission.REQUEST_READ_OWN)
  getOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() actor: AuthUser,
  ): Promise<ServiceRequestItem> {
    return this.requestsService.getRequestById(id, actor);
  }

  @Get(':id/audit-logs')
  @RequirePermissions(Permission.REQUEST_READ_OWN)
  getAuditLogs(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() actor: AuthUser,
  ): Promise<PaginatedResponse<AuditLogItem>> {
    return this.requestsService.getRequestAuditLogs(id, actor);
  }

  @Patch(':id/status')
  @RequirePermissions(Permission.REQUEST_UPDATE_STATUS)
  updateStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateRequestStatusDto,
    @CurrentUser() actor: AuthUser,
  ): Promise<ServiceRequestItem> {
    return this.requestsService.updateStatus(id, body, actor);
  }

  @Patch(':id/assign')
  @RequirePermissions(Permission.REQUEST_ASSIGN)
  assign(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: AssignRequestDto,
    @CurrentUser() actor: AuthUser,
  ): Promise<ServiceRequestItem> {
    return this.requestsService.assignRequest(id, body, actor);
  }
}
