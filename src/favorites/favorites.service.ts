import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { DocentesService } from '../docentes/docentes.service';

function toApiFavorite(favorite: {
  id: string;
  userId: string;
  createdAt: Date;
  docente: {
    id: string;
    nombre: string;
    foto: string;
    carrera: string;
    nivel: string;
    universidades: string[];
    cursos: string[];
    biografia: string;
    puntual: number;
    estricto: number;
    motivador: number;
    ratingPromedio: number;
    totalReviews: number;
    positivosTotal: number;
    negativosTotal: number;
    createdById: string | null;
    createdAt: Date;
    updatedAt: Date;
  };
}) {
  const docente = favorite.docente;
  return {
    _id: favorite.id,
    userId: favorite.userId,
    createdAt: favorite.createdAt,
    docenteId: {
      _id: docente.id,
      nombre: docente.nombre,
      foto: docente.foto,
      carrera: docente.carrera,
      nivel: docente.nivel,
      universidades: docente.universidades,
      cursos: docente.cursos,
      biografia: docente.biografia,
      etiquetas: {
        puntual: docente.puntual,
        estricto: docente.estricto,
        motivador: docente.motivador,
      },
      ratingPromedio: docente.ratingPromedio,
      totalReviews: docente.totalReviews,
      positivosTotal: docente.positivosTotal,
      negativosTotal: docente.negativosTotal,
      createdBy: docente.createdById,
      createdAt: docente.createdAt,
      updatedAt: docente.updatedAt,
    },
  };
}

@Injectable()
export class FavoritesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly docentesService: DocentesService,
  ) {}

  async add(userId: string, docenteId: string) {
    await this.docentesService.findOne(docenteId);
    const favorite = await this.prisma.favorite.upsert({
      where: { userId_docenteId: { userId, docenteId } },
      create: { userId, docenteId },
      update: {},
      include: { docente: true },
    });
    return { favorite: toApiFavorite(favorite), isFavorite: true };
  }

  async toggle(userId: string, docenteId: string) {
    await this.docentesService.findOne(docenteId);
    const existing = await this.prisma.favorite.findUnique({
      where: { userId_docenteId: { userId, docenteId } },
    });
    if (existing) {
      await this.prisma.favorite.delete({ where: { id: existing.id } });
      return { isFavorite: false, docenteId };
    }

    await this.prisma.favorite.create({ data: { userId, docenteId } });
    return { isFavorite: true, docenteId };
  }

  async findByUser(userId: string) {
    const favorites = await this.prisma.favorite.findMany({
      where: { userId },
      include: { docente: true },
      orderBy: { createdAt: 'desc' },
    });
    return favorites.map(toApiFavorite);
  }

  async remove(userId: string, docenteId: string) {
    const deleted = await this.prisma.favorite.deleteMany({
      where: { userId, docenteId },
    });
    if (!deleted.count) {
      throw new NotFoundException('Favorito no encontrado');
    }
    return { removed: true, docenteId };
  }
}
