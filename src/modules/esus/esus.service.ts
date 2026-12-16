
import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import axios, { AxiosInstance } from "axios";
import { wrapper } from "axios-cookiejar-support";
import { CookieJar } from "tough-cookie";
import {
  ESUS_TODAS_SITUACOES_AGENDAMENTO,
  EsusClientConfig,
  EsusCookie,
  EsusDesfechoVisita,
  EsusDocumentoTamanho,
  EsusEndpoint,
  EsusErrorMessage,
  EsusGraphqlOperation,
  EsusHeader,
  EsusPageSize,
  EsusSessaoDuplicadaPattern,
} from "./enums";


export interface Cidadao {
  id: string;
  nome: string;
  nomeSocial?: string | null;
  cpf?: string | null;
  cns?: string | null;
  dataNascimento?: string | number | null;
  telefoneCelular?: string | null;
  telefoneResidencial?: string | null;
  sexo?: string | null;
  ativo?: boolean | null;
}

export interface CidadaoEnderecoEsus {
  bairro?: string | null;
  cep?: string | null;
  complemento?: string | null;
  logradouro?: string | null;
  numero?: string | null;
  pontoReferencia?: string | null;
  semNumero?: boolean | null;
  tipoLogradouro?: { nome?: string | null } | null;
  municipio?: { nome?: string | null } | null;
  uf?: { nome?: string | null; sigla?: string | null } | null;
}

export interface CidadaoVisualizacaoEsus extends Cidadao {
  telefoneContato?: string | null;
  endereco?: CidadaoEnderecoEsus | null;
}

@Injectable()
export class EsusService {
  private readonly logger = new Logger(EsusService.name);
  private client: AxiosInstance | null = null;
  private jar: CookieJar | null = null;
  private autenticado = false;

  private readonly baseUrl = process.env.ESUS_URL?.replace(/\/$/, "");

  private readonly loginQuery = `
    mutation Login($input: LoginInput!) {
      login(input: $input) {
        success
        __typename
      }
    }
  `;

  private readonly cidadaoQuery = `
    query CidadaoListing($filtro: CidadaosQueryInput!) {
      cidadaos(input: $filtro) {
        content {
          id
          nome
          nomeSocial
          cpf
          cns
          dataNascimento
          telefoneCelular
          telefoneResidencial
          sexo
          ativo
          __typename
        }
        __typename
      }
    }
  `;

