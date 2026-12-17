import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import crypto from "crypto"
import bcrypt from "bcrypt";


@Injectable()
export class SecurityService {
    private IV_LENGTH!: number
    private ENC_KEY!: string
    constructor(private configService: ConfigService) {
        this.ENC_KEY = this.configService.get<string>("ENC_KEY") as string
        this.IV_LENGTH = Number(this.configService.get<string>("IV_LENGTH") as string)
    }

    async encryption(plaintext: string): Promise<string> {
        const iv = crypto.randomBytes(this.IV_LENGTH);
        const cipher = crypto.createCipheriv("aes-256-cbc", this.ENC_KEY, iv);
        let encryptData = cipher.update(plaintext, "utf-8", "hex");
        encryptData += cipher.final("hex");
        // console.log({ cipher, encryptData });/
        return `${iv.toString("hex")}:::${encryptData}`; //da kda m3na klmt bebo encrypted
    };


    async decryption(cipherText: string): Promise<string> {
        const [iv, encryptedData] = cipherText.split(":::") as [string | Buffer, string];
        const iv_vector = Buffer.from(iv as string, "hex");
        const decipherVector = crypto.createDecipheriv("aes-256-cbc", this.ENC_KEY, iv_vector);
        let plaintext = decipherVector.update(encryptedData, "hex", "utf8");
        plaintext += decipherVector.final("utf8");
        return plaintext;
    }



    async hash(plaintext: string, rounds: number = 12, minor: 'b' | 'a' = "b"): Promise<string>{
        const salt = bcrypt.genSaltSync(rounds, minor).toString();
        return await bcrypt.hash(plaintext, salt);
    };

    async compare(plaintext: string, cipherText: string): Promise<boolean>{
        return await bcrypt.compare(plaintext, cipherText);
    };


}