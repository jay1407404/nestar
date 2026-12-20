import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { CommentService } from './comment.service.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { WithoutGuard } from '../auth/guards/without.guard.js';
import { AuthMember } from '../auth/decorators/authMember.decorator.js';
import { shapeIntoMongoObjectId } from '../../libs/config.js';
import type { Types } from 'mongoose';
import { Comment, Comments } from '../../libs/dto/comment/comment.js';
import { CommentInput, CommentsInquiry } from '../../libs/dto/comment/comment.input.js';
import { CommentUpdate } from '../../libs/dto/comment/comment.update.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { MemberType } from '../../libs/enums/member.enum.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';

@Resolver()
export class CommentResolver {
    constructor(private readonly commentService: CommentService) { }

    @UseGuards(AuthGuard)
    @Mutation((returns) => Comment)
    public async createComment(
        @Args('input') input: CommentInput,
        @AuthMember('_id') memberId: Types.ObjectId,
    ): Promise<Comment> {
        console.log('Mutation: createComment');
        input.commentRefId = shapeIntoMongoObjectId(input.commentRefId);
        return await this.commentService.createComment(memberId, input);
    }

    @UseGuards(AuthGuard)
    @Mutation((returns) => Comment)
    public async updateComment(
        @Args('input') input: CommentUpdate,
        @AuthMember('_id') memberId: Types.ObjectId,
    ): Promise<Comment> {
        console.log('Mutation: updateComment');
        input._id = shapeIntoMongoObjectId(input._id);
        return await this.commentService.updateComment(memberId, input);
    }

    @UseGuards(WithoutGuard)
    @Query((returns) => Comments)
    public async getComments(
        @Args('input') input: CommentsInquiry,
        @AuthMember('_id') memberId: Types.ObjectId | null,
    ): Promise<Comments> {
        console.log('Query: getComments');
        return await this.commentService.getComments(memberId, input);
    }

    /** ADMIN */

    @Roles(MemberType.ADMIN)
    @UseGuards(RolesGuard)
    @Mutation((returns) => Comment)
    public async removeCommentByAdmin(@Args('commentId') input: string): Promise<Comment> {
        console.log('Mutation: removeCommentByAdmin');
        const commentId = shapeIntoMongoObjectId(input);
        return await this.commentService.removeCommentByAdmin(commentId);
    }
}
