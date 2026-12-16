import {
  BPA_LAYOUT_CONFIG,
  BpaIndicadorRegistro,
  BpaOrigemSistema,
  BpaTipoRelatorio,
} from "./enums";
import {
  BpaItemConsolidado,
  BpaItemIndividualizado,
  BpaRelatorioResponse,
} from "./bpa.types";

function removerAcentos(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase();
}

export function padNum(valor: string | number, tamanho: number): string {
  const somenteDigitos = String(valor).replace(/\D/g, "");
  return somenteDigitos.slice(-tamanho).padStart(tamanho, "0");
}

export function padAlfa(valor: string, tamanho: number): string {
  const limpo = removerAcentos(valor ?? "");
  return limpo.slice(0, tamanho).padEnd(tamanho, " ");
}

/**
 * Fórmula oficial DATASUS para `cbc-smt-vrf` (domínio 1111..2221):
 * ((somatório dos códigos de procedimento + somatório das quantidades) % 1111) + 1111
 */
export function calcularCampoControle(
  itens: Array<{ procedimento: string; quantidade: number }>,
): string {
  const modulo = BigInt(BPA_LAYOUT_CONFIG.CONTROLE_MODULO);
  const offset = BigInt(BPA_LAYOUT_CONFIG.CONTROLE_OFFSET);

  let somatorio = BigInt(0);
  for (const item of itens) {
    const codigo = BigInt(item.procedimento.replace(/\D/g, "") || "0");
    const qtd = BigInt(Math.max(0, Math.trunc(item.quantidade)));
    somatorio += codigo + qtd;
  }

  const controle = (somatorio % modulo) + offset;
  return padNum(controle.toString(), BPA_LAYOUT_CONFIG.TAMANHO_CONTROLE);
}

/**
 * Gera o arquivo posicional oficial DATASUS (BPA Magnético)
 * - Header (01): 130 posições + CRLF (132 bytes)
 * - BPA-C  (02): 48 posições + CRLF (50 bytes)
 * - BPA-I  (03): layout individualizado com identificação do paciente + CRLF
 */
export function gerarArquivoMagneticoTxt(
  relatorio: Omit<BpaRelatorioResponse, "previaMagnetico">,
): string {
  const { estabelecimento, competencia, folhas, resumo, tipo } = relatorio;

  const headerLine = [
    BpaIndicadorRegistro.HEADER,
    BPA_LAYOUT_CONFIG.HEADER_MAGIC,
    padNum(competencia, BPA_LAYOUT_CONFIG.TAMANHO_COMPETENCIA),
    padNum(resumo.totalLinhas, BPA_LAYOUT_CONFIG.TAMANHO_TOTAL_LINHAS),
    padNum(resumo.totalFolhas, BPA_LAYOUT_CONFIG.TAMANHO_TOTAL_FOLHAS),
    padNum(resumo.campoControle, BPA_LAYOUT_CONFIG.TAMANHO_CONTROLE),
    padAlfa(
      estabelecimento.orgaoResponsavel,
      BPA_LAYOUT_CONFIG.TAMANHO_ORGAO_RESPONSAVEL,
    ),
    padAlfa(estabelecimento.siglaOrgao, BPA_LAYOUT_CONFIG.TAMANHO_SIGLA_ORGAO),
    padNum(estabelecimento.cnpj, BPA_LAYOUT_CONFIG.TAMANHO_CNPJ),
    padAlfa(
      estabelecimento.orgaoDestino,
      BPA_LAYOUT_CONFIG.TAMANHO_ORGAO_DESTINO,
    ),
    padAlfa(estabelecimento.indicadorDestino, 1),
    padAlfa(BPA_LAYOUT_CONFIG.SISTEMA_VERSAO, BPA_LAYOUT_CONFIG.TAMANHO_VERSAO),
  ].join("");

  const detailLines: string[] = [];

  for (const folha of folhas) {
    for (const item of folha.itens) {
      if (tipo === BpaTipoRelatorio.CONSOLIDADO) {
        const line = [
          BpaIndicadorRegistro.CONSOLIDADO,
          padNum(estabelecimento.cnes, BPA_LAYOUT_CONFIG.TAMANHO_CNES),
          padNum(competencia, BPA_LAYOUT_CONFIG.TAMANHO_COMPETENCIA),
          padAlfa(item.cbo, BPA_LAYOUT_CONFIG.TAMANHO_CBO),
          padNum(folha.numeroFolha, BPA_LAYOUT_CONFIG.TAMANHO_FOLHA),
          padNum(item.sequencia, BPA_LAYOUT_CONFIG.TAMANHO_SEQUENCIA),
          padNum(item.procedimento, BPA_LAYOUT_CONFIG.TAMANHO_PROCEDIMENTO),
          padNum(item.idade, BPA_LAYOUT_CONFIG.TAMANHO_IDADE),
          padNum(item.quantidade, BPA_LAYOUT_CONFIG.TAMANHO_QUANTIDADE),
          padAlfa(BpaOrigemSistema.BPA, BPA_LAYOUT_CONFIG.TAMANHO_ORIGEM),
        ].join("");
        detailLines.push(line);
      } else {
        const ind = item as BpaItemIndividualizado;
        const line = [
          BpaIndicadorRegistro.INDIVIDUALIZADO,
          padNum(estabelecimento.cnes, BPA_LAYOUT_CONFIG.TAMANHO_CNES),
          padNum(competencia, BPA_LAYOUT_CONFIG.TAMANHO_COMPETENCIA),
          padNum(ind.cnsProfissional, BPA_LAYOUT_CONFIG.TAMANHO_CNS),
          padAlfa(ind.cbo, BPA_LAYOUT_CONFIG.TAMANHO_CBO),
          padNum(ind.dataAtendimento, 8),
          padNum(folha.numeroFolha, BPA_LAYOUT_CONFIG.TAMANHO_FOLHA),
          padNum(ind.sequencia, BPA_LAYOUT_CONFIG.TAMANHO_SEQUENCIA),
          padNum(ind.procedimento, BPA_LAYOUT_CONFIG.TAMANHO_PROCEDIMENTO),
          padNum(ind.cnsPaciente, BPA_LAYOUT_CONFIG.TAMANHO_CNS),
          padAlfa(ind.sexo, 1),
          padNum(
            ind.codigoIbgeResidencia,
            BPA_LAYOUT_CONFIG.TAMANHO_MUNICIPIO_IBGE,
          ),
          padAlfa(ind.cid, BPA_LAYOUT_CONFIG.TAMANHO_CID),
          padNum(ind.idade, BPA_LAYOUT_CONFIG.TAMANHO_IDADE),
          padNum(ind.quantidade, BPA_LAYOUT_CONFIG.TAMANHO_QUANTIDADE),
          padNum(ind.caraterAtendimento, 2),
          padAlfa("", 13), // número autorização (opcional)
          padAlfa(BpaOrigemSistema.BPA, BPA_LAYOUT_CONFIG.TAMANHO_ORIGEM),
          padAlfa(ind.nomePaciente, BPA_LAYOUT_CONFIG.TAMANHO_NOME_PACIENTE),
          padNum(ind.dataNascimento, 8),
          padNum(ind.racaCor, 2),
          padAlfa("", 4), // etnia
          padNum("010", 3), // nacionalidade brasileira
          padAlfa("", 3), // serviço
          padAlfa("", 3), // classificação
          padAlfa("", 8), // eqp_seq
          padAlfa("", 4), // eqp_area
          padAlfa("", 14), // cnpj
          padNum(ind.cep, BPA_LAYOUT_CONFIG.TAMANHO_CEP),
        ].join("");
        detailLines.push(line);
      }
    }
  }

  return [headerLine, ...detailLines].join(BPA_LAYOUT_CONFIG.LINE_BREAK) + BPA_LAYOUT_CONFIG.LINE_BREAK;
}

