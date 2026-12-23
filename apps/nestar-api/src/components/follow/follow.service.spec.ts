import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Types, type Model } from 'mongoose';
import { expect, it, vi } from 'vitest';
import type { Follow } from '../../libs/dto/follow/follow.js';
import type { Member } from '../../libs/dto/member/member.js';
import { FollowService } from './follow.service.js';

function setup() {
    const followerId = new Types.ObjectId();
    const followingId = new Types.ObjectId();
    const session = {};
    const target = { memberFollowers: 0, save: vi.fn() };
    const exec = vi.fn().mockResolvedValue(target);
    const members = {
        findOne: vi.fn(() => ({ session: () => ({ exec }) })),
        updateOne: vi.fn().mockResolvedValue({ matchedCount: 1 }),
    };
    const follows = {
        db: { transaction: (run: (s: object) => unknown) => run(session) },
        updateOne: vi.fn().mockResolvedValueOnce({ upsertedCount: 1 }).mockResolvedValue({ upsertedCount: 0 }),
        deleteOne: vi.fn().mockResolvedValueOnce({ deletedCount: 1 }).mockResolvedValue({ deletedCount: 0 }),
        exists: vi.fn(),
        aggregate: vi.fn().mockReturnValue({ exec: async () => [{ list: [], metaCounter: [] }] }),
    };
    const service = new FollowService(follows as unknown as Model<Follow>, members as unknown as Model<Member>);
    return { service, follows, members, followerId, followingId, target, exec, session };
}

it('changes both counts once per relationship change', async () => {
    const { service, members, followerId, followingId, target, session } = setup();
    for (let i = 0; i < 2; i++) {
        const result = await service.subscribe(followerId, followingId.toString());
        expect(result.memberFollowers).toBe(1);
        expect(result.meFollowed).toEqual([{ followerId, followingId, myFollowing: true }]);
    }
    for (let i = 0; i < 2; i++) {
        const result = await service.unsubscribe(followerId, followingId.toString());
        expect(result.memberFollowers).toBe(0);
        expect(result.meFollowed).toEqual([]);
    }
    expect(target.save).toHaveBeenCalledTimes(2);
    expect(members.updateOne.mock.calls).toEqual([1, -1].map(memberFollowing => [
        { _id: followerId }, { $inc: { memberFollowing } }, { session },
    ]));
});

it('rejects self, invalid and unavailable targets before writing', async () => {
    const { service, follows, followerId, followingId, exec } = setup();
    await expect(service.subscribe(followerId, followerId.toString())).rejects.toThrow(BadRequestException);
    await expect(service.subscribe(followerId, 'bad')).rejects.toThrow(BadRequestException);
    exec.mockResolvedValueOnce(null);
    await expect(service.subscribe(followerId, followingId.toString())).rejects.toThrow(NotFoundException);
    expect(follows.updateOne).not.toHaveBeenCalled();
});

it('checks the viewer against the requested profile', async () => {
    const { service, follows, followerId, followingId } = setup();
    follows.exists.mockResolvedValueOnce({}).mockResolvedValueOnce(null);
    expect(await service.checkFollowExistence(followerId, followingId)).toEqual([{ followerId, followingId, myFollowing: true }]);
    expect(follows.exists).toHaveBeenCalledWith({ followerId, followingId });
    expect(await service.checkFollowExistence(followingId, followerId)).toEqual([]);
});

it('paginates the correct side of each relationship', async () => {
    const { service, follows, followerId, followingId } = setup();
    const page = { page: 2, limit: 5 };
    await service.getMemberFollowings({ ...page, search: { followerId: followerId.toString() } });
    await service.getMemberFollowers({ ...page, search: { followingId: followingId.toString() } });
    const [outgoing, incoming] = follows.aggregate.mock.calls.map(([pipeline]) => pipeline);
    expect(outgoing[0].$match).toEqual({ followerId });
    expect(incoming[0].$match).toEqual({ followingId });
    expect(outgoing[2].$lookup.localField).toBe('followingId');
    expect(incoming[2].$lookup.localField).toBe('followerId');
    expect(incoming.at(-1).$facet.list).toEqual([{ $skip: 5 }, { $limit: 5 }]);
});
