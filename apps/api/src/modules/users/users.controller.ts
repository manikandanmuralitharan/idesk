import {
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
  type AuthUser,
  Permission,
  RoleName,
  type UserSummary,
} from '@idesk/shared';
import { CurrentUser } from '../authentication/decorators/current-user.decorator';
import { SessionAuthGuard } from '../authentication/guards/session-auth.guard';
import { RequirePermissions } from '../permissions/permissions.decorator';
import { PermissionsGuard } from '../permissions/permissions.guard';
import { CreateUserDto, UpdateUserDto } from './dto/user.dto';
import { UsersService } from './users.service';

@ApiTags('Users')
@Controller('users')
@UseGuards(SessionAuthGuard, PermissionsGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequirePermissions(Permission.USER_MANAGE)
  listUsers(@Query('role') role?: RoleName): Promise<UserSummary[]> {
    return this.usersService.listUsers(role);
  }

  @Get('requesters')
  @RequirePermissions(Permission.REQUEST_READ_ALL)
  async listRequesterOptions(): Promise<UserSummary[]> {
    const users = await this.usersService.listUsers();
    return users.filter((u) => u.isActive);
  }

  @Get(':id')
  @RequirePermissions(Permission.USER_MANAGE)
  getUser(@Param('id', new ParseUUIDPipe()) id: string): Promise<UserSummary> {
    return this.usersService.getUserById(id);
  }

  @Post()
  @RequirePermissions(Permission.USER_MANAGE, Permission.ROLE_MANAGE)
  createUser(
    @Body() body: CreateUserDto,
    @CurrentUser() actor: AuthUser,
  ): Promise<UserSummary> {
    return this.usersService.createUser(body, actor.id);
  }

  @Patch(':id')
  @RequirePermissions(Permission.USER_MANAGE, Permission.ROLE_MANAGE)
  updateUser(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateUserDto,
    @CurrentUser() actor: AuthUser,
  ): Promise<UserSummary> {
    return this.usersService.updateUser(id, body, actor.id);
  }
}
