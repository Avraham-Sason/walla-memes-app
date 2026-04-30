import { BadRequestException, Injectable, PipeTransform } from "@nestjs/common";

const MEME_ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;

@Injectable()
export class MemeIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    const id = value.trim();

    if (!MEME_ID_PATTERN.test(id)) {
      throw new BadRequestException("Meme id is invalid");
    }

    return id;
  }
}
