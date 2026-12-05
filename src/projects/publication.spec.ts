import { ProjectsController } from './projects.controller';
import { ProjectsService } from './projects.service';
import { WorksController } from '../works/works.controller';
import { BannersController } from '../banners/banners.controller';
import { ProjectMediaController } from './project-media.controller';
import type { AuthRequest } from '../common/guards/jwt-auth.guard';

const admin = { user: { id: 'isolated-admin' } } as Partial<AuthRequest>;
describe('anonymous publication boundaries', () => {
  it.each([
    ['projects', ProjectsController], ['works', WorksController], ['banners', BannersController],
  ] as const)('separates published %s from authenticated admin reads', async (_label, Controller) => {
    const findAll = jest.fn((_query, includeHidden) => Promise.resolve(includeHidden ? ['draft', 'published'] : ['published']));
    const controller = new (Controller as typeof ProjectsController)({ findAll } as unknown as ProjectsService);
    await controller.findAll({}, {}); expect(findAll).toHaveBeenLastCalledWith({}, false);
    await controller.findAll({}, admin); expect(findAll).toHaveBeenLastCalledWith({}, true);
  });
  it('checks publication when an anonymous visitor requests a project by id', async () => {
    const findOne = jest.fn(() => Promise.resolve({}));
    const controller = new ProjectsController({ findOne } as unknown as ProjectsService);
    await controller.findOne('project-id', {}); expect(findOne).toHaveBeenCalledWith('project-id', false);
    await controller.findOne('project-id', admin); expect(findOne).toHaveBeenLastCalledWith('project-id', true);
  });
  it('does not return saved media for a hidden slug to anonymous readers', async () => {
    const media = { find: () => Promise.resolve([{slug:'hidden',images:['private-image']},{slug:'published',images:['public-image']}]) };
    const projects = { publication: () => Promise.resolve({hiddenSlugs:['hidden']}) };
    const controller = new ProjectMediaController(media as never, {} as never, {} as never, {} as never, projects as never);
    const anonymous = await controller.list({}); expect(anonymous.data?.map(entry => entry.slug)).toEqual(['published']);
    const authenticated = await controller.list(admin); expect(authenticated.data).toHaveLength(2);
  });
});
