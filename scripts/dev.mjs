import { runStack } from "./run-stack.mjs";

process.exit(
  await runStack({
    commandName: "pnpm dev",
    serverScript: "dev",
    nextScript: "dev",
  }),
);
