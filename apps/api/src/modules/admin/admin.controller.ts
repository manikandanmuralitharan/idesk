import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  type AuditLogItem,
  type AuthUser,
  type DashboardSummary,
  type PaginatedResponse,
  Permission,
  type UserSummary,
} from '@idesk/shared';
import { AuditService } from '../audit/audit.service';
import { CurrentUser } from '../authentication/decorators/current-user.decorator';
import { SessionAuthGuard } from '../authentication/guards/session-auth.guard';
import { DashboardService } from '../dashboard/dashboard.service';
import { RequirePermissions } from '../permissions/permissions.decorator';
import { PermissionsGuard } from '../permissions/permissions.guard';
import { UsersService } from '../users/users.service';

@ApiTags('Administration')
@Controller('admin')
@UseGuards(SessionAuthGuard, PermissionsGuard)
export class AdminController {
  constructor(
    private readonly dashboardService: DashboardService,
    private readonly auditService: AuditService,
    private readonly usersService: UsersService,
  ) {}

  @Get('dashboard')
  @RequirePermissions(Permission.DASHBOARD_ADMIN)
  getAdminDashboard(@CurrentUser() actor: AuthUser): Promise<DashboardSummary> {
    return this.dashboardService.getSummary(actor);
  }

  @Get('audit-logs')
  @RequirePermissions(Permission.AUDIT_READ)
  getAuditLogs(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('action') action?: string,
  ): Promise<PaginatedResponse<AuditLogItem>> {
    return this.auditService.listAuditLogs({
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
      action,
    });
  }

  @Get('users')
  @RequirePermissions(Permission.USER_MANAGE)
  getUsers(): Promise<UserSummary[]> {
    return this.usersService.listUsers();
  }
}
