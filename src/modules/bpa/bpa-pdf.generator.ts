import { BPA_LAYOUT_CONFIG, BpaTipoRelatorio } from "./enums";
import {
  BpaFolha,
  BpaItemConsolidado,
  BpaItemIndividualizado,
  BpaRelatorioResponse,
} from "./bpa.types";
import { padNum } from "./bpa-formatter.util";

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;

// Cor azul-marinho institucional do formulário SUS/BPA-C
const SUS_BLUE_STROKE = "0.14 0.25 0.42";
const SUS_BLUE_FILL = "0.11 0.24 0.46";
const TEXT_DARK = "0.08 0.12 0.18";
const TEXT_MUTED = "0.35 0.40 0.48";

/**
 * Converte string UTF-8 para literal octal seguro em WinAnsiEncoding (PDF Type1 Standard Fonts).
 */
function pdfEscapeWinAnsi(text: string): string {
  const bytes: string[] = [];
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code === 0x28 || code === 0x29 || code === 0x5c) {
      bytes.push("\\" + text[i]);
    } else if (code >= 0x20 && code <= 0x7e) {
      bytes.push(text[i]);
    } else if (code >= 0xa0 && code <= 0xff) {
      bytes.push("\\" + code.toString(8).padStart(3, "0"));
    } else if (code === 0x2013) {
      bytes.push("\\226");
    } else if (code === 0x2014) {
      bytes.push("\\227");
    } else {
      bytes.push(" ");
    }
  }
  return `(${bytes.join("")})`;
}

class PdfPageBuilder {
  private commands: string[] = [];

  private y(topPt: number): number {
    return Number((A4_HEIGHT - topPt).toFixed(2));
  }

  setStrokeColor(rgb: string) {
    this.commands.push(`${rgb} RG`);
  }

  setFillColor(rgb: string) {
    this.commands.push(`${rgb} rg`);
  }

  setLineWidth(width: number) {
    this.commands.push(`${width.toFixed(2)} w`);
  }

  rect(x: number, top: number, w: number, h: number, stroke = true, fill = false) {
    const yBottom = this.y(top + h);
    const op = stroke && fill ? "B" : fill ? "f" : "S";
    this.commands.push(
      `${x.toFixed(2)} ${yBottom.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${op}`,
    );
  }

  line(x1: number, top1: number, x2: number, top2: number) {
    this.commands.push(
      `${x1.toFixed(2)} ${this.y(top1).toFixed(2)} m ${x2.toFixed(2)} ${this.y(top2).toFixed(2)} l S`,
    );
  }

  text(
    x: number,
    topBaseline: number,
    content: string,
    size: number,
    bold = false,
    color = TEXT_DARK,
  ) {
    const font = bold ? "/F2" : "/F1";
    this.commands.push(
      `BT ${color} rg ${font} ${size.toFixed(1)} Tf ${x.toFixed(2)} ${this.y(topBaseline).toFixed(2)} Td ${pdfEscapeWinAnsi(content)} Tj ET`,
    );
  }

  /**
   * Desenha uma grade de caixinhas individuais (estilo formulário oficial BPA-C com divisórias abertas no topo).
   */
  digitBoxes(
    x: number,
    top: number,
    count: number,
    cellWidth: number,
    height: number,
    value: string,
    closedTop = false,
  ) {
    const totalW = count * cellWidth;
    this.setStrokeColor(SUS_BLUE_STROKE);
    this.setLineWidth(0.75);

    if (closedTop) {
      this.rect(x, top, totalW, height, true, false);
    } else {
      // Base + laterais (como no formulário oficial da foto)
      this.line(x, top, x, top + height);
      this.line(x, top + height, x + totalW, top + height);
      this.line(x + totalW, top, x + totalW, top + height);
    }

    // Divisórias internas
    for (let i = 1; i < count; i++) {
      const dx = x + i * cellWidth;
      const tickTop = closedTop ? top : top + height * 0.35;
      this.line(dx, tickTop, dx, top + height);
    }

    // Dígitos centralizados em cada célula
    const padded = value.slice(0, count);
    for (let i = 0; i < padded.length; i++) {
      const ch = padded[i];
      if (ch && ch !== " ") {
        const cx = x + i * cellWidth + cellWidth * 0.28;
        this.text(cx, top + height - 4.2, ch, 9.5, true, TEXT_DARK);
      }
    }
  }

