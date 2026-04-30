import { MemesController } from "./memes.controller";
import { MemesService } from "./memes.service";

const MEME_RESPONSE = {
  id: "imgflip-1",
  name: "One does not simply",
  url: "https://i.imgflip.com/1.jpg",
};

describe("MemesController", () => {
  let controller: MemesController;
  let service: {
    findPage: jest.Mock;
    updateName: jest.Mock;
  };

  beforeEach(() => {
    service = {
      findPage: jest.fn(),
      updateName: jest.fn(),
    };
    controller = new MemesController(service as unknown as MemesService);
  });

  it("passes cursor pagination and search query options to the service", async () => {
    const page = {
      items: [MEME_RESPONSE],
      limit: 5,
      total: 1,
      hasMore: false,
      nextCursor: MEME_RESPONSE.id,
    };
    service.findPage.mockResolvedValue(page);

    await expect(
      controller.findAll({
        cursor: "imgflip-0",
        limit: 5,
        search: "one",
      }),
    ).resolves.toEqual(page);
    expect(service.findPage).toHaveBeenCalledWith({
      cursor: "imgflip-0",
      limit: 5,
      search: "one",
    });
  });

  it("updates a meme by stable id", async () => {
    service.updateName.mockResolvedValue(MEME_RESPONSE);

    await expect(
      controller.update("imgflip-1", { name: "One does not simply" }),
    ).resolves.toEqual(MEME_RESPONSE);
    expect(service.updateName).toHaveBeenCalledWith("imgflip-1", {
      name: "One does not simply",
    });
  });
});
