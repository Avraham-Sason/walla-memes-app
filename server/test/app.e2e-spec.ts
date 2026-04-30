import { INestApplication } from "@nestjs/common";
import { getModelToken } from "@nestjs/mongoose";
import { Test, TestingModule } from "@nestjs/testing";
import { createConnection, Model } from "mongoose";
import request from "supertest";
import { App } from "supertest/types";
import { AppModule } from "./../src/app.module";
import { configureApp } from "./../src/bootstrap";
import { Meme } from "./../src/memes/schemas/meme.schema";

const FIRST_TEST_MEME = {
  sourceId: "imgflip-1ur9b0",
  name: "Distracted Boyfriend",
  url: "https://i.imgflip.com/1ur9b0.jpg",
};
const SECOND_TEST_MEME = {
  sourceId: "imgflip-30b1gx",
  name: "Drake Hotline Bling",
  url: "https://i.imgflip.com/30b1gx.jpg",
};
const TEST_MEMES = [FIRST_TEST_MEME, SECOND_TEST_MEME];
const FIRST_TEST_MEME_RESPONSE = {
  id: FIRST_TEST_MEME.sourceId,
  name: FIRST_TEST_MEME.name,
  url: FIRST_TEST_MEME.url,
};

type MemePageBody = {
  items: unknown[];
  limit: number;
  total: number;
  hasMore: boolean;
  nextCursor: string | null;
};
type ErrorBody = {
  statusCode: number;
  message: string | string[];
  error: string;
};

const asMemePageBody = (body: unknown): MemePageBody => body as MemePageBody;
const asErrorBody = (body: unknown): ErrorBody => body as ErrorBody;

const assertStringCursor = (cursor: string | null): string => {
  expect(typeof cursor).toBe("string");

  if (typeof cursor !== "string") {
    throw new Error("Expected cursor to be a string");
  }

  return cursor;
};

const withTestDatabaseName = (mongoUri: string): string => {
  const uri = new URL(mongoUri);
  uri.pathname = `/memes_homework_e2e_${process.pid}`;

  return uri.toString();
};

const ensureE2eMongoIsReachable = async (mongoUri: string): Promise<void> => {
  const connection = createConnection(mongoUri, {
    serverSelectionTimeoutMS: 2_500,
  });

  try {
    const connectedConnection = await connection.asPromise();

    if (!connectedConnection.db) {
      throw new Error("MongoDB connection did not expose a database handle");
    }

    await connectedConnection.db.admin().ping();
  } catch (error) {
    const reason = error instanceof Error ? ` ${error.message}` : "";

    throw new Error(
      `MongoDB prerequisite missing for e2e tests at ${mongoUri}. Run \`pnpm test:e2e\` from the project root to start Docker Mongo automatically, or run \`pnpm mongo:up\` before \`pnpm --filter server test:e2e\`.${reason}`,
    );
  } finally {
    await connection.close().catch(() => undefined);
  }
};

