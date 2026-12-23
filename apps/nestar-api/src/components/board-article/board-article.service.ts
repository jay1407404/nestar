import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { MemberService } from '../member/member.service.js';
import { LikeService } from '../like/like.service.js';
import { LikeGroup } from '../../libs/enums/like.enum.js';
import type { LikeInput } from '../../libs/dto/like/like.input.js';
import { ViewService } from '../view/view.service.js';
import { lookupMember, shapeIntoMongoObjectId } from '../../libs/config.js';
import { Message } from '../../libs/enums/common.enum.js';
import { BoardArticleStatus } from '../../libs/enums/board-article.enum.js';
import { ViewGroup } from '../../libs/enums/view.enum.js';
import type { StatisticModifier, T } from '../../libs/types/common.js';
import type { Model, ObjectId, Types } from 'mongoose';
import { BoardArticle, BoardArticles } from '../../libs/dto/board-article/board-article.js';
import { AllBoardArticlesInquiry, BoardArticleInput, BoardArticlesInquiry } from '../../libs/dto/board-article/board-article.input.js';
import { BoardArticleUpdate } from '../../libs/dto/board-article/board-article.update.js';
import { InjectModel } from '@nestjs/mongoose';

@Injectable()
export class BoardArticleService {
    constructor(
        @InjectModel('BoardArticle') private readonly boardArticleModel: Model<BoardArticle>,
        private readonly memberService: MemberService,
        private readonly viewService: ViewService,
        private readonly likeService: LikeService,
    ) { }

    public async createBoardArticle(memberId: Types.ObjectId, input: BoardArticleInput): Promise<BoardArticle> {
        input.memberId = memberId;

        try {
            const result = await this.boardArticleModel.create(input);

            await this.memberService.memberStatsEditor({
                _id: result.memberId,
                targetKey: 'memberArticles',
                modifier: 1,
            });

            return result;
        } catch (err) {
            console.log('Error, Service.model:', err instanceof Error ? err.message : err);
            throw new BadRequestException(Message.CREATE_FAILED);
        }
    }

    public async getBoardArticle(memberId: Types.ObjectId | null, articleId: Types.ObjectId): Promise<BoardArticle> {
        const search: T = {
            _id: articleId,
            articleStatus: BoardArticleStatus.ACTIVE,
        };

        const targetArticle = await this.boardArticleModel.findOne(search).lean().exec();

        if (!targetArticle) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

        if (memberId) {
            const viewInput = {
                memberId: memberId,
                viewRefId: articleId,
                viewGroup: ViewGroup.ARTICLE,
            };

            const newView = await this.viewService.recordView(viewInput);

            if (newView) {
                await this.boardArticleStatsEditor({
                    _id: articleId,
                    targetKey: 'articleViews',
                    modifier: 1,
                });

                targetArticle.articleViews++;
            }

            const likeInput = { memberId, likeRefId: articleId, likeGroup: LikeGroup.ARTICLE };
            targetArticle.meLiked = await this.likeService.checkLikeExistence(likeInput);
        }

        targetArticle.memberData = await this.memberService.getMember(null, targetArticle.memberId);

        return targetArticle;
    }

    public async updateBoardArticle(memberId: Types.ObjectId, input: BoardArticleUpdate): Promise<BoardArticle> {
        const { _id, articleStatus } = input;

        const result = await this.boardArticleModel
            .findOneAndUpdate(
                {
                    _id: _id,
                    memberId: memberId,
                    articleStatus: BoardArticleStatus.ACTIVE,
                },
                input,
                { new: true },
            )
            .exec();

        if (!result) throw new InternalServerErrorException(Message.UPDATE_FAILED);

        if (articleStatus === BoardArticleStatus.DELETE) {
            await this.memberService.memberStatsEditor({
                _id: memberId,
                targetKey: 'memberArticles',
                modifier: -1,
            });
        }

        return result;
    }

    public async getBoardArticles(memberId: ObjectId | null, input: BoardArticlesInquiry): Promise<BoardArticles> {
        const { page, limit, sort, direction, search } = input;

        const match: T = {
            articleStatus: BoardArticleStatus.ACTIVE,
        };

        const sortQuery: T = {
            [sort ?? 'createdAt']: direction ?? -1,
        };

        if (search.memberId) {
            match.memberId = shapeIntoMongoObjectId(search.memberId);
        }

        if (search.articleCategory) {
            match.articleCategory = search.articleCategory;
        }

        if (search.text) {
            match.articleTitle = {
                $regex: new RegExp(search.text, 'i'),
            };
        }

        const result = await this.boardArticleModel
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
                        metaCounter: [
                            { $count: 'total' },
                        ],
                    },
                },
            ])
            .exec();

        if (!result.length) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

        return result[0];
    }

    public async likeTargetBoardArticle(memberId: Types.ObjectId, likeRefId: Types.ObjectId): Promise<BoardArticle> {
        const target = await this.boardArticleModel
            .findOne({ _id: likeRefId, articleStatus: BoardArticleStatus.ACTIVE })
            .exec();
        if (!target) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

        const input: LikeInput = { memberId, likeRefId, likeGroup: LikeGroup.ARTICLE };
        const modifier = await this.likeService.toggleLike(input);
        return await this.boardArticleStatsEditor({ _id: target._id, targetKey: 'articleLikes', modifier });
    }

    public async getAllBoardArticlesByAdmin(input: AllBoardArticlesInquiry): Promise<BoardArticles> {
        const { page, limit, sort, direction, search } = input;

        const match: T = {};
        const sortQuery: T = { [sort ?? 'createdAt']: direction ?? -1 };

        if (search.articleStatus) match.articleStatus = search.articleStatus;
        if (search.articleCategory) match.articleCategory = search.articleCategory;
        if (search.text) match.articleTitle = { $regex: new RegExp(search.text, 'i') };

        const result = await this.boardArticleModel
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

    public async updateBoardArticleByAdmin(input: BoardArticleUpdate): Promise<BoardArticle> {
        const { _id, articleStatus } = input;

        const result = await this.boardArticleModel
            .findOneAndUpdate({ _id: _id }, input, { new: true })
            .exec();

        if (!result) throw new InternalServerErrorException(Message.UPDATE_FAILED);

        return result;
    }

    public async removeBoardArticleByAdmin(articleId: ObjectId): Promise<BoardArticle> {
        const result = await this.boardArticleModel
            .findOneAndDelete({
                _id: articleId,
                articleStatus: BoardArticleStatus.DELETE,
            })
            .exec();

        if (!result) throw new InternalServerErrorException(Message.REMOVE_FAILED);

        return result;
    }


    public async boardArticleStatsEditor(input: StatisticModifier): Promise<BoardArticle> {
        const { _id, targetKey, modifier } = input;

        return await this.boardArticleModel
            .findOneAndUpdate(
                { _id: _id },
                { $inc: { [targetKey]: modifier } },
                { new: true },
            )
            .orFail(() => new InternalServerErrorException(Message.UPDATE_FAILED))
            .exec();
    }
}