  private readonly cidadaoVisualizacaoQuery = `
    query CidadaoVisualizacao($id: ID!) {
      cidadao(id: $id) {
        id
        cpf
        cns
        justificativaNaoPossuiCpf
        numeroDnv
        nome
        nomeSocial
        dataNascimento
        sexo
        microArea
        documentosAssociados {
          id
          documento
          tipoDocumento
          __typename
        }
        cidadaoNucleoFamiliar {
          id
          cpfCnsResponsavel
          mudouSe
          grauParentescoResponsavelFamiliar
          isResponsavel
          responsavelFamiliar {
            id
            nome
            nomeSocial
            __typename
          }
          unidadeSaude {
            id
            nome
            cnes
            tipo {
              id
              isTipoAps
              __typename
            }
            __typename
          }
          profissional {
            id
            nome
            nomeSocial
            __typename
          }
          equipe {
            id
            nome
            ine
            __typename
          }
          cbo {
            id
            nome
            cbo2002
            __typename
          }
          __typename
        }
        racaCor {
          id
          nome
          racaCorDbEnum
          __typename
        }
        etnia {
          id
          nome
          __typename
        }
        nomeMae
        desconheceNomeMae
        nomePai
        desconheceNomePai
        nacionalidade {
          id
          nacionalidadeDbEnum
          __typename
        }
        localidadeNascimento {
          id
          nome
          uf {
            id
            nome
            sigla
            __typename
          }
          __typename
        }
        portariaNaturalizacao
        dataNaturalizacao
        paisNascimento {
          id
          nome
          __typename
        }
        dataEntradaBrasil
        escolaridade {
          id
          nome
          __typename
        }
        cbo {
          id
          nome
          cbo2002
          __typename
        }
        informacoesSociodemograficas {
          id
          frequentaEscolaOuCreche
          criancas0a9anosComQuemFica
          situacaoMercadoTrabalho
          possuiPlanoSaudePrivado
          frequentaCuidadorTradicional
          participaAlgumGrupoComunitario
          isMembroComunidadeTradicional
          povoComunidadeTradicional
          possuiDeficiencia
          deficiencias
          isAtendimentoSocioeducativo
          tipoAtendimentoSocioeducativo
          tempoAtendimentoSocioeducativo
          __typename
        }
        informacoesSocioEconomicas {
          id
          statusAlimentosAcabaramAntesTerDinheiroComprarMais
          statusComeuAlgunsAlimentosQueTinhaDinheiroAcabou
          __typename
        }
        estadoCivil {
          id
          nome
          __typename
        }
        condicoesSaudeAutorreferidas {
          id
          stGestante
          maternidadeReferencia
          autodenominacaoPeso
          stAcamado
          stDomiciliar
          stFumante
          stUsoAlcool
          stUsoOutrasDrogas
          stPraticasComplementares
          stProblemaSaudeMental
          stHipertensaoArterial
          stDiabetes
          stCancer
          stDerrame
          stInfarto
          stHanseniase
          stTuberculose
          stDoencaCardiaca
          doencaCardiaca
          stProblemaRins
          doencaRins
          stDoencaRespiratoria
          doencasRespiratorias
          stInternacaoUltimos12Meses
          causaInternacaoUltimos12Meses
          stPlantasMedicinais
          plantasMedicinais
          condicaoSaude1
          condicaoSaude2
          condicaoSaude3
          __typename
        }
        situacaoDeRua {
          id
          stSituacaoDeRua
          tempoSituacaoDeRua
          recebeAlgumBeneficio
          possuiReferenciaFamiliar
          quantidadeAlimentacaoDiaria
          origemAlimentacao
          stAcompanhadoOutraInstituicao
          instituicaoAcompanhamento
          stAcessoHigienePessoal
          higienePessoal
          stVisitaFamiliarComFrequencia
          grauParentescoVisitaFamiliar
          __typename
        }
        tipoSanguineoEnum
        identidadeGeneroDbEnum
        orientacaoSexualDbEnum
        nisPisPasep
        telefoneResidencial
        telefoneCelular
        telefoneContato
        email
        dataUltimaRecusa
        dataObito
        numeroDocumentoObito
        endereco {
          bairro
          cep
          complemento
          logradouro
          municipio {
            id
            nome
            __typename
          }
          numero
          pontoReferencia
          semNumero
          tipoLogradouro {
            id
            nome
            __typename
          }
          uf {
            id
            nome
            __typename
          }
          __typename
        }
        paisExterior {
          id
          nome
          __typename
        }
        localidadeExterior
        stCompartilhaProntuario
        tipoLocalNascimento
        tipoEndereco
        enderecoIndigena {
          dseiResidencia {
            id
            nome
            __typename
          }
          poloBaseResidencia {
            id
            nome
            __typename
          }
          aldeiaResidencia {
            id
            nome
            __typename
          }
          municipio {
            id
            nome
            __typename
          }
          uf {
            id
            nome
            sigla
            __typename
          }
          numero
          __typename
        }
        numeroFamilia
        periodoAusenciaList {
          id
          dtAusencia
          dtRetorno
          __typename
        }
        __typename
      }
    }
  `;

