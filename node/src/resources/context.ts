import type { ContextBrief, ContextBriefParams, ContextHit, ContextSearchParams, Requester } from "../types.js";
import { optionalLimit, requireText } from "../validation.js";

export class ContextResource {
  readonly #client: Requester;

  constructor(client: Requester) {
    this.#client = client;
  }

  async search({ query, kind, folder, limit }: ContextSearchParams): Promise<ContextHit[]> {
    return this.#client.request("GET", "/v1/context/search", {
      query: { query: requireText("query", query), kind, folder, limit: optionalLimit(limit, 30) },
    });
  }

  async brief({ client, folder, scope }: ContextBriefParams = {}): Promise<ContextBrief> {
    return this.#client.request("GET", "/v1/context/brief", { query: { client, folder, scope } });
  }
}
