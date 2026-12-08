import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CareersController } from './careers.controller';
import { CareersService } from './careers.service';
import { JobApplication } from './entities/job-application.entity';
import { JobOpening } from './entities/job-opening.entity';
import { JobApplicationsController } from './job-applications.controller';
import { JobApplicationsService } from './job-applications.service';

@Module({
  imports: [TypeOrmModule.forFeature([JobOpening, JobApplication])],
  controllers: [CareersController, JobApplicationsController],
  providers: [CareersService, JobApplicationsService],
})
export class CareersModule {}
