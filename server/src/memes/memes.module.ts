import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { MemesController } from "./memes.controller";
import { MemesSeedService } from "./memes.seed.service";
import { MemesService } from "./memes.service";
import { Meme, MemeSchema } from "./schemas/meme.schema";

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Meme.name, schema: MemeSchema }]),
  ],
  controllers: [MemesController],
  providers: [MemesService, MemesSeedService],
})
export class MemesModule {}
