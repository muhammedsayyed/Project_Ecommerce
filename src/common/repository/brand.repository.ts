import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { IBrand } from "../interface/catalog.interface.js";
import { DatabaseRepository } from "./db.repository.js";
import { Brand } from "../../model/brand.model.js";

export class BrandRepository extends DatabaseRepository<IBrand> {
    constructor(@InjectModel(Brand.name) model: Model<IBrand>) {
        super(model);
    }
}
