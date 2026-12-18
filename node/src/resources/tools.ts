import type {
  Page,
  Requester,
  Tool,
  ToolCallArgs,
  ToolExecution,
  ToolListParams,
  ToolName,
  ToolTypes,
  ToolTypesParams,
} from "../types.js";
import { optionalArgs, optionalCursor, optionalLimit, requireLang, requireToolName } from "../validation.js";

export class ToolsResource {
  readonly #client: Requester;

  constructor(client: Requester) {
    this.#client = client;
  }

  async list({ source, query, cursor, limit }: ToolListParams = {}): Promise<Page<Tool>> {
    return this.#client.request("GET", "/v1/tools", {
      query: { source, query, cursor: optionalCursor(cursor), limit: optionalLimit(limit) },
    });
  }

  async execute<N extends ToolName>(name: N, ...[args]: ToolCallArgs<N>): Promise<unknown> {
    const { result } = await this.#client.request<ToolExecution>("POST", "/v1/tools/execute", {
      body: { name: requireToolName(name), args: optionalArgs(args) },
    });
    return result;
  }

  async types({ lang, source }: ToolTypesParams): Promise<ToolTypes> {
    return this.#client.request("GET", "/v1/tools/types", { query: { lang: requireLang(lang), source } });
  }
}
