import type { Query } from "./types.js";

export const fieldOf = (source: unknown, key: string): unknown => {
  if (typeof source !== "object" || source === null) return undefined;
  if (!(key in source)) return undefined;
  return Reflect.get(source, key);
};

export const readEnv = (name: string): string | undefined => {
  const value = fieldOf(fieldOf(fieldOf(globalThis, "process"), "env"), name);
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed;
};

export const buildURL = (baseURL: string, path: string, query: Query = {}): string => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    search.append(key, String(value));
  }
  const text = search.toString();
  if (!text) return `${baseURL}${path}`;
  return `${baseURL}${path}?${text}`;
};
