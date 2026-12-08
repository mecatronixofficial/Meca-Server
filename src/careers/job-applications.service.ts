import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppUrls } from '../common/app-urls';
import { applySearch, ListResult, paginate } from '../common/pagination';
import { MailService } from '../mail/mail.service';
import { detectFileType } from '../storage/file-type';
import { StorageService } from '../storage/storage.service';
import { CreateJobApplicationDto, JobApplicationQueryDto, UpdateJobApplicationDto } from './dto/job-application.dto';
import { JobApplication } from './entities/job-application.entity';
import { JobOpening } from './entities/job-opening.entity';

/** CVs are PDFs up to 5 MB. */
export const MAX_RESUME_BYTES = 5 * 1024 * 1024;
export const GENERAL_APPLICATION = 'General application';

@Injectable()
export class JobApplicationsService {
  constructor(
    @InjectRepository(JobApplication) private readonly applications: Repository<JobApplication>,
    @InjectRepository(JobOpening) private readonly openings: Repository<JobOpening>,
    private readonly storage: StorageService,
    private readonly mail: MailService,
    private readonly config: ConfigService,
    private readonly urls: AppUrls,
  ) {}

  /**
   * Saves an application (with its CV, if one was attached), then tells the team and thanks the
   * applicant. Email failures never fail the request: the application is already saved.
   */
  async create(dto: CreateJobApplicationDto, resume?: Express.Multer.File) {
    let roleTitle = GENERAL_APPLICATION;
    if (dto.job_opening_id) {
      const opening = await this.openings.findOneBy({ id: dto.job_opening_id });
      if (!opening?.is_active) throw new BadRequestException('This role is no longer open. You can still send a general application.');
      roleTitle = opening.title;
    }

    if (resume) {
      if (resume.size > MAX_RESUME_BYTES) throw new BadRequestException('Your CV must be 5 MB or smaller.');
      if (detectFileType(resume.buffer) !== 'application/pdf') throw new BadRequestException('Please attach your CV as a PDF.');
    }
    const [uploaded] = resume ? await this.storage.upload([resume], 'resumes') : [];

    const application = await this.applications.save(
      this.applications.create({
        job_opening_id: dto.job_opening_id ?? null,
        role_title: roleTitle,
        name: dto.name,
        email: dto.email,
        phone: dto.phone,
        city: dto.city ?? '',
        experience: dto.experience ?? '',
        notice_period: dto.notice_period ?? '',
        portfolio_url: dto.portfolio_url ?? '',
        resume_url: uploaded?.url ?? null,
        cover_letter: dto.cover_letter,
        status: 'new',
        notes: '',
      }),
    );

    const details = {
      applicationId: application.id,
      role: application.role_title,
      name: application.name,
      email: application.email,
      phone: application.phone,
      city: application.city,
      experience: application.experience,
      noticePeriod: application.notice_period,
      portfolioUrl: application.portfolio_url,
      resumeUrl: application.resume_url,
      coverLetter: application.cover_letter,
      timestamp: application.createdAt.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) + ' IST',
      adminUrl: this.urls.admin,
    };
    const adminEmail = this.config.get<string>('ADMIN_EMAIL');
    await Promise.all([
      adminEmail &&
        this.mail.trySend({
          to: adminEmail,
          subject: `New application: ${application.role_title} — ${application.name}`,
          template: 'jobApplication',
          data: details,
          replyTo: application.email,
        }),
      this.mail.trySend({
        to: application.email,
        subject: `We received your application — ${application.role_title}`,
        template: 'jobApplicationUser',
        data: details,
      }),
    ]);
    return application;
  }

  /** Newest first. */
  findAll(query: JobApplicationQueryDto): Promise<ListResult<JobApplication>> {
    const qb = this.applications.createQueryBuilder('a').orderBy('a.createdAt', 'DESC');
    if (query.status) qb.andWhere('a.status = :status', { status: query.status });
    if (query.job_opening_id) qb.andWhere('a.job_opening_id = :opening', { opening: query.job_opening_id });
    return paginate(applySearch(qb, ['a.name', 'a.email', 'a.phone', 'a.role_title', 'a.city'], query.search), query);
  }

  async findOne(id: string) {
    const application = await this.applications.findOneBy({ id });
    if (!application) throw new NotFoundException('Application not found');
    return application;
  }

  async update(id: string, dto: UpdateJobApplicationDto) {
    return this.applications.save(Object.assign(await this.findOne(id), dto));
  }

  /** Deletes the application and its CV. */
  async remove(id: string) {
    const application = await this.findOne(id);
    await this.applications.remove(application);
    await this.storage.removeQuietly([application.resume_url]);
  }

  async countNew() {
    return this.applications.countBy({ status: 'new' });
  }
}
