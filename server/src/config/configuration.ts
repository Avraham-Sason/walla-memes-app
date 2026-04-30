const getRequiredEnv = (name: string): string => {
  const value = process.env[name];

  if (!value?.trim()) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
};

const getRequiredPortEnv = (name: string): number => {
  const value = getRequiredEnv(name);
  const port = Number(value);

  if (
    !/^\d+$/.test(value) ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error(`Environment variable ${name} must be a valid TCP port`);
  }

  return port;
};

const parseRequiredUrlEnv = (name: string, allowedProtocols: string[]): URL => {
  const value = getRequiredEnv(name);

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`Environment variable ${name} must be a valid URL`);
  }

  if (!allowedProtocols.includes(url.protocol)) {
    throw new Error(
      `Environment variable ${name} must use one of these protocols: ${allowedProtocols.join(", ")}`,
    );
  }

  return url;
};

const getRequiredUrlEnv = (name: string, allowedProtocols: string[]): string =>
  parseRequiredUrlEnv(name, allowedProtocols).toString();

const getRequiredOriginEnv = (name: string): string => {
  const url = parseRequiredUrlEnv(name, ["http:", "https:"]);

  if (url.pathname !== "/" || url.search.length > 0 || url.hash.length > 0) {
    throw new Error(
      `Environment variable ${name} must be an origin URL without path, query, or hash`,
    );
  }

  return url.origin;
};

export default () => ({
  port: getRequiredPortEnv("PORT"),
  database: {
    uri: getRequiredUrlEnv("MONGO_URI", ["mongodb:", "mongodb+srv:"]),
  },
  imgflip: {
    apiUrl: getRequiredUrlEnv("IMGFLIP_API_URL", ["http:", "https:"]),
  },
  client: {
    origin: getRequiredOriginEnv("CLIENT_ORIGIN"),
  },
});
