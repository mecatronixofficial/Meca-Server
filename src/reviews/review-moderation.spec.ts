import { ReviewsService } from './reviews.service';
import type { Repository } from 'typeorm';
import type { Review } from './entities/review.entity';
import type { ClientsService } from '../clients/clients.service';
const dto = { user_name: 'Visitor', user_email: 'claimed@example.com', company_name: 'Known company', rating: 5, comment: 'Claimed review' };
describe('public review moderation', () => {
  it('does not auto-publish an anonymous submission that claims a known client identity', async () => {
    const clients = { isKnownClient: jest.fn(() => Promise.resolve(true)) };
    const repository = { create: (value: unknown) => value, save: (value: unknown) => Promise.resolve(value) };
    const service = new ReviewsService(repository as Repository<Review>, clients as unknown as ClientsService);
    await expect(service.create(dto, false)).resolves.toMatchObject({is_verified:false});
    expect(clients.isKnownClient).not.toHaveBeenCalled();
  });
  it('retains known-client verification for authenticated admin submissions', async () => {
    const clients = { isKnownClient: jest.fn(() => Promise.resolve(true)) };
    const repository = { create: (value: unknown) => value, save: (value: unknown) => Promise.resolve(value) };
    const service = new ReviewsService(repository as Repository<Review>, clients as unknown as ClientsService);
    await expect(service.create(dto, true)).resolves.toMatchObject({is_verified:true});
  });
});
