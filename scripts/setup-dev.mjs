import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dryRun = process.argv.includes("--dry-run");
const pnpmCommand = process.platform === "win32" ? "cmd.exe" : "pnpm";
const getPnpmArgs = (args) =>
  process.platform === "win32" ? ["/d", "/s", "/c", "pnpm", ...args] : args;

const envFiles = [
  {
    source: "server/.env.example",
    target: "server/.env",
  },
  {
    source: "client/.env.local.example",
    target: "client/.env.local",
  },
];

const ensureEnvFile = ({ source, target }) => {
  const sourcePath = resolve(root, source);
  const targetPath = resolve(root, target);

  if (existsSync(targetPath)) {
    console.log(`ok ${target} already exists`);
    return;
  }

  if (!existsSync(sourcePath)) {
    throw new Error(`Missing example env file: ${source}`);
  }

  if (dryRun) {
    console.log(`dry-run would create ${target} from ${source}`);
    return;
  }

  copyFileSync(sourcePath, targetPath);
  console.log(`created ${target} from ${source}`);
};

const runPnpm = (label, args) => {
  console.log(`\n> ${label}`);
  console.log(`pnpm ${args.join(" ")}`);

  if (dryRun) {
    return;
  }

  const result = spawnSync(pnpmCommand, getPnpmArgs(args), {
    cwd: root,
    stdio: "inherit",
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    const error = new Error(`${label} failed`);
    error.exitCode = result.status ?? 1;
    throw error;
  }
};

try {
  console.log(dryRun ? "Running dev setup dry-run" : "Running dev setup");
  envFiles.forEach(ensureEnvFile);
  runPnpm("Install dependencies", ["install", "--frozen-lockfile"]);
  runPnpm("Start MongoDB", ["mongo:up"]);
  runPnpm("Run migrations", ["--filter", "server", "migrate"]);
  runPnpm("Seed memes", ["--filter", "server", "seed"]);
  console.log("\nDev environment is ready. Start the app with: pnpm dev");
} catch (error) {
  const message = error instanceof Error ? error.message : "Unknown error";
  console.error(`\nSetup failed: ${message}`);
  process.exitCode =
    error instanceof Error && typeof error.exitCode === "number"
      ? error.exitCode
      : 1;
}
