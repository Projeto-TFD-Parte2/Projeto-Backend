import {
  Controller,
  ForbiddenException,
  Get,
  Param,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from "@nestjs/swagger";
import type { Request } from "express";
import { AuthenticatedUser } from "../../auth/auth.types";
import { CurrentUser } from "../../auth/current-user.decorator";
import { Roles } from "../../auth/roles.decorator";
import { EsusAuditoriaAcao, EsusRateLimitScope } from "./enums";
import { EsusAuditService } from "./esus-audit.service";
import { EsusRateLimit, EsusRateLimitGuard } from "./esus-rate-limit.guard";
import { EsusTokenService } from "./esus-token.service";
import { EsusService } from "./esus.service";
import { PesquisarCidadaoDto } from "./pesquisar-cidadao.dto";

function extrairIpRequest(req?: Request): string | null {
  const forwarded = req?.headers?.["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req?.ip ?? null;
}

@ApiTags("e-SUS")
@ApiBearerAuth()
@Roles("ADMIN")
@UseGuards(EsusRateLimitGuard)
@Controller("esus")
export class EsusController {
  constructor(
    private readonly esusService: EsusService,
    private readonly esusTokenService: EsusTokenService,
    private readonly esusAuditService: EsusAuditService,
  ) {}

  @Get("cidadaos")
  @EsusRateLimit(EsusRateLimitScope.ESUS_PESQUISA)
  @ApiOperation({
    summary:
      "Pesquisa cidadão no e-SUS por CPF ou CNS (restrito a ADMIN) e emite token assinado para detalhes",
  })
  @ApiQuery({
    name: "documento",
    required: true,
    type: String,
    description: "CPF ou CNS do cidadão",
  })
  async pesquisarCidadao(
    @Query() dto: PesquisarCidadaoDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    const resultado = await this.esusService.pesquisarCidadao(dto.documento);
    const cidadaosComToken = resultado.cidadaos.map((cidadao) => ({
      ...cidadao,
      detalhesToken: cidadao.id
        ? this.esusTokenService.gerarTokenDetalhes(String(cidadao.id), user.id)
        : null,
    }));

    this.esusAuditService.registrar({
      usuario: user,
      acao: EsusAuditoriaAcao.PESQUISA_DOCUMENTO,
      documento: dto.documento,
      esusCidadaoId: resultado.cidadaos[0]?.id ?? null,
      sucesso: true,
      detalhe: `Retornou ${resultado.quantidade} registro(s)`,
      ip: extrairIpRequest(req),
    });

    return {
      quantidade: resultado.quantidade,
      cidadaos: cidadaosComToken,
    };
  }

  @Get("cidadaos/:token")
  @EsusRateLimit(EsusRateLimitScope.ESUS_DETALHES)
  @ApiOperation({
    summary:
      "Carrega detalhes completos do cidadão no e-SUS a partir de um token opaco assinado (impede enumeração de IDs)",
  })
  @ApiParam({
    name: "token",
    required: true,
    type: String,
    description: "Token opaco assinado retornado na busca por CPF/CNS",
  })
  async buscarDetalhesCidadao(
    @Param("token") token: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    const ip = extrairIpRequest(req);
    let cidadaoId: string;

    try {
      cidadaoId = this.esusTokenService.validarTokenDetalhes(token, user.id);
    } catch (error) {
      this.esusAuditService.registrar({
        usuario: user,
        acao: EsusAuditoriaAcao.ACESSO_NEGADO_TOKEN,
        sucesso: false,
        detalhe: `Token inválido/expirado ou tentativa de enumeração direta (${String(token).slice(0, 24)})`,
        ip,
      });

      if (error instanceof ForbiddenException) {
        throw error;
      }
      throw new ForbiddenException();
    }

    const detalhes = await this.esusService.buscarDetalhesCidadao(cidadaoId);
    const prontuarioComTokens = this.anexarTokensMembrosFamilia(
      detalhes.prontuarioFamiliar,
      user.id,
    );

    this.esusAuditService.registrar({
      usuario: user,
      acao: EsusAuditoriaAcao.VISUALIZACAO_DETALHES,
      esusCidadaoId: cidadaoId,
      sucesso: true,
      ip,
    });

    return {
      ...detalhes,
      prontuarioFamiliar: prontuarioComTokens,
    };
  }

  private anexarTokensMembrosFamilia(
    prontuarioFamiliar: Record<string, unknown> | null,
    usuarioId: number,
  ): Record<string, unknown> | null {
    if (!prontuarioFamiliar || !Array.isArray(prontuarioFamiliar.familias)) {
      return prontuarioFamiliar;
    }

    const familias = prontuarioFamiliar.familias.map((familia: unknown) => {
      if (!familia || typeof familia !== "object") {
        return familia;
      }

      const famRecord = familia as Record<string, unknown>;
      if (!Array.isArray(famRecord.cidadaosTerritorioBasico)) {
        return famRecord;
      }

      const membros = famRecord.cidadaosTerritorioBasico.map(
        (membro: unknown) => {
          if (!membro || typeof membro !== "object") {
            return membro;
          }
          const membroRecord = membro as Record<string, unknown>;
          const membroId =
            typeof membroRecord.id === "string" ||
            typeof membroRecord.id === "number"
              ? String(membroRecord.id).trim()
              : "";

          return {
            ...membroRecord,
            detalhesToken:
              membroId && /^\d+$/.test(membroId)
                ? this.esusTokenService.gerarTokenDetalhes(membroId, usuarioId)
                : null,
          };
        },
      );

      return {
        ...famRecord,
        cidadaosTerritorioBasico: membros,
      };
    });

    return {
      ...prontuarioFamiliar,
      familias,
    };
  }
}