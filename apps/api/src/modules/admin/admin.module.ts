import { Module } from '@nestjs/common';
import { DashboardModule } from '../dashboard/dashboard.module';
import { UsersModule } from '../users/users.module';
import { AdminController } from './admin.controller';

@Module({
  imports: [DashboardModule, UsersModule],
  controllers: [AdminController],
})
export class AdminModule {}
