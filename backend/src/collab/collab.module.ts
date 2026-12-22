import { Module } from '@nestjs/common';
import { CollabController } from './collab.controller';
import { ProjectsModule } from '../projects/projects.module';

@Module({
  imports: [ProjectsModule],
  controllers: [CollabController],
})
export class CollabModule {}
