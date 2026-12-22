import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { type AuthUser, type DashboardSummary, Permission } from '@idesk/shared';
import { CurrentUser } from '../authentication/decorators/current-user.decorator';
import { SessionAuthGuard } from '../authentication/guards/session-auth.guard';
import { RequirePermissions } from '../permissions/permissions.decorator';
import { PermissionsGuard } from '../permissions/permissions.guard';
import { DashboardService } from './dashboard.service';

@ApiTags('Dashboard')
@Controller('dashboard')
@UseGuards(SessionAuthGuard, PermissionsGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  @RequirePermissions(Permission.REQUEST_READ_ALL)
  getSummary(@CurrentUser() actor: AuthUser): Promise<DashboardSummary> {
    return this.dashboardService.getSummary(actor);
  }
}