  private readonly prontuarioFamiliarQuery = `
    query ProntuarioFamiliar($cidadaoId: ID!) {
      cidadao(id: $cidadaoId) {
        id
        cidadaoNucleoFamiliar {
          id
          mudouSe
          __typename
        }
        familias(
          input: {isDomicilioAtivo: true, isFamiliaAindaReside: true, isInformacaoSuficiente: true, isResponsavelAindaReside: true, isResponsavelCadastrado: true, isResponsavelDeclarado: true, isResponsavelUnico: true, isResponsavelVivo: true}
        ) {
          cnes
          ine
          equipe {
            id
            nome
            __typename
          }
          id
          resideDesde
          numeroProntuarioFamiliar
          rendaFamiliar
          cpfCnsResponsavel
          isResponsavelCadastrado
          isResponsavelDeclarado
          isResponsavelVivo
          isResponsavelUnico
          isResponsavelAindaReside
          isFamiliaAindaReside
          isInformacaoSuficiente
          isDomicilioAtivo
          numeroMembros
          cidadaosTerritorioBasico(input: {mostrarInconsistentes: false}) {
            id
            nome
            nomeSocial
            sexo
            dataNascimento
            cpf
            cns
            ultimaFichaCadastrada {
              id
              isProcessado
              __typename
            }
            cidadaoNucleoFamiliar {
              id
              grauParentescoResponsavelFamiliar
              __typename
            }
            prontuario {
              id
              __typename
            }
            __typename
          }
          imovel {
            id
            tipoEndereco
            complemento
            pontoReferencia
            cep
            telefoneContato
            telefoneResidencial
            microarea
            numero
            bairro
            logradouro
            numeroMoradores
            tipoLogradouro {
              id
              nome
              __typename
            }
            tipoImovel
            municipio {
              id
              nome
              uf {
                id
                sigla
                __typename
              }
              __typename
            }
            aldeia {
              id
              nome
              __typename
            }
            poloBase {
              id
              nome
              __typename
            }
            dsei {
              id
              nome
              __typename
            }
            latitude
            longitude
            numeroResidenciaIndigena
            ...CondicoesMoradiaFragment
            ...AnimaisDomicilioFragment
            __typename
          }
          __typename
        }
        __typename
      }
    }

    fragment CondicoesMoradiaFragment on ImovelDto {
      id
      condicoesMoradia {
        id
        tipoAbastecimentoAgua
        tipoSituacaoMoradia
        tipoTratamentoAgua
        tipoPosseTerra
        tipoMaterialParede
        tipoLocalizacao
        tipoEscoamentoSanitario
        tipoDomicilio
        tipoDestinoLixo
        tipoAcessoDomicilio
        isEnergiaEletricaDisponivel
        tipoOrigemEnergiaEletrica
        numeroComodos
        __typename
      }
      __typename
    }

    fragment AnimaisDomicilioFragment on ImovelDto {
      id
      animaisImovel {
        id
        possuiAnimais
        possuiGato
        possuiCachorro
        possuiPassaro
        possuiMacaco
        possuiGalinha
        possuiPorco
        possuiRepteis
        possuiOutros
        quantidadeAnimais
        __typename
      }
      __typename
    }
  `;

  private readonly vulnerabilidadeQuery = `
    query ProntuarioFamiliarAcompVulnerabilidade($input: CidadaosQueryInput!) {
      cidadaos(input: $input) {
        content {
          id
          familias {
            id
            vulnerabilidadeFamiliar {
              id
              classificacao
              grauSugestivo
              escore
              classificacaoSubestimada
              criterios {
                criteriosInequivocos
                criteriosSugestivos
                criteriosPontuados {
                  id
                  descricao
                  numeroMoradores
                  peso
                  resultado
                  __typename
                }
                __typename
              }
              __typename
            }
            imovel {
              id
              possuiInconsistencia
              __typename
            }
            __typename
          }
          dataNascimento
          dataRegistroRiscoInsegurancaAlimentar
          beneficiarioBolsaFamilia {
            id
            isBeneficiario
            __typename
          }
          __typename
        }
        __typename
      }
    }
  `;

