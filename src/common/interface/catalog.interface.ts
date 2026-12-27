import { Types } from "mongoose";
import { CatalogStatusEnum } from "../enum/catalog.enum.js";

export interface IBrand {
    _id?: Types.ObjectId;
    name: string;
    slug: string;
    slogan?: string;
    description?: string;
    image?: string;
    status: CatalogStatusEnum;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface ICategory {
    _id?: Types.ObjectId;
    name: string;
    slug: string;
    description?: string;
    image?: string;
    parentId?: Types.ObjectId | null;
    brands?: Types.ObjectId[];
    status: CatalogStatusEnum;
    createdAt?: Date;
    updatedAt?: Date;
}
