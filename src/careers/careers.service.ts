import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { applySearch, ListQueryDto, ListResult, paginate } from '../common/pagination';
import { CreateJobOpeningDto, UpdateJobOpeningDto } from './dto/job-opening.dto';
import { JobOpening } from './entities/job-opening.entity';

/**
 * Drops blank lines from the bullet lists, and keeps an explicit null out of the
 * NOT NULL text columns (type/location fall back to their defaults, experience to blank).
 */
const clean = <T extends Partial<CreateJobOpeningDto>>(dto: T): T => {
  const out = { ...dto };
  if (out.type === null) delete out.type;
  if (out.location === null) delete out.location;
  if (out.experience === null) out.experience = '';
  for (const key of ['responsibilities', 'requirements', 'nice_to_have'] as const) {
    if (out[key]) out[key] = out[key].filter(Boolean);
  }
  return out;
};

@Injectable()
export class CareersService {
  constructor(@InjectRepository(JobOpening) private readonly openings: Repository<JobOpening>) {}

  create(dto: CreateJobOpeningDto) {
    return this.openings.save(this.openings.create(clean(dto)));
  }

  /** In display order. `activeOnly` is what the public website sees. */
  findAll(query: ListQueryDto, activeOnly = false): Promise<ListResult<JobOpening>> {
    const qb = this.openings.createQueryBuilder('j').orderBy('j.position', 'ASC').addOrderBy('j.createdAt', 'ASC');
    if (activeOnly) qb.where('j.is_active = true');
    return paginate(applySearch(qb, ['j.title', 'j.team'], query.search), query);
  }

  async findOne(id: string) {
    const opening = await this.openings.findOneBy({ id });
    if (!opening) throw new NotFoundException('Job opening not found');
    return opening;
  }

  async update(id: string, dto: UpdateJobOpeningDto) {
    return this.openings.save(Object.assign(await this.findOne(id), clean(dto)));
  }

  async remove(id: string) {
    await this.openings.remove(await this.findOne(id));
  }
}
