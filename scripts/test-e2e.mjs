import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pnpmCommand = process.platform === "win32" ? "cmd.exe" : "pnpm";
const getPnpmArgs = (args) =>
  process.platform === "win32" ? ["/d", "/s", "/c", "pnpm", ...args] : args;
const forwardedArgs = process.argv.slice(2).filter((arg) => arg !== "--");
const mongoUri =
  process.env.MONGO_URI ?? "mongodb://127.0.0.1:27017/memes-homework-e2e";

const getMongoHostPort = () => {
  const uri = new URL(mongoUri);

  return uri.port || "27017";
};

const run = (label, command, args, env = process.env) => {
  console.log(`\n> ${label}`);
  console.log(`${command} ${args.join(" ")}`);

  const result = spawnSync(command, args, {
    cwd: root,
    env,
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
  const mongoHostPort = getMongoHostPort();

  run(
    "Start e2e MongoDB",
    "docker",
    ["compose", "up", "-d", "--wait", "--wait-timeout", "45", "mongo"],
    {
      ...process.env,
      MONGO_HOST_PORT: mongoHostPort,
    },
  );
  run(
    "Run server e2e tests",
    pnpmCommand,
    getPnpmArgs(["--filter", "server", "test:e2e", ...forwardedArgs]),
    {
      ...process.env,
      PORT: process.env.PORT ?? "3001",
      CLIENT_ORIGIN: process.env.CLIENT_ORIGIN ?? "http://localhost:3000",
      IMGFLIP_API_URL:
        process.env.IMGFLIP_API_URL ?? "https://api.imgflip.com/get_memes",
      MONGO_URI: mongoUri,
    },
  );
} catch (error) {
  const message = error instanceof Error ? error.message : "Unknown error";
  console.error(`\nE2E setup failed: ${message}`);
  console.error(
    "Prerequisite: Docker must be running. The root `pnpm test:e2e` command starts MongoDB automatically before Jest.",
  );
  process.exitCode =
    error instanceof Error && typeof error.exitCode === "number"
      ? error.exitCode
      : 1;
}
