export interface AdminBootstrapConfig {
  supabaseUrl: string;
  supabaseSecretKey: string;
  email: string;
}

export function getAdminBootstrapConfig(
  env: NodeJS.ProcessEnv = process.env,
): AdminBootstrapConfig {
  const supabaseUrl = env.SUPABASE_URL?.trim();
  const supabaseSecretKey = env.SUPABASE_SECRET_KEY?.trim();
  const email = env.ADMIN_EMAIL?.trim().toLowerCase();

  if (!supabaseUrl || !supabaseSecretKey || !email) {
    throw new Error(
      'Set SUPABASE_URL, SUPABASE_SECRET_KEY and ADMIN_EMAIL in the local environment.',
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('ADMIN_EMAIL must be a valid email address.');
  }

  return { supabaseUrl, supabaseSecretKey, email };
}

export function assertAdminEmailConfirmed(
  user: { email?: string; email_confirmed_at?: string | null },
  expectedEmail: string,
): void {
  if (user.email?.trim().toLowerCase() !== expectedEmail) {
    throw new Error('The authenticated account does not match ADMIN_EMAIL.');
  }

  if (!user.email_confirmed_at) {
    throw new Error(
      'Confirm the ADMIN_EMAIL inbox before granting the administrator role.',
    );
  }
}
