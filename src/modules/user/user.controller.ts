import { Controller, Get } from "@nestjs/common";
import { userService } from "./user.service.js";

@Controller("user")
export class UserController {
    constructor(private readonly userService: userService) { }

    @Get()
    profile() {
        return this.userService.profile()
    }

}