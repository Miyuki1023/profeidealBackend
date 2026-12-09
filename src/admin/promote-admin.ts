import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { createClient } from '@supabase/supabase-js';
import { getAdminBootstrapConfig } from './admin-bootstrap.config';

async function promoteAdmin() {
  const config = getAdminBootstrapConfig();
  const supabase = createClient(
    config.supabaseUrl,
    config.supabasePublishableKey,
    {
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
    },
  );
  const { data, error } = await supabase.auth.signInWithPassword({
    email: config.email,
    password: config.password,
  });

  if (error || !data.user) {
    throw new Error(
      'Could not authenticate the existing account; register it first and verify ADMIN_EMAIL and ADMIN_PASSWORD.',
    );
  }

  const prisma = new PrismaClient();
  try {
    const user = await prisma.user.update({
      where: { id: data.user.id },
      data: { role: 'admin' },
      select: { email: true },
    });
    console.info(`Administrator role granted to ${user.email}.`);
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
