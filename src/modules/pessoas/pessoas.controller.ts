import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import { AuthenticatedUser } from "../../auth/auth.types";
import { CurrentUser } from "../../auth/current-user.decorator";
import { Roles } from "../../auth/roles.decorator";
import { PaginationDto } from "../../common/pagination.dto";
import {
  ESUS_SECURITY_CONFIG,
  EsusRateLimitScope,
} from "../esus/enums";
import {
  EsusRateLimit,
  EsusRateLimitGuard,
} from "../esus/esus-rate-limit.guard";
import { CreatePessoaDto, IncluirPessoaEsusDto, UpdatePessoaDto } from "./dto";
import { PessoasService } from "./pessoas.service";

function extrairIpRequest(req?: Request): string | null {
  const forwarded = req?.headers?.["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req?.ip ?? null;
}

@ApiTags("Pessoas")
@Controller("pessoas")
export class PessoasController {
  constructor(private readonly service: PessoasService) {}

  @Post()
  create(@Body() dto: CreatePessoaDto) {
    return this.service.create(dto);
  }

  @Post("esus")
  @UseGuards(EsusRateLimitGuard)
  @EsusRateLimit(
    EsusRateLimitScope.PESSOAS_INCLUSAO_ESUS,
    ESUS_SECURITY_CONFIG.PESSOAS_INCLUSAO_RATE_LIMIT_PER_MINUTE,
  )
  @ApiOperation({
    summary:
      "Inclui ou retorna um paciente usando cache local + revalidação eventual no e-SUS (forceSync permitido apenas para ADMIN)",
  })
  incluirPorEsus(
    @Body() dto: IncluirPessoaEsusDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    const permitirForceSync =
      user?.role === "ADMIN" ? Boolean(dto.forceSync) : false;

    return this.service.incluirPorEsus(dto.documento, permitirForceSync, {
      usuario: user,
      ip: extrairIpRequest(req),
    });
  }

  @Post(":id/sincronizar-esus")
  @Roles("ADMIN")
  @UseGuards(EsusRateLimitGuard)
  @EsusRateLimit(
    EsusRateLimitScope.PESSOAS_SYNC_ESUS,
    ESUS_SECURITY_CONFIG.PESSOAS_SYNC_RATE_LIMIT_PER_MINUTE,
  )
  @ApiOperation({
    summary:
      "Força a sincronização imediata dos dados de um paciente existente com o e-SUS (restrito a ADMIN)",
  })
  sincronizarComEsus(
    @Param("id", ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    return this.service.sincronizarComEsusPorId(id, {
      usuario: user,
      ip: extrairIpRequest(req),
    });
  }

  @Get()
  findAll(@Query() query: PaginationDto) {
    return this.service.findAll(query);
  }

  @Get(":id/historico")
  historico(@Param("id", ParseIntPipe) id: number) {
    return this.service.historico(id);
  }

  @Get(":id")
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Patch(":id")
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdatePessoaDto,
  ) {
    return this.service.update(id, dto);
  }

  @Delete(":id")
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
