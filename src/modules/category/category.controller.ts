import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UsePipes, ValidationPipe } from "@nestjs/common";
import { CategoryService } from "./category.service.js";
import { CreateCategoryDto } from "./dto/create-category.dto.js";
import { QueryCategoryDto } from "./dto/query-category.dto.js";
import { UpdateCategoryDto } from "./dto/update-category.dto.js";

@Controller("category")
@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
export class CategoryController {
    constructor(private readonly categoryService: CategoryService) {}

    @Post()
    create(@Body() body: CreateCategoryDto) {
        return this.categoryService.create(body);
    }

    @Get()
    findAll(@Query() query: QueryCategoryDto) {
        return this.categoryService.findAll(query);
    }

    @Get(":idOrSlug/subcategories")
    subcategories(@Param("idOrSlug") id: string, @Query() query: QueryCategoryDto) {
        return this.categoryService.subcategories(id, query);
    }

    @Get(":idOrSlug")
    findOne(@Param("idOrSlug") id: string) {
        return this.categoryService.findOne(id);
    }

    @Patch(":id")
    update(@Param("id") id: string, @Body() body: UpdateCategoryDto) {
        return this.categoryService.update(id, body);
    }

    @Patch(":id/archive")
    archive(@Param("id") id: string) {
        return this.categoryService.archive(id);
    }

    @Patch(":id/restore")
    restore(@Param("id") id: string) {
        return this.categoryService.restore(id);
    }

    @Delete(":id/hard")
    hardDelete(@Param("id") id: string) {
        return this.categoryService.hardDelete(id);
    }

    @Delete(":id")
    remove(@Param("id") id: string) {
        return this.categoryService.remove(id);
    }
}
