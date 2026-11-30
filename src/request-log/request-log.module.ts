import { Module } from '@nestjs/common';
import { RequestLogService } from './request-log.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RequestLogEntity } from 'src/entity/log.entity'; 

@Module({
  imports: [TypeOrmModule.forFeature([RequestLogEntity], 'mimate')],
  controllers: [],
  providers: [RequestLogService],
  exports: [RequestLogService]
})
export class RequestLogModule {}
