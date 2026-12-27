import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UsePipes, ValidationPipe } from "@nestjs/common";
import { BrandService } from "./brand.service.js";
import { CreateBrandDto } from "./dto/create-brand.dto.js";
import { QueryBrandDto } from "./dto/query-brand.dto.js";
import { UpdateBrandDto } from "./dto/update-brand.dto.js";

@Controller("brand")
@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
export class BrandController {
    constructor(private readonly brandService: BrandService) {}

    @Post()
    create(@Body() body: CreateBrandDto) {
        return this.brandService.create(body);
    }

    @Get()
    findAll(@Query() query: QueryBrandDto) {
        return this.brandService.findAll(query);
    }

    @Get(":idOrSlug")
    findOne(@Param("idOrSlug") id: string) {
        return this.brandService.findOne(id);
    }

    @Patch(":id")
    update(@Param("id") id: string, @Body() body: UpdateBrandDto) {
        return this.brandService.update(id, body);
    }

    @Patch(":id/archive")
    archive(@Param("id") id: string) {
        return this.brandService.archive(id);
    }

    @Patch(":id/restore")
    restore(@Param("id") id: string) {
        return this.brandService.restore(id);
    }

    @Delete(":id/hard")
    hardDelete(@Param("id") id: string) {
        return this.brandService.hardDelete(id);
    }

    @Delete(":id")
    remove(@Param("id") id: string) {
        return this.brandService.remove(id);
    }
}
