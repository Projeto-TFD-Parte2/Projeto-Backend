import { Injectable } from "@nestjs/common";
import {
  BPA_LAYOUT_CONFIG,
  BPA_MIME_TYPE,
  BpaFormatoExportacao,
  BpaTipoRelatorio,
} from "./enums";
import { ExportarBpaQueryDto, GerarBpaQueryDto } from "./dto/bpa-query.dto";
import {
  BpaFolha,
  BpaItemConsolidado,
  BpaItemIndividualizado,
  BpaRelatorioResponse,
} from "./bpa.types";
import {
  AVISO_DADOS_MOCKADOS,
  MOCK_ESTABELECIMENTO_TFD,
  gerarItensConsolidadosMock,
  gerarItensIndividualizadosMock,
} from "./bpa-mock.data";
import {
  calcularCampoControle,
  gerarArquivoCsv,
  gerarArquivoMagneticoTxt,
  padNum,
} from "./bpa-formatter.util";
import { gerarPdfBpaBuffer } from "./bpa-pdf.generator";

@Injectable()
export class BpaService {
  private resolverCompetencia(competencia?: string): string {
    if (competencia && /^\d{6}$/.test(competencia)) {
      return competencia;
    }

    const agora = new Date();
    const ano = agora.getFullYear();
    const mes = String(agora.getMonth() + 1).padStart(2, "0");
    return `${ano}${mes}`;
  }

  private paginarEmFolhas<T extends { quantidade: number }>(
    itensBrutos: T[],
  ): BpaFolha<T & { sequencia: string }>[] {
    const limite = BPA_LAYOUT_CONFIG.LINHAS_POR_FOLHA;
    const folhas: BpaFolha<T & { sequencia: string }>[] = [];

    for (let i = 0; i < itensBrutos.length; i += limite) {
      const fatia = itensBrutos.slice(i, i + limite);
      const itensNumerados = fatia.map((item, idx) => ({
        ...item,
        sequencia: padNum(idx + 1, BPA_LAYOUT_CONFIG.TAMANHO_SEQUENCIA),
      }));

      const totalQuantidade = itensNumerados.reduce(
        (acc, item) => acc + item.quantidade,
        0,
      );

      folhas.push({
        numeroFolha: padNum(
          folhas.length + 1,
          BPA_LAYOUT_CONFIG.TAMANHO_FOLHA,
        ),
        itens: itensNumerados,
        totalQuantidade,
      });
    }

    return folhas;
  }

  gerarPreview(query: GerarBpaQueryDto): BpaRelatorioResponse {
    const competencia = this.resolverCompetencia(query.competencia);
    const tipo = query.tipo ?? BpaTipoRelatorio.CONSOLIDADO;
    const ano = competencia.slice(0, 4);
    const mes = competencia.slice(4, 6);

    const itensBrutos: Array<
      | Omit<BpaItemConsolidado, "sequencia">
      | Omit<BpaItemIndividualizado, "sequencia">
    > =
      tipo === BpaTipoRelatorio.INDIVIDUALIZADO
        ? gerarItensIndividualizadosMock(competencia)
        : gerarItensConsolidadosMock(competencia);

    const folhas = this.paginarEmFolhas(itensBrutos);

    const totalLinhas = itensBrutos.length;
    const totalFolhas = folhas.length;
    const totalQuantidade = itensBrutos.reduce(
      (acc, item) => acc + item.quantidade,
      0,
    );
    const valorEstimadoTotal = Number(
      itensBrutos
        .reduce((acc, item) => acc + item.quantidade * item.valorUnitario, 0)
        .toFixed(2),
    );
    const campoControle = calcularCampoControle(itensBrutos);

    const baseRelatorio: Omit<BpaRelatorioResponse, "previaMagnetico"> = {
      mockado: true,
      avisoMock: AVISO_DADOS_MOCKADOS,
      tipo,
      competencia,
      mes,
      ano,
      geradoEm: new Date().toISOString(),
      estabelecimento: MOCK_ESTABELECIMENTO_TFD,
      resumo: {
        totalLinhas,
        totalFolhas,
        totalQuantidade,
        campoControle,
        valorEstimadoTotal,
      },
      folhas,
    };

    const previaMagnetico = gerarArquivoMagneticoTxt(baseRelatorio);

    return {
      ...baseRelatorio,
      previaMagnetico,
    };
  }

  exportarRelatorio(query: ExportarBpaQueryDto): {
    buffer: Buffer;
    filename: string;
    contentType: string;
  } {
    const formato = query.formato ?? BpaFormatoExportacao.PDF;
    const relatorio = this.gerarPreview(query);
    const sufixoTipo =
      relatorio.tipo === BpaTipoRelatorio.CONSOLIDADO ? "BPAC" : "BPAI";
    const filename = `PA_${relatorio.competencia}_${sufixoTipo}.${formato}`;
    const contentType = BPA_MIME_TYPE[formato];

    if (formato === BpaFormatoExportacao.TXT) {
      return {
        buffer: Buffer.from(relatorio.previaMagnetico, "utf-8"),
        filename,
        contentType,
      };
    }

    if (formato === BpaFormatoExportacao.CSV) {
      const csv = gerarArquivoCsv(relatorio);
      return {
        buffer: Buffer.from(csv, "utf-8"),
        filename,
        contentType,
      };
    }

    const pdfBuffer = gerarPdfBpaBuffer(relatorio);
    return {
      buffer: pdfBuffer,
      filename,
      contentType,
    };
  }
}
