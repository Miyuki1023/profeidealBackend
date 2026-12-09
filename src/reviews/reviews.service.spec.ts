import { ConflictException, ForbiddenException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DocentesService } from '../docentes/docentes.service';
import { ReviewsService } from './reviews.service';

describe('ReviewsService', () => {
  const userId = 'c0a80123-4567-489a-9abc-123456789abc';
  const otherUserId = 'c0a80123-4567-489a-9abc-123456789abd';
  const docenteId = 'c0a80123-4567-489a-9abc-123456789abe';
  const user = { userId, email: 'student@example.com', role: 'student' };

  it('creates a review, returns API fields, and recalculates teacher metrics', async () => {
    const created = {
      id: 'c0a80123-4567-489a-9abc-123456789abf',
      userId,
      docenteId,
      comentario: 'Excelente metodología y claridad',
      rating: 5,
      curso: '',
      recomendado: true,
      positivo: 1,
      negativo: 0,
      puntual: true,
      estricto: false,
      motivador: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      user: { id: userId, nombre: 'Ana', carrera: 'Sistemas' },
    };
    const prisma = {
      review: {
        create: jest.fn().mockResolvedValue(created),
        findUniqueOrThrow: jest.fn().mockResolvedValue(created),
      },
    };
    const docentesService = {
      findOne: jest.fn().mockResolvedValue({ _id: docenteId }),
      recalculateMetrics: jest.fn().mockResolvedValue(undefined),
    };
    const service = new ReviewsService(
      prisma as never,
      docentesService as unknown as DocentesService,
    );

    const result = await service.create(
      {
        docenteId,
        comentario: 'Excelente metodología y claridad',
        rating: 5,
        etiquetas: { puntual: true, motivador: true },
      },
      userId,
    );

    expect(result).toMatchObject({
      _id: created.id,
      userId: { _id: userId, nombre: 'Ana', carrera: 'Sistemas' },
      docenteId,
      etiquetas: { puntual: true, motivador: true, estricto: false },
    });
    expect(docentesService.recalculateMetrics).toHaveBeenCalledWith(docenteId);
  });

  it('returns a conflict when the unique user-teacher review already exists', async () => {
    const prisma = {
      review: {
        create: jest.fn().mockRejectedValue(
          new Prisma.PrismaClientKnownRequestError('Duplicate review', {
            code: 'P2002',
            clientVersion: 'test',
          }),
        ),
      },
    };
    const docentesService = {
      findOne: jest.fn().mockResolvedValue({ _id: docenteId }),
      recalculateMetrics: jest.fn(),
    };
    const service = new ReviewsService(
      prisma as never,
      docentesService as unknown as DocentesService,
    );

    await expect(
      service.create(
        {
          docenteId,
          comentario: 'Segunda reseña no permitida',
          rating: 4,
        },
        userId,
      ),
    ).rejects.toThrow(ConflictException);
    expect(docentesService.recalculateMetrics).not.toHaveBeenCalled();
  });

  it('forbids deleting another user review unless the requester is an admin', async () => {
    const prisma = {
      review: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'c0a80123-4567-489a-9abc-123456789abf',
          userId: otherUserId,
          docenteId,
        }),
      },
    };
    const service = new ReviewsService(prisma as never, {} as DocentesService);

    await expect(
      service.remove('c0a80123-4567-489a-9abc-123456789abf', user),
    ).rejects.toThrow(ForbiddenException);
  });
});
