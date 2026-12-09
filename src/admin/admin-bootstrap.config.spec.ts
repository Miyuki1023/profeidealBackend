import { getAdminBootstrapConfig } from './admin-bootstrap.config';

describe('getAdminBootstrapConfig', () => {
  const validEnv: NodeJS.ProcessEnv = {
    SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example',
    ADMIN_EMAIL: 'Admin@Example.com',
    ADMIN_PASSWORD: 'a-unique-password-longer-than-16',
  };

  it('normalizes the admin email', () => {
    expect(getAdminBootstrapConfig(validEnv).email).toBe('admin@example.com');
  });

  it('requires a strong one-time password', () => {
    expect(() =>
      getAdminBootstrapConfig({ ...validEnv, ADMIN_PASSWORD: 'too-short' }),
    ).toThrow(/at least 16 characters/);
  });

  it('requires all authentication values', () => {
    expect(() =>
      getAdminBootstrapConfig({ ...validEnv, ADMIN_EMAIL: undefined }),
    ).toThrow(/ADMIN_EMAIL/);
  });
});
