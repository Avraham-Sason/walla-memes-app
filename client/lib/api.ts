import type { Meme, PageResponse } from "./types";

export const MEMES_PAGE_LIMIT = 10;

const getRequiredEnv = (
  value: string | undefined,
  name: "NEXT_PUBLIC_API_URL" | "API_INTERNAL_URL",
): string => {
  if (!value?.trim()) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
};

const PUBLIC_API_BASE_URL = getRequiredEnv(
  process.env.NEXT_PUBLIC_API_URL,
  "NEXT_PUBLIC_API_URL",
);
const INTERNAL_API_BASE_URL =
  process.env.API_INTERNAL_URL?.trim() || PUBLIC_API_BASE_URL;

type ApiErrorReason =
  | "request-failed"
  | "unexpected-memes-response"
  | "unexpected-update-response";

export class ApiError extends Error {
  constructor(
    public readonly reason: ApiErrorReason,
    public readonly status?: number,
  ) {
    super(reason);
    this.name = "ApiError";
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isMeme = (value: unknown): value is Meme =>
  isRecord(value) &&
  typeof value.id === "string" &&
  typeof value.name === "string" &&
  typeof value.url === "string";

const isPageResponse = <T>(
  value: unknown,
  isItem: (item: unknown) => item is T,
): value is PageResponse<T> =>
  isRecord(value) &&
  Array.isArray(value.items) &&
  value.items.every(isItem) &&
  typeof value.limit === "number" &&
  typeof value.total === "number" &&
  typeof value.hasMore === "boolean" &&
  (typeof value.nextCursor === "string" || value.nextCursor === null);

const buildUrl = (baseUrl: string, path: string): URL =>
  new URL(`${baseUrl.replace(/\/$/, "")}${path}`);

type FetchMemesOptions = {
  cursor?: string | null;
  limit?: number;
  search?: string;
  signal?: AbortSignal;
};

const fetchMemesFromBaseUrl = async (
  baseUrl: string,
  {
    cursor = null,
    limit = MEMES_PAGE_LIMIT,
    search,
    signal,
  }: FetchMemesOptions = {},
): Promise<PageResponse<Meme>> => {
  const url = buildUrl(baseUrl, "/memes");
  url.searchParams.set("limit", limit.toString());

  if (cursor) {
    url.searchParams.set("cursor", cursor);
  }

  if (search?.trim()) {
    url.searchParams.set("search", search.trim());
  }

  const response = await fetch(url, {
    signal,
    cache: "no-store",
  });

  if (!response.ok) {
    throw new ApiError("request-failed", response.status);
  }

  const data: unknown = await response.json();

  if (!isPageResponse(data, isMeme)) {
    throw new ApiError("unexpected-memes-response");
  }

  return data;
};

export const fetchMemes = (options: FetchMemesOptions = {}) =>
  fetchMemesFromBaseUrl(PUBLIC_API_BASE_URL, options);

export const fetchMemesFromInternalApi = (options: FetchMemesOptions = {}) =>
  fetchMemesFromBaseUrl(INTERNAL_API_BASE_URL, options);

export const updateMemeName = async (
  id: string,
  name: string,
  signal?: AbortSignal,
): Promise<Meme> => {
  const response = await fetch(
    buildUrl(PUBLIC_API_BASE_URL, `/memes/${encodeURIComponent(id)}`),
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name }),
      signal,
    },
  );

  if (!response.ok) {
    throw new ApiError("request-failed", response.status);
  }

  const data: unknown = await response.json();

  if (!isMeme(data)) {
    throw new ApiError("unexpected-update-response");
  }

  return data;
};
