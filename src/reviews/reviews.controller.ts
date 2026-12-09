import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SupabaseAuthGuard } from '../auth/supabase-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ReviewsService } from './reviews.service';

@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @UseGuards(SupabaseAuthGuard)
  @Post()
  create(@Body() dto: CreateReviewDto, @CurrentUser() user: AuthenticatedUser) {
    return this.reviewsService.create(dto, user.userId);
  }

  @UseGuards(SupabaseAuthGuard)
  @Get('me')
  getMine(@CurrentUser() user: AuthenticatedUser) {
    return this.reviewsService.findByUser(user.userId);
  }

  @Get('recent')
  getRecent(@Query('limit') limit?: string) {
    const parsedLimit = limit ? Math.min(20, Math.max(1, Number(limit))) : 6;
    return this.reviewsService.findRecent(
      Number.isFinite(parsedLimit) ? parsedLimit : 6,
    );
  }

  @Get('docente/:docenteId')
  getByDocenteRoute(
    @Param('docenteId', new ParseUUIDPipe({ version: '4' })) docenteId: string,
  ) {
    return this.reviewsService.findByDocente(docenteId);
  }

  @Get(':docenteId')
  getByDocente(
    @Param('docenteId', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.reviewsService.findByDocente(id);
  }

  @UseGuards(SupabaseAuthGuard)
  @Patch(':id')
  update(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateReviewDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reviewsService.update(id, dto, user);
  }

  @UseGuards(SupabaseAuthGuard)
  @Delete(':id')
  remove(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reviewsService.remove(id, user);
  }
}
