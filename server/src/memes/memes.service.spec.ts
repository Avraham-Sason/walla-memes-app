import { NotFoundException } from "@nestjs/common";
import { Model } from "mongoose";
import { MemesService } from "./memes.service";
import { Meme, MemeSchema } from "./schemas/meme.schema";

type MemeLean = {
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
    const firstMeme = {
      name: "First meme",
      url: "https://i.imgflip.com/1.jpg",
    };
    const secondMeme = {
      name: "Second meme",
      url: "https://i.imgflip.com/2.jpg",
    };
    const findQuery = new QueryChain<MemeLean[]>([firstMeme, secondMeme]);
    const countQuery = new QueryChain(2);

    model.find.mockReturnValue(findQuery);
    model.countDocuments.mockReturnValue(countQuery);

    await expect(
      service.findPage({ limit: 1, search: "first.*" }),
    ).resolves.toEqual({
      items: [firstMeme],
      limit: 1,
      total: 2,
      hasMore: true,
      nextCursor: firstMeme.url,
    });
    expect(model.find).toHaveBeenCalledWith({
      $text: { $search: "first" },
    });
    expect(model.countDocuments).toHaveBeenCalledWith({
      $text: { $search: "first" },
    });
    expect(findQuery.sort).toHaveBeenCalledWith({ url: 1 });
    expect(findQuery.limit).toHaveBeenCalledWith(2);
    expect(findQuery.select).toHaveBeenCalledWith("name url -_id");
  });

  it("uses the cursor as a lower bound for the next page", async () => {
    const findQuery = new QueryChain<MemeLean[]>([]);
    const countQuery = new QueryChain(0);

    model.find.mockReturnValue(findQuery);
    model.countDocuments.mockReturnValue(countQuery);

    const cursor = "https://i.imgflip.com/cursor.jpg";

    await service.findPage({ cursor, limit: 10 });

    expect(model.find).toHaveBeenCalledWith({
      url: { $gt: cursor },
    });
    expect(model.countDocuments).toHaveBeenCalledWith({});
  });

  it("updates a meme name by url", async () => {
    const url = "https://i.imgflip.com/1.jpg";
    const updatedMeme = { name: "Updated meme", url };
    const updateQuery = new QueryChain<MemeLean>(updatedMeme);

    model.findOneAndUpdate.mockReturnValue(updateQuery);

    await expect(
      service.updateName(url, { name: "Updated meme" }),
    ).resolves.toEqual(updatedMeme);
    expect(model.findOneAndUpdate).toHaveBeenCalledWith(
      { url },
      { name: "Updated meme" },
      {
        returnDocument: "after",
        runValidators: true,
      },
    );
    expect(updateQuery.select).toHaveBeenCalledWith("name url -_id");
  });

  it("throws not found when an update target does not exist", async () => {
    const updateQuery = new QueryChain<MemeLean | null>(null);

    model.findOneAndUpdate.mockReturnValue(updateQuery);

    await expect(
      service.updateName("https://i.imgflip.com/missing.jpg", {
        name: "Missing",
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it("defines a text index for meme name search", () => {
    expect(MemeSchema.indexes()).toContainEqual([
      { name: "text" },
      { default_language: "none" },
    ]);
  });
});
