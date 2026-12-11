import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
const require = createRequire(import.meta.url);
const src = path.join(path.dirname(require.resolve("sql.js")), "sql-wasm.wasm");
mkdirSync("dist/main", { recursive: true });
copyFileSync(src, "dist/main/sql-wasm.wasm");
console.log("copied sql-wasm.wasm");
