import { RunelayError, toError } from "./errors.js";
import { ContextResource } from "./resources/context.js";
import { MemoriesResource } from "./resources/memories.js";
import { SkillsResource } from "./resources/skills.js";
import { ToolsResource } from "./resources/tools.js";
import type {
  ApiError,
  Envelope,
  FetchInit,
  FetchLike,
  HttpMethod,
  Requester,
  RequestOptions,
  RunelayOptions,
} from "./types.js";
import { buildURL, fieldOf, readEnv } from "./utils.js";
import { resolveBaseURL } from "./validation.js";

const API_KEY_ENV = "RUNELAY_API_KEY";

const BASE_URL_ENV = "RUNELAY_URL";

const INVALID_RESPONSE = "INVALID_RESPONSE";

const globalFetch: FetchLike = (url, init) => fetch(url, init);

const isApiError = (value: unknown): value is ApiError =>
  typeof fieldOf(value, "code") === "string" &&
  typeof fieldOf(value, "status") === "number" &&
  typeof fieldOf(value, "message") === "string";

const isEnvelope = <T>(value: unknown): value is Envelope<T> => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  if (!("data" in value) || !("error" in value)) return false;
  return value.error === null || isApiError(value.error);
};

const parseJSON = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

const parseEnvelope = <T>(text: string, status: number): Envelope<T> => {
  const body = parseJSON(text);
  if (isEnvelope<T>(body)) return body;
  throw new RunelayError({ code: INVALID_RESPONSE, status, message: `Unexpected response (HTTP ${status}).` });
};

export class Runelay implements Requester {
  readonly baseURL: string;
  readonly tools: ToolsResource;
  readonly memories: MemoriesResource;
  readonly skills: SkillsResource;
  readonly context: ContextResource;
  readonly #apiKey: string;
  readonly #fetch: FetchLike;

  constructor({
    apiKey = readEnv(API_KEY_ENV),
    baseURL = readEnv(BASE_URL_ENV),
    fetch = globalFetch,
  }: RunelayOptions = {}) {
    if (!apiKey) throw new Error(`Missing runelay API key: pass { apiKey } or set ${API_KEY_ENV}.`);
    if (!baseURL)
      throw new Error(`Missing runelay URL: pass { baseURL } (workspace name or URL) or set ${BASE_URL_ENV}.`);
    this.#apiKey = apiKey;
    this.#fetch = fetch;
    this.baseURL = resolveBaseURL(baseURL);
    this.tools = new ToolsResource(this);
    this.memories = new MemoriesResource(this);
    this.skills = new SkillsResource(this);
    this.context = new ContextResource(this);
  }

  async request<T>(method: HttpMethod, path: string, { query, body }: RequestOptions = {}): Promise<T> {
    const headers: Record<string, string> = { authorization: `Bearer ${this.#apiKey}`, accept: "application/json" };
    const init: FetchInit = { method, headers, redirect: "error" };
    if (body !== undefined) {
      headers["content-type"] = "application/json";
      init.body = JSON.stringify(body);
    }
    const response = await this.#fetch(buildURL(this.baseURL, path, query), init);
    const { status } = response;
    const { data, error } = parseEnvelope<T>(await response.text(), status);
    if (error) throw toError(error);
    if (status >= 400) throw new RunelayError({ code: INVALID_RESPONSE, status, message: `HTTP ${status}` });
    return data;
  }
}
