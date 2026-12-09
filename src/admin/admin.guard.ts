import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<{
      user?: AuthenticatedUser;
    }>();
    if (request.user?.role === 'admin') {
      return true;
    }
    throw new ForbiddenException('Se requiere una cuenta de administrador');
  }
}