  toStream(): string {
    return this.commands.join("\n");
  }
}

function buildBpaConsolidadoPage(
  relatorio: BpaRelatorioResponse,
  folha: BpaFolha<BpaItemConsolidado>,
): string {
  const p = new PdfPageBuilder();
  const margin = 24;
  const contentW = A4_WIDTH - margin * 2;
  const { estabelecimento, mes, ano } = relatorio;

  // Moldura externa geral
  p.setStrokeColor(SUS_BLUE_STROKE);
  p.setLineWidth(1.0);
  p.rect(margin, 24, contentW, A4_HEIGHT - 48, true, false);

  // ==================== CABEÇALHO OFICIAL ====================
  const headerTop = 30;
  const headerH = 52;
  const logoBoxW = 185;
  const titleBoxX = margin + 6 + logoBoxW + 8;
  const titleBoxW = contentW - 12 - logoBoxW - 8;

  p.setLineWidth(0.9);
  p.rect(margin + 6, headerTop, logoBoxW, headerH, true, false);
  p.rect(titleBoxX, headerTop, titleBoxW, headerH, true, false);

  // Marca estilizada Ministério da Saúde / SUS
  p.text(margin + 14, headerTop + 21, "Ministério", 10, false, SUS_BLUE_FILL);
  p.text(margin + 14, headerTop + 34, "da Saúde", 10, false, SUS_BLUE_FILL);

  // Cruz azul do SUS
  const crossX = margin + 78;
  const crossY = headerTop + 10;
  p.setFillColor(SUS_BLUE_FILL);
  p.rect(crossX + 10, crossY, 12, 32, false, true);
  p.rect(crossX, crossY + 10, 32, 12, false, true);

  p.text(crossX + 36, headerTop + 25, "SUS", 18, true, SUS_BLUE_FILL);
  p.text(crossX + 36, headerTop + 36, "Sistema Único", 6.5, false, SUS_BLUE_FILL);
  p.text(crossX + 36, headerTop + 44, "de Saúde", 6.5, false, SUS_BLUE_FILL);

  // Título BPA-C
  p.text(titleBoxX + 14, headerTop + 32, "BPA-C", 22, true, SUS_BLUE_FILL);
  p.text(
    titleBoxX + 98,
    headerTop + 22,
    "Boletim de Produção Ambulatorial",
    11.5,
    true,
    SUS_BLUE_FILL,
  );
  p.text(
    titleBoxX + 132,
    headerTop + 38,
    "Dados Consolidados",
    11,
    true,
    SUS_BLUE_FILL,
  );

  // ==================== DADOS OPERACIONAIS ====================
  const opTop = 94;
  const opH = 88;
  p.setStrokeColor(SUS_BLUE_STROKE);
  p.setLineWidth(0.85);
  p.rect(margin + 6, opTop, contentW - 12, opH, true, false);

  // Rótulo recortado "Dados Operacionais"
  p.setFillColor("1 1 1");
  p.rect(margin + 20, opTop - 6, 98, 12, false, true);
  p.text(margin + 24, opTop + 3, "Dados Operacionais", 9.5, true, SUS_BLUE_FILL);

  // Linha 1: CNES (7 caixas) + Nome do Estabelecimento
  const cnesX = margin + 16;
  const cnesTop = opTop + 18;
  p.text(cnesX, cnesTop - 3, "CNES do Estabelecimento", 7.5, true, SUS_BLUE_FILL);
  p.digitBoxes(cnesX, cnesTop, 7, 17, 20, padNum(estabelecimento.cnes, 7), true);

  const nomeX = cnesX + 7 * 17 + 16;
  const nomeW = margin + contentW - 16 - nomeX;
  p.text(
    nomeX,
    cnesTop - 3,
    "NOME DO ESTABELECIMENTO DE SAÚDE",
    7.5,
    true,
    SUS_BLUE_FILL,
  );
  p.setStrokeColor(SUS_BLUE_STROKE);
  p.rect(nomeX, cnesTop, nomeW, 20, true, false);
  p.text(
    nomeX + 6,
    cnesTop + 14,
    estabelecimento.nomeEstabelecimento.slice(0, 56),
    9,
    true,
    TEXT_DARK,
  );

  // Linha 2: UF (2) + MÊS (2) / ANO (4) + FOLHA (3)
  const row2Top = opTop + 56;
  p.text(cnesX, row2Top - 3, "UF", 7.5, true, SUS_BLUE_FILL);
  p.digitBoxes(cnesX, row2Top, 2, 18, 20, estabelecimento.uf.slice(0, 2), true);

  const compX = margin + 225;
  p.text(compX + 4, row2Top - 3, "MÊS", 7.5, true, SUS_BLUE_FILL);
  p.text(compX + 54, row2Top - 3, "ANO", 7.5, true, SUS_BLUE_FILL);
  p.digitBoxes(compX, row2Top, 2, 17, 20, mes, true);
  p.digitBoxes(compX + 34, row2Top, 4, 17, 20, ano, true);

  const folhaX = margin + contentW - 16 - 3 * 18;
  p.text(folhaX + 10, row2Top - 3, "FOLHA", 7.5, true, SUS_BLUE_FILL);
  p.digitBoxes(
    folhaX,
    row2Top,
    3,
    18,
    20,
    padNum(folha.numeroFolha, 3),
    true,
  );

  // ==================== ATENDIMENTO REALIZADO (20 LINHAS) ====================
  const gridTop = 196;
  const gridH = 534;
  p.setStrokeColor(SUS_BLUE_STROKE);
  p.setLineWidth(0.85);
  p.rect(margin + 6, gridTop, contentW - 12, gridH, true, false);

  p.setFillColor("1 1 1");
  p.rect(margin + 20, gridTop - 6, 126, 12, false, true);
  p.text(
    margin + 24,
    gridTop + 3,
    "ATENDIMENTO REALIZADO",
    9.5,
    true,
    SUS_BLUE_FILL,
  );

  // Cabeçalhos das colunas
  const colSeqX = margin + 20;
  const colProcX = margin + 78;
  const colCboX = margin + 250;
  const colIdadeX = margin + 370;
  const colQtdX = margin + 440;

  const colHeaderY = gridTop + 20;
  p.text(colSeqX - 2, colHeaderY, "SEQUÊNCIA", 7.5, true, SUS_BLUE_FILL);
  p.text(colProcX + 38, colHeaderY, "PROCEDIMENTO", 7.5, true, SUS_BLUE_FILL);
  p.text(colCboX + 32, colHeaderY, "CBO", 7.5, true, SUS_BLUE_FILL);
  p.text(colIdadeX + 10, colHeaderY, "IDADE", 7.5, true, SUS_BLUE_FILL);
  p.text(colQtdX + 18, colHeaderY, "QUANTIDADE", 7.5, true, SUS_BLUE_FILL);

  // 20 linhas fixas (01 a 20)
  const firstRowTop = gridTop + 28;
  const rowStep = 23.5;

  for (let i = 0; i < BPA_LAYOUT_CONFIG.LINHAS_POR_FOLHA; i++) {
    const item = folha.itens[i];
    const rTop = firstRowTop + i * rowStep;
    const seqStr = padNum(i + 1, 2);

    // Sequência (caixinha aberta no topo com número 01..20)
    p.setStrokeColor(SUS_BLUE_STROKE);
    p.setLineWidth(0.75);
    p.line(colSeqX, rTop, colSeqX, rTop + 16);
    p.line(colSeqX, rTop + 16, colSeqX + 34, rTop + 16);
    p.line(colSeqX + 34, rTop, colSeqX + 34, rTop + 16);
    p.text(colSeqX + 10, rTop + 12, seqStr, 9, true, SUS_BLUE_FILL);

    // Procedimento (10 dígitos)
    p.digitBoxes(
      colProcX,
      rTop,
      10,
      14.5,
      16,
      item ? padNum(item.procedimento, 10) : "",
    );

    // CBO (6 dígitos)
    p.digitBoxes(colCboX, rTop, 6, 14.5, 16, item ? item.cbo.slice(0, 6) : "");

    // Idade (3 dígitos)
    p.digitBoxes(
      colIdadeX,
      rTop,
      3,
      15,
      16,
      item ? padNum(item.idade, 3) : "",
    );

    // Quantidade (6 dígitos)
    p.digitBoxes(
      colQtdX,
      rTop,
      6,
      15,
      16,
      item ? padNum(item.quantidade, 6) : "",
    );
  }

  // Linha TOTAL
  const totalTop = firstRowTop + BPA_LAYOUT_CONFIG.LINHAS_POR_FOLHA * rowStep + 6;
  p.text(colQtdX - 46, totalTop + 13, "TOTAL", 9.5, true, SUS_BLUE_FILL);
  p.digitBoxes(
    colQtdX,
    totalTop,
    6,
    15,
    18,
    padNum(folha.totalQuantidade, 6),
  );

  // ==================== FORMALIZAÇÃO ====================
  const formTop = 740;
  const formH = 72;
  p.setStrokeColor(SUS_BLUE_STROKE);
  p.setLineWidth(0.85);
  p.rect(margin + 6, formTop, contentW - 12, formH, true, false);

  p.setFillColor("1 1 1");
  p.rect(margin + 20, formTop - 6, 70, 12, false, true);
  p.text(margin + 24, formTop + 3, "Formalização", 9.5, true, SUS_BLUE_FILL);

  const halfW = (contentW - 36) / 2;
  const leftBoxX = margin + 14;
  const rightBoxX = leftBoxX + halfW + 8;
  const subBoxTop = formTop + 14;
  const subBoxH = 50;

  p.rect(leftBoxX, subBoxTop, halfW, subBoxH, true, false);
  p.rect(rightBoxX, subBoxTop, halfW, subBoxH, true, false);

  p.setFillColor("1 1 1");
  p.rect(leftBoxX + 18, subBoxTop - 5, 180, 10, false, true);
  p.text(
    leftBoxX + 22,
    subBoxTop + 2.5,
    "RESPONSÁVEL (Estabelecimento de Saúde)",
    7.5,
    true,
    SUS_BLUE_FILL,
  );

  p.setFillColor("1 1 1");
  p.rect(rightBoxX + 34, subBoxTop - 5, 148, 10, false, true);
  p.text(
    rightBoxX + 38,
    subBoxTop + 2.5,
    "GESTOR MUNICIPAL/ESTADUAL",
    7.5,
    true,
    SUS_BLUE_FILL,
  );

  p.text(leftBoxX + 26, subBoxTop + 15, "CARIMBO", 6.5, false, TEXT_MUTED);
  p.text(leftBoxX + 155, subBoxTop + 15, "RUBRICA", 6.5, false, TEXT_MUTED);
  p.text(leftBoxX + 16, subBoxTop + 42, "DATA       /       /", 7, false, TEXT_MUTED);

  p.text(rightBoxX + 26, subBoxTop + 15, "CARIMBO", 6.5, false, TEXT_MUTED);
  p.text(rightBoxX + 155, subBoxTop + 15, "RUBRICA", 6.5, false, TEXT_MUTED);
  p.text(rightBoxX + 16, subBoxTop + 42, "DATA       /       /", 7, false, TEXT_MUTED);

  // Rodapé discreto de controle (sem poluir o formulário)
  p.text(
    margin + 8,
    A4_HEIGHT - 12,
    `Controle DATASUS (cbc-smt-vrf): ${relatorio.resumo.campoControle}  |  Gerado em ${new Date(relatorio.geradoEm).toLocaleDateString("pt-BR")}  |  ${relatorio.mockado ? "DADOS MOCKADOS PARA HOMOLOGAÇÃO" : "TFD"}`,
    7,
    false,
    TEXT_MUTED,
  );

  return p.toStream();
}

