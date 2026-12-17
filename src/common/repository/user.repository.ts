
import { Injectable } from "@nestjs/common";
import { DatabaseRepository } from "./db.repository.js";
import { IUser } from "../interface/user.interface.js";
import { User } from "../../model/user.model.js";
import { Model } from "mongoose";
import { InjectModel } from "@nestjs/mongoose";


@Injectable()
export class UserRepository extends DatabaseRepository<IUser> {
    constructor(@InjectModel(User.name) protected readonly model:Model<IUser>) {
        super(model)
    }
}