import {
  BpaIndicadorDestino,
  BpaTipoRelatorio,
} from "./enums";

export interface BpaEstabelecimento {
  cnes: string;
  nomeEstabelecimento: string;
  uf: string;
  municipio: string;
  codigoIbgeMunicipio: string;
  orgaoResponsavel: string;
  siglaOrgao: string;
  cnpj: string;
  orgaoDestino: string;
  indicadorDestino: BpaIndicadorDestino;
}

export interface BpaItemConsolidado {
  sequencia: string;
  procedimento: string;
  descricaoProcedimento: string;
  cbo: string;
  descricaoCbo: string;
  idade: string;
  quantidade: number;
  valorUnitario: number;
}

export interface BpaItemIndividualizado extends BpaItemConsolidado {
  cnsProfissional: string;
  dataAtendimento: string;
  cnsPaciente: string;
  nomePaciente: string;
  sexo: "M" | "F";
  dataNascimento: string;
  codigoIbgeResidencia: string;
  racaCor: string;
  cid: string;
  caraterAtendimento: string;
  cep: string;
  municipioDestino: string;
}

export interface BpaFolha<TItem = BpaItemConsolidado> {
  numeroFolha: string;
  itens: TItem[];
  totalQuantidade: number;
}

export interface BpaRelatorioResponse {
  mockado: boolean;
  avisoMock: string;
  tipo: BpaTipoRelatorio;
  competencia: string;
  mes: string;
  ano: string;
  geradoEm: string;
  estabelecimento: BpaEstabelecimento;
  resumo: {
    totalLinhas: number;
    totalFolhas: number;
    totalQuantidade: number;
    campoControle: string;
    valorEstimadoTotal: number;
  };
  folhas: BpaFolha<BpaItemConsolidado | BpaItemIndividualizado>[];
  previaMagnetico: string;
}
