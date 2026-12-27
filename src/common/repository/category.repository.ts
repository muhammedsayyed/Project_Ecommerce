import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { ICategory } from "../interface/catalog.interface.js";
import { DatabaseRepository } from "./db.repository.js";
import { Category } from "../../model/category.model.js";

export class CategoryRepository extends DatabaseRepository<ICategory> {
    constructor(@InjectModel(Category.name) model: Model<ICategory>) {
        super(model);
    }
}
