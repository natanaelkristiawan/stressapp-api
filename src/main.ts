import { MemberGameModule } from './member-game/member-game.module';
import { PushDevicesModule } from './push-devices/push-devices.module';
import { AssessmentModule } from './assessment/assessment.module';
import { CmsMoodParticipationModule } from './cms-mood-participation/cms-mood-participation.module';
import { MoodTrackerModule } from './mood-tracker/mood-tracker.module';
import { getCorsOptions } from './common/config/cors';
import { MemberAuthModule } from './member-auth/member-auth.module';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SuccessInterceptor } from './common/interceptors/success.interceptor';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import * as basicAuth from 'express-basic-auth';
import { AdminDashboardModule } from './admin-dashboard/admin-dashboard.module';
import { ActivityModule } from './activity/activity.module';
import { QueueModule } from './queue/queue.module';
import { PostModule } from './post/post.module';
import { SpaceModule } from './space/space.module';
import { UploadModule } from './upload/upload.module';
import { ProfileModule } from './profile/profile.module';
import { DirectMessageModule } from './direct-message/direct-message.module';
import { CommentModule } from './comment/comment.module';
import { PostReportModule } from './post-report/post-report.module';
import { ReactionModule } from './reaction/reaction.module';
import { CommonModule } from './common/common.module';
import { NullToEmptyInterceptor } from './common/interceptors/null-to-empty.interceptor';
import { AdminQuestModule } from './admin-quest/admin-quest.module';
import { AdminGameModule } from './admin-game/admin-game.module';
import { QuestModule } from './quest/quest.module';
import { AdminAuthModule } from './admin-auth/admin-auth.module';
import { AdminPostModule } from './admin-post/admin-post.module';
import { AdminSpaceModule } from './admin-space/admin-space.module';
import { MemberVoteModule } from './member-vote/member-vote.module';
import { ConversationCardsModule } from './conversation-cards/conversation-cards.module';
async function bootstrap() {
  process.env.TZ = 'UTC';
  const app = await NestFactory.create(AppModule);
  // Apply success response wrapper
  app.useGlobalInterceptors(new SuccessInterceptor(), new NullToEmptyInterceptor());

  app.enableCors(getCorsOptions(process.env.CORS_ORIGINS));


  // Apply error response wrapper
  app.useGlobalFilters(new AllExceptionsFilter());
  
  // validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );


  app.use(
    ['/documentation', '/admin-documentation'], // Adjust the paths if needed
    basicAuth({
      challenge: true,
      users: {
        'ktb': 'ktb2025!', // Change credentials here
      },
    }),
  );


  // swagger
  const config = new DocumentBuilder()
  .setTitle('Mimate Documentation')
  .setDescription('Mimate Documentation provides clear and concise guides, references, and examples to help users effectively understand, use, and integrate Mimate’s features and services.<br/> <strong>All endpoints require a Bearer token.  Click "Authorize" and enter your token in the format: Bearer YourToken</strong>')
  .setVersion('1.0')
  .addBearerAuth(
    {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT', // optional, can be 'JWT' or 'Token'
      name: 'Authorization',
      in: 'header',
    },
    'access-token', // This is the name you will refer to in @ApiBearerAuth()
  )
  .build();
  
  const documentFactory = () => SwaggerModule.createDocument(app, config, {
    include: [
      PushDevicesModule,
      AssessmentModule,
      MemberAuthModule,
      MoodTrackerModule,
      PostModule,
      SpaceModule,
      UploadModule,
      ProfileModule,
      DirectMessageModule,
      CommentModule,
      ReactionModule,
      PostReportModule,
      MemberVoteModule,
      CommonModule,
      ActivityModule,
      QueueModule,
      QuestModule,
      MemberGameModule,
      AppModule
    ]
  });
  SwaggerModule.setup('documentation', app, documentFactory);


  // Admin Swagger Config
  const adminConfig = new DocumentBuilder()
    .setTitle('Mimate Admin API')
    .setDescription(
      'Admin endpoints for Mimate.<br/> <strong>All endpoints require a Bearer token.  Click "Authorize" and enter your token in the format: Bearer YourToken</strong>',
    )
    .setVersion('1.0')
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, 'access-token')
    .build();

  const adminDoc = SwaggerModule.createDocument(app, adminConfig, {
    include: [
      PushDevicesModule,
      AssessmentModule,
      CmsMoodParticipationModule,
      AdminDashboardModule,
      AdminQuestModule,
      AdminGameModule,
      AdminAuthModule,
      AdminPostModule,
      UploadModule,
      AdminSpaceModule,
      ConversationCardsModule,
      ActivityModule
    ]
  });
  SwaggerModule.setup('admin-documentation', app, adminDoc);



  await app.listen(process.env.PORT ?? 3111);
}
bootstrap();
