import mongoose, { AnyKeys, CreateOptions, DeleteResult, FlattenMaps, HydratedDocument, Model, MongooseUpdateQueryOptions, PopulateOptions, ProjectionType, QueryFilter, QueryOptions, UpdateQuery, UpdateWithAggregationPipeline, UpdateWriteOpResult } from "mongoose";
import { IPaginate } from "../interface/paginate.interface.js";
import { Injectable } from "@nestjs/common";


@Injectable()
export abstract class DatabaseRepository<TRawDocType> {
    constructor(protected model: Model<TRawDocType>) {
    }

    // Create one or more documents.
    async create({ data }: { data: AnyKeys<TRawDocType> }): Promise<HydratedDocument<TRawDocType>>;
    async create({ data, options }: { data: AnyKeys<TRawDocType>[]; options?: CreateOptions }): Promise<HydratedDocument<TRawDocType>[]>;
    async create({ data, options }: { data: AnyKeys<TRawDocType> | AnyKeys<TRawDocType>[]; options?: CreateOptions }): Promise<HydratedDocument<TRawDocType> | HydratedDocument<TRawDocType>[]> {
        return await this.model.create(data as any, options)
    }
    async createOne({ data, options = {} }: { data: AnyKeys<TRawDocType>; options?: CreateOptions }): Promise<HydratedDocument<TRawDocType>> {
        const [doc] = await this.create({ data: [data], options })
        return doc as HydratedDocument<TRawDocType>
    }


    // Find one document using a filter.
    async findOne({
        filter,
        projection,
        options
    }: {
        filter: QueryFilter<TRawDocType>,
        projection?: ProjectionType<TRawDocType> | null | undefined,
        options: QueryOptions<TRawDocType> & { lean: true } | null | undefined
    }): Promise<FlattenMaps<TRawDocType> | undefined | null>
    
    
    async findOne({
    filter,
    projection,
    options
    }: {
        filter: QueryFilter<TRawDocType>,
        projection?: ProjectionType<TRawDocType> | null | undefined,
        options?: QueryOptions<TRawDocType> & { lean?: false } | null | undefined
    }): Promise<HydratedDocument<TRawDocType> | undefined | null>


    async findOne({
    filter = {},
    projection,
    options
    }: {
        filter: QueryFilter<TRawDocType>;
        projection?: ProjectionType<TRawDocType> | null | undefined;
        options?: QueryOptions<TRawDocType> &{lean?: boolean } | null | undefined;
    }): Promise<HydratedDocument<TRawDocType> | FlattenMaps<TRawDocType> | undefined | null> {
        const doc = this.model.findOne(filter, projection);
        if (options?.populate) {
            doc.populate(options.populate as PopulateOptions[])
        }
        if (options?.lean) {
            doc.lean(options.lean)
        }
        return await doc.exec()
    }


    // Find one document by its id.
    async findById({
        id,
        projection,
        options
    }: {
        id:mongoose.Types.ObjectId,
        projection?: ProjectionType<TRawDocType> | null | undefined,
        options: QueryOptions<TRawDocType> & { lean: true } | null | undefined
    }): Promise<FlattenMaps<TRawDocType> | undefined | null>
    
    
    async findById({
    id,
    projection,
    options
    }: {
        id:mongoose.Types.ObjectId,
        projection?: ProjectionType<TRawDocType> | null | undefined,
        options?: QueryOptions<TRawDocType> & { lean?: false } | null | undefined
    }): Promise<HydratedDocument<TRawDocType> | undefined | null>


    async findById({
    id,
    projection,
    options
    }: {
        id:mongoose.Types.ObjectId,
        projection?: ProjectionType<TRawDocType> | null | undefined;
        options?: QueryOptions<TRawDocType> &{lean?: boolean } | null | undefined;
    }): Promise<HydratedDocument<TRawDocType> | FlattenMaps<TRawDocType> | undefined | null> {
        const doc = this.model.findById(id, projection);
        if (options?.populate) {
            doc.populate(options.populate as PopulateOptions[])
        }
        if (options?.lean) {
            doc.lean(options.lean)
        }
        return await doc.exec()
    }


