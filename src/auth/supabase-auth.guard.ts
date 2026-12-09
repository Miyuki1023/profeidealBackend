import {
  CanActivate,
  ExecutionContext,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { verifyCredentials } from '@supabase/server/core';
import type { Request } from 'express';
import { PrismaService } from '../database/prisma.service';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';

type AuthenticatedRequest = Request & { user: AuthenticatedUser };

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1] ?? null;
    const apiKey = request.headers.apikey;
    const url = this.config.getOrThrow<string>('SUPABASE_URL');

    const { data: auth, error } = await verifyCredentials(
      {
        token,
        apikey: Array.isArray(apiKey) ? (apiKey[0] ?? null) : (apiKey ?? null),
      },
      {
        auth: 'user',
        issuer: `${url.replace(/\/$/, '')}/auth/v1`,
        env: {
          url,
          jwks: new URL(this.config.getOrThrow<string>('SUPABASE_JWKS_URL')),
        },
      },
    );

    if (error) {
      if (error.status >= 500) {
        throw new InternalServerErrorException(error.message);
      }
      throw new UnauthorizedException('La sesión no es válida o ha expirado');
    }

    const claims = auth.userClaims;
    if (!claims?.id) {
      throw new UnauthorizedException(
        'La sesión no contiene un usuario válido',
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: claims.id },
      select: { id: true, email: true, role: true },
    });
    if (!user) {
      throw new UnauthorizedException(
        'El perfil de usuario no está disponible',
      );
    }

    request.user = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };
    return true;
  }
}
