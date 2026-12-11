import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { createClient } from '@supabase/supabase-js';
import {
  assertAdminEmailConfirmed,
  getAdminBootstrapConfig,
} from './admin-bootstrap.config';

async function promoteAdmin() {
  const config = getAdminBootstrapConfig();
  const supabase = createClient(config.supabaseUrl, config.supabaseSecretKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
  let authUser:
    | Awaited<
        ReturnType<typeof supabase.auth.admin.getUserById>
      >['data']['user']
    | null = null;
  for (let page = 1; ; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 1000,
    });
    if (error) {
      throw new Error('Could not verify the configured administrator account.');
    }

    const matches = data.users.filter(
      (user) => user.email?.trim().toLowerCase() === config.email,
    );
    if (matches.length > 1) {
      throw new Error('Multiple Supabase accounts match ADMIN_EMAIL.');
    }
    if (matches.length === 1) {
      authUser = matches[0];
      break;
    }
    if (data.users.length < 1000) {
      break;
    }
  }

  if (!authUser) {
    throw new Error(
      'Register the configured email through the app and confirm its inbox before promotion.',
    );
  }
  assertAdminEmailConfirmed(authUser, config.email);

  const prisma = new PrismaClient();
  try {
    const profile = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: { email: true },
    });
    if (!profile || profile.email.trim().toLowerCase() !== config.email) {
      throw new Error(
        'The confirmed account has no matching app profile; register it through the app first.',
      );
    }

    await prisma.user.update({
      where: { id: authUser.id },
      data: { role: 'admin' },
    });
    console.info('Administrator role granted to verified account.');
  } finally {
    await prisma.$disconnect();
  }
}

promoteAdmin().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : 'Admin promotion failed.',
  );
  process.exitCode = 1;
});
