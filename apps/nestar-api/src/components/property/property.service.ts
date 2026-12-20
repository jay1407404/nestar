import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { HydratedDocument, InferSchemaType, Model, ObjectId, Types } from 'mongoose';
import type PropertySchema from '../../schemas/Property.model.js';
import { PropertyInput } from '../../libs/dto/property/ptoperty.input.js';
import { PropertyStatus } from '../../libs/enums/property.enum.js';
import { Message } from '../../libs/enums/common.enum.js';
import { MemberService } from '../member/member.service.js';
import { ViewService } from '../view/view.service.js';
import { ViewGroup } from '../../libs/enums/view.enum.js';
import type { StatisticModifier } from '../../libs/types/common.js';

type Property = InferSchemaType<typeof PropertySchema>;

@Injectable()
export class PropertyService {
    constructor(@InjectModel('Property') private readonly propertyModel: Model<Property>,
        private memberService: MemberService,
        private viewService: ViewService,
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

    public async getProperty(memberId: ObjectId | null, propertyId: Types.ObjectId): Promise<Property> {
        const search = {
            _id: propertyId,
            propertyStatus: PropertyStatus.ACTIVE,
        };

        const targetProperty = await this.propertyModel.findOne(search).lean().exec();
        if (!targetProperty) throw new NotFoundException(Message.NO_DATA_FOUND);

        if (memberId) {
            const viewInput = { memberId: memberId, viewRefId: propertyId, viewGroup: ViewGroup.PROPERTY };
            const newView = await this.viewService.recordView(viewInput);
            if (newView) {
                await this.propertyStatsEditor({ _id: propertyId, targetKey: 'propertyViews', modifier: 1 });
                targetProperty.propertyViews++;
            }

            // meLiked
        }

        const memberData = await this.memberService.getMember(null, targetProperty.memberId);
        return Object.assign(targetProperty, { memberData });
    }

    public async propertyStatsEditor(input: StatisticModifier): Promise<Property> {
        const { _id, targetKey, modifier } = input;
        return await this.propertyModel
            .findByIdAndUpdate(
                _id,
                { $inc: { [targetKey]: modifier } },
                {
                    new: true,
                },
            )
            .orFail(() => new NotFoundException(Message.NO_DATA_FOUND))
            .exec();
    }
}
