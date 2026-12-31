export enum EsusSessaoDuplicadaPattern {
  JA_LOGADO = "ja esta logado em outra sessao",
  CONTINUAR_NESTA = "continuar nesta aqui",
}

export enum EsusErrorMessage {
  URL_NAO_CONFIGURADA = "A variável ESUS_URL não está configurada",
  CREDENCIAIS_NAO_CONFIGURADAS = "As credenciais do e-SUS não estão configuradas",
  FALHA_AUTENTICACAO = "Não foi possível autenticar no e-SUS PEC. Verifique as credenciais configuradas.",
  ERRO_AUTENTICACAO = "Erro ao autenticar no e-SUS PEC. Verifique a URL, as credenciais e a conexão.",
  DOCUMENTO_INVALIDO = "Informe um CPF com 11 dígitos ou CNS com 15 dígitos",
  ID_CIDADAO_INVALIDO = "ID do cidadão inválido",
  CIDADAO_NAO_ENCONTRADO = "Cidadão não encontrado no e-SUS PEC",
  ERRO_PESQUISA_CIDADAO = "Não foi possível pesquisar o cidadão no e-SUS PEC",
  ERRO_DETALHES_CIDADAO = "Não foi possível carregar os detalhes do cidadão no e-SUS PEC",
  TOKEN_DETALHES_INVALIDO = "Link de acesso ao prontuário inválido ou expirado. Realize a busca por CPF ou CNS novamente.",
  RATE_LIMIT_EXCEDIDO = "Muitas consultas ao e-SUS em um curto intervalo. Aguarde alguns segundos antes de tentar novamente.",
}
