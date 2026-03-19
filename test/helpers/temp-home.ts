import { withTempHome as withTempHomeBase } from "../../src/config/test-helpers.js";

export async function withTempHome<T>(fn: (home: string) => Promise<T>): Promise<T> {
  return await withTempHomeBase(fn);
}
