import { Controller, Get, Query } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiQuery,
  ApiTags,
} from "@nestjs/swagger";
import { EsusService } from "./esus.service";
import { PesquisarCidadaoDto } from "./pesquisar-cidadao.dto";

@ApiTags("e-SUS")
@ApiBearerAuth()
@Controller("esus")
export class EsusController {
  constructor(private readonly esusService: EsusService) {}

  @Get("cidadaos")
  @ApiQuery({
    name: "documento",
    required: true,
    type: String,
    description: "CPF ou CNS do cidadão",
  })
  pesquisarCidadao(@Query() dto: PesquisarCidadaoDto) {
    return this.esusService.pesquisarCidadao(dto.documento);
  }
}