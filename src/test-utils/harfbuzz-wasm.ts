import { compileWasmModule } from "./wasm-module";

export default await compileWasmModule("harfbuzzjs/dist/harfbuzz.wasm");
