import moment from 'moment';
import { BadRequestException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { HydratedDocument, InferSchemaType, Model, ObjectId, Types } from 'mongoose';
import type PropertySchema from '../../schemas/Property.model.js';
import type { Properties } from '../../libs/dto/property/property.js';
import { lookupAuthMemberLiked, lookupMember, shapeIntoMongoObjectId } from '../../libs/config.js';
import { AgentPropertiesInquiry, AllPropertiesInquiry, OrdinaryInquiry, PropertiesInquiry, PropertyInput } from '../../libs/dto/property/ptoperty.input.js';
import { PropertyStatus } from '../../libs/enums/property.enum.js';
import { Direction, Message } from '../../libs/enums/common.enum.js';
import { MemberService } from '../member/member.service.js';
import { ViewService } from '../view/view.service.js';
import { ViewGroup } from '../../libs/enums/view.enum.js';
import type { StatisticModifier, T } from '../../libs/types/common.js';
import { PropertyUpdate } from '../../libs/dto/property/property.update.js';
import { LikeService } from '../like/like.service.js';
import { LikeInput } from '../../libs/dto/like/like.input.js';
import { LikeGroup } from '../../libs/enums/like.enum.js';

type Property = InferSchemaType<typeof PropertySchema>;

@Injectable()
export class PropertyService {
    constructor(@InjectModel('Property') private readonly propertyModel: Model<Property>,
        private memberService: MemberService,
        private viewService: ViewService,
        private likeService: LikeService,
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

    public async getProperty(memberId: Types.ObjectId | null, propertyId: Types.ObjectId): Promise<Property> {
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

            const likeInput = { memberId, likeRefId: propertyId, likeGroup: LikeGroup.PROPERTY };
            const meLiked = await this.likeService.checkLikeExistence(likeInput);
            Object.assign(targetProperty, { meLiked });
        }

        const memberData = await this.memberService.getMember(null, targetProperty.memberId);
        return Object.assign(targetProperty, { memberData });
    }

    public async propertyStatsEditor(input: StatisticModifier): Promise<HydratedDocument<Property>> {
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

    public async updateProperty(memberId: ObjectId, input: PropertyUpdate): Promise<HydratedDocument<Property>> {
        const { propertyStatus } = input;
        const search: T = {
            _id: input._id,
            memberId: memberId,
            propertyStatus: PropertyStatus.ACTIVE,
        };

        if (propertyStatus === PropertyStatus.SOLD) input.soldAt = moment().toDate();
        else if (propertyStatus === PropertyStatus.DELETE) input.deletedAt = moment().toDate();

        const result = await this.propertyModel
            .findOneAndUpdate(search, input, {
                new: true,
            })
            .exec();
        if (!result) throw new InternalServerErrorException(Message.UPDATE_FAILED);

        if (propertyStatus === PropertyStatus.SOLD || propertyStatus === PropertyStatus.DELETE) {
            await this.memberService.memberStatsEditor({
                _id: result.memberId,
                targetKey: 'memberProperties',
                modifier: -1,
            });
        }

        return result;
    }

    public async getProperties(memberId: ObjectId, input: PropertiesInquiry): Promise<Properties> {
        const match: T = { propertyStatus: PropertyStatus.ACTIVE };
        const sort: T = { [input?.sort ?? 'createdAt']: input?.direction ?? Direction.DESC };

        this.shapeMatchQuery(match, input);
        console.log('match:', match);

        const result = await this.propertyModel
            .aggregate([
                { $match: match },
                { $sort: sort },
                {
                    $facet: {
                        list: [
                            { $skip: (input.page - 1) * input.limit },
                            { $limit: input.limit },
                            lookupAuthMemberLiked(memberId),
                            lookupMember,
                            { $unwind: '$memberData' },
                        ],
                        metaCounter: [{ $count: 'total' }],
                    },
                },
            ])
            .exec();
        if (!result.length) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

        return result[0];
    }

    private shapeMatchQuery(match: T, input: PropertiesInquiry): void {
        const {
            memberId,
            locationList,
            roomsList,
            bedsList,
            typeList,
            periodsRange,
            pricesRange,
            squaresRange,
            options,
            text,
        } = input.search;

        if (memberId) match.memberId = shapeIntoMongoObjectId(memberId);
        if (locationList) match.propertyLocation = { $in: locationList };
        if (roomsList) match.propertyRooms = { $in: roomsList };
        if (bedsList) match.propertyBeds = { $in: bedsList };
        if (typeList) match.propertyType = { $in: typeList };

        if (pricesRange) match.propertyPrice = { $gte: pricesRange.start, $lte: pricesRange.end };
        if (periodsRange) match.createdAt = { $gte: periodsRange.start, $lte: periodsRange.end };
        if (squaresRange) match.propertySquare = { $gte: squaresRange.start, $lte: squaresRange.end };

        if (text) match.propertyTitle = { $regex: new RegExp(text, 'i') };
        if (options?.length) {
            match['$or'] = options.map((ele) => {
                return { [ele]: true };
            });
        }
    }

    public async getFavorites(memberId: ObjectId, input: OrdinaryInquiry): Promise<Properties> {
        return await this.likeService.getFavoriteProperties(memberId, input);
    }

    public async getVisited(memberId: ObjectId, input: OrdinaryInquiry): Promise<Properties> {
        return await this.viewService.getVisitedProperties(memberId, input);
    }
    public async getAgentProperties(memberId: ObjectId, input: AgentPropertiesInquiry): Promise<Properties> {
        const { propertyStatus } = input.search;
        if (propertyStatus === PropertyStatus.DELETE) throw new BadRequestException(Message.NOT_ALLOWED_REQUEST);

        const match: T = {
            memberId: memberId,
            propertyStatus: propertyStatus ?? { $ne: PropertyStatus.DELETE },
        };
        const sort: T = { [input?.sort ?? 'createdAt']: input?.direction ?? Direction.DESC };

        const result = await this.propertyModel
            .aggregate([
                { $match: match },
                { $sort: sort },
                {
                    $facet: {
                        list: [
                            { $skip: (input.page - 1) * input.limit },
                            { $limit: input.limit },
                            lookupMember,
                            { $unwind: '$memberData' },
                        ],
                        metaCounter: [{ $count: 'total' }],
                    },
                },
            ])
            .exec();
        if (!result.length) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

        return result[0];
    }

    public async likeTargetProperty(memberId: Types.ObjectId, likeRefId: Types.ObjectId): Promise<HydratedDocument<Property>> {
        const target = await this.propertyModel
            .findOne({ _id: likeRefId, propertyStatus: PropertyStatus.ACTIVE })
            .exec();
        if (!target) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

        const input: LikeInput = {
            memberId: memberId,
            likeRefId: likeRefId,
            likeGroup: LikeGroup.PROPERTY,
        };

        const modifier: number = await this.likeService.toggleLike(input);
        const result = await this.propertyStatsEditor({ _id: target._id, targetKey: 'propertyLikes', modifier: modifier });

        if (!result) throw new InternalServerErrorException(Message.SOMETHING_WENT_WRONG);
        return result;
    }

    public async getAllPropertiesByAdmin(input: AllPropertiesInquiry): Promise<Properties> {
        const { propertyStatus, propertyLocationList } = input.search;
        const match: T = {};
        const sort: T = { [input?.sort ?? 'createdAt']: input?.direction ?? Direction.DESC };

        if (propertyStatus) match.propertyStatus = propertyStatus;
        if (propertyLocationList) match.propertyLocation = { $in: propertyLocationList };

        const result = await this.propertyModel
            .aggregate([
                { $match: match },
                { $sort: sort },
                {
                    $facet: {
                        list: [
                            { $skip: (input.page - 1) * input.limit },
                            { $limit: input.limit },
                            lookupMember,
                            { $unwind: '$memberData' },
                        ],
                        metaCounter: [{ $count: 'total' }],
                    },
                },
            ])
            .exec();
        if (!result.length) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

        return result[0];
    }

    public async updatePropertyByAdmin(input: PropertyUpdate): Promise<HydratedDocument<Property>> {
        let { propertyStatus, soldAt, deletedAt } = input;
        const search: T = {
            _id: input._id,
            propertyStatus: PropertyStatus.ACTIVE,
        };

        if (propertyStatus === PropertyStatus.SOLD) soldAt = moment().toDate();
        else if (propertyStatus === PropertyStatus.DELETE) deletedAt = moment().toDate();

        const result = await this.propertyModel
            .findOneAndUpdate(search, input, {
                new: true,
            })
            .exec();
        if (!result) throw new InternalServerErrorException(Message.UPDATE_FAILED);

        if (soldAt || deletedAt) {
            await this.memberService.memberStatsEditor({
                _id: result.memberId,
                targetKey: 'memberProperties',
                modifier: -1,
            });
        }

        return result;
    }

    public async removePropertyByAdmin(propertyId: ObjectId): Promise<HydratedDocument<Property>> {
        const search: T = { _id: propertyId, propertyStatus: PropertyStatus.DELETE };
        const result = await this.propertyModel.findOneAndDelete(search).exec();
        if (!result) throw new InternalServerErrorException(Message.REMOVE_FAILED);

        return result;
    }
}
