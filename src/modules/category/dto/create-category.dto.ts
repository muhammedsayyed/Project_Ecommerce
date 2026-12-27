import { Transform } from "class-transformer";
import { IsArray, IsMongoId, IsOptional, IsString, Length, MaxLength, Matches } from "class-validator";

export class CreateCategoryDto {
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
    @MaxLength(500)
    description?: string;

    @IsOptional()
    @IsMongoId()
    parentId?: string;

    @IsOptional()
    @IsArray()
    @IsMongoId({ each: true })
    brands?: string[];
}
