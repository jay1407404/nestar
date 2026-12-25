import { Field, ObjectType } from '@nestjs/graphql';
import type { Types } from 'mongoose';
import { Member, TotalCounter } from '../member/member.js';
import { MeLiked } from '../like/like.js';
import { MeFollowed } from './me-followed.js';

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

    @Field(() => [MeLiked], { nullable: true })
    meLiked?: MeLiked[];

    @Field(() => [MeFollowed], { nullable: true })
    meFollowed?: MeFollowed[];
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
