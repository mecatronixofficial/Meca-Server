import { ConflictException } from '@nestjs/common';
import { ProjectMedia } from './entities/project-media.entity';
import { Project } from './entities/project.entity';
import { ProjectsService } from './projects.service';

/** In-memory stand-in for the transaction manager: enough for slug and media rules. */
function setup(existing: Partial<Project>[] = [], media: Partial<ProjectMedia>[] = []) {
  const projects = existing.map((p) => ({ ...p })) as Project[];
  const mediaRows = media.map((m) => ({ ...m })) as ProjectMedia[];
  const matches = (row: Record<string, unknown>, where: Record<string, unknown>) =>
    Object.entries(where).every(([key, value]) =>
      value && typeof value === 'object' && '_type' in value && (value as { _type: string })._type === 'not'
        ? row[key] !== (value as unknown as { _value: unknown })._value
        : row[key] === value,
    );
  const table = (entity: unknown) => (entity === Project ? projects : mediaRows) as unknown as Record<string, unknown>[];
  const manager = {
    existsBy: (entity: unknown, where: Record<string, unknown>) => Promise.resolve(table(entity).some((row) => matches(row, where))),
    findOneBy: (entity: unknown, where: Record<string, unknown>) => Promise.resolve(table(entity).find((row) => matches(row, where)) ?? null),
    create: (_: unknown, data: object) => ({ ...data }),
    save: (row: Project) => {
      if (!row.id) {
        row.id = `id-${projects.length + 1}`;
        projects.push(row);
      }
      return Promise.resolve(row);
    },
    upsert: (_: unknown, row: ProjectMedia) => {
      const at = mediaRows.findIndex((m) => m.slug === row.slug);
      if (at >= 0) mediaRows[at] = row;
      else mediaRows.push(row);
      return Promise.resolve();
    },
    delete: (entity: unknown, where: Record<string, unknown>) => {
      const rows = table(entity);
      for (let i = rows.length - 1; i >= 0; i--) if (matches(rows[i], where)) rows.splice(i, 1);
      return Promise.resolve();
    },
    update: (entity: unknown, where: Record<string, unknown>, patch: object) => {
      table(entity)
        .filter((row) => matches(row, where))
        .forEach((row) => Object.assign(row, patch));
      return Promise.resolve();
    },
    createQueryBuilder: () => ({
      select: () => ({ getRawOne: () => Promise.resolve({ max: Math.max(0, ...projects.map((p) => p.position ?? 0)) }) }),
    }),
  };
  const repo = {
    manager: { transaction: (fn: (m: typeof manager) => Promise<unknown>) => fn(manager) },
    existsBy: () => Promise.resolve(true),
  };
  const service = new ProjectsService(repo as never, repo as never, repo as never, {} as never);
  jest.spyOn(service, 'findOne').mockImplementation((id) => Promise.resolve(projects.find((p) => p.id === id) as never));
  return { service, projects, mediaRows };
}

describe('ProjectsService (Our works)', () => {
  it('makes the web address from the name, adding a number when it is taken', async () => {
    const { service, projects } = setup([{ id: 'a', slug: 'sri-textiles', position: 3 }]);
    await service.create({ project_name: 'Sri Textiles', short_description: 'x' });
    expect(projects[1].slug).toBe('sri-textiles-2');
    expect(projects[1].position).toBe(4);
  });

  it('refuses a web address another project uses', async () => {
    const { service } = setup([
      { id: 'a', slug: 'taken' },
      { id: 'b', slug: 'mine' },
    ]);
    await expect(service.update('b', { slug: 'taken' })).rejects.toBeInstanceOf(ConflictException);
  });

  it('saves media with the project and uses the first screenshot as the card image', async () => {
    const { service, projects, mediaRows } = setup();
    await service.create({ project_name: 'Acme', short_description: 'x', images: [{ src: 'https://cdn/a.png', alt: 'A' }] });
    expect(projects[0].project_image).toBe('https://cdn/a.png');
    expect(mediaRows).toEqual([{ slug: 'acme', images: [{ src: 'https://cdn/a.png', alt: 'A' }], videos: [] }]);
  });

  it('moves screenshots and videos when the web address changes', async () => {
    const { service, mediaRows } = setup([{ id: 'a', slug: 'old-name' }], [{ slug: 'old-name', images: [{ src: 's', alt: '' }], videos: [] }]);
    await service.update('a', { slug: 'new-name' });
    expect(mediaRows.map((m) => m.slug)).toEqual(['new-name']);
  });

  it('keeps saved videos when only screenshots are sent', async () => {
    const video = { src: 'v.mp4', title: 'Demo' };
    const { service, mediaRows } = setup([{ id: 'a', slug: 'acme' }], [{ slug: 'acme', images: [], videos: [video] }]);
    await service.update('a', { images: [{ src: 'i.png', alt: '' }] });
    expect(mediaRows[0].videos).toEqual([video]);
  });
});
