export type FetchInit = {
  method: string;
  headers: Record<string, string>;
  body?: string;
  redirect: "error";
};

export type FetchResponse = {
  status: number;
  text(): Promise<string>;
};

export type FetchLike = (url: string, init: FetchInit) => Promise<FetchResponse>;

export type RunelayOptions = {
  apiKey?: string;
  baseURL?: string;
  fetch?: FetchLike;
};

export type QueryValue = string | number | boolean | null | undefined;

export type Query = Record<string, QueryValue>;

export type HttpMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

export type RequestOptions = {
  query?: Query;
  body?: unknown;
};

export type Requester = {
  request<T>(method: HttpMethod, path: string, options?: RequestOptions): Promise<T>;
};

export type ApiError = {
  code: string;
  status: number;
  message: string;
  details?: unknown;
};

export type Envelope<T> = { data: T; error: null } | { data: null; error: ApiError };

export type Page<T> = {
  items: T[];
  total: number;
  nextCursor: number | null;
};

export type PageParams = {
  cursor?: number;
  limit?: number;
};

export type Visibility = "shared" | "private";

export type MemoryType = "user" | "feedback" | "project" | "reference";

export type MemoryListItem = {
  slug: string;
  name: string;
  description: string;
  type: MemoryType;
  pinned: boolean;
  linkCount: number;
  backlinkCount: number;
  visibility: Visibility;
  folderId: string | null;
  updatedAt: string;
};

export type Memory = MemoryListItem & {
  body: string;
  links: string[];
  backlinks: string[];
  brokenLinks: string[];
  receivedFrom: string | null;
  createdAt: string;
};

export type MemoryListParams = PageParams & {
  query?: string;
  type?: MemoryType;
  pinned?: boolean;
  visibility?: Visibility;
  folder?: string;
};

export type MemoryCreate = {
  slug: string;
  name: string;
  type: MemoryType;
  body: string;
  description?: string;
  pinned?: boolean;
  folderId?: string | null;
  visibility?: Visibility;
};

export type MemoryUpdate = {
  name?: string;
  description?: string;
  type?: MemoryType;
  body?: string;
  pinned?: boolean;
  folderId?: string | null;
  visibility?: Visibility;
};

export type SkillListItem = {
  slug: string;
  name: string;
  description: string;
  enabled: boolean;
  fileCount: number;
  visibility: Visibility;
  folderId: string | null;
  updatedAt: string;
};

export type SkillFileRef = {
  path: string;
  size: number;
};

export type Skill = SkillListItem & {
  body: string;
  files: SkillFileRef[];
  receivedFrom: string | null;
  createdAt: string;
};

export type SkillListParams = PageParams & {
  query?: string;
  enabled?: boolean;
  visibility?: Visibility;
  folder?: string;
};

export type ContextHitKind = "memory" | "skill";

export type ContextHit = {
  kind: ContextHitKind;
  slug: string;
  name: string;
  description: string;
  snippet: string;
  type: string | null;
  folderId: string | null;
  folder: string | null;
  updatedAt: string;
};

export type ContextSearchParams = {
  query: string;
  kind?: ContextHitKind;
  folder?: string;
  limit?: number;
};

export type BriefClient = "claude" | "codex" | "grok" | "cursor";

export type BriefScope = "full" | "index";

export type ContextBriefParams = {
  client?: BriefClient;
  folder?: string;
  scope?: BriefScope;
};

export type ContextBrief = {
  client: BriefClient;
  markdown: string;
  pinnedCount: number;
  skillCount: number;
};

export type Tool = {
  name: string;
  source: string;
  tool: string;
  description: string;
  inputSchema: Record<string, unknown>;
  readOnly: boolean;
};

export type ToolListParams = PageParams & {
  source?: string;
  query?: string;
};

export type ToolExecution = {
  result: unknown;
};

export type TypesLang = "ts" | "py";

export type ToolTypesParams = {
  lang: TypesLang;
  source?: string;
};

export type ToolTypes = {
  lang: TypesLang;
  code: string;
  tools: number;
};

export interface ToolRegistry extends Record<never, never> {}

export type ToolName = keyof ToolRegistry | (string & {});

export type ToolArgs<N extends ToolName> = N extends keyof ToolRegistry ? ToolRegistry[N] : Record<string, unknown>;

export type ToolCallArgs<N extends ToolName> =
  Record<never, never> extends ToolArgs<N> ? [args?: ToolArgs<N>] : [args: ToolArgs<N>];
