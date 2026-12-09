const databaseUrl = process.env.TEST_DATABASE_URL;
if (!databaseUrl) {
  throw new Error(
    'Set TEST_DATABASE_URL to a dedicated local PostgreSQL test database before running E2E tests.',
  );
}

const databaseHost = new URL(databaseUrl).hostname;
if (!['localhost', '127.0.0.1', '::1'].includes(databaseHost)) {
  throw new Error(
    'E2E tests only accept a local PostgreSQL database to prevent modifying a remote database.',
  );
}

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = databaseUrl;
process.env.SUPABASE_URL = 'https://test-project.supabase.co';
process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test';
process.env.SUPABASE_SECRET_KEY = 'sb_secret_test';
process.env.SUPABASE_JWKS_URL =
  'https://test-project.supabase.co/auth/v1/.well-known/jwks.json';
process.env.CORS_ORIGIN = 'http://localhost:3000';
