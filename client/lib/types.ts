export type Meme = {
  id: string;
  name: string;
  url: string;
};

export type PageResponse<T> = {
  items: T[];
  limit: number;
  total: number;
  hasMore: boolean;
  nextCursor: string | null;
};
