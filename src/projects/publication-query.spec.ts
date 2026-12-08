import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { ENTITIES } from '../database/entities';
import { Client } from '../clients/entities/client.entity';
import { Work } from '../works/entities/work.entity';
import { ProjectMedia } from './entities/project-media.entity';
import { Project } from './entities/project.entity';
import { ProjectsService } from './projects.service';

describe('publication SQL projection', () => {
  it.each([false, true])('keeps hidden linked works out of anonymous joins (authenticated=%s)', async includeHidden => {
    const source = new DataSource({ type: 'postgres', entities: ENTITIES });
    // Build real relation metadata without initializing a connection or reading a database.
    await (source as unknown as { buildMetadatas(): Promise<void> }).buildMetadatas();
    const projects = source.getRepository(Project);
    const qb = projects.createQueryBuilder('p');
    jest.spyOn(projects, 'createQueryBuilder').mockReturnValue(qb);
    jest.spyOn(qb, 'getMany').mockResolvedValue([]);
    const service = new ProjectsService(projects, source.getRepository(Client), source.getRepository(Work), source.getRepository(ProjectMedia));
    await service.findAll({}, includeHidden);
    const sql = qb.getSql();
    if (includeHidden) expect(sql).not.toContain('"work"."is_active" =');
    else { expect(sql).toContain('"work"."is_active" ='); expect(sql).toContain('"p"."is_active" ='); }
  });
});
