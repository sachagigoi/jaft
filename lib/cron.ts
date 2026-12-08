import { timingSafeEqual } from 'node:crypto';

/** Vercel Cron envoie `Authorization: Bearer $CRON_SECRET`. */
export function isCronRequest(req: Request): boolean {
  const secret = process.env.CRON_SECRET ?? '';
  const header = req.headers.get('authorization') ?? '';
  const expected = `Bearer ${secret}`;
  return !!secret && header.length === expected.length && timingSafeEqual(Buffer.from(header), Buffer.from(expected));
}
