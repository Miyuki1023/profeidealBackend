import { getPrismaDatasourceUrl } from './prisma.service';

describe('getPrismaDatasourceUrl', () => {
  it('disables prepared statements for Supabase pooler connections', () => {
    const result = getPrismaDatasourceUrl(
      'postgresql://user:password@aws-0-region.pooler.supabase.com:6543/postgres?sslmode=require',
    );

    expect(result).toBe(
      'postgresql://user:password@aws-0-region.pooler.supabase.com:6543/postgres?sslmode=require&pgbouncer=true',
    );
  });

  it('leaves direct Postgres connections unchanged', () => {
    const databaseUrl =
      'postgresql://user:password@db.example.com:5432/postgres?sslmode=require';

    expect(getPrismaDatasourceUrl(databaseUrl)).toBe(databaseUrl);
  });

  it('returns undefined when no database URL is configured', () => {
    expect(getPrismaDatasourceUrl(undefined)).toBeUndefined();
  });
});
