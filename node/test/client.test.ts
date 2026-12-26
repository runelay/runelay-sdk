import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import {
  ApprovalRequiredError,
  type Memory,
  Runelay,
  RunelayError,
  RunelayValidationError,
  type Skill,
} from "../src/index.js";
import { optionalArgs, requireLang, resolveBaseURL } from "../src/validation.js";
import { failed, ok, stubFetch } from "./support.js";

const saved = { key: process.env.RUNELAY_API_KEY, url: process.env.RUNELAY_URL };

const restore = (name: string, value: string | undefined) => {
  if (value === undefined) {
    delete process.env[name];
    return;
  }
  process.env[name] = value;
};

beforeEach(() => {
  delete process.env.RUNELAY_API_KEY;
  delete process.env.RUNELAY_URL;
});

afterEach(() => {
  restore("RUNELAY_API_KEY", saved.key);
  restore("RUNELAY_URL", saved.url);
});

describe("configuration", () => {
  test("reads the key and a workspace name from the env", async () => {
    process.env.RUNELAY_API_KEY = "rnl_env";
    process.env.RUNELAY_URL = "acme";
    const { calls, fetch } = ok({ items: [], total: 0, nextCursor: null });
    const client = new Runelay({ fetch });
    await client.memories.list();
    const [call] = calls;
    expect(client.baseURL).toBe("https://acme.runelay.cloud");
    expect(call?.url).toBe("https://acme.runelay.cloud/v1/memories");
    expect(call?.init.headers.authorization).toBe("Bearer rnl_env");
  });

  test("explicit options win over the env", () => {
    process.env.RUNELAY_API_KEY = "rnl_env";
    process.env.RUNELAY_URL = "acme";
    const client = new Runelay({ apiKey: "rnl_explicit", baseURL: "https://runelay.example.com/" });
    expect(client.baseURL).toBe("https://runelay.example.com");
  });

  test("throws without an API key", () => {
    expect(() => new Runelay({ baseURL: "acme" })).toThrow(/RUNELAY_API_KEY/);
  });

  test("throws without a URL", () => {
    expect(() => new Runelay({ apiKey: "rnl_key" })).toThrow(/RUNELAY_URL/);
  });

  test("resolves workspace names and URLs like the CLI", () => {
    expect(resolveBaseURL("acme")).toBe("https://acme.runelay.cloud");
    expect(resolveBaseURL("  Acme-Labs ")).toBe("https://acme-labs.runelay.cloud");
    expect(resolveBaseURL("acme.runelay.cloud")).toBe("https://acme.runelay.cloud");
    expect(resolveBaseURL("https://acme.runelay.cloud/")).toBe("https://acme.runelay.cloud");
    expect(resolveBaseURL("runelay.example.com")).toBe("https://runelay.example.com");
    expect(resolveBaseURL(" https://runelay.example.com/base/ ")).toBe("https://runelay.example.com/base");
  });

  test("allows plain http only for loopback and tailnet hosts", () => {
    expect(resolveBaseURL("http://localhost:4312")).toBe("http://localhost:4312");
    expect(resolveBaseURL("http://127.0.0.1:4317/")).toBe("http://127.0.0.1:4317");
    expect(resolveBaseURL("http://[::1]:4312")).toBe("http://[::1]:4312");
    expect(resolveBaseURL("http://box.tail1234.ts.net")).toBe("http://box.tail1234.ts.net");
    expect(resolveBaseURL("http://localhost:8788")).toBe("http://localhost:8788");
    expect(() => resolveBaseURL("http://acme.localhost:8788")).toThrow(/acme\.localhost:8788/);
    expect(() => resolveBaseURL("http://ACME.LOCALHOST:8788")).toThrow(RunelayValidationError);
    expect(() => resolveBaseURL("http://runelay.example.com:8080")).toThrow(/runelay\.example\.com:8080/);
    expect(() => resolveBaseURL("http://localhost.evil.com")).toThrow(RunelayValidationError);
    expect(() => resolveBaseURL("http://acme.localhost.evil.com")).toThrow(RunelayValidationError);
    expect(() => resolveBaseURL("http://acme.runelay.cloud")).toThrow(RunelayValidationError);
  });

  test("rejects other schemes, credentials, queries, fragments and blanks", () => {
    for (const raw of [
      "file:///etc/passwd",
      "ftp://x.test",
      "https://u:p@x.test",
      "https://x.test/?a=1",
      "https://x.test/#a",
      "   ",
    ]) {
      expect(() => resolveBaseURL(raw)).toThrow(RunelayValidationError);
    }
  });

  test("refuses an insecure URL at construction", () => {
    expect(() => new Runelay({ apiKey: "rnl_key", baseURL: "http://runelay.example.com" })).toThrow(
      RunelayValidationError,
    );
  });
});

