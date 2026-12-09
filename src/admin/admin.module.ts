import { Module } from '@nestjs/common';
import { DocentesModule } from '../docentes/docentes.module';
import { ReviewsModule } from '../reviews/reviews.module';
import { UsersModule } from '../users/users.module';
import { AdminController } from './admin.controller';
import { AdminGuard } from './admin.guard';

@Module({
  imports: [DocentesModule, ReviewsModule, UsersModule],
  controllers: [AdminController],
  providers: [AdminGuard],
})
export class AdminModule {}
