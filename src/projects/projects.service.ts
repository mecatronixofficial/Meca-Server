import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { applySearch, ListQueryDto, ListResult, paginate } from '../common/pagination';
import { contentSlug } from '../common/content-slug';
import { Client } from '../clients/entities/client.entity';
import { Work } from '../works/entities/work.entity';
import { CreateProjectDto, UpdateProjectDto } from './dto/project.dto';
import { Project } from './entities/project.entity';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project) private readonly projects: Repository<Project>,
    @InjectRepository(Client) private readonly clients: Repository<Client>,
    @InjectRepository(Work) private readonly works: Repository<Work>,
  ) {}

  /** Only slugs are exposed, allowing the public site to suppress curated fallbacks without exposing draft content. */
  async publication() {
    const [projects, works] = await Promise.all([
      this.projects.find({ select: { project_name: true, is_active: true, work_id: true } }),
      this.works.find({ where: { is_active: false }, select: { id: true, title: true, project_id: true } }),
    ]);
    const hiddenSlugs = new Set(projects.filter(project => !project.is_active).map(project => contentSlug(project.project_name)));
    for (const work of works) {
      if (!work.project_id && !projects.some(project => project.work_id === work.id)) hiddenSlugs.add(contentSlug(work.title));
    }
    return { hiddenSlugs: [...hiddenSlugs] };
  }

  async create(dto: CreateProjectDto) {
    await this.assertReferences(dto);
    const saved = await this.projects.save(this.projects.create(dto));
    return this.findOne(saved.id);
  }

  findAll(query: ListQueryDto, includeHidden = true): Promise<ListResult<Project>> {
    const qb = this.withRelations(includeHidden).orderBy('p.createdAt', 'DESC');
    if (!includeHidden) qb.andWhere('p.is_active = :published', { published: true });
    return paginate(applySearch(qb, ['p.project_name', 'p.short_description', 'client.client_name'], query.search), query);
  }

  async findOne(id: string, includeHidden = true) {
    const project = await this.withRelations(includeHidden).where('p.id = :id', { id }).getOne();
    if (!project || (!includeHidden && !project.is_active)) throw new NotFoundException('Project not found');
    return project;
  }

  async update(id: string, dto: UpdateProjectDto) {
    await this.assertReferences(dto);
    const project = await this.projects.findOneBy({ id });
    if (!project) throw new NotFoundException('Project not found');
    await this.projects.save(Object.assign(project, dto));
    return this.findOne(id);
  }

  async remove(id: string) {
    const project = await this.projects.findOneBy({ id });
    if (!project) throw new NotFoundException('Project not found');
    await this.projects.remove(project);
  }

  /** Joins only public-safe client and work fields; client contact details are never exposed here. */
  private withRelations(includeHidden = true) {
    return this.projects
      .createQueryBuilder('p')
      .leftJoin('p.client', 'client')
      .addSelect(['client.id', 'client.client_name', 'client.companies'])
      .leftJoin('p.work', 'work', includeHidden ? undefined : 'work.is_active = :workPublished', { workPublished: true })
      .addSelect(['work.id', 'work.title']);
  }

  private async assertReferences(dto: Partial<CreateProjectDto>) {
    if (dto.client_id && !(await this.clients.existsBy({ id: dto.client_id }))) throw new BadRequestException('Invalid client reference');
    if (dto.work_id && !(await this.works.existsBy({ id: dto.work_id }))) throw new BadRequestException('Invalid work reference');
  }
}
