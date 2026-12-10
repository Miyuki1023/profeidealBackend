import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { isUUID } from 'class-validator';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../database/prisma.service';
import { CreateDocenteDto } from './dto/create-docente.dto';
import { QueryDocentesDto } from './dto/query-docentes.dto';
import { UpdateDocenteDto } from './dto/update-docente.dto';

function toApiDocente<
  T extends {
    id: string;
    puntual: number;
    estricto: number;
    motivador: number;
    createdById: string | null;
  },
>(docente: T) {
  const { id, puntual, estricto, motivador, createdById, ...rest } = docente;
  return {
    ...rest,
    _id: id,
    createdBy: createdById,
    etiquetas: { puntual, estricto, motivador },
  };
}

@Injectable()
export class DocentesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateDocenteDto, userId: string) {
    const docente = await this.prisma.docente.create({
      data: {
        nombre: dto.nombre.trim(),
        foto: dto.foto?.trim() ?? '',
        carrera: dto.carrera.trim(),
        nivel: dto.nivel.trim(),
        universidades: (dto.universidades ?? [])
          .map((value) => value.trim())
          .filter(Boolean),
        cursos: (dto.cursos ?? []).map((value) => value.trim()).filter(Boolean),
        biografia: dto.biografia?.trim() ?? '',
        enlaces: (dto.enlaces ?? [])
          .map((value) => value.trim())
          .filter(Boolean),
        createdById: userId,
      },
    });
    return toApiDocente(docente);
  }

  async findAll(query: QueryDocentesDto) {
    const q = query.q?.trim();
    const where = {
      ...(q
        ? {
            OR: [
              { nombre: { contains: q, mode: 'insensitive' as const } },
              { carrera: { contains: q, mode: 'insensitive' as const } },
              { cursos: { has: q } },
              { universidades: { has: q } },
            ],
          }
        : {}),
      ...(query.carrera?.trim() ? { carrera: query.carrera.trim() } : {}),
      ...(query.nivel?.trim() ? { nivel: query.nivel.trim() } : {}),
      ...(query.universidad?.trim()
        ? { universidades: { has: query.universidad.trim() } }
        : {}),
      ...(query.curso?.trim() ? { cursos: { has: query.curso.trim() } } : {}),
    };

    const sortMap: Record<
      NonNullable<QueryDocentesDto['sort']>,
      Prisma.DocenteOrderByWithRelationInput[]
    > = {
      rating: [
        { ratingPromedio: 'desc' },
        { totalReviews: 'desc' },
        { createdAt: 'desc' },
      ],
      reviews: [{ totalReviews: 'desc' }, { ratingPromedio: 'desc' }],
      recent: [{ createdAt: 'desc' }],
      nombre: [{ nombre: 'asc' }],
    };
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;

    const [items, total, carreras, niveles, universidades, cursos] =
      await Promise.all([
        this.prisma.docente.findMany({
          where,
          orderBy: sortMap[query.sort ?? 'rating'],
          skip: (page - 1) * limit,
          take: limit,
        }),
        this.prisma.docente.count({ where }),
        this.prisma.docente.findMany({
          distinct: ['carrera'],
          select: { carrera: true },
        }),
        this.prisma.docente.findMany({
          distinct: ['nivel'],
          select: { nivel: true },
        }),
        this.prisma.docente.findMany({
          select: { universidades: true },
        }),
        this.prisma.docente.findMany({
          select: { cursos: true },
        }),
      ]);

    return {
      items: items.map(toApiDocente),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      filters: {
        carreras: carreras
          .map(({ carrera }) => carrera)
          .filter(Boolean)
          .sort(),
        niveles: niveles
          .map(({ nivel }) => nivel)
          .filter(Boolean)
          .sort(),
        universidades: [
          ...new Set(
            universidades.flatMap(({ universidades: values }) => values),
          ),
        ]
          .filter(Boolean)
          .sort(),
        cursos: [...new Set(cursos.flatMap(({ cursos: values }) => values))]
          .filter(Boolean)
          .sort(),
      },
    };
  }

  async findFeatured(limit = 6) {
    const docentes = await this.prisma.docente.findMany({
      orderBy: [
        { ratingPromedio: 'desc' },
        { totalReviews: 'desc' },
        { createdAt: 'desc' },
      ],
      take: limit,
    });
    return docentes.map(toApiDocente);
  }

  async findOne(id: string) {
    const docente = await this.prisma.docente.findUnique({ where: { id } });
    if (!docente) {
      throw new NotFoundException('Docente no encontrado');
    }
    return toApiDocente(docente);
  }

  async update(id: string, dto: UpdateDocenteDto, user: AuthenticatedUser) {
    const docente = await this.prisma.docente.findUnique({ where: { id } });
    if (!docente) {
      throw new NotFoundException('Docente no encontrado');
    }

    const isOwner = docente.createdById === user.userId;
    if (!isOwner && user.role !== 'admin') {
      throw new ForbiddenException(
        'Solo el creador o un administrador puede editar este docente',
      );
    }

    const updated = await this.prisma.docente.update({
      where: { id },
      data: {
        ...(dto.nombre !== undefined ? { nombre: dto.nombre.trim() } : {}),
        ...(dto.foto !== undefined ? { foto: dto.foto.trim() } : {}),
        ...(dto.carrera !== undefined ? { carrera: dto.carrera.trim() } : {}),
        ...(dto.nivel !== undefined ? { nivel: dto.nivel.trim() } : {}),
        ...(dto.biografia !== undefined
          ? { biografia: dto.biografia.trim() }
          : {}),
        ...(dto.universidades !== undefined
          ? {
              universidades: dto.universidades
                .map((value) => value.trim())
                .filter(Boolean),
            }
          : {}),
        ...(dto.cursos !== undefined
          ? {
              cursos: dto.cursos.map((value) => value.trim()).filter(Boolean),
            }
          : {}),
        ...(dto.enlaces !== undefined
          ? {
              enlaces: dto.enlaces.map((value) => value.trim()).filter(Boolean),
            }
          : {}),
      },
    });
    return toApiDocente(updated);
  }

  async remove(id: string, user: AuthenticatedUser) {
    const docente = await this.prisma.docente.findUnique({ where: { id } });
    if (!docente) {
      throw new NotFoundException('Docente no encontrado');
    }
    const isOwner = docente.createdById === user.userId;
    if (!isOwner && user.role !== 'admin') {
      throw new ForbiddenException(
        'Solo el creador o un administrador puede eliminar este docente',
      );
    }

    await this.prisma.docente.delete({ where: { id } });
    return { deleted: true, id };
  }

  async recalculateMetrics(docenteId: string) {
    if (!isUUID(docenteId)) {
      throw new NotFoundException('Docente no encontrado');
    }
    const reviews = await this.prisma.review.findMany({
      where: { docenteId },
      select: {
        rating: true,
        positivo: true,
        negativo: true,
        puntual: true,
        estricto: true,
        motivador: true,
      },
    });
    const totalReviews = reviews.length;
    const sum = (field: 'positivo' | 'negativo') =>
      reviews.reduce((total, review) => total + review[field], 0);
    const ratingPromedio = totalReviews
      ? Number(
          (
            reviews.reduce((total, review) => total + review.rating, 0) /
            totalReviews
          ).toFixed(2),
        )
      : 0;

    await this.prisma.docente.update({
      where: { id: docenteId },
      data: {
        ratingPromedio,
        totalReviews,
        positivosTotal: sum('positivo'),
        negativosTotal: sum('negativo'),
        puntual: reviews.filter((review) => review.puntual).length,
        estricto: reviews.filter((review) => review.estricto).length,
        motivador: reviews.filter((review) => review.motivador).length,
      },
    });
  }

  async getStats() {
    const [
      totalDocentes,
      totalReviews,
      totalUsers,
      totalFavorites,
      average,
      byCarrera,
      byNivel,
      ratingGroups,
      recentReviews,
      topDocentes,
    ] = await Promise.all([
      this.prisma.docente.count(),
      this.prisma.review.count(),
      this.prisma.user.count(),
      this.prisma.favorite.count(),
      this.prisma.review.aggregate({ _avg: { rating: true } }),
      this.prisma.docente.groupBy({
        by: ['carrera'],
        _count: { id: true },
        _avg: { ratingPromedio: true },
        orderBy: { _count: { id: 'desc' } },
        take: 8,
      }),
      this.prisma.docente.groupBy({
        by: ['nivel'],
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
      }),
      this.prisma.review.groupBy({
        by: ['rating'],
        _count: { id: true },
      }),
      this.prisma.review.findMany({
        where: {
          createdAt: {
            gte: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
          },
        },
        select: { createdAt: true, rating: true },
      }),
      this.prisma.docente.findMany({
        orderBy: [{ ratingPromedio: 'desc' }, { totalReviews: 'desc' }],
        take: 5,
      }),
    ]);

    const ratings = new Map(
      ratingGroups.map((entry) => [entry.rating, entry._count.id]),
    );
    const monthly = new Map<string, { count: number; sum: number }>();
    for (const review of recentReviews) {
      const period = `${review.createdAt.getFullYear()}-${String(
        review.createdAt.getMonth() + 1,
      ).padStart(2, '0')}`;
      const bucket = monthly.get(period) ?? { count: 0, sum: 0 };
      bucket.count += 1;
      bucket.sum += review.rating;
      monthly.set(period, bucket);
    }

    return {
      summary: {
        totalDocentes,
        totalReviews,
        totalUsers,
        totalFavorites,
        averageRating: Number((average._avg.rating ?? 0).toFixed(2)),
      },
      byCarrera: byCarrera.map((entry) => ({
        carrera: entry.carrera,
        count: entry._count.id,
        avgRating: Number((entry._avg.ratingPromedio ?? 0).toFixed(2)),
      })),
      byNivel: byNivel.map((entry) => ({
        nivel: entry.nivel,
        count: entry._count.id,
      })),
      ratingDistribution: [5, 4, 3, 2, 1].map((rating) => ({
        rating,
        label: `${rating} ★`,
        count: ratings.get(rating) ?? 0,
      })),
      reviewsTimeline: [...monthly.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([period, bucket]) => ({
          period,
          count: bucket.count,
          avgRating: Number((bucket.sum / bucket.count).toFixed(2)),
        })),
      topDocentes: topDocentes.map(toApiDocente),
    };
  }
}
