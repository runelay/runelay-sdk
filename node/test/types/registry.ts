import "@runelay/sdk";
import type { Runelay } from "@runelay/sdk";

declare module "@runelay/sdk" {
  interface ToolRegistry {
    "github.create_issue": { repo: string; title: string; body?: string };
  }
}

export const registered = async (client: Runelay) => {
  await client.tools.execute("github.create_issue", { repo: "runelay/runelay", title: "Bug" });
  // @ts-expect-error
  await client.tools.execute("github.create_issue", { title: 1 });
  // @ts-expect-error
  await client.tools.execute("github.create_issue", { repo: "runelay/runelay", title: "Bug", labels: [] });
  // @ts-expect-error
  await client.tools.execute("github.create_issue");
  await client.tools.execute("anything.tool", { a: 1 });
  await client.tools.execute("anything.tool");
  const result: unknown = await client.tools.execute("anything.tool", {});
  return result;
};
