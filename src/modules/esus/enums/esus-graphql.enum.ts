export enum EsusGraphqlOperation {
  LOGIN = "Login",
  CIDADAO_LISTING = "CidadaoListing",
  CIDADAO_VISUALIZACAO = "CidadaoVisualizacao",
  PRONTUARIO_FAMILIAR = "ProntuarioFamiliar",
  ACOMP_VULNERABILIDADE = "ProntuarioFamiliarAcompVulnerabilidade",
  AGENDAMENTOS_PAGED = "AgendamentosCidadaoPaged",
  VISITAS_DOMICILIARES = "ProntuarioFamiliarVisitasDomiciliares",
}

export enum EsusPageSize {
  INITIAL_PAGE = 0,
  CIDADAO_LISTING = 51,
  AGENDAMENTOS = 15,
  VISITAS_DOMICILIARES = 10,
}
