import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FollowInquiry } from '../../libs/dto/follow/follow.input.js';
import { Follow, Followers, Followings } from '../../libs/dto/follow/follow.js';
import { MeFollowed } from '../../libs/dto/follow/me-followed.js';
import { Member } from '../../libs/dto/member/member.js';
import { Direction, Message } from '../../libs/enums/common.enum.js';
import { MemberStatus } from '../../libs/enums/member.enum.js';

@Injectable()
export class FollowService {
    constructor(
        @InjectModel('Follow') private readonly followModel: Model<Follow>,
        @InjectModel('Member') private readonly memberModel: Model<Member>,
    ) {}

    private parseId(value?: string): Types.ObjectId {
        if (!value || !Types.ObjectId.isValid(value)) throw new BadRequestException(Message.BAD_REQUEST);
        return new Types.ObjectId(value);
    }

    public async subscribe(memberId: Types.ObjectId, input: string): Promise<Member> {
        return this.changeSubscription(memberId, this.parseId(input), true);
    }

    public async unsubscribe(memberId: Types.ObjectId, input: string): Promise<Member> {
        return this.changeSubscription(memberId, this.parseId(input), false);
    }

    private async changeSubscription(followerId: Types.ObjectId, followingId: Types.ObjectId, subscribe: boolean): Promise<Member> {
        if (followingId.equals(followerId)) throw new BadRequestException(Message.SELF_SUBSCRIPTION_DENIED);
        const pair = { followerId, followingId };
        return this.followModel.db.transaction(async (session) => {
            const target = await this.memberModel.findOne({
                _id: followingId,
                ...(subscribe && { memberStatus: MemberStatus.ACTIVE }),
            }).session(session).exec();
            if (!target) throw new NotFoundException(Message.NO_DATA_FOUND);

            let changed: number;
            if (subscribe) {
                const now = new Date();
                const result = await this.followModel.updateOne(
                    pair,
                    { $setOnInsert: { ...pair, createdAt: now, updatedAt: now } },
                    { upsert: true, session, timestamps: false },
                );
                changed = result.upsertedCount;
            } else {
                changed = (await this.followModel.deleteOne(pair, { session })).deletedCount;
            }

            if (changed) {
                const modifier = subscribe ? 1 : -1;
                const actor = await this.memberModel.updateOne(
                    { _id: followerId }, { $inc: { memberFollowing: modifier } }, { session },
                );
                if (!actor.matchedCount) throw new NotFoundException(Message.NO_DATA_FOUND);
                target.memberFollowers += modifier;
                await target.save({ session });
            }
            target.meFollowed = subscribe ? [{ ...pair, myFollowing: true }] : [];
            return target;
        });
    }

    public async checkFollowExistence(followerId: Types.ObjectId, followingId: Types.ObjectId): Promise<MeFollowed[]> {
        const pair = { followerId, followingId };
        return await this.followModel.exists(pair) ? [{ ...pair, myFollowing: true }] : [];
    }

    public async getMemberFollowings(input: FollowInquiry): Promise<Followings> {
        return this.getList<Followings>(input, 'followerId', 'followingId', 'followingData');
    }

    public async getMemberFollowers(input: FollowInquiry): Promise<Followers> {
        return this.getList<Followers>(input, 'followingId', 'followerId', 'followerData');
    }

    private async getList<R extends Followers | Followings>(
        input: FollowInquiry, key: 'followerId' | 'followingId',
        related: 'followingId' | 'followerId', field: 'followingData' | 'followerData',
    ): Promise<R> {
        const { page, limit, search } = input;
        const id = this.parseId(search[key]);
        const [result] = await this.followModel.aggregate<R>([
            { $match: { [key]: id } },
            { $sort: { [input.sort ?? 'createdAt']: input.direction ?? Direction.DESC, _id: 1 } },
            { $lookup: { from: 'members', localField: related, foreignField: '_id', as: field } },
            { $unwind: '$' + field },
            { $match: { [field + '.memberStatus']: { $ne: MemberStatus.DELETE } } },
            { $project: { [field + '.memberPassword']: 0 } },
            {
                $facet: {
                    list: [{ $skip: (page - 1) * limit }, { $limit: limit }],
                    metaCounter: [{ $count: 'total' }],
                },
            },
        ]).exec();
        return result;
    }
}
