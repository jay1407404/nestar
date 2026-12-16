import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { HydratedDocument, InferSchemaType, Model } from 'mongoose';
import type PropertySchema from '../../schemas/Property.model.js';
import { PropertyInput } from '../../libs/dto/property/ptoperty.input.js';
import { Message } from '../../libs/enums/common.enum.js';
import { MemberService } from '../member/member.service.js';

type Property = InferSchemaType<typeof PropertySchema>;

@Injectable()
export class PropertyService {
    constructor(@InjectModel('Property') private readonly propertyModel: Model<Property>,
        private memberService: MemberService,
    ) { }
    public async createProperty(input: PropertyInput): Promise<HydratedDocument<Property>> {
        try {
            const result = await this.propertyModel.create(input);
            // increase memberProperties
            await this.memberService.memberStatsEditor({
                _id: result.memberId,
                targetKey: 'memberProperties',
                modifier: 1,
            });

            return result;
        } catch (err) {
            console.error('PropertyService.createProperty:', err instanceof Error ? err.message : 'Unknown error');
            throw new BadRequestException(Message.CREATE_FAILED);
        }
    }
}