function buildBpaIndividualizadoPage(
  relatorio: BpaRelatorioResponse,
  folha: BpaFolha<BpaItemIndividualizado>,
): string {
  const p = new PdfPageBuilder();
  const margin = 24;
  const contentW = A4_WIDTH - margin * 2;
  const { estabelecimento, mes, ano } = relatorio;

  p.setStrokeColor(SUS_BLUE_STROKE);
  p.setLineWidth(1.0);
  p.rect(margin, 24, contentW, A4_HEIGHT - 48, true, false);

  // Cabeçalho BPA-I
  p.setFillColor(SUS_BLUE_FILL);
  p.rect(margin + 6, 30, contentW - 12, 46, false, true);
  p.text(
    margin + 18,
    50,
    "BPA-I - Boletim de Produção Ambulatorial (Individualizado)",
    13,
    true,
    "1 1 1",
  );
  p.text(
    margin + 18,
    66,
    `CNES: ${estabelecimento.cnes}  |  ${estabelecimento.nomeEstabelecimento}  |  Competência: ${mes}/${ano}  |  Folha: ${folha.numeroFolha}`,
    8.5,
    false,
    "0.92 0.95 1",
  );

  // Cabeçalho da tabela
  const tableTop = 90;
  p.setFillColor("0.93 0.95 0.98");
  p.rect(margin + 6, tableTop, contentW - 12, 22, true, true);
  p.text(margin + 10, tableTop + 14, "SEQ", 7.5, true, SUS_BLUE_FILL);
  p.text(margin + 32, tableTop + 14, "PACIENTE", 7.5, true, SUS_BLUE_FILL);
  p.text(margin + 186, tableTop + 14, "CNS PACIENTE", 7.5, true, SUS_BLUE_FILL);
  p.text(margin + 274, tableTop + 14, "PROCEDIMENTO", 7.5, true, SUS_BLUE_FILL);
  p.text(margin + 350, tableTop + 14, "CID", 7.5, true, SUS_BLUE_FILL);
  p.text(margin + 384, tableTop + 14, "DATA", 7.5, true, SUS_BLUE_FILL);
  p.text(margin + 444, tableTop + 14, "DESTINO", 7.5, true, SUS_BLUE_FILL);
  p.text(margin + 522, tableTop + 14, "QTD", 7.5, true, SUS_BLUE_FILL);

  let y = tableTop + 22;
  const rowH = 26;
  for (const item of folha.itens) {
    p.setStrokeColor("0.82 0.85 0.90");
    p.setLineWidth(0.5);
    p.rect(margin + 6, y, contentW - 12, rowH, true, false);

    const dataFmt = `${item.dataAtendimento.slice(6, 8)}/${item.dataAtendimento.slice(4, 6)}/${item.dataAtendimento.slice(0, 4)}`;
    p.text(margin + 10, y + 16, item.sequencia, 8, true, TEXT_DARK);
    p.text(margin + 32, y + 16, item.nomePaciente.slice(0, 26), 7.5, true, TEXT_DARK);
    p.text(margin + 186, y + 16, item.cnsPaciente, 7.5, false, TEXT_DARK);
    p.text(margin + 274, y + 16, item.procedimento, 8, true, SUS_BLUE_FILL);
    p.text(margin + 350, y + 16, item.cid, 7.5, false, TEXT_DARK);
    p.text(margin + 384, y + 16, dataFmt, 7.5, false, TEXT_DARK);
    p.text(margin + 444, y + 16, item.municipioDestino.slice(0, 14), 7, false, TEXT_MUTED);
    p.text(margin + 524, y + 16, String(item.quantidade).padStart(3, "0"), 8, true, TEXT_DARK);
    y += rowH;
  }

  p.setFillColor("0.93 0.95 0.98");
  p.rect(margin + 6, y, contentW - 12, 24, true, true);
  p.text(margin + 404, y + 15, "TOTAL DA FOLHA:", 8.5, true, SUS_BLUE_FILL);
  p.text(
    margin + 502,
    y + 15,
    padNum(folha.totalQuantidade, 6),
    9,
    true,
    SUS_BLUE_FILL,
  );

  p.text(
    margin + 8,
    A4_HEIGHT - 12,
    `Controle DATASUS (cbc-smt-vrf): ${relatorio.resumo.campoControle}  |  Gerado em ${new Date(relatorio.geradoEm).toLocaleDateString("pt-BR")}  |  ${relatorio.mockado ? "DADOS MOCKADOS PARA HOMOLOGAÇÃO" : "TFD"}`,
    7,
    false,
    TEXT_MUTED,
  );

  return p.toStream();
}

