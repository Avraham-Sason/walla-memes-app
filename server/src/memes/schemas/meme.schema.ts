import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type MemeDocument = HydratedDocument<Meme>;

@Schema({ versionKey: false })
export class Meme {
  @Prop({ required: true, trim: true, unique: true })
  sourceId!: string;

  @Prop({ required: true, trim: true, maxlength: 200 })
  name!: string;

  @Prop({ required: true, trim: true, unique: true })
  url!: string;
}

export const MemeSchema = SchemaFactory.createForClass(Meme);

MemeSchema.index({ name: "text" }, { default_language: "none" });
