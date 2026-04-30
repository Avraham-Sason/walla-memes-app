import { ConfigService } from "@nestjs/config";
import { Model } from "mongoose";
import { LOCAL_SEED_MEMES } from "./fixtures/local-seed-memes";
import { MemesSeedService } from "./memes.seed.service";
import { Meme } from "./schemas/meme.schema";

describe("MemesSeedService", () => {
  let service: MemesSeedService;
  let model: {
    bulkWrite: jest.Mock;
  };

  beforeEach(() => {
    model = {
      bulkWrite: jest.fn().mockResolvedValue({
        upsertedCount: 1,
        matchedCount: 1,
      }),
    };
    service = new MemesSeedService(
      model as unknown as Model<Meme>,
      {
        getOrThrow: jest.fn().mockReturnValue("https://imgflip.test/get_memes"),
      } as unknown as ConfigService,
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("upserts every fetched meme so reruns repair partial seeds", async () => {
    jest.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          success: true,
          data: {
            memes: [
              {
                id: "1ur9b0",
                name: "Distracted Boyfriend",
                url: "https://i.imgflip.com/1ur9b0.jpg",
              },
              {
                id: "30b1gx",
                name: "Drake Hotline Bling",
                url: "https://i.imgflip.com/30b1gx.jpg",
              },
            ],
          },
        }),
    } as Response);

    await service.seed();

    expect(model.bulkWrite).toHaveBeenCalledWith(
      [
        {
          updateOne: {
            filter: { sourceId: "imgflip-1ur9b0" },
            update: {
              $setOnInsert: {
                sourceId: "imgflip-1ur9b0",
                name: "Distracted Boyfriend",
                url: "https://i.imgflip.com/1ur9b0.jpg",
              },
            },
            upsert: true,
          },
        },
        {
          updateOne: {
            filter: { sourceId: "imgflip-30b1gx" },
            update: {
              $setOnInsert: {
                sourceId: "imgflip-30b1gx",
                name: "Drake Hotline Bling",
                url: "https://i.imgflip.com/30b1gx.jpg",
              },
            },
            upsert: true,
          },
        },
      ],
      { ordered: false },
    );
  });

  it("falls back to the local seed fixture after invalid Imgflip responses", async () => {
    jest.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          success: true,
          data: {
            memes: "unexpected",
          },
        }),
    } as Response);

    await service.seed();

    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(model.bulkWrite).toHaveBeenCalledWith(
      LOCAL_SEED_MEMES.map((meme) => ({
        updateOne: {
          filter: { sourceId: meme.sourceId },
          update: {
            $setOnInsert: {
              sourceId: meme.sourceId,
              name: meme.name,
              url: meme.url,
            },
          },
          upsert: true,
        },
      })),
      { ordered: false },
    );
  });
});
