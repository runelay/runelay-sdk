import type {
  Memory,
  MemoryCreate,
  MemoryListItem,
  MemoryListParams,
  MemoryUpdate,
  Page,
  Requester,
} from "../types.js";
import { optionalCursor, optionalLimit, requireText } from "../validation.js";

const memoryPath = (slug: string): string => `/v1/memories/${encodeURIComponent(requireText("slug", slug))}`;

export class MemoriesResource {
  readonly #client: Requester;

  constructor(client: Requester) {
    this.#client = client;
  }

  async list({
    query,
    type,
    pinned,
    visibility,
    folder,
    cursor,
    limit,
  }: MemoryListParams = {}): Promise<Page<MemoryListItem>> {
    return this.#client.request("GET", "/v1/memories", {
      query: {
        query,
        type,
        pinned,
        visibility,
        folder,
        cursor: optionalCursor(cursor),
        limit: optionalLimit(limit),
      },
    });
  }

  async get(slug: string): Promise<Memory> {
    return this.#client.request("GET", memoryPath(slug));
  }

  async create(memory: MemoryCreate): Promise<Memory> {
    requireText("slug", memory.slug);
    return this.#client.request("POST", "/v1/memories", { body: memory });
  }

  async update(slug: string, patch: MemoryUpdate): Promise<Memory> {
    return this.#client.request("PATCH", memoryPath(slug), { body: patch });
  }

  async delete(slug: string): Promise<void> {
    await this.#client.request<null>("DELETE", memoryPath(slug));
  }
}
