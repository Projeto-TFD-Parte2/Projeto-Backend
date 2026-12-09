export enum EsusEndpoint {
  ROOT = "/",
  GRAPHQL = "/api/graphql",
}

export enum EsusHeader {
  CONTENT_TYPE = "Content-Type",
  ACCEPT = "Accept",
  API_CONSUMER_ID = "Api-Consumer-Id",
  XSRF_TOKEN = "X-XSRF-TOKEN",
}

export enum EsusCookie {
  XSRF_TOKEN = "XSRF-TOKEN",
}

export const EsusClientConfig = {
  DEFAULT_TIMEOUT_MS: 30000,
  DEFAULT_API_CONSUMER_ID: "ESUS_WEB_CLIENT",
  MIME_JSON: "application/json",
} as const;
