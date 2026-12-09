import { validateEnv } from './env.validation';

describe('validateEnv', () => {
  const validConfig = {
    NODE_ENV: 'development',
    PORT: '4000',
    DATABASE_URL: 'postgresql://postgres:example@localhost:5432/profeideal',
    SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example',
    SUPABASE_SECRET_KEY: 'sb_secret_example',
    SUPABASE_JWKS_URL:
      'https://example.supabase.co/auth/v1/.well-known/jwks.json',
    CORS_ORIGIN: 'http://localhost:3000',
  };

  it('should accept a valid environment configuration', () => {
    const result = validateEnv(validConfig);
    expect(result.PORT).toBe(4000);
    expect(result.DATABASE_URL).toBe(validConfig.DATABASE_URL);
  });

  it('should reject missing DATABASE_URL', () => {
    const config = { ...validConfig, DATABASE_URL: '' };
    expect(() => validateEnv(config)).toThrow(/DATABASE_URL/);
  });

  it('should reject a missing Supabase secret key', () => {
    const config = { ...validConfig, SUPABASE_SECRET_KEY: '' };
    expect(() => validateEnv(config)).toThrow();
  });
});
