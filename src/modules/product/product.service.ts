import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductService {

    list(){
        return [{name:"iphone" , id:2}]
    }
}