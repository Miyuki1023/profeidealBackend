import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { isUUID } from 'class-validator';
import { PrismaService } from '../database/prisma.service';
import { SupabaseService } from '../supabase/supabase.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly supabase: SupabaseService,
  ) {}

  create(data: {
    id: string;
    nombre: string;
    email: string;
    carrera?: string;
    universidad?: string;
  }) {
    return this.prisma.user.create({
      data: {
        id: data.id,
        nombre: data.nombre,
        email: data.email,
        carrera: data.carrera ?? '',
        universidad: data.universidad ?? '',
      },
    });
  }

  findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });
  }

  findById(id: string) {
    if (!isUUID(id)) return Promise.resolve(null);
    return this.prisma.user.findUnique({ where: { id } });
  }

  async getProfileWithStats(userId: string) {
    const user = await this.findById(userId);
    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    const [reviewsCount, favoritesCount] = await Promise.all([
      this.prisma.review.count({ where: { userId } }),
      this.prisma.favorite.count({ where: { userId } }),
    ]);

    return {
      id: user.id,
      nombre: user.nombre,
      email: user.email,
      role: user.role,
      carrera: user.carrera,
      universidad: user.universidad,
      bio: user.bio,
      fechaRegistro: user.fechaRegistro,
      stats: { reviewsCount, favoritesCount },
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.findById(userId);
    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.nombre !== undefined ? { nombre: dto.nombre.trim() } : {}),
        ...(dto.carrera !== undefined ? { carrera: dto.carrera.trim() } : {}),
        ...(dto.universidad !== undefined
          ? { universidad: dto.universidad.trim() }
          : {}),
        ...(dto.bio !== undefined ? { bio: dto.bio.trim() } : {}),
      },
    });
    return this.getProfileWithStats(userId);
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    const user = await this.findById(userId);
    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    const { error: verifyError } =
      await this.supabase.authClient.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });
    if (verifyError) {
      throw new UnauthorizedException('La contraseña actual es incorrecta');
    }

    const { error } = await this.supabase.adminClient.auth.admin.updateUserById(
      userId,
      { password: newPassword },
    );
    if (error) {
      throw new InternalServerErrorException(
        'No se pudo actualizar la contraseña en el proveedor de autenticación',
      );
    }
    return { message: 'Contraseña actualizada correctamente' };
  }

  async setResetCode(userId: string, codeHash: string, expiresAt: Date) {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        resetPasswordCodeHash: codeHash,
        resetPasswordExpiresAt: expiresAt,
        resetPasswordVerified: false,
      },
    });
  }

  async markResetCodeVerified(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { resetPasswordVerified: true },
    });
  }

  async completePasswordReset(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        resetPasswordCodeHash: null,
        resetPasswordExpiresAt: null,
        resetPasswordVerified: false,
      },
    });
  }

  countAll() {
    return this.prisma.user.count();
  }

  async listUsers() {
    const users = await this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        nombre: true,
        role: true,
        carrera: true,
        universidad: true,
        fechaRegistro: true,
        _count: { select: { reviews: true, favorites: true } },
      },
      orderBy: { fechaRegistro: 'desc' },
      take: 100,
    });

    return users.map(({ _count, ...user }) => ({
      ...user,
      stats: {
        reviewsCount: _count.reviews,
        favoritesCount: _count.favorites,
      },
    }));
  }

  updateRole(userId: string, role: 'student' | 'admin') {
    return this.prisma.user.update({
      where: { id: userId },
      data: { role },
      select: { id: true, email: true, nombre: true, role: true },
    });
  }
}
