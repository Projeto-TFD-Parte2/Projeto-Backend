import { Controller, Get, Param, Query } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiParam,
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

  @Get("cidadaos/:id")
  @ApiParam({
    name: "id",
    required: true,
    type: String,
    description: "ID do cidadão no e-SUS PEC",
  })
  buscarDetalhesCidadao(@Param("id") id: string) {
    return this.esusService.buscarDetalhesCidadao(id);
  }
}