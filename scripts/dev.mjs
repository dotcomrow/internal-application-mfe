import { context } from "esbuild";
import { asEsbuildDefines, readEnvironment } from "./env.mjs";

const mode = "local";
const env = readEnvironment(mode);
const define = asEsbuildDefines(env);
const port = Number.parseInt(env.MFE_PREVIEW_PORT || "4173", 10) || 4173;

const shared = {
  bundle: true,
  platform: "browser",
  target: "es2020",
  sourcemap: true,
  define,
};

const moduleContext = await context({
  ...shared,
  entryPoints: ["src/index.ts"],
  format: "iife",
  globalName: "InternalOperationsMfeBundle",
  outfile: "dev-dist/mfe-internal-operations.js",
});

await moduleContext.watch();

const serveResult = await moduleContext.serve({
  servedir: ".",
  host: "0.0.0.0",
  port,
});

console.log("");
console.log("[internal-application-mfe] local preview running");
console.log(`  URL: http://localhost:${serveResult.port}/preview/`);
console.log("");

const shutdown = async () => {
  await moduleContext.dispose();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
