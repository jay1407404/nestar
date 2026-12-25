import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { Types } from 'mongoose';
import { FollowInquiry } from '../../libs/dto/follow/follow.input.js';
import { Followers, Followings } from '../../libs/dto/follow/follow.js';
import { Member } from '../../libs/dto/member/member.js';
import { AuthMember } from '../auth/decorators/authMember.decorator.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { WithoutGuard } from '../auth/guards/without.guard.js';
import { FollowService } from './follow.service.js';

@Resolver()
export class FollowResolver {
    constructor(private readonly followService: FollowService) {}

    @UseGuards(AuthGuard)
    @Mutation(() => Member)
    public async subscribe(@Args('input') input: string, @AuthMember('_id') memberId: Types.ObjectId): Promise<Member> {
        return this.followService.subscribe(memberId, input);
    }

    @UseGuards(AuthGuard)
    @Mutation(() => Member)
    public async unsubscribe(@Args('input') input: string, @AuthMember('_id') memberId: Types.ObjectId): Promise<Member> {
        return this.followService.unsubscribe(memberId, input);
    }

    @UseGuards(WithoutGuard)
    @Query(() => Followings)
    public async getMemberFollowings(
        @Args('input') input: FollowInquiry,
        @AuthMember('_id') memberId: Types.ObjectId | null,
    ): Promise<Followings> {
        return this.followService.getMemberFollowings(memberId, input);
    }

    @UseGuards(WithoutGuard)
    @Query(() => Followers)
    public async getMemberFollowers(
        @Args('input') input: FollowInquiry,
        @AuthMember('_id') memberId: Types.ObjectId | null,
    ): Promise<Followers> {
        return this.followService.getMemberFollowers(memberId, input);
    }
}
