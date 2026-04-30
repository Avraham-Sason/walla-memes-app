import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const clientDir = resolve(root, "client");
const forwardedArgs = process.argv.slice(2).filter((arg) => arg !== "--");
const dryRun = forwardedArgs.includes("--dry-run");

const parseDotEnv = (path) => {
  const values = new Map();

  if (!existsSync(path)) {
    return values;
  }

  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);

    if (!match) {
      continue;
    }

    const [, name, rawValue] = match;
    const value = rawValue.replace(/^(['"])(.*)\1$/, "$2");
    values.set(name, value);
  }

  return values;
};

const getClientOrigin = () => {
  const env = parseDotEnv(resolve(root, "server/.env"));
  const exampleEnv = parseDotEnv(resolve(root, "server/.env.example"));

  return (
    process.env.CLIENT_ORIGIN ??
    env.get("CLIENT_ORIGIN") ??
    exampleEnv.get("CLIENT_ORIGIN") ??
    "http://localhost:3000"
  );
};

const getClientPort = () => {
  const clientOrigin = getClientOrigin();

  try {
    const originUrl = new URL(clientOrigin);

    return originUrl.port || (originUrl.protocol === "https:" ? "443" : "80");
  } catch {
    throw new Error(`CLIENT_ORIGIN must be a valid URL: ${clientOrigin}`);
  }
};

const runNextDev = (port) => {
  const nextArgs = [
    "dev",
    "-p",
    port,
    ...forwardedArgs.filter((arg) => arg !== "--dry-run"),
  ];

  if (dryRun) {
    console.log(`next ${nextArgs.join(" ")}`);
    return;
  }

  const command = process.platform === "win32" ? "cmd.exe" : "next";
  const args =
    process.platform === "win32"
      ? ["/d", "/s", "/c", "next", ...nextArgs]
      : nextArgs;
  const result = spawnSync(command, args, {
    cwd: clientDir,
    stdio: "inherit",
  });

  if (result.error) {
    throw result.error;
  }

  process.exitCode = result.status ?? 0;
};

try {
  runNextDev(getClientPort());
} catch (error) {
  const message = error instanceof Error ? error.message : "Unknown error";
  console.error(`Failed to start client dev server: ${message}`);
  process.exitCode = 1;
}
