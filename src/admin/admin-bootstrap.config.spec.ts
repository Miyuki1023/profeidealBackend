import {
  assertAdminEmailConfirmed,
  getAdminBootstrapConfig,
} from './admin-bootstrap.config';

describe('getAdminBootstrapConfig', () => {
  const validEnv: NodeJS.ProcessEnv = {
    SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_SECRET_KEY: 'sb_secret_example',
    ADMIN_EMAIL: 'Admin@Example.com',
  };

  it('normalizes the admin email', () => {
    expect(getAdminBootstrapConfig(validEnv).email).toBe('admin@example.com');
  });

  it('requires the Supabase secret key', () => {
    expect(() =>
      getAdminBootstrapConfig({ ...validEnv, SUPABASE_SECRET_KEY: undefined }),
    ).toThrow(/SUPABASE_SECRET_KEY/);
  });

  it('requires all authentication values', () => {
    expect(() =>
      getAdminBootstrapConfig({ ...validEnv, ADMIN_EMAIL: undefined }),
    ).toThrow(/ADMIN_EMAIL/);
  });
});

describe('assertAdminEmailConfirmed', () => {
  it('accepts a confirmed user whose email matches the configured admin', () => {
    expect(() =>
      assertAdminEmailConfirmed(
        {
          email: 'admin@example.com',
          email_confirmed_at: '2026-12-10T12:00:00.000Z',
        },
        'admin@example.com',
      ),
    ).not.toThrow();
  });

  it('rejects an unconfirmed email', () => {
    expect(() =>
      assertAdminEmailConfirmed(
        { email: 'admin@example.com', email_confirmed_at: null },
        'admin@example.com',
      ),
    ).toThrow(/Confirm the ADMIN_EMAIL inbox/);
  });

  it('rejects a different account', () => {
    expect(() =>
      assertAdminEmailConfirmed(
        {
          email: 'other@example.com',
          email_confirmed_at: '2026-12-10T12:00:00.000Z',
        },
        'admin@example.com',
      ),
    ).toThrow(/does not match ADMIN_EMAIL/);
  });
});
