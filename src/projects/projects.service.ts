import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Not, Repository } from 'typeorm';
import { applySearch, ListQueryDto, ListResult, paginate } from '../common/pagination';
import { contentSlug } from '../common/content-slug';
import { Client } from '../clients/entities/client.entity';
import { Work } from '../works/entities/work.entity';
import { CreateProjectDto, UpdateProjectDto } from './dto/project.dto';
import { ProjectMedia, type ProjectVideo, type Screenshot } from './entities/project-media.entity';
import { Project } from './entities/project.entity';

/** A project as returned by the API: with its screenshots and videos. */
export type ProjectWithMedia = Project & { images: Screenshot[]; videos: ProjectVideo[] };

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project) private readonly projects: Repository<Project>,
    @InjectRepository(Client) private readonly clients: Repository<Client>,
    @InjectRepository(Work) private readonly works: Repository<Work>,
    @InjectRepository(ProjectMedia) private readonly media: Repository<ProjectMedia>,
  ) {}

  /** Only slugs are exposed, allowing the public site to suppress curated fallbacks without exposing draft content. */
  async publication() {
    const [projects, works] = await Promise.all([
      this.projects.find({ select: { slug: true, is_active: true, work_id: true } }),
      this.works.find({ where: { is_active: false }, select: { id: true, title: true, project_id: true } }),
    ]);
    const hiddenSlugs = new Set(projects.filter((project) => !project.is_active).map((project) => project.slug));
    for (const work of works) {
      if (!work.project_id && !projects.some((project) => project.work_id === work.id)) hiddenSlugs.add(contentSlug(work.title));
    }
    return { hiddenSlugs: [...hiddenSlugs] };
  }

  async create(dto: CreateProjectDto) {
    await this.assertReferences(dto);
    const id = await this.projects.manager.transaction(async (manager) => {
      const slug = dto.slug ? await this.assertSlugFree(dto.slug, undefined, manager) : await this.uniqueSlug(dto.project_name, manager);
      const position = dto.position ?? (await this.nextPosition(manager));
      const { images, videos, ...fields } = dto;
      const project = manager.create(Project, { ...fields, slug, position, project_image: images?.[0]?.src ?? dto.project_image ?? '' });
      const saved = await manager.save(project);
      if (images || videos) await this.saveMedia(manager, slug, images, videos);
      return saved.id;
    });
    return this.findOne(id);
  }

  async findAll(query: ListQueryDto, includeHidden = true): Promise<ListResult<ProjectWithMedia>> {
    const qb = this.withRelations(includeHidden).orderBy('p.position', 'ASC').addOrderBy('p.createdAt', 'DESC');
    if (!includeHidden) qb.andWhere('p.is_active = :published', { published: true });
    const result = await paginate(
      applySearch(qb, ['p.project_name', 'p.short_description', 'p.industry', 'client.client_name'], query.search),
      query,
    );
    if (Array.isArray(result)) return this.withMedia(result);
    return { ...result, items: await this.withMedia(result.items) };
  }

  async findOne(id: string, includeHidden = true): Promise<ProjectWithMedia> {
    const project = await this.withRelations(includeHidden).where('p.id = :id', { id }).getOne();
    if (!project || (!includeHidden && !project.is_active)) throw new NotFoundException('Project not found');
    return (await this.withMedia([project]))[0];
  }

  async update(id: string, dto: UpdateProjectDto) {
    await this.assertReferences(dto);
    await this.projects.manager.transaction(async (manager) => {
      const project = await manager.findOneBy(Project, { id });
      if (!project) throw new NotFoundException('Project not found');
      const { images, videos, ...fields } = dto;

      const oldSlug = project.slug;
      if (fields.slug && fields.slug !== oldSlug) {
        await this.assertSlugFree(fields.slug, id, manager);
        await this.moveMedia(manager, oldSlug, fields.slug);
      }
      Object.assign(project, fields);
      if (images) project.project_image = images[0]?.src ?? '';
      await manager.save(project);
      if (images || videos) await this.saveMedia(manager, project.slug, images, videos);
    });
    return this.findOne(id);
  }

  /** Sets the website order: the given ids get positions 1, 2, 3… */
  async reorder(ids: string[]) {
    const found = await this.projects.countBy({ id: In(ids) });
    if (found !== new Set(ids).size) throw new BadRequestException('Some projects were not found. Reload and try again.');
    await this.projects.manager.transaction(async (manager) => {
      for (const [index, id] of ids.entries()) await manager.update(Project, { id }, { position: index + 1 });
    });
  }

  async remove(id: string) {
    const project = await this.projects.findOneBy({ id });
    if (!project) throw new NotFoundException('Project not found');
    await this.projects.manager.transaction(async (manager) => {
      await manager.remove(project);
      await manager.delete(ProjectMedia, { slug: project.slug });
    });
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

  private async withMedia(projects: Project[]): Promise<ProjectWithMedia[]> {
    const entries = projects.length ? await this.media.findBy({ slug: In(projects.map((project) => project.slug)) }) : [];
    const bySlug = new Map(entries.map((entry) => [entry.slug, entry]));
    return projects.map((project) =>
      Object.assign(project, { images: bySlug.get(project.slug)?.images ?? [], videos: bySlug.get(project.slug)?.videos ?? [] }),
    );
  }

  private async saveMedia(manager: EntityManager, slug: string, images?: Screenshot[], videos?: ProjectVideo[]) {
    const current = await manager.findOneBy(ProjectMedia, { slug });
    await manager.upsert(ProjectMedia, { slug, images: images ?? current?.images ?? [], videos: videos ?? current?.videos ?? [] }, ['slug']);
  }

  /** Keeps screenshots and videos with a project when its web address changes. */
  private async moveMedia(manager: EntityManager, from: string, to: string) {
    const entry = await manager.findOneBy(ProjectMedia, { slug: from });
    if (!entry) return;
    // Media saved earlier under the new address belongs to no project (the address is free), so it is replaced.
    await manager.delete(ProjectMedia, { slug: to });
    await manager.update(ProjectMedia, { slug: from }, { slug: to });
  }

  private async uniqueSlug(name: string, manager: EntityManager) {
    const base = contentSlug(name).slice(0, 74);
    for (let n = 1; n < 1000; n++) {
      const slug = n === 1 ? base : `${base}-${n}`;
      if (!(await manager.existsBy(Project, { slug }))) return slug;
    }
    throw new ConflictException('Could not make a unique web address for this project. Enter one yourself.');
  }

  private async assertSlugFree(slug: string, exceptId: string | undefined, manager: EntityManager) {
    const taken = await manager.existsBy(Project, exceptId ? { slug, id: Not(exceptId) } : { slug });
    if (taken) throw new ConflictException(`Another project already uses the web address /work/${slug}. Choose a different one.`);
    return slug;
  }

  private async nextPosition(manager: EntityManager) {
    const { max } = (await manager.createQueryBuilder(Project, 'p').select('MAX(p.position)', 'max').getRawOne<{ max: number | null }>()) ?? {
      max: 0,
    };
    return (max ?? 0) + 1;
  }

  private async assertReferences(dto: Partial<CreateProjectDto>) {
    if (dto.client_id && !(await this.clients.existsBy({ id: dto.client_id }))) throw new BadRequestException('Invalid client reference');
    if (dto.work_id && !(await this.works.existsBy({ id: dto.work_id }))) throw new BadRequestException('Invalid work reference');
  }
}
