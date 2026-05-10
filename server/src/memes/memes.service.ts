import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { MemePageResponseDto, MemeResponseDto } from "./dto/meme-response.dto";
import { Meme } from "./schemas/meme.schema";

type MemeLean = {
  name: string;
  url: string;
};

type FindPageOptions = {
  cursor?: string;
  limit: number;
  search?: string;
};

type MemeSearchQuery =
  | Record<string, never>
  | { $text: { $search: string } }
  | { name: { $exists: false } };

const NAME_SEARCH_TOKEN_PATTERN = /[\p{L}\p{N}]+/gu;
const PROJECTION = "name url -_id";

const toNameSearchTerms = (value: string): string | null =>
  value.match(NAME_SEARCH_TOKEN_PATTERN)?.join(" ") ?? null;

const buildNameSearchQuery = (search?: string): MemeSearchQuery => {
  if (!search) {
    return {};
  }

  const searchTerms = toNameSearchTerms(search);

  return searchTerms
    ? { $text: { $search: searchTerms } }
    : { name: { $exists: false } };
};

@Injectable()
export class MemesService {
  constructor(
    @InjectModel(Meme.name) private readonly memeModel: Model<Meme>,
  ) {}

  async findPage({
    cursor,
    limit,
    search,
  }: FindPageOptions): Promise<MemePageResponseDto> {
    const baseQuery = buildNameSearchQuery(search);
    const pageQuery = cursor
      ? { ...baseQuery, url: { $gt: cursor } }
      : baseQuery;
    const [items, total] = await Promise.all([
      this.memeModel
        .find(pageQuery)
        .sort({ url: 1 })
        .limit(limit + 1)
        .select(PROJECTION)
        .lean<MemeLean[]>()
        .exec(),
      this.memeModel.countDocuments(baseQuery).exec(),
    ]);
    const pageItems = items.slice(0, limit);

    return {
      items: pageItems,
      limit,
      total,
      hasMore: items.length > limit,
      nextCursor: pageItems.at(-1)?.url ?? null,
    };
  }

  async updateName(
    url: string,
    update: { name: string },
  ): Promise<MemeResponseDto> {
    const updated = await this.memeModel
      .findOneAndUpdate({ url }, update, {
        returnDocument: "after",
        runValidators: true,
      })
      .select(PROJECTION)
      .lean<MemeLean>()
      .exec();

    if (!updated) {
      throw new NotFoundException("Meme not found");
    }

    return updated;
  }
}
