import { Types } from 'mongoose';
import { expect, it, vi } from 'vitest';
import { LikeGroup } from '../../libs/enums/like.enum.js';
import { PropertyService } from '../property/property.service.js';
import { BoardArticleService } from '../board-article/board-article.service.js';

it.each([LikeGroup.PROPERTY, LikeGroup.ARTICLE])('returns viewer likes for %s details', async (likeGroup) => {
    const memberId = new Types.ObjectId();
    const likeRefId = new Types.ObjectId();
    const liked = [{ memberId, likeRefId, myFavorite: true }];
    const checkLikeExistence = vi.fn().mockResolvedValueOnce(liked).mockResolvedValueOnce([]);
    const model = { findOne: () => ({ lean: () => ({ exec: async () => ({ _id: likeRefId, memberId }) }) }) };
    const deps = [model, { getMember: vi.fn() }, { recordView: vi.fn() }, { checkLikeExistence }] as const;
    const get = (viewer: Types.ObjectId | null) => likeGroup === LikeGroup.PROPERTY
        ? new PropertyService(...deps as unknown as ConstructorParameters<typeof PropertyService>).getProperty(viewer, likeRefId)
        : new BoardArticleService(...deps as unknown as ConstructorParameters<typeof BoardArticleService>).getBoardArticle(viewer, likeRefId);

    expect(await get(null)).not.toHaveProperty('meLiked');
    expect(checkLikeExistence).not.toHaveBeenCalled();
    expect(await get(memberId)).toMatchObject({ meLiked: liked });
    expect(checkLikeExistence).toHaveBeenCalledWith({ memberId, likeRefId, likeGroup });
    expect(await get(memberId)).toMatchObject({ meLiked: [] });
});
