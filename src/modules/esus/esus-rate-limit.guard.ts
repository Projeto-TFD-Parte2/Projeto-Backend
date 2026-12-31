import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  SetMetadata,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import { AuthenticatedUser } from "../../auth/auth.types";
import {
  ESUS_SECURITY_CONFIG,
  EsusAuditoriaAcao,
  EsusErrorMessage,
  EsusRateLimitScope,
} from "./enums";
import { EsusAuditService } from "./esus-audit.service";

export interface EsusRateLimitOptions {
  scope: EsusRateLimitScope;
  maxPerMinute?: number;
}

export const ESUS_RATE_LIMIT_KEY = "esus_rate_limit";

export const EsusRateLimit = (
  scope: EsusRateLimitScope,
  maxPerMinute?: number,
) => SetMetadata(ESUS_RATE_LIMIT_KEY, { scope, maxPerMinute });

@Injectable()
export class EsusRateLimitGuard implements CanActivate {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly reflector: Reflector,
    private readonly auditService: EsusAuditService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const options = this.reflector.getAllAndOverride<
      EsusRateLimitOptions | undefined
    >(ESUS_RATE_LIMIT_KEY, [context.getHandler(), context.getClass()]);

    if (!options) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthenticatedUser }>();

    const user = request.user;
    const ip = this.extrairIp(request);
    const identificador = user?.id ? `uid:${user.id}` : `ip:${ip ?? "anon"}`;
    const chave = `${options.scope}:${identificador}`;

    const agora = Date.now();
    const janelaInicio = agora - ESUS_SECURITY_CONFIG.RATE_WINDOW_MS;
    const limite = this.resolverLimite(options.maxPerMinute);

    const historicoRecente = (this.hits.get(chave) ?? []).filter(
      (ts) => ts > janelaInicio,
    );

    if (historicoRecente.length >= limite) {
      this.hits.set(chave, historicoRecente);
      this.auditService.registrar({
        usuario: user,
        acao: EsusAuditoriaAcao.RATE_LIMIT_EXCEDIDO,
        sucesso: false,
        detalhe: `Escopo ${options.scope} excedeu ${limite} req/min`,
        ip,
      });

      throw new HttpException(
        EsusErrorMessage.RATE_LIMIT_EXCEDIDO,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    historicoRecente.push(agora);
    this.hits.set(chave, historicoRecente);

    if (this.hits.size > ESUS_SECURITY_CONFIG.RATE_CLEANUP_THRESHOLD) {
      this.limparChavesExpiradas(janelaInicio);
    }

    return true;
  }

  private resolverLimite(customLimit?: number): number {
    if (customLimit && customLimit > 0) {
      return customLimit;
    }
    const envLimit = Number(process.env.ESUS_RATE_LIMIT_PER_MINUTE);
    return Number.isFinite(envLimit) && envLimit > 0
      ? envLimit
      : ESUS_SECURITY_CONFIG.DEFAULT_RATE_LIMIT_PER_MINUTE;
  }

  private extrairIp(request: Request): string | null {
    const forwarded = request.headers["x-forwarded-for"];
    if (typeof forwarded === "string" && forwarded.trim()) {
      return forwarded.split(",")[0].trim();
    }
    return request.ip ?? null;
  }

  private limparChavesExpiradas(janelaInicio: number): void {
    for (const [chave, timestamps] of this.hits.entries()) {
      const ativos = timestamps.filter((ts) => ts > janelaInicio);
      if (ativos.length === 0) {
        this.hits.delete(chave);
      } else {
        this.hits.set(chave, ativos);
      }
    }
  }
}
