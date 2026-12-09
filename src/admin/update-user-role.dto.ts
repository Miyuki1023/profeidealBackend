import { IsIn } from 'class-validator';

export class UpdateUserRoleDto {
  @IsIn(['student', 'admin'])
  role!: 'student' | 'admin';
}
