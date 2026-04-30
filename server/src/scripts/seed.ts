import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../app.module";
import { MemesSeedService } from "../memes/memes.seed.service";

const logger = new Logger("SeedScript");

const run = async (): Promise<void> => {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ["log", "error", "warn"],
  });

  try {
    await app.get(MemesSeedService).seed();
  } finally {
    await app.close();
  }
};

void run().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Unknown error";
  logger.error(`Failed to seed memes: ${message}`);
  process.exitCode = 1;
});
