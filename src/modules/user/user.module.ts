import { Module } from "@nestjs/common";
import { userService } from "./user.service.js";
import { UserController } from "./user.controller.js";

@Module({
    imports: [],
    exports: [],
    controllers: [UserController],
    providers: [userService]
})
export class UserModule { }