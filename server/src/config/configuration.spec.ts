import configuration from "./configuration";

const originalEnv = process.env;
const validEnv = {
  PORT: "3001",
  MONGO_URI: "mongodb://localhost:27017/memes",
  IMGFLIP_API_URL: "https://api.imgflip.com/get_memes",
  CLIENT_ORIGIN: "http://localhost:3000",
};

describe("configuration", () => {
  beforeEach(() => {
    process.env = {
      ...originalEnv,
      ...validEnv,
    };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it("returns validated application configuration", () => {
    expect(configuration()).toEqual({
      port: 3001,
      database: {
        uri: "mongodb://localhost:27017/memes",
      },
      imgflip: {
        apiUrl: "https://api.imgflip.com/get_memes",
      },
      client: {
        origin: "http://localhost:3000",
      },
    });
  });

  it("fails with an explicit message when a required URL is missing", () => {
    delete process.env.MONGO_URI;

    expect(() => configuration()).toThrow(
      "Missing required environment variable: MONGO_URI",
    );
  });

  it.each([
    ["MONGO_URI", "not-a-url", "must be a valid URL"],
    [
      "MONGO_URI",
      "https://localhost:27017/memes",
      "must use one of these protocols: mongodb:, mongodb+srv:",
    ],
    ["IMGFLIP_API_URL", "ftp://imgflip.test/get_memes", "http:, https:"],
    [
      "CLIENT_ORIGIN",
      "http://localhost:3000/app",
      "must be an origin URL without path, query, or hash",
    ],
  ])("fails clearly when %s is invalid", (name, value, expectedMessage) => {
    process.env[name] = value;

    expect(() => configuration()).toThrow(expectedMessage);
  });
});
