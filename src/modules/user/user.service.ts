import { Injectable } from "@nestjs/common";

@Injectable()
export class userService {
    constructor() { }

    profile() {
        return { id: 123456, name: "Bebo" }
    }
}