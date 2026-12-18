import { RunelayValidationError } from "./errors.js";
import type { TypesLang } from "./types.js";

const BASE_URL_FIELD = "baseURL";

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  if (typeof value !== "object" || value === null) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

const parseURL = (value: string): URL | null => {
  try {
    return new URL(value);
  } catch {
    return null;
  }
};

const allowsPlainHTTP = (hostname: string): boolean => {
  const host = hostname.toLowerCase();
  return ["localhost", "127.0.0.1", "[::1]"].includes(host) || host.endsWith(".ts.net");
};

const parseServerURL = (trimmed: string): string => {
  const invalid = new RunelayValidationError(BASE_URL_FIELD, `${trimmed} isn't a valid runelay address.`);
  const url = parseURL(/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
  if (!url?.hostname) throw invalid;
  const { protocol, hostname, host, username, password, search, hash, origin, pathname } = url;
  if (username || password || search || hash) throw invalid;
  if (protocol !== "http:" && protocol !== "https:") {
    throw new RunelayValidationError(BASE_URL_FIELD, `${trimmed} must start with https://.`);
  }
  if (protocol === "http:" && !allowsPlainHTTP(hostname)) {
    throw new RunelayValidationError(
      BASE_URL_FIELD,
      `Refusing plain http for ${host}: your key would travel unencrypted. Use https://.`,
    );
  }
  return `${origin}${pathname.replace(/\/+$/, "")}`;
};

export const resolveBaseURL = (raw: string): string => {
  const trimmed = raw.trim();
  if (!trimmed)
    throw new RunelayValidationError(BASE_URL_FIELD, "Type your workspace name, like acme for acme.runelay.cloud.");
  const slug = trimmed.toLowerCase();
  if (/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(slug)) return `https://${slug}.runelay.cloud`;
  return parseServerURL(trimmed);
};

export const requireText = (field: string, value: unknown): string => {
  if (typeof value === "string" && value.trim()) return value;
  throw new RunelayValidationError(field, `${field} must be a non-empty string.`);
};

export const requireToolName = (value: unknown): string => {
  if (typeof value === "string" && /^[^\s.]+\.\S+$/.test(value)) return value;
  throw new RunelayValidationError("name", 'name must be a tool name like "source.tool".');
};

export const optionalArgs = (value: unknown): Record<string, unknown> | undefined => {
  if (value === undefined || isPlainObject(value)) return value;
  throw new RunelayValidationError("args", "args must be a plain object.");
};

export const optionalLimit = (value: unknown, max = 100): number | undefined => {
  if (value === undefined) return undefined;
  if (typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= max) return value;
  throw new RunelayValidationError("limit", `limit must be an integer from 1 to ${max}.`);
};

export const optionalCursor = (value: unknown): number | undefined => {
  if (value === undefined) return undefined;
  if (typeof value === "number" && Number.isInteger(value) && value >= 0) return value;
  throw new RunelayValidationError("cursor", "cursor must be a non-negative integer.");
};

export const requireLang = (value: unknown): TypesLang => {
  if (value === "ts" || value === "py") return value;
  throw new RunelayValidationError("lang", 'lang must be "ts" or "py".');
};
