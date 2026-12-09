import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class ReviewEtiquetasDto {
  @IsOptional()
  @IsBoolean()
  puntual?: boolean;

  @IsOptional()
  @IsBoolean()
  estricto?: boolean;

  @IsOptional()
  @IsBoolean()
  motivador?: boolean;
}

export class CreateReviewDto {
  @IsUUID('4', { message: 'docenteId inválido' })
  docenteId!: string;

  @IsString()
  @MinLength(10, { message: 'El comentario debe tener al menos 10 caracteres' })
  @MaxLength(1000)
  comentario!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1, { message: 'La calificación mínima es 1' })
  @Max(5, { message: 'La calificación máxima es 5' })
  rating!: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  curso?: string;

  @IsOptional()
  @IsBoolean()
  recomendado?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => ReviewEtiquetasDto)
  etiquetas?: ReviewEtiquetasDto;
}
