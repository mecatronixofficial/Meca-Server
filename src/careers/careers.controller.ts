import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put, Query, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ok } from '../common/api-response';
import { Pages, Public } from '../common/decorators/auth.decorators';
import type { AuthRequest } from '../common/guards/jwt-auth.guard';
import { ListQueryDto } from '../common/pagination';
import { CareersService } from './careers.service';
import { CreateJobOpeningDto, UpdateJobOpeningDto } from './dto/job-opening.dto';
import { JobOpening } from './entities/job-opening.entity';

@ApiTags('Careers')
@Pages(['careers'])
@Controller('careers')
export class CareersController {
  constructor(private readonly careers: CareersService) {}

  @Post('add')
  async create(@Body() dto: CreateJobOpeningDto) {
    return ok('Job opening added successfully', await this.careers.create(dto));
  }

  /** Admin list (mec-admin "Careers"): every opening, hidden ones included, in display order. */
  @Get('all')
  async findAllForAdmin(@Query() query: ListQueryDto) {
    return ok('Job openings fetched successfully', await this.careers.findAll(query));
  }

  /**
   * Admins: every opening, hidden ones included. Public website (no admin session):
   * open roles only.
   */
  @Public()
  @Get('get')
  async findAll(@Query() query: ListQueryDto, @Req() request: Partial<AuthRequest>) {
    if (request.user) return ok('Job openings fetched successfully', await this.careers.findAll(query));
    const result = await this.careers.findAll(query, true);
    const publicFields = ({ is_active: _active, ...opening }: JobOpening) => opening;
    return ok('Job openings fetched successfully', Array.isArray(result) ? result.map(publicFields) : { ...result, items: result.items.map(publicFields) });
  }

  @Get('get/:id')
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return ok('Job opening fetched successfully', await this.careers.findOne(id));
  }

  @Put('edit/:id')
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateJobOpeningDto) {
    return ok('Job opening updated successfully', await this.careers.update(id, dto));
  }

  @Delete('delete/:id')
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.careers.remove(id);
    return ok('Job opening deleted successfully');
  }
}
