import { Field, ObjectType } from '@nestjs/graphql';
import type { Types } from 'mongoose';

@ObjectType()
export class MeFollowed {
    @Field(() => String)
    followerId: Types.ObjectId;

    @Field(() => String)
    followingId: Types.ObjectId;

    @Field(() => Boolean)
    myFollowing: boolean;
}
