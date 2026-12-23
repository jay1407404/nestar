import { Types, type Model } from 'mongoose';
import { expect, it, vi } from 'vitest';
import { LikeGroup } from '../../libs/enums/like.enum.js';
import type { Like } from '../../libs/dto/like/like.js';
import { LikeService } from './like.service.js';

it('checks, adds and removes a like within the requested group', async () => {
    const memberId = new Types.ObjectId();
    const likeRefId = new Types.ObjectId();
    const input = { memberId, likeRefId, likeGroup: LikeGroup.MEMBER };
    const exec = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(null)
        .mockResolvedValueOnce(input).mockResolvedValueOnce(input);
    const findOne = vi.fn(() => ({ exec }));
    const findOneAndDelete = vi.fn(() => ({ exec: async () => input }));
    const create = vi.fn();
    const service = new LikeService({ findOne, findOneAndDelete, create } as unknown as Model<Like>);

    await expect(service.checkLikeExistence(input)).resolves.toEqual([]);
    await expect(service.toggleLike(input)).resolves.toBe(1);
    expect(create).toHaveBeenCalledWith(input);
    await expect(service.checkLikeExistence(input)).resolves.toEqual([{ memberId, likeRefId, myFavorite: true }]);
    await expect(service.toggleLike(input)).resolves.toBe(-1);
    expect(findOneAndDelete).toHaveBeenCalledWith(input);
    expect(findOne.mock.calls).toEqual([[input], [input], [input], [input]]);
});
