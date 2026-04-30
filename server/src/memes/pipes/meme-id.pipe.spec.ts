import { BadRequestException } from "@nestjs/common";
import { MemeIdPipe } from "./meme-id.pipe";

describe("MemeIdPipe", () => {
  const pipe = new MemeIdPipe();

  it("trims and accepts stable meme ids", () => {
    expect(pipe.transform(" imgflip-181913649 ")).toBe("imgflip-181913649");
  });

  it.each(["", "https%3A%2F%2Fi.imgflip.com%2F1.jpg", "bad/id"])(
    "rejects invalid meme id %p",
    (id) => {
      expect(() => pipe.transform(id)).toThrow(BadRequestException);
    },
  );
});
