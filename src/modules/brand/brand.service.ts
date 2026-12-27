import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Types } from "mongoose";
import { CatalogStatusEnum } from "../../common/enum/catalog.enum.js";
import { IBrand } from "../../common/interface/catalog.interface.js";
import { BrandRepository } from "../../common/repository/brand.repository.js";
import { CreateBrandDto } from "./dto/create-brand.dto.js";
import { QueryBrandDto } from "./dto/query-brand.dto.js";
import { UpdateBrandDto } from "./dto/update-brand.dto.js";

@Injectable()
export class BrandService {
    constructor(private readonly brandRepository: BrandRepository) {}

    async create(data: CreateBrandDto): Promise<IBrand> {
        await this.checkDuplicate(data.name, data.slug);
        const brand = await this.brandRepository.createOne({ data: data as never });
        return brand.toJSON() as IBrand;
    }

    async findAll(query: QueryBrandDto) {
        const { page = 1, limit = 10, search, sort } = query;
        const filter: Record<string, unknown> = { status: CatalogStatusEnum.ACTIVE };
        if (search) filter.$or = [{ name: { $regex: this.escapeSearch(search), $options: "i" } }, { slug: { $regex: this.escapeSearch(search), $options: "i" } }];
        const allowedSort = ["name", "-name", "createdAt", "-createdAt"];
        const sortValue = sort && allowedSort.includes(sort) ? sort : "createdAt";
        return this.brandRepository.paginate({ filter, page, limit: Math.min(limit, 100), options: { sort: sortValue } });
    }

    async findOne(idOrSlug: string): Promise<IBrand> {
        const filter = Types.ObjectId.isValid(idOrSlug) ? { _id: new Types.ObjectId(idOrSlug) } : { slug: idOrSlug };
        const brand = await this.brandRepository.findOne({ filter: { ...filter, status: CatalogStatusEnum.ACTIVE } });
        if (!brand) throw new NotFoundException("Brand not found");
        return brand.toJSON() as IBrand;
    }

    async update(id: string, data: UpdateBrandDto): Promise<IBrand> {
        const brand = await this.findForAdmin(id);
        if (data.name || data.slug) await this.checkDuplicate(data.name ?? brand.name, data.slug, id);
        Object.assign(brand, data);
        await brand.save();
        return brand.toJSON() as IBrand;
    }

    async archive(id: string): Promise<IBrand> {
        return this.setStatus(id, CatalogStatusEnum.ARCHIVE);
    }

    async restore(id: string): Promise<IBrand> {
        return this.setStatus(id, CatalogStatusEnum.ACTIVE, true);
    }

    async remove(id: string): Promise<{ message: string }> {
        const brand = await this.findForAdmin(id);
        brand.status = CatalogStatusEnum.DELETED;
        await brand.save();
        return { message: "Brand deleted" };
    }

    async hardDelete(id: string): Promise<{ message: string }> {
        const brand = await this.brandRepository.findOneAndDelete({ filter: { _id: new Types.ObjectId(id), status: CatalogStatusEnum.DELETED, paranoid: false } as never });
        if (!brand) throw new NotFoundException("Deleted brand not found");
        return { message: "Brand permanently deleted" };
    }

    private async setStatus(id: string, status: CatalogStatusEnum, includeDeleted = false): Promise<IBrand> {
        const brand = await this.findForAdmin(id, includeDeleted);
        brand.status = status;
        await brand.save();
        return brand.toJSON() as IBrand;
    }

    private async findForAdmin(id: string, includeDeleted = false) {
        if (!Types.ObjectId.isValid(id)) throw new NotFoundException("Brand not found");
        const brand = await this.brandRepository.findOne({ filter: { _id: new Types.ObjectId(id), ...(includeDeleted ? { paranoid: false } : {}) } as never, options: { lean: false } });
        if (!brand) throw new NotFoundException("Brand not found");
        return brand;
    }

    private async checkDuplicate(name: string, slug?: string, id?: string): Promise<void> {
        const or: Record<string, unknown>[] = [{ name: { $regex: `^${this.escapeSearch(name)}$`, $options: "i" } }];
        if (slug) or.push({ slug });
        const filter: Record<string, unknown> = { $or: or };
        if (id) filter._id = { $ne: new Types.ObjectId(id) };
        if (await this.brandRepository.findOne({ filter: filter as never })) throw new ConflictException("Brand name or slug already exists");
    }

    private escapeSearch(value: string): string {
        return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }
}
