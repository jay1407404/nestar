import { InternalServerErrorException } from '@nestjs/common';
import { Types } from 'mongoose';
import { expect, it, vi } from 'vitest';
import { BoardArticleResolver } from './board-article.resolver.js';
import { BoardArticleService } from './board-article.service.js';

function setup(active: boolean) {
    const _id = new Types.ObjectId();
    const findOne = vi.fn(() => ({ exec: async () => active ? { _id } : null }));
    const toggleLike = vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(-1);
    const service = new BoardArticleService(
        { findOne } as never, {} as never, {} as never, { toggleLike } as never,
    );
    const stats = vi.spyOn(service, 'boardArticleStatsEditor').mockResolvedValue({ _id } as never);
    const resolver = new BoardArticleResolver(service);
    const memberId = new Types.ObjectId();
    const toggle = () => resolver.likeTargetBoardArticle(_id.toString(), memberId as never);
    return { _id, memberId, toggle, findOne, toggleLike, stats };
}

it('applies both like and unlike modifiers to articleLikes', async () => {
    const { _id, memberId, toggle, toggleLike, stats } = setup(true);
    for (const modifier of [1, -1]) {
        await expect(toggle()).resolves.toEqual({ _id });
        expect(toggleLike).toHaveBeenLastCalledWith({ memberId, likeRefId: _id, likeGroup: 'ARTICLE' });
        expect(stats).toHaveBeenLastCalledWith({ _id, targetKey: 'articleLikes', modifier });
    }
});

it('skips the toggle when no active article matches', async () => {
    const { _id, toggle, findOne, toggleLike, stats } = setup(false);
    await expect(toggle()).rejects.toThrow(InternalServerErrorException);
    expect(findOne).toHaveBeenCalledWith({ _id, articleStatus: 'ACTIVE' });
    expect(toggleLike).not.toHaveBeenCalled();
    expect(stats).not.toHaveBeenCalled();
});
