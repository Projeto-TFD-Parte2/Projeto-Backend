
import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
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

      const xsrfHeaders = await this.getXsrfHeaders();

      const response = await client.post(
        "/api/graphql",
        [
          {
            operationName: "Login",
            query: this.loginQuery,
            variables: {
              input: {
                username,
                password,
              },
            },
          },
        ],
        {
          headers: xsrfHeaders,
        },
      );

      const result = Array.isArray(response.data)
        ? response.data[0]
        : response.data;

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

  private async executarBuscaCidadao(
    client: AxiosInstance,
    documentoLimpo: string,
  ) {
    const xsrfHeaders = await this.getXsrfHeaders();

    const response = await client.post(
      "/api/graphql",
      [
        {
          operationName: "CidadaoListing",
          query: this.cidadaoQuery,
          variables: {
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
          },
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
        `Erro GraphQL na consulta e-SUS: ${JSON.stringify(result.errors)}`,
      );
      throw new BadGatewayException(
        "O e-SUS retornou um erro na pesquisa GraphQL",
      );
    }

    const cidadaos: Cidadao[] = result?.data?.cidadaos?.content ?? [];

    return {
      quantidade: cidadaos.length,
      cidadaos,
    };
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
