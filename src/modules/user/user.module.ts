import { Module } from "@nestjs/common";
import { userService } from "./user.service.js";
import { UserController } from "./user.controller.js";
import { UserModel } from "../../model/user.model.js";
import { UserRepository } from "../../common/repository/user.repository.js";

@Module({
    imports: [UserModel],
    exports: [],
    controllers: [UserController],
    providers: [userService, UserRepository]
})
export class UserModule { }
