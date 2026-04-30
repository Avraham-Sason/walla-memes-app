import { ServiceUnavailableException } from "@nestjs/common";
import { getConnectionToken } from "@nestjs/mongoose";
import { Test, TestingModule } from "@nestjs/testing";
import { Connection } from "mongoose";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";

const createReadyConnection = (ping: jest.Mock<Promise<{ ok: number }>, []>) =>
  ({
    readyState: 1,
    db: {
      admin: () => ({
        ping,
      }),
    },
  }) as unknown as Connection;

describe("AppController", () => {
  let appController: AppController;
  let ping: jest.Mock<Promise<{ ok: number }>, []>;

  beforeEach(async () => {
    ping = jest.fn<Promise<{ ok: number }>, []>().mockResolvedValue({ ok: 1 });

    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        {
          provide: getConnectionToken(),
          useFactory: () => createReadyConnection(ping),
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe("health", () => {
    it("returns the API health status after pinging MongoDB", async () => {
      await expect(appController.getHealth()).resolves.toEqual({
        status: "ok",
        dependencies: {
          database: "ok",
        },
      });
      expect(ping).toHaveBeenCalledTimes(1);
    });

    it("reports the API as unavailable when MongoDB cannot be pinged", async () => {
      ping.mockRejectedValueOnce(new Error("MongoDB is down"));

      await expect(appController.getHealth()).rejects.toBeInstanceOf(
        ServiceUnavailableException,
      );
    });
  });
});
