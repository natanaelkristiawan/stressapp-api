import { AdminSpaceIdDto, ForumVersionDto } from '../admin-space/dtos/admin-space.dto';
import { CmsMembersGuard } from '../cms-members/cms-members.guard';
import { Body, Controller, Delete, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AdminAuditListDto, AdminPostAnalyticsDto, AdminPostListDto } from './dtos/admin-post.dto';
import { GlobalResponse } from 'src/interfaces/global.interface';
import { DataPost, Datatable } from './interfaces/datatable.interface';
import { AdminPostService } from './admin-post.service';
import { QueueService } from 'src/queue/queue.service';
import { ActivityService } from 'src/activity/activity.service';
import { AdminPostActivityService } from './admin-post-activity.service';

@Controller('admin-post')
@ApiTags('ADMIN POST')
@ApiBearerAuth('access-token')
@UseGuards(CmsMembersGuard)
export class AdminPostController {

    constructor(
        private readonly adminPostService: AdminPostService,
        // queue service
        private readonly queueService: QueueService,
        private readonly activityService: ActivityService,
        private readonly adminPostActivityService: AdminPostActivityService,
    ){}

    @Get('list')
    @ApiOperation({ summary: 'Get post list' })
    @ApiResponse({ status: 200, description: 'Success', example: {
      "success": true,
      "alert": {
        "code": 200,
        "message": "Success"
      },
      "data": {
        "items": [
          {
            "id": 1,
            "title": "Xpander Cross Manual Jozz mantafff",
            "description": "",
            "thumbnail": "",
            "image": "https://tribe-s3-production.imgix.net/IdRJx7xlIg6wcepskB2yh?auto=compress,format",
            "status": "PUBLISHED",
            "type": "image",
            "created_at": "2025-02-24T14:19:55.000Z",
            "updated_at": "2025-06-03T16:13:42.000Z",
            "published_at": "2025-02-24T14:19:55.000Z"
          }
        ],
        "recordsTotal": 90870,
        "recordsFiltered": 90870
      }
    } })
    async getPostList(@Query() adminPostListDto: AdminPostListDto): Promise<GlobalResponse<Datatable>> {
        const data = await this.adminPostService.getPost(adminPostListDto);
        return {
            message: 'Success',
            data: data
        };
    }

    @Get('detail/:id')
    @ApiOperation({ summary: 'Get post detail' })
    @ApiResponse( {status: 200, description: 'Success', example: 
      {
        "success": true,
        "alert": {
          "code": 200,
          "message": "Success"
        },
        "data": {
          "id": 1,
          "backup_member_id": 1876,
          "backup_space_id": 7,
          "title": "Xpander Cross Manual Jozz mantafff",
          "description": "",
          "image": "https://tribe-s3-production.imgix.net/IdRJx7xlIg6wcepskB2yh?auto=compress,format",
          "status": "PUBLISHED",
          "type": "image",
          "reactionsCount": 7,
          "created_at": "2025-02-24T14:19:55.000Z",
          "updated_at": "2025-06-03T16:13:42.000Z",
          "published_at": "2025-02-24T14:19:55.000Z",
          "deleted_at": "",
          "space": {
            "id": 7,
            "name": "Warga MiMate",
            "description": "Temukan beragam informasi menarik seputar Mitsubishi Motors di sini!"
          },
          "author": {
            "id": 1876,
            "name": "RUSLI DG NAI",
            "email": "dhaenknhai@gmail.com",
            "profilePictureUrl": "",
            "userId": 1980291
          }
        }
      }
    })
    async detail(@Param('id') id: number): Promise<GlobalResponse<DataPost>> {
        const data = await this.adminPostService.detail(id);
        return { message: 'Success', data: data };
    }


    // hide post
    @Post('hide/:id')
    @ApiOperation({ summary: 'Hide post' })
    @ApiResponse({ status: 200, description: 'Success', example: {
      "success": true,
      "alert": {
        "code": 200,
        "message": "Success"  
      },
      "data": true
    }})
    @ApiResponse({ status: 400, description: 'Bad Request', example: {
        "success": false,
        "alert": {    
            "code": 400,
            "message": "Bad Request"
        },
        "data": {}
      }})
    async hidePost(@Param() { id }: AdminSpaceIdDto, @Body() dto: ForumVersionDto, @Req() request): Promise<GlobalResponse<boolean>> {
      const data = await this.adminPostService.moderatePost(id, dto.version, 'hide', request.userData.id);
      return { message: 'Success', data };
    }

