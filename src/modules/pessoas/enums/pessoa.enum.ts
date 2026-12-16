export const PESSOA_FIELD_LIMITS = {
  ESUS_ID: 40,
  NOME: 160,
  CPF: 14,
  CARTAO_SUS: 20,
  TELEFONE: 20,
  ENDERECO: 255,
  MUNICIPIO: 120,
  TIMESTAMP_MS_THRESHOLD: 1e12,
  MS_PER_SECOND: 1000,
} as const;

export const PESSOA_ESUS_SYNC_CONFIG = {
  DEFAULT_TTL_HOURS: 24,
  MS_PER_HOUR: 3_600_000,
} as const;

export enum PessoaErrorMessage {
  NAO_ENCONTRADA = "Pessoa não encontrada",
  NAO_ENCONTRADA_ESUS = "Nenhum paciente encontrado no e-SUS para o CPF/CNS informado.",
  NOME_INDISPONIVEL_ESUS = "O registro retornado pelo e-SUS não possui nome válido.",
  SEM_DOCUMENTO_PARA_SYNC = "Este paciente não possui CPF, Cartão SUS ou ID do e-SUS cadastrado para sincronização.",
}
