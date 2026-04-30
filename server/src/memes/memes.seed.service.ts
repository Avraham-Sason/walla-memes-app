import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectModel } from "@nestjs/mongoose";
import { createHash } from "node:crypto";
import { Model } from "mongoose";
import { LOCAL_SEED_MEMES } from "./fixtures/local-seed-memes";
import { Meme } from "./schemas/meme.schema";

type SeedMeme = {
  sourceId: string;
  name: string;
  url: string;
};

type LegacyMemeLeanDocument = {
  _id: unknown;
  url: string;
};

type ParsedImgflipMemes = {
  memes: SeedMeme[];
  skippedCount: number;
};

const IMGFLIP_SEED_TIMEOUT_MS = 10_000;
const IMGFLIP_SEED_MAX_ATTEMPTS = 2;
const LEGACY_SOURCE_ID_LENGTH = 24;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isIndexNotFoundError = (error: unknown): boolean =>
  isRecord(error) &&
  (error.code === 26 ||
    error.code === 27 ||
    error.codeName === "IndexNotFound" ||
    error.codeName === "NamespaceNotFound");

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
    const sourceId = isRecord(meme) ? meme.id : null;

    if (
      !isRecord(meme) ||
      typeof sourceId !== "string" ||
      sourceId.trim().length === 0 ||
      typeof meme.name !== "string" ||
      typeof meme.url !== "string"
    ) {
      skippedCount += 1;
      continue;
    }

    seedMemes.push({
      sourceId: `imgflip-${sourceId.trim()}`,
      name: meme.name,
      url: meme.url,
    });
  }

  if (seedMemes.length === 0) {
    return null;
  }

  return { memes: seedMemes, skippedCount };
};

const createLegacySourceId = (url: string): string =>
  `url-${createHash("sha256").update(url).digest("hex").slice(0, LEGACY_SOURCE_ID_LENGTH)}`;

const getLocalSeedMemes = (): SeedMeme[] =>
  LOCAL_SEED_MEMES.map((meme) => ({ ...meme }));

@Injectable()
export class MemesSeedService {
  private readonly logger = new Logger(MemesSeedService.name);

  constructor(
    @InjectModel(Meme.name) private readonly memeModel: Model<Meme>,
    private readonly configService: ConfigService,
  ) {}

  async migrateLegacyDocuments(): Promise<void> {
    await this.removeLegacyImageFields();
    await this.dropLegacyExternalIdIndex();
    await this.backfillLegacySourceIds();
  }

  async seed(): Promise<void> {
    const memes = await this.fetchSeedMemes();
    const result = await this.memeModel.bulkWrite(
      memes.map((meme) => ({
        updateOne: {
          filter: { sourceId: meme.sourceId },
          update: { $setOnInsert: meme },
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

  private async removeLegacyImageFields(): Promise<void> {
    await this.memeModel
      .updateMany(
        {},
        {
          $unset: {
            externalId: "",
            createdAt: "",
            updatedAt: "",
            __v: "",
          },
        },
        { strict: false },
      )
      .exec();
  }

  private async dropLegacyExternalIdIndex(): Promise<void> {
    try {
      await this.memeModel.collection.dropIndex("externalId_1");
    } catch (error) {
      if (!isIndexNotFoundError(error)) {
        this.logger.warn("Failed to drop legacy externalId index");
      }
    }
  }

  private async backfillLegacySourceIds(): Promise<void> {
    const legacyMemes = await this.memeModel
      .find({
        $or: [{ sourceId: { $exists: false } }, { sourceId: "" }],
      })
      .select("_id url")
      .lean<LegacyMemeLeanDocument[]>()
      .exec();

    if (legacyMemes.length === 0) {
      this.logger.log("No legacy meme source ids to backfill");
      return;
    }

    await this.memeModel.bulkWrite(
      legacyMemes.map((meme) => ({
        updateOne: {
          filter: { _id: meme._id },
          update: { $set: { sourceId: createLegacySourceId(meme.url) } },
        },
      })),
      { ordered: false },
    );
    this.logger.log(`Backfilled ${legacyMemes.length} legacy meme source ids`);
  }
}
