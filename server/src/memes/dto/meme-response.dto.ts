export class MemeResponseDto {
  name!: string;
  url!: string;
}

export class MemePageResponseDto {
  items!: MemeResponseDto[];
  limit!: number;
  total!: number;
  hasMore!: boolean;
  nextCursor!: string | null;
}
