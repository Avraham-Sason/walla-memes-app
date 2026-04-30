import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createConnection } from "node:net";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pnpmCommand = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
const labels = {
  server: "\x1b[36m[server]\x1b[0m",
  next: "\x1b[35m[next]\x1b[0m",
};
const serverReadyTimeoutMs = 60_000;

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

const getServerPort = () => {
  const env = parseDotEnv(resolve(root, "server/.env"));
  const exampleEnv = parseDotEnv(resolve(root, "server/.env.example"));
  const value = process.env.PORT ?? env.get("PORT") ?? exampleEnv.get("PORT");
  const port = Number(value);

  if (
    !value ||
    !/^\d+$/.test(value) ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error("PORT must be a valid TCP port");
  }

  return port;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const isPortOpen = (port) =>
  new Promise((resolve) => {
    const socket = createConnection({ host: "127.0.0.1", port });

    const settle = (isOpen) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(isOpen);
    };

    socket.setTimeout(250);
    socket.once("connect", () => settle(true));
    socket.once("error", () => settle(false));
    socket.once("timeout", () => settle(false));
  });

const waitForServerPort = async (port, serverExit) => {
  const deadline = Date.now() + serverReadyTimeoutMs;
  let serverExited = false;

  serverExit.then(() => {
    serverExited = true;
  });

  while (Date.now() < deadline) {
    if (serverExited) {
      throw new Error("Server exited before it was ready");
    }

    if (await isPortOpen(port)) {
      await sleep(500);

      if (serverExited) {
        throw new Error("Server exited before it was ready");
      }

      return;
    }

    await sleep(250);
  }

  throw new Error(
    `Server did not open port ${port} within ${serverReadyTimeoutMs / 1000} seconds`,
  );
};

const prefixOutput = (child, label, streamName) => {
  const stream = child[streamName];
  const output = process[streamName];
  let pending = "";

  stream.setEncoding("utf8");
  stream.on("data", (chunk) => {
    pending += chunk;
    const lines = pending.split(/\r?\n/);
    pending = lines.pop() ?? "";

    for (const line of lines) {
      output.write(`${labels[label]} ${line}\n`);
    }
  });

  stream.on("end", () => {
    if (pending.length > 0) {
      output.write(`${labels[label]} ${pending}\n`);
    }
  });
};

const stopTree = (child) => {
  if (!child.pid || child.exitCode !== null || child.signalCode !== null) {
    return;
  }

  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
      stdio: "ignore",
    });
    return;
  }

  try {
    process.kill(-child.pid, "SIGTERM");
  } catch {
    child.kill("SIGTERM");
  }
};

export const runStack = async ({ commandName, serverScript, nextScript }) => {
  const running = new Map();
  let exitCode = 0;
  let shuttingDown = false;

  const stopAll = () => {
    if (shuttingDown) {
      return;
    }

    shuttingDown = true;

    for (const child of running.values()) {
      stopTree(child);
    }
  };

  const startProcess = ({ label, cwd, args }) => {
    const command = process.platform === "win32" ? "cmd.exe" : pnpmCommand;
    const commandArgs =
      process.platform === "win32" ? ["/d", "/s", "/c", "pnpm", ...args] : args;

    const child = spawn(command, commandArgs, {
      cwd,
      env: {
        ...process.env,
        FORCE_COLOR: process.env.FORCE_COLOR ?? "1",
      },
      detached: process.platform !== "win32",
      stdio: ["inherit", "pipe", "pipe"],
    });

    running.set(label, child);
    prefixOutput(child, label, "stdout");
    prefixOutput(child, label, "stderr");

    return new Promise((resolveExit) => {
      let settled = false;

      const settle = () => {
        if (!settled) {
          settled = true;
          resolveExit();
        }
      };

      child.on("error", (error) => {
        exitCode = 1;
        process.stderr.write(
          `${labels[label]} Failed to start: ${error.message}\n`,
        );
        stopAll();
        settle();
      });

      child.on("close", (code, signal) => {
        running.delete(label);

        if (!shuttingDown) {
          exitCode = code ?? (signal ? 1 : 0);
          process.stderr.write(
            `${labels[label]} exited${code === null ? "" : ` with code ${code}`}${signal ? ` (${signal})` : ""}\n`,
          );
          stopAll();
        }

        settle();
      });
    });
  };

  process.on("SIGINT", () => {
    exitCode = 130;
    stopAll();
  });

  process.on("SIGTERM", () => {
    exitCode = 143;
    stopAll();
  });

  try {
    const serverPort = getServerPort();

    if (await isPortOpen(serverPort)) {
      throw new Error(
        `Server port ${serverPort} is already in use. Stop the existing process or run pnpm clearPorts before ${commandName}.`,
      );
    }

    const serverExit = startProcess({
      label: "server",
      cwd: resolve(root, "server"),
      args: [serverScript],
    });
    let nextExit;

    await waitForServerPort(serverPort, serverExit);
    nextExit = startProcess({
      label: "next",
      cwd: resolve(root, "client"),
      args: [nextScript],
    });

    await Promise.all([serverExit, nextExit]);
  } catch (error) {
    if (!shuttingDown) {
      exitCode = 1;
      const message = error instanceof Error ? error.message : "Unknown error";
      process.stderr.write(`${labels.server} ${message}\n`);
      stopAll();
    }
  }

  return exitCode;
};