  private readonly agendamentosQuery = `
    query AgendamentosCidadaoPaged($input: AgendadosQueryInput!) {
      agendados(input: $input) {
        content {
          id
          horarioInicial
          horarioFinal
          dataCriacao
          origem
          observacao
          situacao
          situacaoSincronizacao
          isForaUbs
          isAtencaoDomiciliar
          tipoAgendamento
          localAtendimento {
            id
            localAtendimentoExibicao
            __typename
          }
          lotacaoAgendada {
            id
            ativo
            profissional {
              id
              nome
              nomeSocial
              __typename
            }
            cbo {
              id
              nome
              cbo2002
              __typename
            }
            equipe {
              id
              nome
              ine
              tipoEquipe {
                id
                descricao
                __typename
              }
              __typename
            }
            unidadeSaude {
              id
              nome
              __typename
            }
            __typename
          }
          justificativaCancelamento {
            id
            justificativa
            data
            __typename
          }
          __typename
        }
        pageInfo {
          number
          size
          totalPages
          totalElements
          __typename
        }
        __typename
      }
    }
  `;

  private readonly visitasDomiciliaresQuery = `
    query ProntuarioFamiliarVisitasDomiciliares($input: VisitasQueryInput!) {
      visitas(input: $input) {
        content {
          id
          dataVisita
          dimensaoProfissional {
            id
            nome
            __typename
          }
          dimensaoEquipe {
            id
            nome
            ine
            __typename
          }
          dimensaoCbo {
            id
            nome
            cbo
            __typename
          }
          motivoVisita
          buscaAtiva
          acompanhamento
          controleAmbiental
          tipoVisita
          anotacoes
          turno {
            id
            descricao
            __typename
          }
          cidadaoPec {
            id
            nome
            nomeSocial
            cpf
            cns
            __typename
          }
          __typename
        }
        __typename
      }
    }
  `;

  private criarClient(): AxiosInstance {
    if (!this.baseUrl) {
      throw new InternalServerErrorException(
        EsusErrorMessage.URL_NAO_CONFIGURADA,
      );
    }

    this.jar = new CookieJar();

    const client = axios.create({
      baseURL: this.baseUrl,
      jar: this.jar,
      withCredentials: true,
      timeout: EsusClientConfig.DEFAULT_TIMEOUT_MS,
      headers: {
        [EsusHeader.CONTENT_TYPE]: EsusClientConfig.MIME_JSON,
        [EsusHeader.ACCEPT]: EsusClientConfig.MIME_JSON,
        [EsusHeader.API_CONSUMER_ID]:
          process.env.ESUS_API_CONSUMER_ID ||
          EsusClientConfig.DEFAULT_API_CONSUMER_ID,
      },
    });

    return wrapper(client);
  }

  private async getXsrfHeaders(): Promise<Record<string, string> | undefined> {
    if (!this.jar || !this.baseUrl) {
      return undefined;
    }

    const cookies = await this.jar.getCookies(this.baseUrl);
    const xsrfCookie = cookies.find(
      (cookie: { key: string; value: string }) =>
        cookie.key === EsusCookie.XSRF_TOKEN,
    );

    if (!xsrfCookie?.value) {
      return undefined;
    }

    return {
      [EsusHeader.XSRF_TOKEN]: decodeURIComponent(xsrfCookie.value),
    };
  }

  private async enviarLogin(
    client: AxiosInstance,
    username: string,
    password: string,
    force = false,
  ) {
    const xsrfHeaders = await this.getXsrfHeaders();
    const input = force
      ? { username, password, force: true }
      : { username, password };

    const response = await client.post(
      EsusEndpoint.GRAPHQL,
      [
        {
          operationName: EsusGraphqlOperation.LOGIN,
          query: this.loginQuery,
          variables: { input },
        },
      ],
      {
        headers: xsrfHeaders,
      },
    );

    const result = Array.isArray(response.data)
      ? response.data[0]
      : response.data;

    return { response, result };
  }

