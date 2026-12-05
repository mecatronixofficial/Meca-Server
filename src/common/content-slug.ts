/** Same stable slug conversion used by the public website and admin catalog. */
export const contentSlug = (value: string) => value.toLowerCase().normalize('NFKD')
  .replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '').slice(0, 80) || 'item';
