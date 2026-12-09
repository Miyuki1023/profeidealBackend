import {
  BadRequestException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { MailService } from '../mail/mail.service';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { SupabaseService } from '../supabase/supabase.service';

describe('AuthService', () => {
  let service: AuthService;
  let usersService: jest.Mocked<Partial<UsersService>>;
  let mailService: { sendPasswordResetCode: jest.Mock };
  let configService: { get: jest.Mock };
  let supabase: {
    adminClient: {
      auth: {
        admin: {
          createUser: jest.Mock;
          deleteUser: jest.Mock;
          updateUserById: jest.Mock;
        };
      };
    };
    authClient: {
      auth: { signInWithPassword: jest.Mock };
    };
  };

  beforeEach(() => {
    usersService = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      setResetCode: jest.fn(),
      markResetCodeVerified: jest.fn(),
      completePasswordReset: jest.fn(),
      getProfileWithStats: jest.fn(),
    };
    mailService = {
      sendPasswordResetCode: jest.fn().mockResolvedValue(undefined),
    };
    configService = { get: jest.fn().mockReturnValue(15) };
    supabase = {
      adminClient: {
        auth: {
          admin: {
            createUser: jest.fn(),
            deleteUser: jest.fn().mockResolvedValue({ error: null }),
            updateUserById: jest.fn().mockResolvedValue({ error: null }),
          },
        },
      },
      authClient: {
        auth: { signInWithPassword: jest.fn() },
      },
    };

    service = new AuthService(
      usersService as UsersService,
      mailService as unknown as MailService,
      configService as unknown as ConfigService,
      supabase as unknown as SupabaseService,
    );
  });

  it('registers a Supabase user and returns the verified session token', async () => {
    const id = 'c0a80123-4567-489a-9abc-123456789abc';
    const profile = {
      id,
      nombre: 'Ana García',
      email: 'ana@example.com',
      role: 'student',
      carrera: 'Sistemas',
      universidad: 'UNI',
      bio: '',
      fechaRegistro: new Date('2026-01-01'),
    };
    supabase.adminClient.auth.admin.createUser.mockResolvedValue({
      data: { user: { id } },
      error: null,
    });
    (usersService.create as jest.Mock).mockResolvedValue(profile);
    supabase.authClient.auth.signInWithPassword.mockResolvedValue({
      data: {
        user: { id },
        session: { access_token: 'supabase-access-token' },
      },
      error: null,
    });

    const result = await service.register({
      nombre: 'Ana García',
      email: 'ANA@example.com',
      password: 'password123',
      carrera: 'Sistemas',
      universidad: 'UNI',
    });

    expect(supabase.adminClient.auth.admin.createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'ana@example.com',
        email_confirm: true,
      }),
    );
    expect(result).toMatchObject({
      access_token: 'supabase-access-token',
      user: { id, nombre: 'Ana García', email: 'ana@example.com' },
    });
  });

  it('rejects duplicate Supabase accounts', async () => {
    supabase.adminClient.auth.admin.createUser.mockResolvedValue({
      data: { user: null },
      error: { code: 'user_already_exists', message: 'User already exists' },
    });

    await expect(
      service.register({
        nombre: 'Ana',
        email: 'ana@example.com',
        password: 'password123',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects invalid login credentials', async () => {
    supabase.authClient.auth.signInWithPassword.mockResolvedValue({
      data: { user: null, session: null },
      error: { message: 'Invalid login credentials' },
    });

    await expect(
      service.login({ email: 'ana@example.com', password: 'wrong' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('verifies and resets password through Supabase, then clears the code', async () => {
    const id = 'c0a80123-4567-489a-9abc-123456789abc';
    const code = '482910';
    const codeHash = await bcrypt.hash(code, 10);
    const resetUser = {
      id,
      email: 'ana@example.com',
      resetPasswordCodeHash: codeHash,
      resetPasswordExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
      resetPasswordVerified: false,
    };
    (usersService.findByEmail as jest.Mock).mockResolvedValue(resetUser);
    (usersService.markResetCodeVerified as jest.Mock).mockImplementation(() => {
      resetUser.resetPasswordVerified = true;
    });

    const verify = await service.verifyCode({ email: 'ana@example.com', code });
    expect(verify.verified).toBe(true);
    expect(usersService.markResetCodeVerified).toHaveBeenCalledWith(id);

    await service.resetPassword({
      email: 'ana@example.com',
      code,
      newPassword: 'newSecurePassword123',
    });
    expect(supabase.adminClient.auth.admin.updateUserById).toHaveBeenCalledWith(
      id,
      { password: 'newSecurePassword123' },
    );
    expect(usersService.completePasswordReset).toHaveBeenCalledWith(id);
  });

  it('rejects expired password reset codes', async () => {
    const codeHash = await bcrypt.hash('482910', 10);
    (usersService.findByEmail as jest.Mock).mockResolvedValue({
      id: 'c0a80123-4567-489a-9abc-123456789abc',
      email: 'ana@example.com',
      resetPasswordCodeHash: codeHash,
      resetPasswordExpiresAt: new Date(Date.now() - 60 * 1000),
      resetPasswordVerified: false,
    });

    await expect(
      service.verifyCode({ email: 'ana@example.com', code: '482910' }),
    ).rejects.toThrow(BadRequestException);
  });
});
