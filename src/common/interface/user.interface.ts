import { GenderEnum, ProviderEnum, RoleEnum, UserStatusEnum } from "../enum/user.enum.js";

export interface IUser {
  status: UserStatusEnum;
  changeStatusAt?: Date;
  firstName: string;
  lastName: string;
  email: string;
  username?:string;
  password: string;
  gender: GenderEnum;
  role: RoleEnum;
  provider: ProviderEnum;
  phone?: string;
  DOB?: Date;
  confirmEmail?: string;
  image?: string;
  changeCredentialsTime?: Date;
  createdAt?: Date;
  updatedAt?: Date
}
