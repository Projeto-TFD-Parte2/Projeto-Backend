import { Injectable, Logger } from "@nestjs/common";
import { RoleUsuario } from "@prisma/client";
import { AuthenticatedUser } from "../../auth/auth.types";
import { PrismaService } from "../../prisma/prisma.service";
import {
  ESUS_SECURITY_CONFIG,
  EsusAuditoriaAcao,
  EsusDocumentoTamanho,
} from "./enums";

export interface RegistrarAuditoriaEsusInput {
  usuario?: AuthenticatedUser | null;
  acao: EsusAuditoriaAcao;
  documento?: string | null;
  esusCidadaoId?: string | null;
  origemCache?: boolean;
  sucesso?: boolean;
  detalhe?: string | null;
  ip?: string | null;
}

function mascararDocumentoAuditoria(documento?: string | null): string | null {
  if (!documento) return null;
  const digits = documento.replace(/\D/g, "");
  if (digits.length === EsusDocumentoTamanho.CPF) {
    return `${digits.slice(0, 3)}.***.***-${digits.slice(9)}`;
  }
  if (digits.length === EsusDocumentoTamanho.CNS) {
    return `${digits.slice(0, 3)}*********${digits.slice(12)}`;
  }
  return digits
    ? `${digits.slice(0, 2)}***`
    : documento.slice(0, ESUS_SECURITY_CONFIG.AUDIT_FIELD_MAX.DOCUMENTO);
}

function truncar(val: string | null | undefined, max: number): string | null {
  const trimmed = val?.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, max);
}

@Injectable()
export class EsusAuditService {
  private readonly logger = new Logger(EsusAuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  registrar(input: RegistrarAuditoriaEsusInput): void {
    const { AUDIT_FIELD_MAX } = ESUS_SECURITY_CONFIG;
    const documentoMascarado = truncar(
      mascararDocumentoAuditoria(input.documento),
      AUDIT_FIELD_MAX.DOCUMENTO,
    );
    const esusCidadaoId = truncar(
      input.esusCidadaoId,
      AUDIT_FIELD_MAX.CIDADAO_ID,
    );
    const detalhe = truncar(input.detalhe, AUDIT_FIELD_MAX.DETALHE);
    const ip = truncar(input.ip, AUDIT_FIELD_MAX.IP);
    const usuarioEmail = truncar(input.usuario?.email, AUDIT_FIELD_MAX.EMAIL);
    const usuarioRole = (input.usuario?.role as RoleUsuario | undefined) ?? null;
    const sucesso = input.sucesso ?? true;
    const origemCache = input.origemCache ?? false;

    this.logger.log(
      JSON.stringify({
        evento: "AUDITORIA_ESUS",
        acao: input.acao,
        usuarioId: input.usuario?.id ?? null,
        usuarioRole,
        documento: documentoMascarado,
        esusCidadaoId,
        origemCache,
        sucesso,
        detalhe,
      }),
    );

    void this.prisma.esusAuditoria
      .create({
        data: {
          usuarioId: input.usuario?.id ?? null,
          usuarioEmail,
          usuarioRole,
          acao: input.acao.slice(0, AUDIT_FIELD_MAX.ACAO),
          documentoConsultado: documentoMascarado,
          esusCidadaoId,
          origemCache,
          sucesso,
          detalhe,
          ip,
        },
      })
      .catch((error) => {
        this.logger.warn(
          `Não foi possível persistir registro na tabela auditoria_esus: ${error instanceof Error ? error.message : String(error)}`,
        );
      });
  }
}
