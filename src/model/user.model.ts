import { MongooseModule, Prop, Schema, SchemaFactory, Virtual } from "@nestjs/mongoose";
import { IUser } from "../common/interface/user.interface.js";
import { GenderEnum, ProviderEnum, RoleEnum, UserStatusEnum } from "../common/enum/user.enum.js";
import { HydratedDocument } from "mongoose";
import { SecurityModule } from "../common/module/security.module.js";
import { SecurityService } from "../common/module/security.service.js";

@Schema({
    timestamps: true,
    autoIndex: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strictQuery: true
})

@Schema({ timestamps: true })
export class User implements IUser {
    @Prop({
        type: String,
        minLength: 2,
        maxLength: 25,
        required: true,
    })
    firstName: string;

    @Prop({
        type: String,
        minLength: 2,
        maxLength: 25,
        required: true,
    })
    lastName: string;



    @Virtual({
        set: function (this: IUser, value: string) {
            const [firstName, lastName] = value?.split(" ") || []
            this.firstName = firstName
            this.lastName = lastName
        },
        get: function (this: IUser) {
            return `${this.firstName} ${this.lastName}`
        }
    })
    username?: string | undefined;

    @Prop({
        type: String,
        required: true,
        unique: true,
    })
    email: string;

    @Prop({
        type: String,
        required: function (this: IUser): boolean {
            return this.provider === ProviderEnum.SYSTEM;
        },
    })
    password: string;

    @Prop({
        type: Number,
        enum: ProviderEnum,
        default: ProviderEnum.SYSTEM,
    })
    provider: ProviderEnum;

    @Prop({ type: String })
    phone?: string | undefined;

    @Prop({ type: Date })
    DOB?: Date | undefined;

    @Prop({ type: String })
    confirmEmail?: string | undefined;

    @Prop({ type: String })
    image?: string;


    @Prop({ type: Date })
    changeCredentialsTime?: Date;


    @Prop({
        type: Number,
        enum: GenderEnum,
        default: GenderEnum.MALE,
    })
    gender: GenderEnum;

    @Prop({
        type: Number,
        enum: RoleEnum,
        default: RoleEnum.USER,
    })
    role: RoleEnum;


    @Prop({
        type: Number,
        enum: UserStatusEnum,
        default: UserStatusEnum.ACTIVE,
    })
    status: UserStatusEnum;

    @Prop({ type: Date })
    changeStatusAt?: Date;
}

const userSchema = SchemaFactory.createForClass(User); //momgoose schema
export type HUser = HydratedDocument<IUser> //hydrated model

// export const UserModel = MongooseModule.forFeature([{name:User.name , schema:UserSchema}])//tsgel alschema gowa DI of nest
export const UserModel = MongooseModule.forFeatureAsync([//tsgel alschema gowa DI of nest
    {
        name: User.name,
        imports: [SecurityModule],
        inject: [SecurityService],
        useFactory: (securityService: SecurityService) => { //kda ana baccess alsecurity service
            const schema = userSchema

            userSchema.pre(["findOne", "find", "countDocuments"], function () {
                const query = this.getFilter()
                console.log({ query });
                if (query.paranoid != false) {
                    this.setQuery({ ...query, status: { $ne: UserStatusEnum.ARCHIVE } })
                }
                console.log(this.getFilter());
            })

            userSchema.pre(["updateOne", "updateMany", "findOneAndUpdate"], function () {
                const query = this.getFilter()
                const update = this.getUpdate() as HUser
                console.log({ query, update });
                if (update.status != undefined) {
                    if (update.status == UserStatusEnum.ACTIVE) {
                        this.setQuery({ ...query, status: UserStatusEnum.ARCHIVE })
                    }
                    if (update.status == UserStatusEnum.ARCHIVE) {
                        this.setQuery({ ...query, status: UserStatusEnum.ACTIVE })
                    }
                    this.setUpdate({ ...update, changeStatusAt: new Date() })
                    console.log({ query: this.getFilter(), update: this.getUpdate() });
                } else {
                    if (query.paranoid != false) {
                        this.setQuery({ ...query, status: { $ne: UserStatusEnum.ARCHIVE } })
                    }
                }

            })

            userSchema.pre(["deleteOne", "deleteMany", "findOneAndDelete"], function () {
                const query = this.getFilter()
                if (query._force != true) {
                    this.setQuery({ ...query, status: UserStatusEnum.ARCHIVE })
                }
            })


            userSchema.pre("save", async function (this: HUser & { wasNew: boolean }) {
                if (this.isModified("password")) {
                    this.password = await securityService.hash(this.password)
                }
                if (this.isModified("phone")) {
                    this.phone = await securityService.encryption(this.phone as string)
                }
            })
            return schema;
        },
    }
])