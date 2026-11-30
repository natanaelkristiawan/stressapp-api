import { AdminAuthModule } from '../admin-auth/admin-auth.module';
import { CmsMembersGuard } from '../cms-members/cms-members.guard';
import { Module } from '@nestjs/common';
import { AdminDashboardService } from './admin-dashboard.service';
import { AdminDashboardController } from './admin-dashboard.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PostEntity } from 'src/entity/post.entity';

@Module({
  providers: [CmsMembersGuard, AdminDashboardService],
  controllers: [AdminDashboardController],
  imports: [
    AdminAuthModule,
    TypeOrmModule.forFeature([PostEntity], 'mimate'),
  ],
})
export class AdminDashboardModule {}