describe("envelope", () => {
  test("resolves to data", async () => {
    const memory: Memory = {
      slug: "a",
      name: "A",
      description: "",
      type: "user",
      pinned: false,
      linkCount: 0,
      backlinkCount: 0,
      visibility: "shared",
      folderId: null,
      updatedAt: "2026-12-17T00:00:00Z",
      body: "b",
      links: [],
      backlinks: [],
      brokenLinks: [],
      receivedFrom: null,
      createdAt: "2026-12-17T00:00:00Z",
    };
    const { fetch } = ok(memory);
    const client = new Runelay({ apiKey: "rnl_key", baseURL: "acme", fetch });
    expect(await client.memories.get("a")).toEqual(memory);
  });

  test("resolves to a skill with its folder and origin", async () => {
    const skill: Skill = {
      slug: "deploy",
      name: "Deploy",
      description: "",
      enabled: true,
      fileCount: 0,
      visibility: "shared",
      folderId: "f1",
      updatedAt: "2026-12-25T00:00:00Z",
      body: "b",
      files: [],
      receivedFrom: "acme.runelay.cloud",
      createdAt: "2026-12-25T00:00:00Z",
    };
    const { fetch } = ok(skill);
    const client = new Runelay({ apiKey: "rnl_key", baseURL: "acme", fetch });
    expect(await client.skills.get("deploy")).toEqual(skill);
  });

  test("throws RunelayError with the API error fields", async () => {
    const { fetch } = failed(404, "NOT_FOUND", "Memory not found", { slug: "a" });
    const client = new Runelay({ apiKey: "rnl_key", baseURL: "acme", fetch });
    const error = await client.memories.get("a").catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(RunelayError);
    expect(error).not.toBeInstanceOf(ApprovalRequiredError);
    expect(error).toMatchObject({
      code: "NOT_FOUND",
      status: 404,
      message: "Memory not found",
      details: { slug: "a" },
    });
  });

  test("throws RunelayError when the body is not an envelope", async () => {
    for (const text of [
      "<html>bad gateway</html>",
      "null",
      "42",
      '"x"',
      "[]",
      '{"data":1}',
      '{"data":null,"error":"x"}',
    ]) {
      const fetch = async () => ({ status: 502, text: async () => text });
      const client = new Runelay({ apiKey: "rnl_key", baseURL: "acme", fetch });
      const error = await client.skills.list().catch((caught: unknown) => caught);
      expect(error).toBeInstanceOf(RunelayError);
      expect(error).toMatchObject({ code: "INVALID_RESPONSE", status: 502 });
    }
  });
});

describe("redirects", () => {
  test("every request refuses to follow redirects", async () => {
    const { calls, fetch } = ok({ items: [], total: 0, nextCursor: null });
    await new Runelay({ apiKey: "rnl_key", baseURL: "acme", fetch }).skills.list();
    expect(calls[0]?.init.redirect).toBe("error");
  });

  test("a redirect fails without a second request carrying the key", async () => {
    const hits: string[] = [];
    const server = Bun.serve({
      port: 0,
      fetch: ({ url, headers }) => {
        const { pathname } = new URL(url);
        hits.push(`${pathname} ${headers.get("authorization") ?? ""}`);
        if (pathname === "/v1/skills") return Response.redirect("/elsewhere", 302);
        return Response.json({ data: { items: [], total: 0, nextCursor: null }, error: null });
      },
    });
    const client = new Runelay({ apiKey: "rnl_key", baseURL: `http://localhost:${server.port}` });
    const error = await client.skills.list().catch((caught: unknown) => caught);
    await server.stop(true);
    expect(error).toBeInstanceOf(Error);
    expect(hits).toEqual(["/v1/skills Bearer rnl_key"]);
  });
});

