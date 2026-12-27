import { Transform } from "class-transformer";
import { IsOptional, IsString, Length, MaxLength, Matches } from "class-validator";

export class CreateBrandDto {
    @Transform(({ value }) => value?.trim())
    @IsString()
    @Length(2, 50)
    name: string;

    @IsOptional()
    @IsString()
    @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    slug?: string;

    @IsOptional()
    @IsString()
    @MaxLength(100)
    slogan?: string;

    @IsOptional()
    @IsString()
    @MaxLength(500)
    description?: string;
}
