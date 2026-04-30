import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { InjectConnection } from "@nestjs/mongoose";
import { Connection, ConnectionStates } from "mongoose";

export type HealthResponse = {
  status: "ok";
  dependencies: {
    database: "ok";
  };
};

@Injectable()
export class AppService {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  async getHealth(): Promise<HealthResponse> {
    try {
      if (
        this.connection.readyState !== ConnectionStates.connected ||
        !this.connection.db
      ) {
        throw new Error("MongoDB connection is not ready");
      }

      await this.connection.db.admin().ping();

      return {
        status: "ok",
        dependencies: {
          database: "ok",
        },
      };
    } catch {
      throw new ServiceUnavailableException({
        status: "error",
        dependencies: {
          database: "unavailable",
        },
      });
    }
  }
}
