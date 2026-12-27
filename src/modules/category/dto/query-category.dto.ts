import { IsMongoId, IsOptional } from "class-validator";
import { PaginationQueryDto } from "../../../common/dto/query.dto.js";

export class QueryCategoryDto extends PaginationQueryDto {
    @IsOptional()
    @IsMongoId()
    parentId?: string;

    @IsOptional()
    @IsMongoId()
    brandId?: string;
}
