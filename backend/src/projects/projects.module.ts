import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProjectsService } from './projects.service';
import { ProjectsController } from './projects.controller';
import { PROJECT_MODEL, ProjectSchema } from './project.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: PROJECT_MODEL, schema: ProjectSchema }])],
  providers: [ProjectsService],
  controllers: [ProjectsController],
  exports: [ProjectsService],
})
export class ProjectsModule {}
