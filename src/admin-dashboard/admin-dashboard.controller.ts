import { CmsMembersGuard } from '../cms-members/cms-members.guard';
import { ForumDashboardDto } from './dtos/admin-dashboard.dto';
import { Controller, Get, Header, Query, UseGuards } from '@nestjs/common';
import { AdminDashboardService } from './admin-dashboard.service';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@UseGuards(CmsMembersGuard)
@Controller('admin/dashboard')
@ApiTags('ADMIN DASHBOARD')
@ApiBearerAuth('access-token')
export class AdminDashboardController {
  constructor(
    private readonly adminDashboardService: AdminDashboardService,
  ) {}

  /** Loads forum cards for the shared dashboard range, protected by live CMS admin authorization. */
  @Get('forum')
  @Header('Cache-Control', 'private, no-store')
  async forum(@Query() range: ForumDashboardDto) {
    return { data: await this.adminDashboardService.forumDashboard(range) };
  }
}