/**
 * Monta um arquivo PDF 1.4 válido em Buffer sem dependências externas.
 */
export function gerarPdfBpaBuffer(relatorio: BpaRelatorioResponse): Buffer {
  const pageStreams = relatorio.folhas.map((folha) =>
    relatorio.tipo === BpaTipoRelatorio.CONSOLIDADO
      ? buildBpaConsolidadoPage(relatorio, folha as BpaFolha<BpaItemConsolidado>)
      : buildBpaIndividualizadoPage(
          relatorio,
          folha as BpaFolha<BpaItemIndividualizado>,
        ),
  );

  // Objetos PDF:
  // 1: Catalog
  // 2: Pages
  // 3: Font Helvetica (WinAnsiEncoding)
  // 4: Font Helvetica-Bold (WinAnsiEncoding)
  // 5..: pares (Page, ContentStream)
  const objects: string[] = [];
  const pageObjectIds: number[] = [];

  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj");
  objects.push(""); // placeholder para objeto 2 (/Pages)
  objects.push(
    "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj",
  );
  objects.push(
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj",
  );

  let nextId = 5;
  for (const stream of pageStreams) {
    const pageId = nextId++;
    const contentId = nextId++;
    pageObjectIds.push(pageId);

    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_WIDTH} ${A4_HEIGHT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj`,
    );

    const streamByteLen = Buffer.byteLength(stream, "latin1");
    objects.push(
      `${contentId} 0 obj\n<< /Length ${streamByteLen} >>\nstream\n${stream}\nendstream\nendobj`,
    );
  }

  objects[1] = `2 0 obj\n<< /Type /Pages /Count ${pageObjectIds.length} /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(" ")}] >>\nendobj`;

  const chunks: Buffer[] = [];
  const offsets: number[] = [0];
  let currentOffset = 0;

  const pushStr = (str: string) => {
    const buf = Buffer.from(str, "latin1");
    chunks.push(buf);
    currentOffset += buf.length;
  };

  pushStr("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");

  for (const obj of objects) {
    offsets.push(currentOffset);
    pushStr(obj + "\n");
  }

  const xrefOffset = currentOffset;
  pushStr(`xref\n0 ${objects.length + 1}\n`);
  pushStr("0000000000 65535 f \n");
  for (let i = 1; i <= objects.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`,
  );

  return Buffer.concat(chunks);
}
