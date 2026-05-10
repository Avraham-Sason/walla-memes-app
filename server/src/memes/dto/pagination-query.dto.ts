import { Transform, Type } from "class-transformer";
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from "class-validator";

const trimOptionalString = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() || undefined : value;

export class PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 10;

  @IsOptional()
  @Transform(trimOptionalString)
  @Type(() => String)
  @IsString()
  @MaxLength(2048)
  cursor?: string;

  @IsOptional()
  @Transform(trimOptionalString)
  @Type(() => String)
  @IsString()
  @MaxLength(100)
  search?: string;
}
