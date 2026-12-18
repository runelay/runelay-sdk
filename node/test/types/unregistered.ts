import type { Runelay, ToolArgs } from "../../src/index.js";

type Expect<T extends true> = T;
type Equal<A, B> = (<V>() => V extends A ? 1 : 2) extends <V>() => V extends B ? 1 : 2 ? true : false;

export type UnregisteredArgs = Expect<Equal<ToolArgs<"anything.tool">, Record<string, unknown>>>;

export const unregistered = async (client: Runelay) => {
  await client.tools.execute("anything.tool", { a: 1 });
  // @ts-expect-error
  await client.tools.execute("anything.tool", "not an object");
};