describe("AppModule (e2e)", () => {
  let app: INestApplication<App>;
  let memeModel: Model<Meme>;

  beforeAll(async () => {
    process.env.PORT ??= "3001";
    process.env.CLIENT_ORIGIN ??= "http://localhost:3000";
    process.env.IMGFLIP_API_URL ??= "https://api.imgflip.com/get_memes";
    const mongoUri = withTestDatabaseName(
      process.env.MONGO_URI ?? "mongodb://127.0.0.1:27017/memes-homework",
    );
    process.env.MONGO_URI = mongoUri;
    await ensureE2eMongoIsReachable(mongoUri);

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    memeModel = app.get<Model<Meme>>(getModelToken(Meme.name));
    await memeModel.syncIndexes();
  });

  beforeEach(async () => {
    await memeModel.deleteMany({}).exec();
    await memeModel.insertMany(TEST_MEMES);
  });

  it("GET /api/health returns the application health status", async () => {
    await request(app.getHttpServer())
      .get("/api/health")
      .expect(200)
      .expect({
        status: "ok",
        dependencies: {
          database: "ok",
        },
      });
  });

  it("GET /api/memes returns a cursor page of memes", async () => {
    const firstPage = await request(app.getHttpServer())
      .get("/api/memes")
      .query({ limit: 1 })
      .expect(200);
    const firstPageBody = asMemePageBody(firstPage.body as unknown);

    expect(firstPageBody).toMatchObject({
      items: [FIRST_TEST_MEME_RESPONSE],
      limit: 1,
      total: TEST_MEMES.length,
      hasMore: true,
    });
    const firstCursor = assertStringCursor(firstPageBody.nextCursor);

    await request(app.getHttpServer())
      .get("/api/memes")
      .query({ limit: 1, cursor: firstCursor })
      .expect(200)
      .expect(({ body }) => {
        const pageBody = asMemePageBody(body as unknown);

        expect(pageBody).toMatchObject({
          items: [
            {
              id: SECOND_TEST_MEME.sourceId,
              name: SECOND_TEST_MEME.name,
              url: SECOND_TEST_MEME.url,
            },
          ],
          limit: 1,
          total: TEST_MEMES.length,
          hasMore: false,
        });
        assertStringCursor(pageBody.nextCursor);
      });
  });

  it("GET /api/memes filters results by search query", async () => {
    await request(app.getHttpServer())
      .get("/api/memes")
      .query({ search: "boyfriend" })
      .expect(200)
      .expect(({ body }) => {
        const pageBody = asMemePageBody(body as unknown);

        expect(pageBody).toMatchObject({
          items: [FIRST_TEST_MEME_RESPONSE],
          limit: 10,
          total: 1,
          hasMore: false,
        });
        assertStringCursor(pageBody.nextCursor);
      });
  });

  it("GET /api/memes supports legacy memes without source ids", async () => {
    await memeModel.deleteMany({}).exec();
    const legacyMeme = await memeModel.collection.insertOne({
      name: "Legacy meme",
      url: "https://i.imgflip.com/legacy.jpg",
    });

    await request(app.getHttpServer())
      .get("/api/memes")
      .query({ limit: 10 })
      .expect(200)
      .expect(({ body }) => {
        const pageBody = asMemePageBody(body as unknown);

        expect(pageBody).toMatchObject({
          items: [
            {
              id: legacyMeme.insertedId.toString(),
              name: "Legacy meme",
              url: "https://i.imgflip.com/legacy.jpg",
            },
          ],
          hasMore: false,
          nextCursor: legacyMeme.insertedId.toString(),
        });
      });
  });

  it("GET /api/memes rejects invalid query params", async () => {
    await request(app.getHttpServer())
      .get("/api/memes")
      .query({ limit: 0 })
      .expect(400)
      .expect(({ body }) => {
        const errorBody = asErrorBody(body as unknown);

        expect(errorBody).toMatchObject({
          statusCode: 400,
          error: "Bad Request",
        });
        expect(errorBody.message).toEqual(
          expect.arrayContaining(["limit must not be less than 1"]),
        );
      });
  });

  it("PATCH /api/memes/:id updates a meme name", async () => {
    await request(app.getHttpServer())
      .patch(`/api/memes/${FIRST_TEST_MEME.sourceId}`)
      .send({ name: "  Updated meme  " })
      .expect(200)
      .expect({
        id: FIRST_TEST_MEME.sourceId,
        name: "Updated meme",
        url: FIRST_TEST_MEME.url,
      });
  });

  it("PATCH /api/memes/:id rejects invalid payloads", async () => {
    await request(app.getHttpServer())
      .patch(`/api/memes/${FIRST_TEST_MEME.sourceId}`)
      .send({ name: "" })
      .expect(400)
      .expect(({ body }) => {
        const errorBody = asErrorBody(body as unknown);

        expect(errorBody).toMatchObject({
          statusCode: 400,
          error: "Bad Request",
        });
        expect(errorBody.message).toEqual(
          expect.arrayContaining(["name should not be empty"]),
        );
      });
  });

  it("PATCH /api/memes/:id rejects invalid ids", async () => {
    await request(app.getHttpServer())
      .patch("/api/memes/not.valid")
      .send({ name: "Invalid id" })
      .expect(400)
      .expect({
        statusCode: 400,
        message: "Meme id is invalid",
        error: "Bad Request",
      });
  });

  it("PATCH /api/memes/:id returns not found for unknown memes", async () => {
    await request(app.getHttpServer())
      .patch("/api/memes/imgflip-missing")
      .send({ name: "Missing" })
      .expect(404)
      .expect({
        statusCode: 404,
        message: "Meme not found",
        error: "Not Found",
      });
  });

  afterAll(async () => {
    await memeModel.db.dropDatabase();
    await app.close();
  });
});
