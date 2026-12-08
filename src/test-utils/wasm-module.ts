import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

// The Worker type declarations omit dynamic compilation because production
// Workers disallow it. This adapter runs only in Vitest's Node environment.
// oxlint-disable-next-line typescript/no-unsafe-type-assertion
const nodeWebAssembly = WebAssembly as unknown as {
  compile(bytes: Uint8Array): Promise<WebAssembly.Module>;
};

/**
 * Compile a `.wasm` file under node_modules, standing in for the
 * `CompiledWasm` modules that Wrangler provides in the Worker bundle.
 */
export async function compileWasmModule(path: string): Promise<WebAssembly.Module> {
  return nodeWebAssembly.compile(await readFile(resolve(process.cwd(), "node_modules", path)));
}
