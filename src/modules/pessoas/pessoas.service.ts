import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from "@nestjs/common";
import { Pessoa, Prisma } from "@prisma/client";
import { AuthenticatedUser } from "../../auth/auth.types";
import { PaginationDto } from "../../common/pagination.dto";
import { PrismaService } from "../../prisma/prisma.service";
import {
  EsusAuditoriaAcao,
  EsusDocumentoTamanho,
  EsusErrorMessage,
} from "../esus/enums";
import { EsusAuditService } from "../esus/esus-audit.service";
import {
  Cidadao,
  CidadaoEnderecoEsus,
  CidadaoVisualizacaoEsus,
  EsusService,
} from "../esus/esus.service";
import { CreatePessoaDto, UpdatePessoaDto } from "./dto";
import {
  PESSOA_ESUS_SYNC_CONFIG,
  PESSOA_FIELD_LIMITS,
  PessoaErrorMessage,
} from "./enums";

function limparDigitos(value?: string | null): string | null {
  if (!value) return null;
  const digits = value.replace(/\D/g, "");
  return digits.length > 0 ? digits : null;
}

function formatarCpfComMascara(cpfDigitos: string): string {
  return cpfDigitos.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

function truncar(value: string | null | undefined, max: number): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, max);
}

function parseDataEsus(value?: string | number | null): Date | null {
  if (value === null || value === undefined || value === "") return null;

  if (typeof value === "number") {
    const ms =
      value > PESSOA_FIELD_LIMITS.TIMESTAMP_MS_THRESHOLD
        ? value
        : value * PESSOA_FIELD_LIMITS.MS_PER_SECOND;
    const date = new Date(ms);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const trimmed = value.trim();
  if (!trimmed) return null;

  if (/^\d+$/.test(trimmed)) {
    const num = Number(trimmed);
    const ms =
      num > PESSOA_FIELD_LIMITS.TIMESTAMP_MS_THRESHOLD
        ? num
        : num * PESSOA_FIELD_LIMITS.MS_PER_SECOND;
    const date = new Date(ms);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const date = new Date(trimmed);
  return Number.isNaN(date.getTime()) ? null : date;
}

function montarEnderecoEsus(
  endereco?: CidadaoEnderecoEsus | null,
): string | null {
  if (!endereco) return null;

  const logradouroPartes = [
    endereco.tipoLogradouro?.nome?.trim(),
    endereco.logradouro?.trim(),
  ].filter(Boolean);

  const linhaLogradouro = logradouroPartes.join(" ");
  const numero = endereco.semNumero
    ? "S/N"
    : endereco.numero?.trim() || null;

  const partes = [
    linhaLogradouro && numero
      ? `${linhaLogradouro}, ${numero}`
      : linhaLogradouro || null,
    endereco.complemento?.trim() || null,
    endereco.bairro?.trim() || null,
    endereco.cep?.trim() ? `CEP ${endereco.cep.trim()}` : null,
  ].filter(Boolean);

  return partes.length > 0
    ? truncar(partes.join(" - "), PESSOA_FIELD_LIMITS.ENDERECO)
    : null;
}

function montarMunicipioEsus(
  endereco?: CidadaoEnderecoEsus | null,
): string | null {
  const nome = endereco?.municipio?.nome?.trim();
  if (!nome) return null;
  const uf = endereco?.uf?.sigla?.trim();
  return truncar(uf ? `${nome}/${uf}` : nome, PESSOA_FIELD_LIMITS.MUNICIPIO);
}

interface DadosMapeadosEsus {
  esusId: string | null;
  nome: string;
  cpf: string | null;
  cartaoSus: string | null;
  dataNascimento: Date | null;
  telefone: string | null;
  endereco: string | null;
  municipio: string | null;
}

export interface ContextoAuditoriaPessoaEsus {
  usuario?: AuthenticatedUser | null;
  ip?: string | null;
}

@Injectable()
export class PessoasService {
  private readonly logger = new Logger(PessoasService.name);
  private readonly revalidacoesEmAndamento = new Set<string>();

  constructor(
    private prisma: PrismaService,
    private esusService: EsusService,
    @Optional() private esusAuditService?: EsusAuditService,
  ) {}

  create(dto: CreatePessoaDto) {
    return this.prisma.pessoa.create({
      data: {
        ...dto,
        dataNascimento: dto.dataNascimento
          ? new Date(dto.dataNascimento)
          : undefined,
      },
    });
  }

  /**
   * Cache-Aside + Stale-While-Revalidate:
   * 1. Busca primeiro no PostgreSQL por CPF ou CNS.
   * 2. Se encontrado e fresco (< TTL), retorna na hora sem chamar o e-SUS.
   * 3. Se encontrado e vencido (>= TTL), retorna na hora e revalida em background.
   * 4. Se não encontrado (ou forceSync=true), consulta o e-SUS de forma síncrona e salva.
   */
  async incluirPorEsus(
    documento: string,
    forceSync = false,
    contexto?: ContextoAuditoriaPessoaEsus,
  ) {
    const documentoLimpo = documento.replace(/\D/g, "");

    if (
      documentoLimpo.length !== EsusDocumentoTamanho.CPF &&
      documentoLimpo.length !== EsusDocumentoTamanho.CNS
    ) {
      throw new BadRequestException(EsusErrorMessage.DOCUMENTO_INVALIDO);
    }

    const existente = await this.buscarLocalPorDocumento(documentoLimpo);

    if (existente && !forceSync) {
      const pessoaAtiva = existente.ativo
        ? existente
        : await this.prisma.pessoa.update({
            where: { id: existente.id },
            data: { ativo: true },
          });

      const vencida = this.isSincronizacaoVencida(
        pessoaAtiva.esusSincronizadoEm,
      );

      if (vencida) {
        this.agendarRevalidacaoBackground(
          pessoaAtiva.id,
          documentoLimpo,
          pessoaAtiva.esusId,
        );
      }

      this.esusAuditService?.registrar({
        usuario: contexto?.usuario,
        acao: EsusAuditoriaAcao.INCLUSAO_PACIENTE,
        documento: documentoLimpo,
        esusCidadaoId: pessoaAtiva.esusId,
        origemCache: true,
        sucesso: true,
        detalhe: vencida
          ? "Retornado do cache local (revalidação agendada em background)"
          : "Retornado do cache local (fresco)",
        ip: contexto?.ip,
      });

      return pessoaAtiva;
    }

    const dadosEsus = await this.consultarDadosCompletosEsus(
      documentoLimpo,
      existente?.esusId ?? null,
    );

    const salva = await this.salvarOuAtualizarPessoaEsus(
      dadosEsus,
      documentoLimpo,
      existente?.id,
    );

    this.esusAuditService?.registrar({
      usuario: contexto?.usuario,
      acao: EsusAuditoriaAcao.INCLUSAO_PACIENTE,
      documento: documentoLimpo,
      esusCidadaoId: salva.esusId,
      origemCache: false,
      sucesso: true,
      detalhe: forceSync
        ? "Sincronizado diretamente no e-SUS (forceSync)"
        : "Consultado no e-SUS (cache miss)",
      ip: contexto?.ip,
    });

    return salva;
  }

  async sincronizarComEsusPorId(
    id: number,
    contexto?: ContextoAuditoriaPessoaEsus,
  ) {
    const pessoa = await this.findOne(id);
    const documentoLimpo =
      limparDigitos(pessoa.cpf) ?? limparDigitos(pessoa.cartaoSus);

    if (!documentoLimpo && !pessoa.esusId) {
      throw new BadRequestException(PessoaErrorMessage.SEM_DOCUMENTO_PARA_SYNC);
    }

    const dadosEsus = await this.consultarDadosCompletosEsus(
      documentoLimpo,
      pessoa.esusId,
    );

    const atualizada = await this.salvarOuAtualizarPessoaEsus(
      dadosEsus,
      documentoLimpo ?? pessoa.esusId ?? "",
      pessoa.id,
    );

    this.esusAuditService?.registrar({
      usuario: contexto?.usuario,
      acao: EsusAuditoriaAcao.SINCRONIZACAO_MANUAL,
      documento: documentoLimpo,
      esusCidadaoId: atualizada.esusId,
      origemCache: false,
      sucesso: true,
      detalhe: `Sincronização manual da pessoa #${id}`,
      ip: contexto?.ip,
    });

    return atualizada;
  }

  private getTtlMs(): number {
    const rawHours = Number(process.env.ESUS_SYNC_TTL_HOURS);
    const hours =
      Number.isFinite(rawHours) && rawHours > 0
        ? rawHours
        : PESSOA_ESUS_SYNC_CONFIG.DEFAULT_TTL_HOURS;
    return hours * PESSOA_ESUS_SYNC_CONFIG.MS_PER_HOUR;
  }

  private isSincronizacaoVencida(sincronizadoEm?: Date | null): boolean {
    if (!sincronizadoEm) return true;
    return Date.now() - sincronizadoEm.getTime() >= this.getTtlMs();
  }

  private agendarRevalidacaoBackground(
    pessoaId: number,
    documentoLimpo: string,
    esusId: string | null,
  ): void {
    const lockKey = `pessoa:${pessoaId}`;
    if (this.revalidacoesEmAndamento.has(lockKey)) {
      return;
    }

    this.revalidacoesEmAndamento.add(lockKey);

    void (async () => {
      try {
        const dadosEsus = await this.consultarDadosCompletosEsus(
          documentoLimpo,
          esusId,
        );
        await this.salvarOuAtualizarPessoaEsus(
          dadosEsus,
          documentoLimpo,
          pessoaId,
        );
        this.logger.log(
          `Revalidação eventual no e-SUS concluída para pessoa #${pessoaId}.`,
        );
      } catch (error) {
        this.logger.warn(
          `Falha na revalidação em background da pessoa #${pessoaId} no e-SUS (mantendo dados locais): ${error instanceof Error ? error.message : String(error)}`,
        );
      } finally {
        this.revalidacoesEmAndamento.delete(lockKey);
      }
    })();
  }

  private async buscarLocalPorDocumento(
    documentoLimpo: string,
  ): Promise<Pessoa | null> {
    const condicoes: Prisma.PessoaWhereInput[] = [];

    if (documentoLimpo.length === EsusDocumentoTamanho.CPF) {
      condicoes.push({
        cpf: {
          in: [documentoLimpo, formatarCpfComMascara(documentoLimpo)],
        },
      });
    } else if (documentoLimpo.length === EsusDocumentoTamanho.CNS) {
      condicoes.push({ cartaoSus: documentoLimpo });
    }

    if (condicoes.length === 0) return null;

    return this.prisma.pessoa.findFirst({
      where: { OR: condicoes },
    });
  }

  private async consultarDadosCompletosEsus(
    documentoLimpo: string | null,
    esusIdConhecido: string | null,
  ): Promise<DadosMapeadosEsus> {
    let cidadaoBasico: Cidadao | null = null;
    let visualizacao: CidadaoVisualizacaoEsus | null = null;

    // Se já conhecemos o ID do cidadão no e-SUS, pula a listagem e vai direto na visualização (1 query só)
    if (esusIdConhecido) {
      visualizacao =
        await this.esusService.buscarVisualizacaoCidadao(esusIdConhecido);
    }

    if (!visualizacao && documentoLimpo) {
      const busca = await this.esusService.pesquisarCidadao(documentoLimpo);
      const cidadaos = busca.cidadaos ?? [];

      if (cidadaos.length === 0) {
        throw new NotFoundException(PessoaErrorMessage.NAO_ENCONTRADA_ESUS);
      }

      cidadaoBasico = this.selecionarCidadaoCorrespondente(
        cidadaos,
        documentoLimpo,
      );

      visualizacao = await this.esusService.buscarVisualizacaoCidadao(
        cidadaoBasico.id,
      );
    }

    if (!visualizacao && !cidadaoBasico) {
      throw new NotFoundException(PessoaErrorMessage.NAO_ENCONTRADA_ESUS);
    }

    const nome = truncar(
      visualizacao?.nome || cidadaoBasico?.nome,
      PESSOA_FIELD_LIMITS.NOME,
    );

    if (!nome) {
      throw new NotFoundException(PessoaErrorMessage.NOME_INDISPONIVEL_ESUS);
    }

    const esusId = truncar(
      visualizacao?.id ?? cidadaoBasico?.id ?? esusIdConhecido,
      PESSOA_FIELD_LIMITS.ESUS_ID,
    );

    const cpfBruto =
      limparDigitos(visualizacao?.cpf) ??
      limparDigitos(cidadaoBasico?.cpf) ??
      (documentoLimpo?.length === EsusDocumentoTamanho.CPF
        ? documentoLimpo
        : null);

    const cnsBruto =
      limparDigitos(visualizacao?.cns) ??
      limparDigitos(cidadaoBasico?.cns) ??
      (documentoLimpo?.length === EsusDocumentoTamanho.CNS
        ? documentoLimpo
        : null);

    const telefoneBruto =
      limparDigitos(visualizacao?.telefoneCelular) ??
      limparDigitos(visualizacao?.telefoneResidencial) ??
      limparDigitos(visualizacao?.telefoneContato) ??
      limparDigitos(cidadaoBasico?.telefoneCelular) ??
      limparDigitos(cidadaoBasico?.telefoneResidencial);

    return {
      esusId,
      nome,
      cpf: truncar(cpfBruto, PESSOA_FIELD_LIMITS.CPF),
      cartaoSus: truncar(cnsBruto, PESSOA_FIELD_LIMITS.CARTAO_SUS),
      dataNascimento: parseDataEsus(
        visualizacao?.dataNascimento ?? cidadaoBasico?.dataNascimento,
      ),
      telefone: truncar(telefoneBruto, PESSOA_FIELD_LIMITS.TELEFONE),
      endereco: montarEnderecoEsus(visualizacao?.endereco),
      municipio: montarMunicipioEsus(visualizacao?.endereco),
    };
  }

  private async salvarOuAtualizarPessoaEsus(
    dados: DadosMapeadosEsus,
    documentoReferencia: string,
    pessoaIdPreferencial?: number,
  ): Promise<Pessoa> {
    const agora = new Date();
    const condicoesBusca: Prisma.PessoaWhereInput[] = [];

    if (pessoaIdPreferencial) {
      condicoesBusca.push({ id: pessoaIdPreferencial });
    }
    if (dados.esusId) {
      condicoesBusca.push({ esusId: dados.esusId });
    }
    if (dados.cpf) {
      const cpfsCandidatos = [dados.cpf];
      if (dados.cpf.length === EsusDocumentoTamanho.CPF) {
        cpfsCandidatos.push(formatarCpfComMascara(dados.cpf));
      }
      condicoesBusca.push({ cpf: { in: cpfsCandidatos } });
    }
    if (dados.cartaoSus) {
      condicoesBusca.push({ cartaoSus: dados.cartaoSus });
    }

    const existentes =
      condicoesBusca.length > 0
        ? await this.prisma.pessoa.findMany({
            where: { OR: condicoesBusca },
          })
        : [];

    if (existentes.length > 0) {
      const principal =
        (pessoaIdPreferencial
          ? existentes.find((p) => p.id === pessoaIdPreferencial)
          : undefined) ??
        existentes.find((p) => {
          const pCpf = limparDigitos(p.cpf);
          const pCns = limparDigitos(p.cartaoSus);
          return (
            pCpf === documentoReferencia ||
            pCns === documentoReferencia ||
            (dados.esusId !== null && p.esusId === dados.esusId)
          );
        }) ??
        existentes[0];

      const outroComMesmoEsusId = dados.esusId
        ? existentes.some(
            (p) => p.id !== principal.id && p.esusId === dados.esusId,
          )
        : false;
      const outroComMesmoCpf = dados.cpf
        ? existentes.some(
            (p) => p.id !== principal.id && limparDigitos(p.cpf) === dados.cpf,
          )
        : false;
      const outroComMesmoCns = dados.cartaoSus
        ? existentes.some(
            (p) =>
              p.id !== principal.id &&
              limparDigitos(p.cartaoSus) === dados.cartaoSus,
          )
        : false;

      return this.prisma.pessoa.update({
        where: { id: principal.id },
        data: {
          esusId: outroComMesmoEsusId
            ? undefined
            : (dados.esusId ?? principal.esusId),
          nome: dados.nome,
          cpf: outroComMesmoCpf ? undefined : (dados.cpf ?? principal.cpf),
          cartaoSus: outroComMesmoCns
            ? undefined
            : (dados.cartaoSus ?? principal.cartaoSus),
          dataNascimento: dados.dataNascimento ?? principal.dataNascimento,
          telefone: dados.telefone ?? principal.telefone,
          endereco: dados.endereco ?? principal.endereco,
          municipio: dados.municipio ?? principal.municipio,
          esusSincronizadoEm: agora,
          ativo: true,
        },
      });
    }

    return this.prisma.pessoa.create({
      data: {
        esusId: dados.esusId,
        nome: dados.nome,
        cpf: dados.cpf,
        cartaoSus: dados.cartaoSus,
        dataNascimento: dados.dataNascimento ?? undefined,
        telefone: dados.telefone,
        endereco: dados.endereco,
        municipio: dados.municipio,
        esusSincronizadoEm: agora,
      },
    });
  }

  private selecionarCidadaoCorrespondente(
    cidadaos: Cidadao[],
    documentoLimpo: string,
  ): Cidadao {
    return (
      cidadaos.find((cidadao) => {
        const cpf = limparDigitos(cidadao.cpf);
        const cns = limparDigitos(cidadao.cns);
        return cpf === documentoLimpo || cns === documentoLimpo;
      }) ?? cidadaos[0]
    );
  }

  findAll({ page, limit }: PaginationDto) {
    return this.prisma.pessoa.findMany({
      skip: (page - 1) * limit,
      take: limit,
      where: { ativo: true },
      orderBy: { nome: "asc" },
    });
  }

  async findOne(id: number) {
    const item = await this.prisma.pessoa.findUnique({ where: { id } });
    if (!item) throw new NotFoundException(PessoaErrorMessage.NAO_ENCONTRADA);
    return item;
  }

  async historico(id: number) {
    await this.findOne(id);
    return this.prisma.viagemPessoa.findMany({
      where: { pessoaId: id },
      include: {
        viagem: {
          include: {
            motorista: true,
            veiculo: true,
            cidadeOrigem: true,
            cidadeDestino: true,
          },
        },
      },
      orderBy: { viagem: { dataSaida: "desc" } },
    });
  }

  async update(id: number, dto: UpdatePessoaDto) {
    await this.findOne(id);
    return this.prisma.pessoa.update({
      where: { id },
      data: {
        ...dto,
        dataNascimento: dto.dataNascimento
          ? new Date(dto.dataNascimento)
          : undefined,
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.pessoa.update({
      where: { id },
      data: { ativo: false },
    });
  }
}
