export enum BpaTipoRelatorio {
  CONSOLIDADO = "BPA-C",
  INDIVIDUALIZADO = "BPA-I",
}

export enum BpaFormatoExportacao {
  PDF = "pdf",
  TXT = "txt",
  CSV = "csv",
}

export enum BpaIndicadorRegistro {
  HEADER = "01",
  CONSOLIDADO = "02",
  INDIVIDUALIZADO = "03",
}

export enum BpaOrigemSistema {
  BPA = "BPA",
  EXTERNO = "EXT",
}

export enum BpaIndicadorDestino {
  MUNICIPAL = "M",
  ESTADUAL = "E",
}

export const BPA_LAYOUT_CONFIG = {
  HEADER_MAGIC: "#BPA#",
  LINHAS_POR_FOLHA: 20,
  CONTROLE_MODULO: 1111,
  CONTROLE_OFFSET: 1111,
  SISTEMA_VERSAO: "TFD-1.0.0",
  LINE_BREAK: "\r\n",
  IDADE_NAO_EXIGIDA: "999",
  TAMANHO_CNES: 7,
  TAMANHO_COMPETENCIA: 6,
  TAMANHO_CBO: 6,
  TAMANHO_FOLHA: 3,
  TAMANHO_SEQUENCIA: 2,
  TAMANHO_PROCEDIMENTO: 10,
  TAMANHO_IDADE: 3,
  TAMANHO_QUANTIDADE: 6,
  TAMANHO_ORIGEM: 3,
  TAMANHO_CONTROLE: 4,
  TAMANHO_TOTAL_LINHAS: 6,
  TAMANHO_TOTAL_FOLHAS: 6,
  TAMANHO_ORGAO_RESPONSAVEL: 30,
  TAMANHO_SIGLA_ORGAO: 6,
  TAMANHO_CNPJ: 14,
  TAMANHO_ORGAO_DESTINO: 40,
  TAMANHO_VERSAO: 10,
  TAMANHO_CNS: 15,
  TAMANHO_NOME_PACIENTE: 30,
  TAMANHO_MUNICIPIO_IBGE: 6,
  TAMANHO_CID: 4,
  TAMANHO_CEP: 8,
} as const;

export const BPA_MIME_TYPE: Record<BpaFormatoExportacao, string> = {
  [BpaFormatoExportacao.PDF]: "application/pdf",
  [BpaFormatoExportacao.TXT]: "text/plain; charset=utf-8",
  [BpaFormatoExportacao.CSV]: "text/csv; charset=utf-8",
};
