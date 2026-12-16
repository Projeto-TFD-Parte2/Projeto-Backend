import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsEnum, IsOptional, Matches } from "class-validator";
import { BpaFormatoExportacao, BpaTipoRelatorio } from "../enums";

export class GerarBpaQueryDto {
  @ApiPropertyOptional({
    description: "Competência no formato AAAAMM (ex: 202612). Padrão: mês atual.",
    example: "202612",
  })
  @IsOptional()
  @Matches(/^\d{6}$/, {
    message: "A competência deve estar no formato AAAAMM (ex: 202612).",
  })
  competencia?: string;

  @ApiPropertyOptional({
    enum: BpaTipoRelatorio,
    default: BpaTipoRelatorio.CONSOLIDADO,
    description: "Modelo do boletim: BPA-C (Consolidado) ou BPA-I (Individualizado).",
  })
  @IsOptional()
  @IsEnum(BpaTipoRelatorio)
  tipo?: BpaTipoRelatorio;
}

export class ExportarBpaQueryDto extends GerarBpaQueryDto {
  @ApiPropertyOptional({
    enum: BpaFormatoExportacao,
    default: BpaFormatoExportacao.PDF,
    description: "Formato de download: pdf, txt (BPA Magnético) ou csv.",
  })
  @IsOptional()
  @IsEnum(BpaFormatoExportacao)
  formato?: BpaFormatoExportacao;
}
