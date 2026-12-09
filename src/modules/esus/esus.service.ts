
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


export interface Cidadao {
  id: string;
  nome: string;
  nomeSocial?: string | null;
  cpf?: string | null;
  cns?: string | null;
  dataNascimento?: string | null;
  telefoneCelular?: string | null;
  telefoneResidencial?: string | null;
  sexo?: string | null;
  ativo?: boolean | null;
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
        "A variável ESUS_URL não está configurada",
      );
    }

    this.jar = new CookieJar();

    const client = axios.create({
      baseURL: this.baseUrl,
      jar: this.jar,
      withCredentials: true,
      timeout: 30000,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "Api-Consumer-Id":
          process.env.ESUS_API_CONSUMER_ID || "ESUS_WEB_CLIENT",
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
      (cookie: { key: string; value: string }) => cookie.key === "XSRF-TOKEN",
    );

    if (!xsrfCookie?.value) {
      return undefined;
    }

    return {
      "X-XSRF-TOKEN": decodeURIComponent(xsrfCookie.value),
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
      "/api/graphql",
      [
        {
          operationName: "Login",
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
        normalized.includes("ja esta logado em outra sessao") ||
        normalized.includes("continuar nesta aqui")
      );
    });
  }

  private async autenticar(): Promise<AxiosInstance> {
    const username = process.env.ESUS_USERNAME;
    const password = process.env.ESUS_PASSWORD;

    if (!username || !password) {
      throw new InternalServerErrorException(
        "As credenciais do e-SUS não estão configuradas",
      );
    }

    if (!this.baseUrl) {
      throw new InternalServerErrorException(
        "A variável ESUS_URL não está configurada",
      );
    }

    const client = this.criarClient();

    try {
      // Inicializa a sessão e obtém os cookies iniciais.
      await client.get("/");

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

        throw new BadGatewayException(
          "Não foi possível autenticar no e-SUS PEC. Verifique as credenciais configuradas.",
        );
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

      throw new BadGatewayException(
        "Erro ao autenticar no e-SUS PEC. Verifique a URL, as credenciais e a conexão.",
      );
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
    operationName: string,
    query: string,
    variables: Record<string, unknown>,
  ): Promise<T> {
    const xsrfHeaders = await this.getXsrfHeaders();

    const response = await client.post(
      "/api/graphql",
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
    }>(client, "CidadaoListing", this.cidadaoQuery, {
      filtro: {
        pageParams: {
          size: 51,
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
    }>(client, "CidadaoVisualizacao", this.cidadaoVisualizacaoQuery, {
      id: cidadaoId,
    });

    const cidadao = visualizacaoData?.cidadao ?? null;

    if (!cidadao) {
      throw new NotFoundException("Cidadão não encontrado no e-SUS PEC");
    }

    const [prontuarioFamiliar, vulnerabilidade, agendamentos] =
      await Promise.all([
        this.executarGraphql<{ cidadao?: Record<string, unknown> | null }>(
          client,
          "ProntuarioFamiliar",
          this.prontuarioFamiliarQuery,
          { cidadaoId },
        )
          .then((res) => res?.cidadao ?? null)
          .catch((err) => {
            this.logger.warn(
              `Falha ao buscar ProntuarioFamiliar (${cidadaoId}): ${err instanceof Error ? err.message : String(err)}`,
            );
            return null;
          }),

        this.executarGraphql<{
          cidadaos?: { content?: Record<string, unknown>[] };
        }>(
          client,
          "ProntuarioFamiliarAcompVulnerabilidade",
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
        }>(client, "AgendamentosCidadaoPaged", this.agendamentosQuery, {
          input: {
            cidadaoIds: [cidadaoId],
            dataAgendadoInicio: null,
            dataAgendadoFim: null,
            maisNovosPrimeiro: true,
            pageParams: {
              page: 0,
              size: 15,
            },
            profissionalId: null,
            situacao: [
              "AGENDADO",
              "ATENDIMENTO_REALIZADO",
              "CANCELADO",
              "CIDADAO_PRESENTE_NA_UNIDADE",
              "NAO_AGUARDOU",
              "NAO_COMPARECEU",
            ],
          },
        })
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
        "ProntuarioFamiliarVisitasDomiciliares",
        this.visitasDomiciliaresQuery,
        {
          input: {
            imovelId: String(imovelId),
            desfecho: "VISITA_REALIZADA",
            pageParams: {
              size: 10,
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
      throw new BadRequestException("ID do cidadão inválido");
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

      throw new BadGatewayException(
        "Não foi possível carregar os detalhes do cidadão no e-SUS PEC",
      );
    }
  }

  async pesquisarCidadao(documento: string) {
    const documentoLimpo = documento.replace(/\D/g, "");

    if (
      documentoLimpo.length !== 11 &&
      documentoLimpo.length !== 15
    ) {
      throw new BadRequestException(
        "Informe um CPF com 11 dígitos ou CNS com 15 dígitos",
      );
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

      throw new BadGatewayException(
        "Não foi possível pesquisar o cidadão no e-SUS PEC",
      );
    }
  }
}
