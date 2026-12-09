import { IsString, MinLength } from "class-validator";
import { EsusDocumentoTamanho } from "./enums";

export class PesquisarCidadaoDto {
  @IsString()
  @MinLength(EsusDocumentoTamanho.CPF)
  documento: string;
}