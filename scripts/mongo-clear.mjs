import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dryRun = process.argv.includes("--dry-run");
const CONTAINER_NAME = "memes-mongo";

const parseDotEnv = (path) => {
  const values = new Map();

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

const getMongoConnection = () => {
  const envPath = resolve(root, "server/.env");
  const mongoUri = parseDotEnv(envPath).get("MONGO_URI");

  if (!mongoUri) {
    throw new Error("Missing MONGO_URI in server/.env");
  }

  const uri = new URL(mongoUri);
  const dbName = uri.pathname.replace(/^\//, "");

  if (!dbName) {
    throw new Error("MONGO_URI in server/.env must include a database name");
  }

  return { mongoUri, dbName };
};

try {
  const { mongoUri, dbName } = getMongoConnection();
  const containerUri = mongoUri.replace(
    /(mongodb:\/\/)([^/]+?)(:\d+)?(\/)/,
    "$1127.0.0.1:27017$4",
  );
  const args = [
    "exec",
    CONTAINER_NAME,
    "mongosh",
    containerUri,
    "--quiet",
    "--eval",
    "db.dropDatabase()",
  ];

  console.log(`Dropping database "${dbName}" in container ${CONTAINER_NAME}`);
  console.log(`docker ${args.join(" ")}`);

  if (!dryRun) {
    const result = spawnSync("docker", args, {
      cwd: root,
      stdio: "inherit",
    });

    if (result.error) {
      throw result.error;
    }

    if (result.status !== 0) {
      process.exitCode = result.status ?? 1;
    }
  }
} catch (error) {
  const message = error instanceof Error ? error.message : "Unknown error";
  console.error(`Failed to clear MongoDB: ${message}`);
  process.exitCode = 1;
}
