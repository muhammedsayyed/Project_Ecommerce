import { Type } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsNumber, IsOptional, IsPhoneNumber, IsPositive, IsStrongPassword, Length, Max, Min, ValidateIf, } from 'class-validator';
import { CompareConstraint, IsMatch } from '../../../common/decorators/match.decorator.js';



export class SignupQueryDto {
    @Type(() => Number)
    @Min(1)
    @IsPositive()
    @IsOptional()
    page?: number;

    @Type(() => Number)
    @Min(1)
    @IsPositive()
    @IsOptional()
    limit?: number
}


export class LoginDto {
    @IsEmail()
    email: string;

    @IsStrongPassword({ minUppercase: 1 }, { message: "password not strong enough!" })
    password: string;
}


export class SignupDto extends LoginDto {
    @Length(5, 52, { message: "username length must be greater than 5 and less than 53" })
    @IsNotEmpty()
    username: string;

    @Type(() => Number)
    @Max(150)
    @Min(18)
    @IsNumber()
    @IsOptional()
    age?: number;

    @IsPhoneNumber()
    @IsNotEmpty()
    phone: string;


    @ValidateIf((value) => {
        return value.password
    })

    @IsMatch("password", { message: "pass not the same as confirm pass" })
    confirmPassword: string;
}



