import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { SupabaseAuthGuard } from '../auth/supabase-auth.guard';
import { DocentesService } from '../docentes/docentes.service';
import { ReviewsService } from '../reviews/reviews.service';
import { UsersService } from '../users/users.service';
import { AdminGuard } from './admin.guard';
import { UpdateUserRoleDto } from './update-user-role.dto';

@Controller('admin')
@UseGuards(SupabaseAuthGuard, AdminGuard)
export class AdminController {
  constructor(
    private readonly docentesService: DocentesService,
    private readonly reviewsService: ReviewsService,
    private readonly usersService: UsersService,
  ) {}

  @Get('dashboard')
  async getDashboard() {
    const [stats, users, recentReviews] = await Promise.all([
      this.docentesService.getStats(),
      this.usersService.listUsers(),
      this.reviewsService.findRecent(8),
    ]);
    return { stats, users, recentReviews };
  }

  @Patch('users/:id/role')
  updateUserRole(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateUserRoleDto,
  ) {
    return this.usersService.updateRole(id, dto.role);
  }
}
