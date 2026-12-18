import type { FetchInit, FetchLike } from "../src/types.js";

export type Call = { url: string; init: FetchInit };

export const stubFetch = (status: number, payload: unknown) => {
  const calls: Call[] = [];
  const fetch: FetchLike = async (url, init) => {
    calls.push({ url, init });
    return { status, text: async () => JSON.stringify(payload) };
  };
  return { calls, fetch };
};

export const ok = (data: unknown) => stubFetch(200, { data, error: null });

export const failed = (status: number, code: string, message: string, details?: unknown) =>
  stubFetch(status, { data: null, error: { code, status, message, details } });
