import { Transform } from "class-transformer";
import { IsNotEmpty, IsString, IsUrl, MaxLength } from "class-validator";

export class UpdateMemeDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === "string" ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @IsUrl()
  @MaxLength(2048)
  url!: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === "string" ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name!: string;
}