    // show post

    // show post
    @Post('show/:id')
    @ApiOperation({ summary: 'Show post' })
    @ApiResponse({ status: 200, description: 'Success', example: {
      "success": true,
      "alert": {
        "code": 200,
        "message": "Success"
      },
      "data": true
    }})
    @ApiResponse({ status: 400, description: 'Bad Request', example: {
        "success": false,
        "alert": {  
            "code": 400,
            "message": "Bad Request"
        },
        "data": {}
      }})
    @UseGuards(CmsMembersGuard)
    async showPost(@Param() { id }: AdminSpaceIdDto, @Body() dto: ForumVersionDto, @Req() request): Promise<GlobalResponse<boolean>> {
      const data = await this.adminPostService.moderatePost(id, dto.version, 'show', request.userData.id);
      return { message: 'Success', data };
    }

      // delete post
    @Delete(['delete/:id', ':id'])
    @ApiOperation({ summary: 'Delete post' })
    @ApiResponse({ status: 200, description: 'Success', example: {
      "success": true,
      "alert": {
        "code": 200,
        "message": "Success"
      },
      "data": true
    }}) 
    @ApiResponse({ status: 400, description: 'Bad Request', example: {
        "success": false,
        "alert": {  
            "code": 400,
            "message": "Bad Request"
        },
        "data": {}
      }}) 
    async deletePost(@Param() { id }: AdminSpaceIdDto, @Body() dto: ForumVersionDto, @Req() request): Promise<GlobalResponse<boolean>> {
      const data = await this.adminPostService.moderatePost(id, dto.version, 'delete', request.userData.id);
      return { message: 'Success', data };
    }




    // page view in 7 days before from now
    @Get('analytics/page-view/:id')
    @ApiOperation({ summary: 'Get page view in 7 days before from now' })
    @ApiResponse({ status: 200, description: 'Success', example: {
      "success": true,
      "alert": {
        "code": 200,    
        "message": "Success"
      },
      "data": {
        "total": 10,
        "days": [
          {
            "day": "Sunday",
            "date": "02/02/2025",
            "count": 10
          }
        ]
      }
    }})
    async getPageViewIn7DaysBefore(@Param('id') id: number, @Query() dto: AdminPostAnalyticsDto): Promise<GlobalResponse<any>> {
        const data = await this.activityService.getPageViewIn7DaysBefore(dto, id);
        return { message: 'Success', data: data };
    }

    // activity over time
    @Get('analytics/activity-over-time/:id')
    @ApiOperation({ summary: 'Get activity over time' })
    @ApiResponse({ status: 200, description: 'Success', example: {
      "success": true,
      "alert": {
        "code": 200,
        "message": "Success"
      },
      "data": {
        "total": 10,
        "comment": [
          {
            "day": "Sunday",
            "date": "02/02/2025",
            "count": 10
          }
        ],
        "reaction": [
          {
            "day": "Sunday",
            "date": "02/02/2025", 
            "count": 10
          }
        ]
      }
    }})
    async getActivityOverTime(@Param('id') id: number, @Query() dto: AdminPostAnalyticsDto): Promise<GlobalResponse<any>> {
        const data = await this.activityService.getActivityOverTime(dto,id);
        return { message: 'Success', data: data };
    }



    // admin audit logs by post id (source = admin)
    @Get('audit/admin/:id')
    @ApiOperation({ summary: 'Get admin audit logs by post id' })
    @ApiResponse({ status: 200, description: 'Success' })
    async getAdminAuditByPostId(
        @Param('id') id: number,
        @Query() dto: AdminAuditListDto,
    ): Promise<GlobalResponse<any>> {
        const data = await this.adminPostActivityService.getAdminLogsByPostId(id, dto.page, dto.limit);
        return { message: 'Success', data };
    }



  
}
