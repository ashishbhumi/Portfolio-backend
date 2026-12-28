import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { LabProjectsController } from './lab-projects.controller';
import { LabProjectsService } from './lab-projects.service';
import { LabProject, LabProjectSchema } from './schemas/lab-project.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: LabProject.name, schema: LabProjectSchema }])],
  controllers: [LabProjectsController],
  providers: [LabProjectsService],
  exports: [LabProjectsService],
})
export class LabProjectsModule {}
