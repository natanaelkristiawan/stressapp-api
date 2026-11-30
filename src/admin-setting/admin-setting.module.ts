import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SettingEntity } from 'src/entity/setting.entity';
import { LogLastActiveManual } from 'src/entity/log-last-active-manual.entity';
import { AdminSettingService } from './admin-setting.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([SettingEntity, LogLastActiveManual], 'mimate'),
  ],
  controllers: [],
  providers: [AdminSettingService],
  exports: [AdminSettingService],
})
export class AdminSettingModule {}
