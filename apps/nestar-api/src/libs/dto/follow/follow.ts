import { Field, ObjectType } from '@nestjs/graphql';
import type { Types } from 'mongoose';
import { Member, TotalCounter } from '../member/member.js';

@ObjectType()
export class Follow {
    @Field(() => String)
    _id: Types.ObjectId;

    @Field(() => String)
    followerId: Types.ObjectId;

    @Field(() => String)
    followingId: Types.ObjectId;

    @Field(() => Date)
    createdAt: Date;

    @Field(() => Date)
    updatedAt: Date;
}

@ObjectType()
export class Following extends Follow {
    @Field(() => Member)
    followingData: Member;
}

@ObjectType()
export class Follower extends Follow {
    @Field(() => Member)
    followerData: Member;
}

@ObjectType()
export class Followings {
    @Field(() => [Following])
    list: Following[];

    @Field(() => [TotalCounter])
    metaCounter: TotalCounter[];
}

@ObjectType()
export class Followers {
    @Field(() => [Follower])
    list: Follower[];

    @Field(() => [TotalCounter])
    metaCounter: TotalCounter[];
}
