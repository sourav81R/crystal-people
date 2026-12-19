import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const nextCli = join(root, "node_modules", "next", "dist", "bin", "next");
const env = { ...process.env };
if (process.platform === "win32" && !env.NEXT_TEST_WASM_DIR) {
  const wasmPackage = join(root, "node_modules", "@next", "swc-wasm-nodejs");
  if (existsSync(join(wasmPackage, "wasm.js"))) env.NEXT_TEST_WASM_DIR = wasmPackage;
}
const result = spawnSync(process.execPath, [nextCli, ...process.argv.slice(2)], { cwd: root, env, stdio: "inherit" });
process.exit(result.status ?? 1);
