import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, type Docente, type Review, type User } from '@prisma/client';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../database/prisma.service';
import { DocentesService } from '../docentes/docentes.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';

type ReviewRelations = Review & {
  user?: Pick<User, 'id' | 'nombre' | 'carrera'> | null;
  docente?: Pick<
    Docente,
    'id' | 'nombre' | 'carrera' | 'nivel' | 'foto' | 'ratingPromedio'
  > | null;
};

function toApiReview(review: ReviewRelations) {
  const {
    id,
    userId,
    docenteId,
    puntual,
    estricto,
    motivador,
    user,
    docente,
    ...fields
  } = review;
  return {
    ...fields,
    _id: id,
    userId: user
      ? { _id: user.id, nombre: user.nombre, carrera: user.carrera }
      : userId,
    docenteId: docente
      ? {
          _id: docente.id,
          nombre: docente.nombre,
          carrera: docente.carrera,
          nivel: docente.nivel,
          foto: docente.foto,
          ratingPromedio: docente.ratingPromedio,
        }
      : docenteId,
    etiquetas: { puntual, estricto, motivador },
  };
}

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly docentesService: DocentesService,
  ) {}

  async create(dto: CreateReviewDto, userId: string) {
    await this.docentesService.findOne(dto.docenteId);
    const recomendado = dto.recomendado ?? dto.rating >= 4;
    let review: Review;
    try {
      review = await this.prisma.review.create({
        data: {
          userId,
          docenteId: dto.docenteId,
          comentario: dto.comentario.trim(),
          rating: dto.rating,
          curso: dto.curso?.trim() ?? '',
          recomendado,
          positivo: recomendado ? 1 : 0,
          negativo: recomendado ? 0 : 1,
          puntual: Boolean(dto.etiquetas?.puntual),
          estricto: Boolean(dto.etiquetas?.estricto),
          motivador: Boolean(dto.etiquetas?.motivador),
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Ya publicaste una reseña para este docente. Puedes editarla.',
        );
      }
      throw error;
    }

    await this.docentesService.recalculateMetrics(dto.docenteId);
    const created = await this.prisma.review.findUniqueOrThrow({
      where: { id: review.id },
      include: { user: { select: { id: true, nombre: true, carrera: true } } },
    });
    return toApiReview(created);
  }

  async findByDocente(docenteId: string) {
    const reviews = await this.prisma.review.findMany({
      where: { docenteId },
      include: { user: { select: { id: true, nombre: true, carrera: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return reviews.map(toApiReview);
  }

  async findByUser(userId: string) {
    const reviews = await this.prisma.review.findMany({
      where: { userId },
      include: {
        docente: {
          select: {
            id: true,
            nombre: true,
            carrera: true,
            nivel: true,
            foto: true,
            ratingPromedio: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return reviews.map(toApiReview);
  }

  async findRecent(limit = 6) {
    const reviews = await this.prisma.review.findMany({
      include: {
        user: { select: { id: true, nombre: true, carrera: true } },
        docente: {
          select: {
            id: true,
            nombre: true,
            carrera: true,
            nivel: true,
            foto: true,
            ratingPromedio: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return reviews.map(toApiReview);
  }

  async update(id: string, dto: UpdateReviewDto, user: AuthenticatedUser) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) {
      throw new NotFoundException('Reseña no encontrada');
    }
    if (review.userId !== user.userId && user.role !== 'admin') {
      throw new ForbiddenException('No tienes permiso para editar esta reseña');
    }

    const recommended =
      dto.recomendado ??
      (dto.rating === undefined ? review.recomendado : dto.rating >= 4);
    const updated = await this.prisma.review.update({
      where: { id },
      data: {
        ...(dto.comentario !== undefined
          ? { comentario: dto.comentario.trim() }
          : {}),
        ...(dto.rating !== undefined ? { rating: dto.rating } : {}),
        ...(dto.curso !== undefined ? { curso: dto.curso.trim() } : {}),
        ...(dto.recomendado !== undefined || dto.rating !== undefined
          ? {
              recomendado: recommended,
              positivo: recommended ? 1 : 0,
              negativo: recommended ? 0 : 1,
            }
          : {}),
        ...(dto.etiquetas?.puntual !== undefined
          ? { puntual: dto.etiquetas.puntual }
          : {}),
        ...(dto.etiquetas?.estricto !== undefined
          ? { estricto: dto.etiquetas.estricto }
          : {}),
        ...(dto.etiquetas?.motivador !== undefined
          ? { motivador: dto.etiquetas.motivador }
          : {}),
      },
    });

    await this.docentesService.recalculateMetrics(review.docenteId);
    const withUser = await this.prisma.review.findUniqueOrThrow({
      where: { id: updated.id },
      include: { user: { select: { id: true, nombre: true, carrera: true } } },
    });
    return toApiReview(withUser);
  }

  async remove(id: string, user: AuthenticatedUser) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) {
      throw new NotFoundException('Reseña no encontrada');
    }
    if (review.userId !== user.userId && user.role !== 'admin') {
      throw new ForbiddenException(
        'No tienes permiso para eliminar esta reseña',
      );
    }

    await this.prisma.review.delete({ where: { id } });
    await this.docentesService.recalculateMetrics(review.docenteId);
    return { deleted: true, id };
  }
}
