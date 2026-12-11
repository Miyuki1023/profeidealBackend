import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  InternalServerErrorException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { randomInt } from 'crypto';
import { MailService } from '../mail/mail.service';
import { SupabaseService } from '../supabase/supabase.service';
import { UsersService } from '../users/users.service';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifyCodeDto } from './dto/verify-code.dto';
import { LoginAuthDto } from './login-auth.dto';
import { RegisterAuthDto } from './register-auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
    private readonly supabase: SupabaseService,
  ) {}

  private buildAuthResponse(
    accessToken: string,
    user: {
      id: string;
      nombre: string;
      email: string;
      role?: string;
      carrera?: string;
      universidad?: string;
      bio?: string;
      fechaRegistro?: Date;
    },
  ) {
    const role = user.role ?? 'student';

    return {
      access_token: accessToken,
      user: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        role,
        carrera: user.carrera ?? '',
        universidad: user.universidad ?? '',
        bio: user.bio ?? '',
        fechaRegistro: user.fechaRegistro,
      },
    };
  }

  async register(registerDto: RegisterAuthDto) {
    const email = registerDto.email.toLowerCase().trim();
    const { data, error } = await this.supabase.authClient.auth.signUp({
      email,
      password: registerDto.password,
      options: {
        data: {
          nombre: registerDto.nombre.trim(),
          carrera: registerDto.carrera?.trim() ?? '',
          universidad: registerDto.universidad?.trim() ?? '',
        },
      },
    });
    if (error) {
      if (error.code === 'over_email_send_rate_limit') {
        throw new HttpException(
          'Se alcanzó el límite temporal de correos de confirmación. Intenta registrarte más tarde.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      if (/already|exists/i.test(`${error.code} ${error.message}`)) {
        throw new ConflictException('El correo electrónico ya está registrado');
      }
      throw new InternalServerErrorException(
        'No se pudo crear la cuenta en el proveedor de autenticación',
      );
    }
    if (!data.user) {
      throw new InternalServerErrorException(
        'El proveedor de autenticación no devolvió el usuario creado',
      );
    }

    let createdUser: Awaited<ReturnType<UsersService['create']>>;
    try {
      createdUser = await this.usersService.create({
        id: data.user.id,
        nombre: registerDto.nombre.trim(),
        email,
        carrera: registerDto.carrera?.trim(),
        universidad: registerDto.universidad?.trim(),
      });
    } catch (error) {
      const { error: cleanupError } =
        await this.supabase.adminClient.auth.admin.deleteUser(data.user.id);
      if (cleanupError) {
        throw new InternalServerErrorException(
          'La cuenta de autenticación se creó, pero no se pudo guardar el perfil ni revertir la cuenta',
        );
      }
      throw error;
    }

    if (data.session) {
      return this.buildAuthResponse(data.session.access_token, createdUser);
    }

    return {
      access_token: null,
      user: {
        id: createdUser.id,
        nombre: createdUser.nombre,
        email: createdUser.email,
        role: createdUser.role ?? 'student',
        carrera: createdUser.carrera ?? '',
        universidad: createdUser.universidad ?? '',
        bio: createdUser.bio ?? '',
        fechaRegistro: createdUser.fechaRegistro,
      },
      confirmationRequired: true,
      message:
        'Cuenta creada. Revisa tu correo y confirma la dirección antes de iniciar sesión.',
    };
  }

  async login(loginDto: LoginAuthDto) {
    const { data, error } =
      await this.supabase.authClient.auth.signInWithPassword({
        email: loginDto.email.toLowerCase().trim(),
        password: loginDto.password,
      });
    if (error || !data.session || !data.user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const user = await this.usersService.findById(data.user.id);
    if (!user) {
      throw new UnauthorizedException(
        'El perfil de usuario no está disponible',
      );
    }
    return this.buildAuthResponse(data.session.access_token, user);
  }

  getMe(userId: string) {
    return this.usersService.getProfileWithStats(userId);
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const genericResponse = {
      message:
        'Si el correo está registrado, enviamos un código de verificación.',
    };

    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      return genericResponse;
    }

    const code = String(randomInt(100000, 1000000));
    const codeHash = await bcrypt.hash(code, 10);
    const ttlMinutes = this.configService.get<number>(
      'PASSWORD_RESET_CODE_TTL_MINUTES',
      15,
    );
    const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

    await this.usersService.setResetCode(user.id, codeHash, expiresAt);

    await this.mailService.sendPasswordResetCode({
      to: user.email,
      nombre: user.nombre,
      code,
      ttlMinutes,
    });

    return genericResponse;
  }

  async verifyCode(dto: VerifyCodeDto) {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user || !user.resetPasswordCodeHash || !user.resetPasswordExpiresAt) {
      throw new BadRequestException('Código inválido o expirado');
    }

    if (user.resetPasswordExpiresAt.getTime() < Date.now()) {
      throw new BadRequestException('El código de verificación ha expirado');
    }

    const valid = await bcrypt.compare(dto.code, user.resetPasswordCodeHash);
    if (!valid) {
      throw new BadRequestException('Código inválido o expirado');
    }

    await this.usersService.markResetCodeVerified(user.id);
    return { verified: true, message: 'Código verificado correctamente' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.usersService.findByEmail(dto.email);
    if (
      !user ||
      !user.resetPasswordCodeHash ||
      !user.resetPasswordExpiresAt ||
      !user.resetPasswordVerified
    ) {
      throw new BadRequestException(
        'Debes verificar un código válido antes de cambiar tu contraseña',
      );
    }

    if (user.resetPasswordExpiresAt.getTime() < Date.now()) {
      throw new BadRequestException('El código de verificación ha expirado');
    }

    const valid = await bcrypt.compare(dto.code, user.resetPasswordCodeHash);
    if (!valid) {
      throw new BadRequestException('El código de verificación no es válido');
    }

    const { error } = await this.supabase.adminClient.auth.admin.updateUserById(
      user.id,
      { password: dto.newPassword },
    );
    if (error) {
      throw new InternalServerErrorException(
        'No se pudo actualizar la contraseña en el proveedor de autenticación',
      );
    }
    await this.usersService.completePasswordReset(user.id);

    return { message: 'Contraseña actualizada correctamente' };
  }
}
