import { IsUUID } from 'class-validator';

export class CreateFavoriteDto {
  @IsUUID('4', { message: 'docenteId inválido' })
  docenteId!: string;
}
