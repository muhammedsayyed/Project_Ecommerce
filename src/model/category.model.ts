import { MongooseModule, Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";
import { CatalogStatusEnum } from "../common/enum/catalog.enum.js";
import { ICategory } from "../common/interface/catalog.interface.js";
import { createSlug } from "../common/utils/slug.js";

@Schema({ timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } })
export class Category implements ICategory {
    @Prop({ type: String, required: true, trim: true, minLength: 2, maxLength: 50 })
    name: string;

    @Prop({ type: String, required: true, unique: true, lowercase: true, trim: true })
    slug: string;

    @Prop({ type: String, maxLength: 500, trim: true })
    description?: string;

    @Prop({ type: String })
    image?: string;

    @Prop({ type: Types.ObjectId, ref: Category.name, default: null })
    parentId?: Types.ObjectId | null;

    @Prop({ type: [{ type: Types.ObjectId, ref: "Brand" }], default: [] })
    brands?: Types.ObjectId[];

    @Prop({ type: Number, enum: CatalogStatusEnum, default: CatalogStatusEnum.ACTIVE })
    status: CatalogStatusEnum;
}

const categorySchema = SchemaFactory.createForClass(Category);
categorySchema.pre("validate", function () {
    if (this.isModified("name") && !this.isModified("slug")) this.slug = createSlug(this.name);
});
categorySchema.pre(["find", "findOne", "countDocuments"], function () {
    const filter = this.getFilter();
    if (filter.paranoid !== false && filter.status === undefined) this.where({ status: CatalogStatusEnum.ACTIVE });
});

export type HCategory = HydratedDocument<ICategory>;
export const CategoryModel = MongooseModule.forFeature([{ name: Category.name, schema: categorySchema }]);
