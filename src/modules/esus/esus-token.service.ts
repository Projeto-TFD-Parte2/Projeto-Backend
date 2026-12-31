import { ForbiddenException, Injectable } from "@nestjs/common";
import { createHmac, timingSafeEqual } from "crypto";
import { ESUS_SECURITY_CONFIG, EsusErrorMessage } from "./enums";

interface EsusDetailTokenPayload {
  typ: string;
  cid: string;
  uid: number;
  exp: number;
}

@Injectable()
export class EsusTokenService {
  gerarTokenDetalhes(cidadaoId: string, usuarioId: number): string {
    const idLimpo = String(cidadaoId ?? "").trim();
    const nowSeconds = Math.floor(
      Date.now() / ESUS_SECURITY_CONFIG.MS_PER_SECOND,
    );
    const ttlSeconds = this.getTtlMinutes() * ESUS_SECURITY_CONFIG.SECONDS_PER_MINUTE;

    const payload: EsusDetailTokenPayload = {
      typ: ESUS_SECURITY_CONFIG.TOKEN_PURPOSE,
      cid: idLimpo,
      uid: usuarioId,
      exp: nowSeconds + ttlSeconds,
    };

    const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
      "base64url",
    );
    const signature = this.assinar(encodedPayload);

    return `${encodedPayload}.${signature}`;
  }

  validarTokenDetalhes(token: string, usuarioId: number): string {
    if (!token || typeof token !== "string") {
      throw new ForbiddenException(EsusErrorMessage.TOKEN_DETALHES_INVALIDO);
    }

    const partes = token.trim().split(".");
    if (partes.length !== 2) {
      throw new ForbiddenException(EsusErrorMessage.TOKEN_DETALHES_INVALIDO);
    }

    const [encodedPayload, assinaturaRecebida] = partes;
    if (!encodedPayload || !assinaturaRecebida) {
      throw new ForbiddenException(EsusErrorMessage.TOKEN_DETALHES_INVALIDO);
    }

    const assinaturaEsperada = this.assinar(encodedPayload);
    if (!this.assinaturaConfere(assinaturaRecebida, assinaturaEsperada)) {
      throw new ForbiddenException(EsusErrorMessage.TOKEN_DETALHES_INVALIDO);
    }

    let payload: EsusDetailTokenPayload;
    try {
      payload = JSON.parse(
        Buffer.from(encodedPayload, "base64url").toString("utf8"),
      ) as EsusDetailTokenPayload;
    } catch {
      throw new ForbiddenException(EsusErrorMessage.TOKEN_DETALHES_INVALIDO);
    }

    const nowSeconds = Math.floor(
      Date.now() / ESUS_SECURITY_CONFIG.MS_PER_SECOND,
    );

    if (
      payload.typ !== ESUS_SECURITY_CONFIG.TOKEN_PURPOSE ||
      payload.uid !== usuarioId ||
      typeof payload.exp !== "number" ||
      payload.exp <= nowSeconds ||
      typeof payload.cid !== "string" ||
      !/^\d+$/.test(payload.cid)
    ) {
      throw new ForbiddenException(EsusErrorMessage.TOKEN_DETALHES_INVALIDO);
    }

    return payload.cid;
  }

  private assinar(conteudo: string): string {
    return createHmac("sha256", this.getSecret())
      .update(conteudo)
      .digest("base64url");
  }

  private getSecret(): string {
    const baseSecret =
      process.env.ESUS_TOKEN_SECRET ||
      process.env.JWT_SECRET ||
      ESUS_SECURITY_CONFIG.FALLBACK_DEV_SECRET;

    return `${ESUS_SECURITY_CONFIG.SECRET_DOMAIN_PREFIX}${baseSecret}`;
  }

  private getTtlMinutes(): number {
    const raw = Number(process.env.ESUS_DETAIL_TOKEN_TTL_MINUTES);
    return Number.isFinite(raw) && raw > 0
      ? raw
      : ESUS_SECURITY_CONFIG.DEFAULT_DETAIL_TOKEN_TTL_MINUTES;
  }

  private assinaturaConfere(recebida: string, esperada: string): boolean {
    const bufRecebida = Buffer.from(recebida);
    const bufEsperada = Buffer.from(esperada);

    return (
      bufRecebida.length === bufEsperada.length &&
      timingSafeEqual(bufRecebida, bufEsperada)
    );
  }
}
