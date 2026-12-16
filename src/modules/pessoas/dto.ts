import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import {
  IsBoolean,
  IsDateString,
  IsOptional,
  IsString,
  MinLength,
} from "class-validator";
import { EsusDocumentoTamanho } from "../esus/enums";

export class CreatePessoaDto {
  @IsString() nome: string;
  @IsOptional() @IsString() cpf?: string;
  @IsOptional() @IsString() cartaoSus?: string;
  @IsOptional() @IsDateString() dataNascimento?: string;
  @IsOptional() @IsString() telefone?: string;
  @IsOptional() @IsString() endereco?: string;
  @IsOptional() @IsString() municipio?: string;
}

export class IncluirPessoaEsusDto {
  @ApiProperty({
    example: "12345678901",
    description: "CPF (11 dígitos) ou Cartão SUS / CNS (15 dígitos) do paciente",
  })
  @IsString()
  @MinLength(EsusDocumentoTamanho.CPF)
  documento: string;

  @ApiPropertyOptional({
    example: false,
    description:
      "Quando true, ignora o cache local e força consulta imediata no e-SUS.",
  })
  @IsOptional()
  @IsBoolean()
  forceSync?: boolean;
}

export class UpdatePessoaDto extends PartialType(CreatePessoaDto) {
  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  ativo?: boolean;
}
