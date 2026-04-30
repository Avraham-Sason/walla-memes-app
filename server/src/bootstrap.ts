import { INestApplication, ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { HttpAdapterHost } from "@nestjs/core";
import helmet from "helmet";
import { MongoExceptionFilter } from "./common/filters/mongo-exception.filter";

export const configureApp = (app: INestApplication): void => {
  const configService = app.get(ConfigService);
  const httpAdapterHost = app.get(HttpAdapterHost);

  app.setGlobalPrefix("api");
  app.useLogger(["log", "error", "warn"]);
  app.use(helmet());
  app.useGlobalFilters(new MongoExceptionFilter(httpAdapterHost));
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );
  app.enableCors({
    origin: configService.getOrThrow<string>("client.origin"),
  });
};
