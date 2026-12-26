import { Body, Controller, Get, Param, Patch } from "@nestjs/common";
import { userService } from "./user.service.js";

@Controller("user")
export class UserController {
    constructor(private readonly userService: userService) { }

    @Get(":id")
    profile(@Param("id") id: string) {
        return this.userService.profile(id)
    }

    @Patch(":id")
    updateProfile(@Param("id") id: string, @Body() body: { firstName?: string; lastName?: string; phone?: string; image?: string }) {
        return this.userService.updateProfile(id, body)
    }

    @Patch(":id/password")
    updatePassword(@Param("id") id: string, @Body() body: { password: string }) {
        return this.userService.updatePassword(id, body.password)
    }

}
