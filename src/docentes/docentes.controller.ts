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
import { DocentesService } from './docentes.service';
import { CreateDocenteDto } from './dto/create-docente.dto';
import { QueryDocentesDto } from './dto/query-docentes.dto';
import { UpdateDocenteDto } from './dto/update-docente.dto';

@Controller('docentes')
export class DocentesController {
  constructor(private readonly docentesService: DocentesService) {}

  @UseGuards(SupabaseAuthGuard)
  @Post()
  create(
    @Body() dto: CreateDocenteDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.docentesService.create(dto, user.userId);
  }

  @Get()
  findAll(@Query() query: QueryDocentesDto) {
    return this.docentesService.findAll(query);
  }

  @Get('featured')
  findFeatured(@Query('limit') limit?: string) {
    const parsedLimit = limit ? Math.min(20, Math.max(1, Number(limit))) : 6;
    return this.docentesService.findFeatured(
      Number.isFinite(parsedLimit) ? parsedLimit : 6,
    );
  }

  @Get('stats')
  getStats() {
    return this.docentesService.getStats();
  }

  @Get(':id')
  findOne(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.docentesService.findOne(id);
  }

  @UseGuards(SupabaseAuthGuard)
  @Patch(':id')
  update(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateDocenteDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.docentesService.update(id, dto, user);
  }

  @UseGuards(SupabaseAuthGuard)
  @Delete(':id')
  remove(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.docentesService.remove(id, user);
  }
}
