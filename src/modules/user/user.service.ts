import { Injectable, NotFoundException } from "@nestjs/common";
import { UserRepository } from "../../common/repository/user.repository.js";
import { IUser } from "../../common/interface/user.interface.js";

@Injectable()
export class userService {
    constructor(private readonly userRepository: UserRepository) { }

    async profile(id: string): Promise<IUser> {
        const user = await this.userRepository.findOne({ filter: { _id: id } });
        if (!user) {
            throw new NotFoundException("User not found");
        }
        return user.toJSON();
    }

    async updateProfile(id: string, data: Partial<IUser>): Promise<IUser> {
        const user = await this.userRepository.findOneAndUpdate({
            filter: { _id: id },
            update: { $set: data }
        });
        if (!user) {
            throw new NotFoundException("User not found");
        }
        return user.toJSON();
    }

    async updatePassword(id: string, password: string): Promise<{ message: string }> {
        const user = await this.userRepository.findOneAndUpdate({
            filter: { _id: id },
            update: { $set: { password, changeCredentialsTime: new Date() } }
        });
        if (!user) {
            throw new NotFoundException("User not found");
        }
        return { message: "Password updated" };
    }
}
