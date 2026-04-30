import { ArgumentsHost, Catch, ConflictException } from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";
import { HttpExceptionFilter } from "./http-exception.filter";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isMongoDuplicateKeyError = (exception: unknown): boolean =>
  isRecord(exception) && exception.code === 11000;

@Catch()
export class MongoExceptionFilter extends HttpExceptionFilter {
  constructor(httpAdapterHost: HttpAdapterHost) {
    super(httpAdapterHost);
  }

  override catch(exception: unknown, host: ArgumentsHost): void {
    if (isMongoDuplicateKeyError(exception)) {
      super.catch(new ConflictException("Duplicate key conflict"), host);
      return;
    }

    super.catch(exception, host);
  }
}
