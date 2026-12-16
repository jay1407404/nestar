import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { InferSchemaType, Model } from 'mongoose';
import type PropertySchema from '../../schemas/Property.model.js';

type Property = InferSchemaType<typeof PropertySchema>;

@Injectable()
export class PropertyService {
    constructor(@InjectModel('Property') private readonly propertyModel: Model<Property>) {}
}
