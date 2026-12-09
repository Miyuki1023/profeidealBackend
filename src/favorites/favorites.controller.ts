import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { SupabaseAuthGuard } from '../auth/supabase-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { CreateFavoriteDto } from './dto/create-favorite.dto';
import { FavoritesService } from './favorites.service';

@UseGuards(SupabaseAuthGuard)
@Controller('favorites')
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @Post()
  add(@Body() dto: CreateFavoriteDto, @CurrentUser() user: AuthenticatedUser) {
    return this.favoritesService.add(user.userId, dto.docenteId);
  }

  @Post('toggle')
  toggle(
    @Body() dto: CreateFavoriteDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.favoritesService.toggle(user.userId, dto.docenteId);
  }

  @Get()
  findMine(@CurrentUser() user: AuthenticatedUser) {
    return this.favoritesService.findByUser(user.userId);
  }

  @Get(':userId')
  find(
    @Param('userId', new ParseUUIDPipe({ version: '4' })) userId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (userId !== user.userId && user.role !== 'admin') {
      throw new ForbiddenException(
        'No tienes permiso para ver los favoritos de otro usuario',
      );
    }
    return this.favoritesService.findByUser(userId);
  }

  @Delete(':docenteId')
  remove(
    @Param('docenteId', new ParseUUIDPipe({ version: '4' })) docenteId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.favoritesService.remove(user.userId, docenteId);
  }
}
