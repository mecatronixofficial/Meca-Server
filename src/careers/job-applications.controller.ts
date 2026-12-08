import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put, Query, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ok } from '../common/api-response';
import { Pages, Public } from '../common/decorators/auth.decorators';
import { CreateJobApplicationDto, JobApplicationQueryDto, UpdateJobApplicationDto } from './dto/job-application.dto';
import { JobApplicationsService } from './job-applications.service';

/**
 * Applications from the website's Careers page. Kept apart from the `careers` controller so a
 * visitor's application never triggers a website cache refresh.
 */
@ApiTags('Careers')
@Pages(['applications'])
@Controller('job-application')
export class JobApplicationsController {
  constructor(private readonly applications: JobApplicationsService) {}

  /** Public form; 5 applications per 15 minutes per IP (the website forwards with its site key and limits per visitor itself). */
  @Public()
  @Throttle({ default: { limit: 5, ttl: 15 * 60 * 1000 } })
  @Post('apply')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('resume'))
  async apply(@Body() dto: CreateJobApplicationDto, @UploadedFile() resume?: Express.Multer.File) {
    const application = await this.applications.create(dto, resume);
    // The applicant only needs a reference, not the stored record
    return ok('Application submitted successfully.', { id: application.id, role_title: application.role_title });
  }

  @Get('getall')
  async findAll(@Query() query: JobApplicationQueryDto) {
    return ok('Applications fetched successfully.', await this.applications.findAll(query));
  }

  @Get('count')
  async count() {
    return ok('Applications counted successfully.', { new: await this.applications.countNew() });
  }

  @Get('get/:id')
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return ok('Application fetched successfully.', await this.applications.findOne(id));
  }

  @Put('edit/:id')
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateJobApplicationDto) {
    return ok('Application updated successfully.', await this.applications.update(id, dto));
  }

  @Delete('delete/:id')
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.applications.remove(id);
    return ok('Application deleted successfully.');
  }
}
