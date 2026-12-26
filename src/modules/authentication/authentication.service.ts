import { ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { IUser } from "../../common/interface/user.interface.js";
import { LoginDto, SignupDto } from "./dto/authentication.dto.js";
import { UserRepository } from "../../common/repository/user.repository.js";
import { ProviderEnum } from "../../common/enum/user.enum.js";
import { SecurityService } from "../../common/module/security.service.js";

@Injectable()
export class AuthenticationService {
    constructor(
        private readonly userRepository: UserRepository,
        private readonly securityService: SecurityService
    ) { }

    async signup({ email, password, phone, username }: SignupDto): Promise<IUser> {
        const exist = await this.userRepository.findOne({ filter: { email } });
        if (exist) {
            throw new ConflictException("Email already exists");
        }

        const [firstName, ...lastNameParts] = username.trim().split(" ");
        const user = await this.userRepository.createOne({
            data: { email, password, phone, firstName, lastName: lastNameParts.join(" ") || firstName }
        });
        return user.toJSON();
    }

    async login({ email, password }: LoginDto): Promise<IUser> {
        const account = await this.userRepository.findOne({
            filter: { email, provider: ProviderEnum.SYSTEM }
        });

        if (!account || !(await this.securityService.compare(password, account.password))) {
            throw new UnauthorizedException("Invalid login data");
        }

        return account.toJSON();
    }
}
