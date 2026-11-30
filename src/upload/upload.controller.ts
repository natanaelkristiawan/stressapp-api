import { CmsMembersGuard } from '../cms-members/cms-members.guard';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  Post,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
  UseGuards,
} from '@nestjs/common';
import { UploadService } from './upload.service';
import {
  FileInterceptor,
} from '@nestjs/platform-express';
import {
  ApiOperation,
  ApiConsumes,
  ApiBody,
  ApiResponse,
  ApiBearerAuth,
  ApiTags,
  ApiExcludeEndpoint,
} from '@nestjs/swagger';
import * as multer from 'multer';
import { Request, Response } from 'express';
import { GlobalResponse } from 'src/interfaces/global.interface';
import { MemberAuthService } from '../member-auth/member-auth.service';

@Controller('upload')
@ApiTags('UPLOAD')
@ApiBearerAuth('access-token')
export class UploadController {
  constructor(
    private uploadService: UploadService,
    private readonly memberAuth: MemberAuthService,
  ) {}

  /** Uploads CMS article images/video files through the existing shared storage service. */
  @Post('cms')
  @Header('Cache-Control', 'private, no-store')
  @UseGuards(CmsMembersGuard)
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: multer.memoryStorage(),
      limits: { files: 1, fileSize: 100 * 1024 * 1024 },
      fileFilter: (_request, file, callback) => {
        if (
          ![
            'image/jpeg',
            'image/png',
            'image/webp',
            'video/mp4',
            'video/webm',
          ].includes(file.mimetype)
        ) {
          callback(
            new BadRequestException(
              'Upload a JPEG, PNG, WebP, MP4 or WebM file.',
            ),
            false,
          );
          return;
        }
        callback(null, true);
      },
    }),
  )
  async uploadCms(
    @UploadedFile() file: Express.Multer.File,
    @Req() request: Request,
  ) {
    const memberId = request['userData'].id;
    await this.memberAuth.limit('cms-upload', String(memberId), 30, 3600);
    return {
      data: await this.uploadService.upload(
        file,
        undefined,
        memberId,
        'cms-content',
      ),
    };
  }

  // upload video
  @Post('image')
  @ApiOperation({ summary: 'Upload File' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Upload file with optional metadata',
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Success result',
    example: {
      success: true,
      alert: {
        code: 201,
        message: 'Files uploaded successfully',
      },
      data: {
        type: 'Image',
        width: 541,
        height: 581,
        url: 'https://yes.sgp1.digitaloceanspaces.com/images/1744091271963-73d8be62-d973-4de0-9ca0-42661f79bde5-gpt-baithani-logo.png',
        id: 23988,
      },
    },
  })
  @ApiResponse({
    status: 500,
    description: 'Sample error message',
    example: {
      success: false,
      message: 'Internal Server Error',
      errorCode: 500,
      data: {},
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: multer.memoryStorage(),
      fileFilter: (req, file, cb) => {
        const isImage = file.mimetype.startsWith('image/');
        const isVideo = file.mimetype.startsWith('video/');
        const isLottie =
          file.mimetype === 'application/json' ||
          file.mimetype === 'application/zip' ||
          file.originalname.toLowerCase().endsWith('.json') ||
          file.originalname.toLowerCase().endsWith('.lottie');

        if (!isImage && !isVideo && !isLottie) {
          return cb(
            new BadRequestException(
              'Only image, video, and lottie (.json, .lottie) files are allowed!',
            ),
            false,
          );
        }
        cb(null, true);
      },
      limits: {
        fileSize: 5 * 1024 * 1024, // 5 MB limit
      },
    }),
  )
  async uploadImage(
    @UploadedFile() file: Express.Multer.File,
    @Req() req: Request,
  ) {
    const memberId = req['member']?.id;
    if (memberId)
      await this.memberAuth.limit('upload', String(memberId), 60, 3600);
    const data = await this.uploadService.upload(file, undefined, memberId);

    return {
      message: 'Image uploaded successfully',
      data,
    };
  }

  /** Uploads audio through the shared asset service. Returns the existing asset response shape. */
  @Post('audio')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: multer.memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 0 },
      fileFilter: (_req, file, cb) =>
        cb(
          file.mimetype.startsWith('audio/')
            ? null
            : new BadRequestException('Format audio tidak didukung.'),
          file.mimetype.startsWith('audio/'),
        ),
    }),
  )
  async uploadAudio(
    @UploadedFile() file: Express.Multer.File,
    @Req() req: Request,
  ) {
    const memberId = req['member']?.id;
    if (memberId)
      await this.memberAuth.limit('upload', String(memberId), 60, 3600);
    return { data: await this.uploadService.upload(file, undefined, memberId) };
  }

  @Get('files/:mediaId')
  @ApiExcludeEndpoint()
  async streamFile(
    @Param('mediaId') mediaId: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const range = req.headers.range;
    const { stream, filename, contentLength, contentType, start, end } =
      await this.uploadService.streamFile(mediaId, range);

    res.setHeader('Content-Type', contentType);

    if (range && contentType.startsWith('video/')) {
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${contentLength}`);
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Content-Length', end - start + 1);
    } else {
      res.status(200);
      res.setHeader('Content-Length', contentLength);
      res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    }

    stream.pipe(res);
  }

}
