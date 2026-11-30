import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AdminSpaceListDto } from './dtos/admin-space.dto';
import { AdminSpaceService } from './admin-space.service';
import { GlobalResponse } from 'src/interfaces/global.interface';
import { Datatable } from './interfaces/datatable.interface';
import { AdminSpaceCreateDto, AdminSpaceViewDto, AdminSpaceUpdateDto, AdminSpaceDeleteDto, AdminSpaceIdDto } from './dtos/admin-space.dto';
import { DataSpace } from './interfaces/datatable.interface';
import { CmsMembersGuard } from 'src/cms-members/cms-members.guard';

@Controller('admin-space')
@ApiTags('ADMIN SPACE')
@ApiBearerAuth('access-token')
@UseGuards(CmsMembersGuard)
export class AdminSpaceController {
    constructor(private readonly adminSpaceService: AdminSpaceService) {}

    @Get('list')
    @ApiOperation({ summary: 'Get all space' })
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
                    "name": "Space 1",
                    "description": "Description 1",
                    "membersCount": 10,
                    "postsCount": 10
                }
            ],
            "recordsTotal": 0,
            "recordsFiltered": 0
        }
    }}) 
    @ApiResponse({ status: 400, description: 'Bad Request', example: {
        "success": false,
        "alert": {
            "code": 400,
            "message": "Bad Request"
        },
        "data": {}
      }})
    async getAllSpace(@Query() dto: AdminSpaceListDto): Promise<GlobalResponse<Datatable>> {
        const data = await this.adminSpaceService.getAllSpace(dto);
        return {
            message: 'Success',
            data: data,
        }
    }

    // create space
    @Post('create')
    @ApiOperation({ summary: 'Create space' })
    @ApiResponse({ status: 200, description: 'Success', example: {
      "success": true,
      "alert": {
        "code": 201,
        "message": "Success"
      },
      "data": {
        "id": 16,
        "name": "Sample Space",
        "image": "https://yes.sgp1.digitaloceanspaces.com/images/1745898969793-9eaddcd6-39c8-414a-84a9-2ae54dfb8ae7-xforce.png",
        "membersCount": 0,
        "postsCount": 0,
        "created_at": "2025-06-10T13:41:13.000Z"
      }
    }})
    @ApiResponse({ status: 400, description: 'Bad Request', example: {
        "success": false,
        "alert": { 
            "code": 400,
            "message": "Bad Request"
        },
        "data": {}
      }})
    async createSpace(@Body() dto: AdminSpaceCreateDto): Promise<GlobalResponse<DataSpace>> {
        const data = await this.adminSpaceService.createSpace(dto);
        return {
            message: 'Success',
            data: data,
        }
    }

    // view space by id
    @Get('view/:id')
    @ApiOperation({ summary: 'View space by id' })
    @ApiResponse({ status: 200, description: 'Success', type: AdminSpaceViewDto })
    @ApiResponse({ status: 404, description: 'Not Found', schema: { example: { success: false, alert: { code: 404, message: 'Not Found' }, data: {} } } })
    async viewSpace(@Param() { id }: AdminSpaceIdDto): Promise<GlobalResponse<AdminSpaceViewDto>> {
        const data = await this.adminSpaceService.viewSpace(id);
        return {
            message: 'Success',
            data: data,
        };
    }

    // update space
    @Post('update')
    @ApiOperation({ summary: 'Update space' })
    @ApiResponse({ status: 200, description: 'Success', type: AdminSpaceViewDto })
    @ApiResponse({ status: 400, description: 'Bad Request', schema: { example: { success: false, alert: { code: 400, message: 'Bad Request' }, data: {} } } })
    async updateSpace(@Body() dto: AdminSpaceUpdateDto): Promise<GlobalResponse<AdminSpaceViewDto>> {
        const data = await this.adminSpaceService.updateSpace(dto);
        return {
            message: 'Success',
            data: data,
        };
    }

    // delete space
    @Delete('delete')
    @ApiOperation({ summary: 'Delete space' })
    @ApiResponse({ status: 200, description: 'Success', schema: { example: { success: true, alert: { code: 200, message: 'Deleted' }, data: { deleted: true } } } })
    @ApiResponse({ status: 400, description: 'Bad Request', schema: { example: { success: false, alert: { code: 400, message: 'Bad Request' }, data: {} } } })
    async deleteSpace(@Body() dto: AdminSpaceDeleteDto): Promise<GlobalResponse<{ deleted: boolean }>> {
        const data = await this.adminSpaceService.deleteSpace(dto);
        return {
            message: data.deleted ? 'Deleted' : 'Not Found',
            data: data,
        };
    }

}
