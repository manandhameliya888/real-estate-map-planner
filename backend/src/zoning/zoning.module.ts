import { Module } from '@nestjs/common';
import { ZoningController } from './zoning.controller';

@Module({
  controllers: [ZoningController],
})
export class ZoningModule {}
