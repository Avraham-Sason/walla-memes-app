import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { LOCAL_SEED_MEMES } from "./fixtures/local-seed-memes";
import { Meme } from "./schemas/meme.schema";

type SeedMeme = {
  name: string;
  url: string;
};

type ParsedImgflipMemes = {
  memes: SeedMeme[];
  skippedCount: number;
};

const IMGFLIP_SEED_TIMEOUT_MS = 10_000;
const IMGFLIP_SEED_MAX_ATTEMPTS = 2;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const parseImgflipMemes = (payload: unknown): ParsedImgflipMemes | null => {
  if (
    !isRecord(payload) ||
    payload.success !== true ||
    !isRecord(payload.data)
  ) {
    return null;
  }

  const memes = payload.data.memes;
  if (!Array.isArray(memes)) {
    return null;
  }

  const seedMemes: SeedMeme[] = [];
  let skippedCount = 0;

  for (const meme of memes) {
    if (
      !isRecord(meme) ||
      typeof meme.name !== "string" ||
      typeof meme.url !== "string" ||
      meme.url.trim().length === 0
    ) {
      skippedCount += 1;
      continue;
    }

    seedMemes.push({
      name: meme.name,
      url: meme.url,
    });
  }

  if (seedMemes.length === 0) {
    return null;
  }

  return { memes: seedMemes, skippedCount };
};

const getLocalSeedMemes = (): SeedMeme[] =>
  LOCAL_SEED_MEMES.map((meme) => ({ ...meme }));

@Injectable()
export class MemesSeedService {
  private readonly logger = new Logger(MemesSeedService.name);

  constructor(
    @InjectModel(Meme.name) private readonly memeModel: Model<Meme>,
    private readonly configService: ConfigService,
  ) {}

  async seed(): Promise<void> {
    const memes = await this.fetchSeedMemes();
    const result = await this.memeModel.bulkWrite(
      memes.map((meme) => ({
        updateOne: {
          filter: { url: meme.url },
          update: { $setOnInsert: { url: meme.url, name: meme.name } },
          upsert: true,
        },
      })),
      { ordered: false },
    );
    this.logger.log(
      `Seeded ${result.upsertedCount} missing memes; ${result.matchedCount} already existed`,
    );
  }

  private async fetchSeedMemes(): Promise<SeedMeme[]> {
    let lastError: unknown;

    for (let attempt = 1; attempt <= IMGFLIP_SEED_MAX_ATTEMPTS; attempt += 1) {
      try {
        return await this.fetchImgflipSeedMemes();
      } catch (error) {
        lastError = error;
        const message = error instanceof Error ? error.message : String(error);
        this.logger.warn(
          `Imgflip seed attempt ${attempt}/${IMGFLIP_SEED_MAX_ATTEMPTS} failed: ${message}`,
        );
      }
    }

    const message =
      lastError instanceof Error ? ` Last error: ${lastError.message}` : "";
    this.logger.warn(
      `Using local meme seed fixture after Imgflip seed failed.${message}`,
    );

    return getLocalSeedMemes();
  }

  private async fetchImgflipSeedMemes(): Promise<SeedMeme[]> {
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      IMGFLIP_SEED_TIMEOUT_MS,
    );

    try {
      const response = await fetch(
        this.configService.getOrThrow<string>("imgflip.apiUrl"),
        { signal: controller.signal },
      );

      if (!response.ok) {
        throw new Error(`Imgflip seed request failed: ${response.status}`);
      }

      const parsedMemes = parseImgflipMemes(await response.json());

      if (!parsedMemes) {
        throw new Error("Imgflip seed response had an unexpected shape");
      }

      if (parsedMemes.skippedCount > 0) {
        this.logger.warn(
          `Skipped ${parsedMemes.skippedCount} invalid imgflip meme records`,
        );
      }

      return parsedMemes.memes;
    } finally {
      clearTimeout(timeout);
    }
  }
}
