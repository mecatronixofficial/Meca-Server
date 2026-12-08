import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put, Query, Req } from '@nestjs/common';
import { ok } from '../common/api-response';
import { ListQueryDto } from '../common/pagination';
import type { AuthRequest } from '../common/guards/jwt-auth.guard';
import { Pages, Public } from '../common/decorators/auth.decorators';
import { CreateProjectDto, ReorderProjectsDto, UpdateProjectDto } from './dto/project.dto';
import { ProjectsService } from './projects.service';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Projects')
/** Our works: the client projects shown on the website, with their case study and media. */
@Pages(['projects'])
@Controller('project')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Post('add')
  async create(@Body() dto: CreateProjectDto) {
    return ok('Project added successfully', await this.projects.create(dto));
  }

  @Public()
  @Get('all')
  async findAll(@Query() query: ListQueryDto, @Req() request: Partial<AuthRequest>) {
    return ok('Projects fetched successfully', await this.projects.findAll(query, !!request.user));
  }

  @Put('edit/:id')
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateProjectDto) {
    return ok('Project updated successfully', await this.projects.update(id, dto));
  }

  /** Website order: the ids in the order they should appear. */
  @Put('reorder')
  async reorder(@Body() dto: ReorderProjectsDto) {
    await this.projects.reorder(dto.ids);
    return ok('Order saved');
  }

  @Delete('delete/:id')
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.projects.remove(id);
    return ok('Project deleted successfully');
  }

  @Public()
  @Get('publication')
  async publication() {
    return ok('Project publication status', await this.projects.publication());
  }

  // Declared last so the static routes above take precedence over ':id'.
  @Public()
  @Get(':id')
  async findOne(@Param('id', ParseUUIDPipe) id: string, @Req() request: Partial<AuthRequest>) {
    return ok('Project fetched successfully', await this.projects.findOne(id, !!request.user));
  }
}
