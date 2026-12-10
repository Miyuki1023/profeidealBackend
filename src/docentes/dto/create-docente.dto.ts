import {
  ArrayMaxSize,
  IsArray,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateDocenteDto {
  @IsString()
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  @MaxLength(100)
  nombre!: string;

  @IsOptional()
  @IsUrl({}, { message: 'La URL de la foto no es válida' })
  foto?: string;

  @IsString()
  @MinLength(2, { message: 'La carrera es obligatoria' })
  @MaxLength(100)
  carrera!: string;

  @IsString()
  @MinLength(2, { message: 'El nivel académico es obligatorio' })
  @MaxLength(60)
  nivel!: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  universidades?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  cursos?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { each: true, message: 'Cada enlace debe ser una URL HTTP o HTTPS válida' },
  )
  enlaces?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(600)
  biografia?: string;
}
