import { NotFoundException } from "@nestjs/common";
import { Model, Types } from "mongoose";
import { MemesService } from "./memes.service";
import { Meme, MemeSchema } from "./schemas/meme.schema";

type MemeLeanDocument = {
  _id: Types.ObjectId;
  sourceId?: string;
  name: string;
  url: string;
};

class QueryChain<T> {
  readonly sort = jest.fn(() => this);
  readonly limit = jest.fn(() => this);
  readonly select = jest.fn(() => this);
  readonly lean = jest.fn(() => this);
  readonly exec = jest.fn<Promise<T>, []>();

  constructor(result: T) {
    this.exec.mockResolvedValue(result);
  }
}

describe("MemesService", () => {
  let service: MemesService;
  let model: {
    find: jest.Mock;
    countDocuments: jest.Mock;
    findOneAndUpdate: jest.Mock;
  };

  beforeEach(() => {
    model = {
      find: jest.fn(),
      countDocuments: jest.fn(),
      findOneAndUpdate: jest.fn(),
    };
    service = new MemesService(model as unknown as Model<Meme>);
  });

  it("returns cursor pagination metadata and uses indexed text search", async () => {
    const firstId = new Types.ObjectId();
    const secondId = new Types.ObjectId();
    const firstMeme = {
      _id: firstId,
      sourceId: "imgflip-1",
      name: "First meme",
      url: "https://i.imgflip.com/1.jpg",
    };
    const secondMeme = {
      _id: secondId,
      sourceId: "imgflip-2",
      name: "Second meme",
      url: "https://i.imgflip.com/2.jpg",
    };
    const findQuery = new QueryChain<MemeLeanDocument[]>([
      firstMeme,
      secondMeme,
    ]);
    const countQuery = new QueryChain(2);

    model.find.mockReturnValue(findQuery);
    model.countDocuments.mockReturnValue(countQuery);

    await expect(
      service.findPage({ limit: 1, search: "first.*" }),
    ).resolves.toEqual({
      items: [
        {
          id: firstMeme.sourceId,
          name: firstMeme.name,
          url: firstMeme.url,
        },
      ],
      limit: 1,
      total: 2,
      hasMore: true,
      nextCursor: firstId.toString(),
    });
    expect(model.find).toHaveBeenCalledWith({
      $text: { $search: "first" },
    });
    expect(model.countDocuments).toHaveBeenCalledWith({
      $text: { $search: "first" },
    });
    expect(findQuery.sort).toHaveBeenCalledWith({ _id: 1 });
    expect(findQuery.limit).toHaveBeenCalledWith(2);
    expect(findQuery.select).toHaveBeenCalledWith("_id sourceId name url");
  });

  it("uses the cursor as a lower bound for the next page", async () => {
    const findQuery = new QueryChain<MemeLeanDocument[]>([]);
    const countQuery = new QueryChain(0);

    model.find.mockReturnValue(findQuery);
    model.countDocuments.mockReturnValue(countQuery);

    const cursor = new Types.ObjectId();

    await service.findPage({ cursor: cursor.toString(), limit: 10 });

    expect(model.find).toHaveBeenCalledWith({
      _id: { $gt: cursor },
    });
    expect(model.countDocuments).toHaveBeenCalledWith({});
  });

  it("updates a meme name by source id", async () => {
    const updatedMeme = {
      _id: new Types.ObjectId(),
      sourceId: "imgflip-1",
      name: "Updated meme",
      url: "https://i.imgflip.com/1.jpg",
    };
    const updateQuery = new QueryChain<MemeLeanDocument>(updatedMeme);

    model.findOneAndUpdate.mockReturnValue(updateQuery);

    await expect(
      service.updateName("imgflip-1", { name: "Updated meme" }),
    ).resolves.toEqual({
      id: updatedMeme.sourceId,
      name: updatedMeme.name,
      url: updatedMeme.url,
    });
    expect(model.findOneAndUpdate).toHaveBeenCalledWith(
      { sourceId: "imgflip-1" },
      { name: "Updated meme" },
      {
        returnDocument: "after",
        runValidators: true,
      },
    );
    expect(updateQuery.select).toHaveBeenCalledWith("_id sourceId name url");
  });

  it("falls back to MongoDB _id for legacy memes without source id", async () => {
    const legacyId = new Types.ObjectId();
    const legacyMeme = {
      _id: legacyId,
      name: "Legacy meme",
      url: "https://i.imgflip.com/legacy.jpg",
    };
    const findQuery = new QueryChain<MemeLeanDocument[]>([legacyMeme]);
    const countQuery = new QueryChain(1);

    model.find.mockReturnValue(findQuery);
    model.countDocuments.mockReturnValue(countQuery);

    await expect(service.findPage({ limit: 10 })).resolves.toMatchObject({
      items: [
        {
          id: legacyId.toString(),
          name: legacyMeme.name,
          url: legacyMeme.url,
        },
      ],
      hasMore: false,
      nextCursor: legacyId.toString(),
    });
  });

  it("throws not found when an update target does not exist", async () => {
    const updateQuery = new QueryChain<MemeLeanDocument | null>(null);

    model.findOneAndUpdate.mockReturnValue(updateQuery);

    await expect(
      service.updateName("imgflip-missing", { name: "Missing" }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it("defines a text index for meme name search", () => {
    expect(MemeSchema.indexes()).toContainEqual([
      { name: "text" },
      { default_language: "none" },
    ]);
  });
});
