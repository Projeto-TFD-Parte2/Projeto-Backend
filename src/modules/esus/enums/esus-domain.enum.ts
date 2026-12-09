export enum EsusDocumentoTamanho {
  CPF = 11,
  CNS = 15,
}

export enum EsusSituacaoAgendamento {
  AGENDADO = "AGENDADO",
  ATENDIMENTO_REALIZADO = "ATENDIMENTO_REALIZADO",
  CANCELADO = "CANCELADO",
  CIDADAO_PRESENTE_NA_UNIDADE = "CIDADAO_PRESENTE_NA_UNIDADE",
  NAO_AGUARDOU = "NAO_AGUARDOU",
  NAO_COMPARECEU = "NAO_COMPARECEU",
}

export const ESUS_TODAS_SITUACOES_AGENDAMENTO: EsusSituacaoAgendamento[] =
  Object.values(EsusSituacaoAgendamento);

export enum EsusDesfechoVisita {
  VISITA_REALIZADA = "VISITA_REALIZADA",
}
