import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model, Types } from "mongoose";
import { MemePageResponseDto, MemeResponseDto } from "./dto/meme-response.dto";
import { UpdateMemeDto } from "./dto/update-meme.dto";
import { Meme } from "./schemas/meme.schema";

type MemeLeanDocument = {
  _id: Types.ObjectId;
  sourceId?: string;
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

const toResponse = (meme: MemeLeanDocument): MemeResponseDto => ({
  id: meme.sourceId ?? meme._id.toString(),
  name: meme.name,
  url: meme.url,
});

const toCursorObjectId = (cursor: string): Types.ObjectId => {
  if (!Types.ObjectId.isValid(cursor)) {
    throw new BadRequestException("Cursor is invalid");
  }

  return new Types.ObjectId(cursor);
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
      ? { ...baseQuery, _id: { $gt: toCursorObjectId(cursor) } }
      : baseQuery;
    const [items, total] = await Promise.all([
      this.memeModel
        .find(pageQuery)
        .sort({ _id: 1 })
        .limit(limit + 1)
        .select("_id sourceId name url")
        .lean<MemeLeanDocument[]>()
        .exec(),
      this.memeModel.countDocuments(baseQuery).exec(),
    ]);
    const pageItems = items.slice(0, limit);

    return {
      items: pageItems.map(toResponse),
      limit,
      total,
      hasMore: items.length > limit,
      nextCursor: pageItems.at(-1)?._id.toString() ?? null,
    };
  }

  async updateName(
    id: string,
    updateMemeDto: UpdateMemeDto,
  ): Promise<MemeResponseDto> {
    const idQuery = Types.ObjectId.isValid(id)
      ? { $or: [{ sourceId: id }, { _id: new Types.ObjectId(id) }] }
      : { sourceId: id };
    const updated = await this.memeModel
      .findOneAndUpdate(idQuery, updateMemeDto, {
        returnDocument: "after",
        runValidators: true,
      })
      .select("_id sourceId name url")
      .lean<MemeLeanDocument>()
      .exec();

    if (!updated) {
      throw new NotFoundException("Meme not found");
    }

    return toResponse(updated);
  }
}
