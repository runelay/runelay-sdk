import type { Page, Requester, Skill, SkillListItem, SkillListParams } from "../types.js";
import { optionalCursor, optionalLimit, requireText } from "../validation.js";

export class SkillsResource {
  readonly #client: Requester;

  constructor(client: Requester) {
    this.#client = client;
  }

  async list({
    query,
    enabled,
    visibility,
    folder,
    cursor,
    limit,
  }: SkillListParams = {}): Promise<Page<SkillListItem>> {
    return this.#client.request("GET", "/v1/skills", {
      query: { query, enabled, visibility, folder, cursor: optionalCursor(cursor), limit: optionalLimit(limit) },
    });
  }

  async get(slug: string): Promise<Skill> {
    return this.#client.request("GET", `/v1/skills/${encodeURIComponent(requireText("slug", slug))}`);
  }
}