    // Find documents using a filter.
    async find({
        filter = {},
        options = {}
    }: {
        filter?: QueryFilter<TRawDocType>,
        projection?: ProjectionType<TRawDocType> | null | undefined,
        options?: QueryOptions<TRawDocType>
    }):Promise<HydratedDocument<TRawDocType>[]>{
        const doc = this.model.find(filter);
        if (options.select) {
            doc.select(options.select);
        }
        if (options.populate) {
            doc.populate(options.populate as PopulateOptions[]);
        }
        if (options.skip) {
            doc.skip(options.skip);
        }
        if (options.limit) {
            doc.limit(options.limit);
        }
        if (options.sort) {
            doc.sort(options.sort);
        }
        if (options.lean) {
            doc.lean(options.lean);
        }
        return await doc.exec();
    }
    
    
    // Count documents that match the filter.
    async countDocuments({
        filter = {},
    }: {
        filter?: QueryFilter<TRawDocType>,
    }): Promise<number> {
        return await this.model.countDocuments(filter)
    }

    
    // Return one page of documents.
    async paginate({
        filter = {},
        options = {},
        page = 1,
        limit = 5,
    }: {
        filter?: QueryFilter<TRawDocType>,
        projection?: ProjectionType<TRawDocType> | null | undefined,
        options?: QueryOptions<TRawDocType>,
        page: number,
        limit: number,
    }):Promise<IPaginate<HydratedDocument<TRawDocType>>> {
        const skip = (page - 1) * limit;
        const count = await this.countDocuments({ filter })
        const pages = Math.ceil(count / limit)

        const docs = await this.find({
            filter,
            options: {
                skip,
                limit,
                ...options
            }
        })
        return { count, limit, pages, currentPage: page, docs }
    }



    // Insert many documents.
    async insertMany(data:{data:AnyKeys<TRawDocType>[]}){
        return await this.model.insertMany(data)
    } 



    // Update one document.
    async updateOne(
    {
        filter = {},
        update,
        options
    }: {
            filter: QueryFilter<TRawDocType>,
            update: UpdateQuery<TRawDocType> | UpdateWithAggregationPipeline,
            options?: MongooseUpdateQueryOptions<TRawDocType> | null
        }
    ): Promise<UpdateWriteOpResult> {
        return await this.model.updateOne(filter, update, options)
    }


    // Update many documents.
    async updateMany(
    {
        filter = {},
        update,
        options
    }: {
            filter: QueryFilter<TRawDocType>,
            update: UpdateQuery<TRawDocType> | UpdateWithAggregationPipeline,
            options?: MongooseUpdateQueryOptions<TRawDocType> | null
        }
    ): Promise<UpdateWriteOpResult> {
        return await this.model.updateMany(filter, update, options)
    }


    // Delete one document.
    async deleteOne(
        {
            filter = {},
        }: {
            filter: QueryFilter<TRawDocType>,
        }
    ): Promise<DeleteResult> {
        return await this.model.deleteOne(filter)
    }



    // Delete many documents.
    async deleteMany(
        {
            filter = {},
        }: {
            filter: QueryFilter<TRawDocType>,
        }
    ): Promise<DeleteResult> {
        return await this.model.deleteMany(filter)
    }


    // Find one document and update it.
    async findOneAndUpdate(
        {
            filter = {},
            update,
            options
        }: {
            filter?: QueryFilter<TRawDocType>,
            update?: UpdateQuery<TRawDocType>,
            options?: QueryOptions<TRawDocType> | null
        }
    ): Promise<HydratedDocument<TRawDocType> | null> {
        if(Array.isArray(update)){
            update.push({$set:{__v:{$add:["$__v",1]}}})
            return await this.model.findOneAndUpdate(filter, update, {returnDocument: 'after',...options,updatePipeline:true})
        }
        return await this.model.findOneAndUpdate(filter, {...update,$inc:{__v:1}}, {returnDocument: 'after',...options})
    }


    // Find a document by id and update it.
    async findByIdAndUpdate(
        {
            id,
            update,
            options
        }: {
            id: mongoose.Types.ObjectId,
            update?: UpdateQuery<TRawDocType>,
            options?: QueryOptions<TRawDocType> | null
        }
    ): Promise<HydratedDocument<TRawDocType> | null> {
        return await this.model.findByIdAndUpdate(id, update, {
            returnDocument: 'after',
            ...options
        })
    }


    // Find one document and delete it.
    async findOneAndDelete(
        {
            filter = {},
        }: {
            filter?: QueryFilter<TRawDocType>,
        }
    ): Promise<HydratedDocument<TRawDocType> | null> {
        return await this.model.findOneAndDelete(filter)
    }


    // Find a document by id and delete it.
    async findByIdAndDelete(
        {
            id,
        }: {
            id: mongoose.Types.ObjectId,
        }
    ): Promise<HydratedDocument<TRawDocType> | null> {
        return await this.model.findByIdAndDelete(id)
    }


}