describe("tools", () => {
  test("execute throws ApprovalRequiredError with the approval id", async () => {
    const { fetch } = failed(403, "APPROVAL_REQUIRED", "Needs approval", { approvalId: "apr_1" });
    const client = new Runelay({ apiKey: "rnl_key", baseURL: "acme", fetch });
    const error = await client.tools
      .execute("github.create_issue", { repo: "runelay/runelay", title: "x" })
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApprovalRequiredError);
    expect(error).toBeInstanceOf(RunelayError);
    expect(error).toMatchObject({ code: "APPROVAL_REQUIRED", status: 403, approvalId: "apr_1" });
  });

  test("ApprovalRequiredError without an id has a null approvalId", async () => {
    const { fetch } = failed(403, "APPROVAL_REQUIRED", "Needs approval");
    const client = new Runelay({ apiKey: "rnl_key", baseURL: "acme", fetch });
    const error = await client.tools.execute("a.b").catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApprovalRequiredError);
    expect(error).toMatchObject({ approvalId: null });
  });

  test("execute posts name and args and resolves to the tool result", async () => {
    const { calls, fetch } = ok({ result: { number: 7 } });
    const client = new Runelay({ apiKey: "rnl_key", baseURL: "acme", fetch });
    expect(await client.tools.execute("anything.tool", { a: 1 })).toEqual({ number: 7 });
    const [call] = calls;
    expect(call?.url).toBe("https://acme.runelay.cloud/v1/tools/execute");
    expect(call?.init.method).toBe("POST");
    expect(call?.init.headers["content-type"]).toBe("application/json");
    expect(JSON.parse(call?.init.body ?? "")).toEqual({ name: "anything.tool", args: { a: 1 } });
  });

  test("list sends only the given filters", async () => {
    const { calls, fetch } = ok({ items: [], total: 0, nextCursor: null });
    const client = new Runelay({ apiKey: "rnl_key", baseURL: "acme", fetch });
    await client.tools.list({ source: "github", limit: 10 });
    expect(calls[0]?.url).toBe("https://acme.runelay.cloud/v1/tools?source=github&limit=10");
  });

  test("types asks for one language", async () => {
    const { calls, fetch } = ok({ lang: "ts", code: "", tools: 0 });
    const client = new Runelay({ apiKey: "rnl_key", baseURL: "acme", fetch });
    expect(await client.tools.types({ lang: "ts" })).toEqual({ lang: "ts", code: "", tools: 0 });
    expect(calls[0]?.url).toBe("https://acme.runelay.cloud/v1/tools/types?lang=ts");
  });
});

describe("resources", () => {
  test("memories build their paths and bodies", async () => {
    const { calls, fetch } = stubFetch(200, { data: null, error: null });
    const client = new Runelay({ apiKey: "rnl_key", baseURL: "acme", fetch });
    await client.memories.list({ pinned: true, type: "project", cursor: 30 });
    await client.memories.create({ slug: "a", name: "A", type: "user", body: "b" });
    await client.memories.update("a b", { pinned: false });
    await client.memories.delete("a");
    expect(calls.map(({ url, init: { method } }) => `${method} ${url}`)).toEqual([
      "GET https://acme.runelay.cloud/v1/memories?type=project&pinned=true&cursor=30",
      "POST https://acme.runelay.cloud/v1/memories",
      "PATCH https://acme.runelay.cloud/v1/memories/a%20b",
      "DELETE https://acme.runelay.cloud/v1/memories/a",
    ]);
    expect(JSON.parse(calls[2]?.init.body ?? "")).toEqual({ pinned: false });
    expect(calls[0]?.init.body).toBeUndefined();
  });

  test("skills and context hit their routes", async () => {
    const { calls, fetch } = stubFetch(200, { data: null, error: null });
    const client = new Runelay({ apiKey: "rnl_key", baseURL: "acme", fetch });
    await client.skills.list({ enabled: true, folder: "f1" });
    await client.skills.get("deploy");
    await client.context.search({ query: "billing", kind: "memory" });
    await client.context.brief({ client: "codex", scope: "index" });
    expect(calls.map(({ url }) => url)).toEqual([
      "https://acme.runelay.cloud/v1/skills?enabled=true&folder=f1",
      "https://acme.runelay.cloud/v1/skills/deploy",
      "https://acme.runelay.cloud/v1/context/search?query=billing&kind=memory",
      "https://acme.runelay.cloud/v1/context/brief?client=codex&scope=index",
    ]);
  });
});