function escapeCsv(valor: string | number): string {
  const texto = String(valor ?? "");
  if (texto.includes(";") || texto.includes('"') || texto.includes("\n")) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
}

export function gerarArquivoCsv(relatorio: BpaRelatorioResponse): string {
  const isIndividual = relatorio.tipo === BpaTipoRelatorio.INDIVIDUALIZADO;
  const cabecalho = isIndividual
    ? [
        "Folha",
        "Sequencia",
        "CNES",
        "Competencia",
        "DataAtendimento",
        "CNS_Paciente",
        "Paciente",
        "Sexo",
        "DataNascimento",
        "Idade",
        "CID",
        "Procedimento",
        "Descricao",
        "CBO",
        "Quantidade",
        "Destino",
      ]
    : [
        "Folha",
        "Sequencia",
        "CNES",
        "Estabelecimento",
        "UF",
        "Competencia",
        "Procedimento",
        "Descricao",
        "CBO",
        "Idade",
        "Quantidade",
      ];

  const linhas: string[] = [cabecalho.join(";")];

  for (const folha of relatorio.folhas) {
    for (const item of folha.itens) {
      if (isIndividual) {
        const ind = item as BpaItemIndividualizado;
        linhas.push(
          [
            folha.numeroFolha,
            ind.sequencia,
            relatorio.estabelecimento.cnes,
            relatorio.competencia,
            ind.dataAtendimento,
            ind.cnsPaciente,
            ind.nomePaciente,
            ind.sexo,
            ind.dataNascimento,
            ind.idade,
            ind.cid,
            ind.procedimento,
            ind.descricaoProcedimento,
            ind.cbo,
            ind.quantidade,
            ind.municipioDestino,
          ]
            .map(escapeCsv)
            .join(";"),
        );
      } else {
        const con = item as BpaItemConsolidado;
        linhas.push(
          [
            folha.numeroFolha,
            con.sequencia,
            relatorio.estabelecimento.cnes,
            relatorio.estabelecimento.nomeEstabelecimento,
            relatorio.estabelecimento.uf,
            relatorio.competencia,
            con.procedimento,
            con.descricaoProcedimento,
            con.cbo,
            con.idade,
            con.quantidade,
          ]
            .map(escapeCsv)
            .join(";"),
        );
      }
    }
  }

  // BOM UTF-8 para abrir corretamente com acentos no Excel
  return "\uFEFF" + linhas.join("\r\n");
}
