import { Body, Controller, Get, Param, Patch, Query } from "@nestjs/common";
import { MemePageResponseDto, MemeResponseDto } from "./dto/meme-response.dto";
import { PaginationQueryDto } from "./dto/pagination-query.dto";
import { UpdateMemeDto } from "./dto/update-meme.dto";
import { MemesService } from "./memes.service";
import { MemeIdPipe } from "./pipes/meme-id.pipe";

@Controller("memes")
export class MemesController {
  constructor(private readonly memesService: MemesService) {}

  @Get()
  findAll(@Query() query: PaginationQueryDto): Promise<MemePageResponseDto> {
    return this.memesService.findPage({
      cursor: query.cursor,
      limit: query.limit,
      search: query.search,
    });
  }

  @Patch(":id")
  update(
    @Param("id", MemeIdPipe) id: string,
    @Body() updateMemeDto: UpdateMemeDto,
  ): Promise<MemeResponseDto> {
    return this.memesService.updateName(id, updateMemeDto);
  }
}
