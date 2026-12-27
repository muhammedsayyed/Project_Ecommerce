import { MongooseModule, Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";
import { CatalogStatusEnum } from "../common/enum/catalog.enum.js";
import { IBrand } from "../common/interface/catalog.interface.js";
import { createSlug } from "../common/utils/slug.js";

@Schema({ timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } })
export class Brand implements IBrand {
    @Prop({ type: String, required: true, trim: true, minLength: 2, maxLength: 50 })
    name: string;

    @Prop({ type: String, required: true, unique: true, lowercase: true, trim: true })
    slug: string;

    @Prop({ type: String, maxLength: 100, trim: true })
    slogan?: string;

    @Prop({ type: String, maxLength: 500, trim: true })
    description?: string;

    @Prop({ type: String })
    image?: string;

    @Prop({ type: Number, enum: CatalogStatusEnum, default: CatalogStatusEnum.ACTIVE })
    status: CatalogStatusEnum;
}

const brandSchema = SchemaFactory.createForClass(Brand);
brandSchema.pre("validate", function () {
    if (this.isModified("name") && !this.isModified("slug")) this.slug = createSlug(this.name);
});
brandSchema.pre(["find", "findOne", "countDocuments"], function () {
    const filter = this.getFilter();
    if (filter.paranoid !== false && filter.status === undefined) this.where({ status: CatalogStatusEnum.ACTIVE });
});

export type HBrand = HydratedDocument<IBrand>;
export const BrandModel = MongooseModule.forFeature([{ name: Brand.name, schema: brandSchema }]);