  private isErroSessaoDuplicada(
    errors?: Array<{ message?: string }>,
  ): boolean {
    if (!Array.isArray(errors) || errors.length === 0) {
      return false;
    }

    return errors.some((error) => {
      const normalized = (error?.message ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();

      return (
        normalized.includes(EsusSessaoDuplicadaPattern.JA_LOGADO) ||
        normalized.includes(EsusSessaoDuplicadaPattern.CONTINUAR_NESTA)
      );
    });
  }

  private async autenticar(): Promise<AxiosInstance> {
    const username = process.env.ESUS_USERNAME;
    const password = process.env.ESUS_PASSWORD;

    if (!username || !password) {
      throw new InternalServerErrorException(
        EsusErrorMessage.CREDENCIAIS_NAO_CONFIGURADAS,
      );
    }

    if (!this.baseUrl) {
      throw new InternalServerErrorException(
        EsusErrorMessage.URL_NAO_CONFIGURADA,
      );
    }

    const client = this.criarClient();

    try {
      // Inicializa a sessão e obtém os cookies iniciais.
      await client.get(EsusEndpoint.ROOT);

      let { response, result } = await this.enviarLogin(
        client,
        username,
        password,
        false,
      );

      if (
        result?.data?.login?.success !== true &&
        this.isErroSessaoDuplicada(result?.errors)
      ) {
        this.logger.warn(
          "Sessão ativa detectada no e-SUS PEC. Reenviando login com force: true.",
        );

        ({ response, result } = await this.enviarLogin(
          client,
          username,
          password,
          true,
        ));
      }

      const loginSuccess = result?.data?.login?.success;
      const graphqlErrors = result?.errors?.map(
        (error: { message?: string }) => error.message,
      );

      if (loginSuccess !== true) {
        this.logger.error(
          `Falha no login do e-SUS PEC: ${JSON.stringify({
            httpStatus: response.status,
            loginSuccess,
            graphqlErrors,
            responseKeys: Object.keys(result ?? {}),
            dataKeys: Object.keys(result?.data ?? {}),
          })}`,
        );

        throw new BadGatewayException(EsusErrorMessage.FALHA_AUTENTICACAO);
      }

      this.client = client;
      this.autenticado = true;

      return client;
    } catch (error) {
      this.limparSessao();

      if (error instanceof BadGatewayException) {
        throw error;
      }

      this.logger.error(
        `Erro ao autenticar no e-SUS PEC: ${error instanceof Error ? error.message : String(error)}`,
      );

      throw new BadGatewayException(EsusErrorMessage.ERRO_AUTENTICACAO);
    }
  }

  private async obterClient(): Promise<{
    client: AxiosInstance;
    reutilizada: boolean;
  }> {
    if (this.client && this.autenticado) {
      return { client: this.client, reutilizada: true };
    }

    return { client: await this.autenticar(), reutilizada: false };
  }

  private limparSessao(): void {
    this.client = null;
    this.jar = null;
    this.autenticado = false;
  }

  private async executarGraphql<T = any>(
    client: AxiosInstance,
    operationName: EsusGraphqlOperation,
    query: string,
    variables: Record<string, unknown>,
  ): Promise<T> {
    const xsrfHeaders = await this.getXsrfHeaders();

    const response = await client.post(
      EsusEndpoint.GRAPHQL,
      [
        {
          operationName,
          query,
          variables,
        },
      ],
      {
        headers: xsrfHeaders,
      },
    );

    const result = Array.isArray(response.data)
      ? response.data[0]
      : response.data;

    if (result?.errors?.length) {
      this.logger.warn(
        `Erro GraphQL na operação ${operationName}: ${JSON.stringify(result.errors)}`,
      );
      throw new BadGatewayException(
        `O e-SUS retornou um erro na operação ${operationName}`,
      );
    }

    return result?.data as T;
  }

  private async executarBuscaCidadao(
    client: AxiosInstance,
    documentoLimpo: string,
  ) {
    const data = await this.executarGraphql<{
      cidadaos?: { content?: Cidadao[] };
    }>(client, EsusGraphqlOperation.CIDADAO_LISTING, this.cidadaoQuery, {
      filtro: {
        pageParams: {
          size: EsusPageSize.CIDADAO_LISTING,
          fetchPageInfo: false,
        },
        query: documentoLimpo,
        ativo: null,
        obito: null,
        cidadaoAldeado: null,
      },
    });

    const cidadaos: Cidadao[] = data?.cidadaos?.content ?? [];

    return {
      quantidade: cidadaos.length,
      cidadaos,
    };
  }

  private async executarBuscaDetalhes(
    client: AxiosInstance,
    cidadaoId: string,
  ) {
    const visualizacaoData = await this.executarGraphql<{
      cidadao?: Record<string, unknown> | null;
    }>(
      client,
      EsusGraphqlOperation.CIDADAO_VISUALIZACAO,
      this.cidadaoVisualizacaoQuery,
      {
        id: cidadaoId,
      },
    );

    const cidadao = visualizacaoData?.cidadao ?? null;

    if (!cidadao) {
      throw new NotFoundException(EsusErrorMessage.CIDADAO_NAO_ENCONTRADO);
    }

    const [prontuarioFamiliar, vulnerabilidade, agendamentos] =
      await Promise.all([
        this.executarGraphql<{ cidadao?: Record<string, unknown> | null }>(
          client,
          EsusGraphqlOperation.PRONTUARIO_FAMILIAR,
          this.prontuarioFamiliarQuery,
          { cidadaoId },
        )
          .then((res) => res?.cidadao ?? null)
          .catch((err) => {
            this.logger.warn(
              `Falha ao buscar ${EsusGraphqlOperation.PRONTUARIO_FAMILIAR} (${cidadaoId}): ${err instanceof Error ? err.message : String(err)}`,
            );
            return null;
          }),

        this.executarGraphql<{
          cidadaos?: { content?: Record<string, unknown>[] };
        }>(
          client,
          EsusGraphqlOperation.ACOMP_VULNERABILIDADE,
          this.vulnerabilidadeQuery,
          {
            input: {
              idCidadaoList: [cidadaoId],
            },
          },
        )
          .then((res) => res?.cidadaos?.content?.[0] ?? null)
          .catch((err) => {
            this.logger.warn(
              `Falha ao buscar vulnerabilidade (${cidadaoId}): ${err instanceof Error ? err.message : String(err)}`,
            );
            return null;
          }),

        this.executarGraphql<{
          agendados?: { content?: Record<string, unknown>[] };
        }>(
          client,
          EsusGraphqlOperation.AGENDAMENTOS_PAGED,
          this.agendamentosQuery,
          {
            input: {
              cidadaoIds: [cidadaoId],
              dataAgendadoInicio: null,
              dataAgendadoFim: null,
              maisNovosPrimeiro: true,
              pageParams: {
                page: EsusPageSize.INITIAL_PAGE,
                size: EsusPageSize.AGENDAMENTOS,
              },
              profissionalId: null,
              situacao: ESUS_TODAS_SITUACOES_AGENDAMENTO,
            },
          },
        )
          .then((res) => res?.agendados?.content ?? [])
          .catch((err) => {
            this.logger.warn(
              `Falha ao buscar agendamentos (${cidadaoId}): ${err instanceof Error ? err.message : String(err)}`,
            );
            return [];
          }),
      ]);

    const familias = Array.isArray(prontuarioFamiliar?.familias)
      ? (prontuarioFamiliar.familias as Array<{ imovel?: { id?: string } }>)
      : [];
    const imovelId = familias.find((f) => f?.imovel?.id)?.imovel?.id;

    let visitasDomiciliares: Record<string, unknown>[] = [];
    if (imovelId) {
      visitasDomiciliares = await this.executarGraphql<{
        visitas?: { content?: Record<string, unknown>[] };
      }>(
        client,
        EsusGraphqlOperation.VISITAS_DOMICILIARES,
        this.visitasDomiciliaresQuery,
        {
          input: {
            imovelId: String(imovelId),
            desfecho: EsusDesfechoVisita.VISITA_REALIZADA,
            pageParams: {
              size: EsusPageSize.VISITAS_DOMICILIARES,
            },
          },
        },
      )
        .then((res) => res?.visitas?.content ?? [])
        .catch((err) => {
          this.logger.warn(
            `Falha ao buscar visitas domiciliares (imovel ${imovelId}): ${err instanceof Error ? err.message : String(err)}`,
          );
          return [];
        });
    }

    return {
      cidadao,
      prontuarioFamiliar,
      vulnerabilidade,
      agendamentos,
      visitasDomiciliares,
    };
  }

  async buscarDetalhesCidadao(cidadaoId: string) {
    const idLimpo = cidadaoId?.trim();

    if (!idLimpo || !/^\d+$/.test(idLimpo)) {
      throw new BadRequestException(EsusErrorMessage.ID_CIDADAO_INVALIDO);
    }

    const { client, reutilizada } = await this.obterClient();

    try {
      return await this.executarBuscaDetalhes(client, idLimpo);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      this.limparSessao();

      if (reutilizada) {
        try {
          const novoClient = await this.autenticar();
          return await this.executarBuscaDetalhes(novoClient, idLimpo);
        } catch (retryError) {
          if (retryError instanceof NotFoundException) {
            throw retryError;
          }

          this.limparSessao();

          if (retryError instanceof BadGatewayException) {
            throw retryError;
          }
        }
      }

      if (error instanceof BadGatewayException) {
        throw error;
      }

      this.logger.error(
        `Erro ao buscar detalhes do cidadão ${idLimpo} no e-SUS PEC: ${error instanceof Error ? error.message : String(error)}`,
      );

      throw new BadGatewayException(EsusErrorMessage.ERRO_DETALHES_CIDADAO);
    }
  }

  async buscarVisualizacaoCidadao(
    cidadaoId: string,
  ): Promise<CidadaoVisualizacaoEsus | null> {
    const idLimpo = cidadaoId?.trim();

    if (!idLimpo || !/^\d+$/.test(idLimpo)) {
      return null;
    }

    const { client, reutilizada } = await this.obterClient();

    const executar = async (httpClient: AxiosInstance) => {
      const data = await this.executarGraphql<{
        cidadao?: CidadaoVisualizacaoEsus | null;
      }>(
        httpClient,
        EsusGraphqlOperation.CIDADAO_VISUALIZACAO,
        this.cidadaoVisualizacaoQuery,
        { id: idLimpo },
      );

      return data?.cidadao ?? null;
    };

    try {
      return await executar(client);
    } catch (error) {
      this.limparSessao();

      if (reutilizada) {
        try {
          const novoClient = await this.autenticar();
          return await executar(novoClient);
        } catch {
          this.limparSessao();
        }
      }

      this.logger.warn(
        `Falha ao carregar visualização completa do cidadão ${idLimpo} no e-SUS: ${error instanceof Error ? error.message : String(error)}`,
      );

      return null;
    }
  }

  async pesquisarCidadao(documento: string) {
    const documentoLimpo = documento.replace(/\D/g, "");

    if (
      documentoLimpo.length !== EsusDocumentoTamanho.CPF &&
      documentoLimpo.length !== EsusDocumentoTamanho.CNS
    ) {
      throw new BadRequestException(EsusErrorMessage.DOCUMENTO_INVALIDO);
    }

    const { client, reutilizada } = await this.obterClient();

    try {
      return await this.executarBuscaCidadao(client, documentoLimpo);
    } catch (error) {
      this.limparSessao();

      // Se a sessão em memória do e-SUS tiver expirado, tenta reautenticar uma vez.
      if (reutilizada) {
        try {
          const novoClient = await this.autenticar();
          return await this.executarBuscaCidadao(novoClient, documentoLimpo);
        } catch (retryError) {
          this.limparSessao();

          if (retryError instanceof BadGatewayException) {
            throw retryError;
          }
        }
      }

      if (error instanceof BadGatewayException) {
        throw error;
      }

      this.logger.error(
        `Erro ao pesquisar cidadão no e-SUS PEC: ${error instanceof Error ? error.message : String(error)}`,
      );

      throw new BadGatewayException(EsusErrorMessage.ERRO_PESQUISA_CIDADAO);
    }
  }
}
