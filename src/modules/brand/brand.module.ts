import { Module } from "@nestjs/common";
import { BrandModel } from "../../model/brand.model.js";
import { BrandRepository } from "../../common/repository/brand.repository.js";
import { BrandController } from "./brand.controller.js";
import { BrandService } from "./brand.service.js";

@Module({
    imports: [BrandModel],
    controllers: [BrandController],
    providers: [BrandService, BrandRepository],
    exports: [BrandService, BrandRepository]
})
export class BrandModule {}
