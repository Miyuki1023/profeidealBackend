import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { ReviewEtiquetasDto } from './create-review.dto';

export class UpdateReviewDto {
  @IsOptional()
  @IsString()
  @MinLength(10, { message: 'El comentario debe tener al menos 10 caracteres' })
  @MaxLength(1000)
  comentario?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number;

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
