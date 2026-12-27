import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Types } from "mongoose";
import { CatalogStatusEnum } from "../../common/enum/catalog.enum.js";
import { ICategory } from "../../common/interface/catalog.interface.js";
import { CategoryRepository } from "../../common/repository/category.repository.js";
import { CreateCategoryDto } from "./dto/create-category.dto.js";
import { QueryCategoryDto } from "./dto/query-category.dto.js";
import { UpdateCategoryDto } from "./dto/update-category.dto.js";

@Injectable()
export class CategoryService {
    constructor(private readonly categoryRepository: CategoryRepository) {}

    async create(data: CreateCategoryDto): Promise<ICategory> {
        await this.checkDuplicate(data.name, data.slug);
        const category = await this.categoryRepository.createOne({ data: { ...data, parentId: data.parentId ? new Types.ObjectId(data.parentId) : null } as never });
        return category.toJSON() as ICategory;
    }

    async findAll(query: QueryCategoryDto) {
        const { page = 1, limit = 10, search, sort, parentId, brandId } = query;
        const filter: Record<string, unknown> = { status: CatalogStatusEnum.ACTIVE };
        if (parentId) filter.parentId = parentId === "null" ? null : new Types.ObjectId(parentId);
        if (brandId) filter.brands = new Types.ObjectId(brandId);
        if (search) filter.$or = [{ name: { $regex: this.escapeSearch(search), $options: "i" } }, { slug: { $regex: this.escapeSearch(search), $options: "i" } }];
        const allowedSort = ["name", "-name", "createdAt", "-createdAt"];
        const sortValue = sort && allowedSort.includes(sort) ? sort : "createdAt";
        return this.categoryRepository.paginate({ filter, page, limit: Math.min(limit, 100), options: { sort: sortValue, populate: ["brands", "parentId"] } });
    }

    async findOne(idOrSlug: string): Promise<ICategory> {
        const filter = Types.ObjectId.isValid(idOrSlug) ? { _id: new Types.ObjectId(idOrSlug) } : { slug: idOrSlug };
        const category = await this.categoryRepository.findOne({ filter: { ...filter, status: CatalogStatusEnum.ACTIVE }, options: { populate: ["brands", "parentId"] } });
        if (!category) throw new NotFoundException("Category not found");
        return category.toJSON() as ICategory;
    }

    async update(id: string, data: UpdateCategoryDto): Promise<ICategory> {
        this.checkId(id);
        const current = await this.categoryRepository.findOne({ filter: { _id: new Types.ObjectId(id) }, options: { lean: false } });
        if (!current) throw new NotFoundException("Category not found");
        if (data.name || data.slug) await this.checkDuplicate(data.name ?? current.name, data.slug, id);
        if (data.parentId) {
            if (data.parentId === id) throw new BadRequestException("Category cannot be its own parent");
            const parent = await this.categoryRepository.findOne({ filter: { _id: new Types.ObjectId(data.parentId), status: CatalogStatusEnum.ACTIVE } });
            if (!parent) throw new NotFoundException("Parent category not found");
        }
        Object.assign(current, data, data.parentId ? { parentId: new Types.ObjectId(data.parentId) } : {});
        await current.save();
        return current.toJSON() as ICategory;
    }

    async subcategories(id: string, query: QueryCategoryDto) {
        this.checkId(id);
        return this.findAll({ ...query, parentId: id });
    }

    async archive(id: string): Promise<ICategory> {
        return this.setStatus(id, CatalogStatusEnum.ARCHIVE);
    }

    async restore(id: string): Promise<ICategory> {
        return this.setStatus(id, CatalogStatusEnum.ACTIVE, true);
    }

    async remove(id: string): Promise<{ message: string }> {
        this.checkId(id);
        const category = await this.categoryRepository.findOne({ filter: { _id: new Types.ObjectId(id) }, options: { lean: false } });
        if (!category) throw new NotFoundException("Category not found");
        const children = await this.categoryRepository.countDocuments({ filter: { parentId: new Types.ObjectId(id) } });
        if (children) throw new ConflictException("Move child categories before deleting this category");
        category.status = CatalogStatusEnum.DELETED;
        await category.save();
        return { message: "Category deleted" };
    }

    async hardDelete(id: string): Promise<{ message: string }> {
        this.checkId(id);
        const result = await this.categoryRepository.findOneAndDelete({ filter: { _id: new Types.ObjectId(id), status: CatalogStatusEnum.DELETED, paranoid: false } as never });
        if (!result) throw new NotFoundException("Deleted category not found");
        return { message: "Category permanently deleted" };
    }

    private async setStatus(id: string, status: CatalogStatusEnum, includeDeleted = false): Promise<ICategory> {
        this.checkId(id);
        const category = await this.categoryRepository.findOne({ filter: { _id: new Types.ObjectId(id), ...(includeDeleted ? { paranoid: false } : {}) } as never, options: { lean: false } });
        if (!category) throw new NotFoundException("Category not found");
        category.status = status;
        await category.save();
        return category.toJSON() as ICategory;
    }

    private async checkDuplicate(name: string, slug?: string, id?: string): Promise<void> {
        const filter: Record<string, unknown> = { $or: [{ name: { $regex: `^${this.escapeSearch(name)}$`, $options: "i" } }] };
        if (slug) (filter.$or as unknown[]).push({ slug });
        if (id) filter._id = { $ne: new Types.ObjectId(id) };
        if (await this.categoryRepository.findOne({ filter: filter as never })) throw new ConflictException("Category name or slug already exists");
    }

    private checkId(id: string): void {
        if (!Types.ObjectId.isValid(id)) throw new BadRequestException("Invalid category id");
    }

    private escapeSearch(value: string): string {
        return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }
}
