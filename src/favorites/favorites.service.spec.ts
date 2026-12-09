import { DocentesService } from '../docentes/docentes.service';
import { FavoritesService } from './favorites.service';

describe('FavoritesService', () => {
  const userId = 'c0a80123-4567-489a-9abc-123456789abc';
  const docenteId = 'c0a80123-4567-489a-9abc-123456789abd';

  it('toggles favorite on and off cleanly', async () => {
    const prisma = {
      favorite: {
        findUnique: jest
          .fn()
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce({ id: 'favorite-id' }),
        create: jest.fn().mockResolvedValue({ id: 'favorite-id' }),
        delete: jest.fn().mockResolvedValue({ id: 'favorite-id' }),
      },
    };
    const docentesService = {
      findOne: jest.fn().mockResolvedValue({ _id: docenteId }),
    };
    const service = new FavoritesService(
      prisma as never,
      docentesService as unknown as DocentesService,
    );

    await expect(service.toggle(userId, docenteId)).resolves.toEqual({
      isFavorite: true,
      docenteId,
    });
    await expect(service.toggle(userId, docenteId)).resolves.toEqual({
      isFavorite: false,
      docenteId,
    });
    expect(prisma.favorite.create).toHaveBeenCalledWith({
      data: { userId, docenteId },
    });
    expect(prisma.favorite.delete).toHaveBeenCalledWith({
      where: { id: 'favorite-id' },
    });
  });
});
