/**
 * Admin panel pages an admin can be given access to. Keep in sync with the Admin UI's src/lib/pages.ts.
 * The dashboard and "My account" are always available; superadmins always have every page.
 */
export const ADMIN_PAGES = [
  'enquiries',
  'applications',
  'previews',
  'reviews',
  'subscribers',
  'banners',
  'blogs',
  'projects',
  'meca-board',
  'tech',
  'clients',
  'team',
  'careers',
  'contact',
] as const;

export type AdminPage = (typeof ADMIN_PAGES)[number];
