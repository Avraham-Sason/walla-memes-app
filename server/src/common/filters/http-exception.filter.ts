import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";

type ErrorMessage = string | string[];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

const toErrorMessage = (value: unknown, fallback: string): ErrorMessage => {
  if (typeof value === "string" || isStringArray(value)) {
    return value;
  }

  return fallback;
};

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost;
    const context = host.switchToHttp();
    const status = this.getStatus(exception);

    if (!(exception instanceof HttpException)) {
      const message =
        exception instanceof Error ? exception.message : "Unknown error";
      const stack = exception instanceof Error ? exception.stack : undefined;

      this.logger.error(`Unhandled exception: ${message}`, stack);
    }

    httpAdapter.reply(
      context.getResponse(),
      this.getResponseBody(exception, status),
      status,
    );
  }

  private getStatus(exception: unknown): number {
    if (exception instanceof HttpException) {
      return exception.getStatus();
    }

    return HttpStatus.INTERNAL_SERVER_ERROR;
  }

  private getResponseBody(
    exception: unknown,
    status: number,
  ): Record<string, ErrorMessage | number> {
    if (exception instanceof HttpException) {
      const response = exception.getResponse();

      if (typeof response === "string") {
        return {
          statusCode: status,
          message: response,
          error: exception.name,
        };
      }

      if (isRecord(response)) {
        return {
          statusCode:
            typeof response.statusCode === "number"
              ? response.statusCode
              : status,
          message: toErrorMessage(response.message, exception.message),
          error:
            typeof response.error === "string"
              ? response.error
              : exception.name,
        };
      }
    }

    return {
      statusCode: status,
      message: "Internal server error",
      error: "Internal Server Error",
    };
  }
}
