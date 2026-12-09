import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient } from '@supabase/supabase-js';

@Injectable()
export class SupabaseService {
  readonly authClient: ReturnType<typeof createClient>;
  readonly adminClient: ReturnType<typeof createClient>;

  constructor(config: ConfigService) {
    const url = config.getOrThrow<string>('SUPABASE_URL');
    const options = {
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
    };

    this.authClient = createClient(
      url,
      config.getOrThrow<string>('SUPABASE_PUBLISHABLE_KEY'),
      options,
    );
    this.adminClient = createClient(
      url,
      config.getOrThrow<string>('SUPABASE_SECRET_KEY'),
      options,
    );
  }
}
