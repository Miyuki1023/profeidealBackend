import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  @MaxLength(80)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  carrera?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  universidad?: string;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  bio?: string;
}
