import { Field, InputType, Int } from '@nestjs/graphql';
import { IsIn, IsOptional, Min } from 'class-validator';
import { Direction } from '../../enums/common.enum.js';

@InputType()
class FollowSearch {
    @Field(() => String, { nullable: true })
    followerId?: string;

    @Field(() => String, { nullable: true })
    followingId?: string;
}

@InputType()
export class FollowInquiry {
    @Min(1)
    @Field(() => Int)
    page: number;

    @Min(1)
    @Field(() => Int)
    limit: number;

    @IsOptional()
    @IsIn(['createdAt', 'updatedAt'])
    @Field(() => String, { nullable: true })
    sort?: string;

    @Field(() => Direction, { nullable: true })
    direction?: Direction;

    @Field(() => FollowSearch)
    search: FollowSearch;
}
