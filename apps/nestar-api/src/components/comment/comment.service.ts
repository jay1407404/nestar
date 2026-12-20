import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { MemberService } from '../member/member.service.js';
import { PropertyService } from '../property/property.service.js';
import { BoardArticleService } from '../board-article/board-article.service.js';
import { lookupMember, shapeIntoMongoObjectId } from '../../libs/config.js';
import { CommentStatus } from '../../libs/enums/comment.enum.js';
import { Message } from '../../libs/enums/common.enum.js';
import type { T } from '../../libs/types/common.js';
import type { Model, ObjectId, Types } from 'mongoose';
import { Comment, Comments } from '../../libs/dto/comment/comment.js';
import { CommentInput, CommentsInquiry } from '../../libs/dto/comment/comment.input.js';
import { CommentUpdate } from '../../libs/dto/comment/comment.update.js';

@Injectable()
export class CommentService {
    constructor(
        @InjectModel('Comment') private readonly commentModel: Model<Comment>,
        private readonly memberService: MemberService,
        private readonly propertyService: PropertyService,
        private readonly boardArticleService: BoardArticleService,
    ) { }

    public async createComment(memberId: Types.ObjectId, input: CommentInput): Promise<Comment> {
        input.memberId = memberId;

        try {
            const result = await this.commentModel.create(input);

            await this.memberService.memberStatsEditor({
                _id: memberId,
                targetKey: 'memberComments',
                modifier: 1,
            });

            return result;
        } catch (err) {
            console.log('Error, Service.model:', err instanceof Error ? err.message : err);
            throw new BadRequestException(Message.CREATE_FAILED);
        }
    }

    public async updateComment(memberId: Types.ObjectId, input: CommentUpdate): Promise<Comment> {
        const { _id, commentStatus } = input;

        const result = await this.commentModel
            .findOneAndUpdate(
                {
                    _id: _id,
                    memberId: memberId,
                    commentStatus: CommentStatus.ACTIVE,
                },
                input,
                { new: true },
            )
            .exec();

        if (!result) throw new InternalServerErrorException(Message.UPDATE_FAILED);

        if (commentStatus === CommentStatus.DELETE) {
            await this.memberService.memberStatsEditor({
                _id: memberId,
                targetKey: 'memberComments',
                modifier: -1,
            });
        }

        return result;
    }

    public async getComments(memberId: Types.ObjectId | null, input: CommentsInquiry): Promise<Comments> {
        const { page, limit, sort, direction, search } = input;

        const match: T = {
            commentStatus: CommentStatus.ACTIVE,
            commentRefId: shapeIntoMongoObjectId(search.commentRefId),
        };

        const sortQuery: T = {
            [sort ?? 'createdAt']: direction ?? -1,
        };

        const result = await this.commentModel
            .aggregate([
                { $match: match },
                { $sort: sortQuery },
                {
                    $facet: {
                        list: [
                            { $skip: (page - 1) * limit },
                            { $limit: limit },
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

    public async removeCommentByAdmin(input: ObjectId): Promise<Comment> {
        const result = await this.commentModel.findByIdAndDelete(input);
        if (!result) throw new InternalServerErrorException(Message.REMOVE_FAILED);
        return result;
    }

}
