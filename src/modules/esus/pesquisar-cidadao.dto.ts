import { IsString, MinLength } from "class-validator";

export class PesquisarCidadaoDto {
  @IsString()
  @MinLength(11)
  documento: string;
}