describe("input validation", () => {
  const rejection = async (call: (client: Runelay) => Promise<unknown>) => {
    const { calls, fetch } = ok(null);
    const client = new Runelay({ apiKey: "rnl_key", baseURL: "acme", fetch });
    const error = await call(client).catch((caught: unknown) => caught);
    expect(calls).toHaveLength(0);
    return error;
  };

  test("rejects tool names that are not source.tool", async () => {
    for (const name of ["", "github", ".create_issue", "github.", "git hub.create", " github.create_issue"]) {
      const error = await rejection((client) => client.tools.execute(name));
      expect(error).toBeInstanceOf(RunelayValidationError);
      expect(error).toBeInstanceOf(RunelayError);
      expect(error).toMatchObject({ code: "INVALID_INPUT", status: 0, field: "name", details: { field: "name" } });
    }
  });

  test("rejects args that are not a plain object", () => {
    for (const args of [null, [], "x", 1, new Date()]) {
      expect(() => optionalArgs(args)).toThrow(RunelayValidationError);
    }
    expect(optionalArgs(undefined)).toBeUndefined();
    expect(optionalArgs({ a: 1 })).toEqual({ a: 1 });
    expect(optionalArgs(Object.create(null))).toEqual({});
  });

  test("rejects limits outside 1 to 100 and negative cursors", async () => {
    for (const limit of [0, 101, 1.5, Number.NaN]) {
      expect(await rejection((client) => client.tools.list({ limit }))).toMatchObject({ field: "limit" });
      expect(await rejection((client) => client.memories.list({ limit }))).toMatchObject({ field: "limit" });
      expect(await rejection((client) => client.skills.list({ limit }))).toMatchObject({ field: "limit" });
      expect(await rejection((client) => client.context.search({ query: "x", limit }))).toMatchObject({
        field: "limit",
      });
    }
    expect(await rejection((client) => client.tools.list({ cursor: -1 }))).toMatchObject({ field: "cursor" });
    expect(await rejection((client) => client.context.search({ query: "x", limit: 31 }))).toMatchObject({
      field: "limit",
    });
  });

  test("rejects an unknown types language", () => {
    expect(() => requireLang("go")).toThrow(RunelayValidationError);
    expect(requireLang("py")).toBe("py");
  });

  test("rejects empty slugs and an empty search", async () => {
    expect(await rejection((client) => client.memories.get(""))).toMatchObject({ field: "slug" });
    expect(await rejection((client) => client.memories.update(" ", { pinned: true }))).toMatchObject({ field: "slug" });
    expect(await rejection((client) => client.memories.delete(""))).toMatchObject({ field: "slug" });
    expect(
      await rejection((client) => client.memories.create({ slug: "", name: "A", type: "user", body: "b" })),
    ).toMatchObject({ field: "slug" });
    expect(await rejection((client) => client.skills.get(""))).toMatchObject({ field: "slug" });
    expect(await rejection((client) => client.context.search({ query: "" }))).toMatchObject({ field: "query" });
  });

  test("accepts the edges", async () => {
    const { calls, fetch } = ok({ items: [], total: 0, nextCursor: null });
    const client = new Runelay({ apiKey: "rnl_key", baseURL: "acme", fetch });
    await client.tools.list({ limit: 1, cursor: 0 });
    await client.tools.list({ limit: 100 });
    await client.context.search({ query: "x", limit: 30 });
    expect(calls).toHaveLength(3);
  });
});
