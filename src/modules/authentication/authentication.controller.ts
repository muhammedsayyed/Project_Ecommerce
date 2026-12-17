import { Body, Controller, HttpCode, Post, UsePipes, ValidationPipe } from "@nestjs/common";
import { AuthenticationService } from "./authentication.service.js";
import { LoginDto, SignupDto } from "./dto/authentication.dto.js";

@UsePipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: false,
}))
@Controller("auth/")
export class AuthenticationController {
    constructor(private readonly authenticationService: AuthenticationService) { }

    @Post("/signup")
    async signup(
        @Body() body: SignupDto,) {
        const data = await this.authenticationService.signup(body)
        return { message: "signup", data }
    }

    @HttpCode(200)
    @Post("/login")
    async login(@Body() body: LoginDto) {
        const data = await this.authenticationService.login(body)
        return { data }
    }
}