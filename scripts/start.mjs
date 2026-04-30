import { runStack } from "./run-stack.mjs";

process.exit(
  await runStack({
    commandName: "pnpm start",
    serverScript: "preview",
    nextScript: "preview",
  }),
);
