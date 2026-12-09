export interface AdminBootstrapConfig {
  supabaseUrl: string;
  supabasePublishableKey: string;
  email: string;
  password: string;
}

export function getAdminBootstrapConfig(
  env: NodeJS.ProcessEnv = process.env,
): AdminBootstrapConfig {
  const supabaseUrl = env.SUPABASE_URL?.trim();
  const supabasePublishableKey = env.SUPABASE_PUBLISHABLE_KEY?.trim();
  const email = env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = env.ADMIN_PASSWORD;

  if (!supabaseUrl || !supabasePublishableKey || !email || !password) {
    throw new Error(
      'Set SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, ADMIN_EMAIL and ADMIN_PASSWORD in the local environment.',
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('ADMIN_EMAIL must be a valid email address.');
  }

  if (password.length < 16) {
    throw new Error('ADMIN_PASSWORD must contain at least 16 characters.');
  }

  return { supabaseUrl, supabasePublishableKey, email, password };
}
