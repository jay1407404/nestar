import { expect, it, vi } from 'vitest';
import { Readable } from 'node:stream';
import { readFile, rm } from 'node:fs/promises';
import type { ObjectId } from 'mongoose';
import { MemberResolver } from './member.resolver.js';
import { MemberService } from './member.service.js';
import { MemberStatus } from '../../libs/enums/member.enum.js';

const memberId = 'test-member' as unknown as ObjectId;
const file = () => Promise.resolve({
    filename: 'avatar.png', mimetype: 'image/png', createReadStream: () => Readable.from(['photo']),
});

function setup(matchedCount: number) {
    const updateOne = vi.fn().mockReturnValue({ exec: async () => ({ matchedCount }) });
    const service = new MemberService({ updateOne } as never, {} as never, {} as never);
    return { resolver: new MemberResolver(service), updateOne };
}

it('stores the photo path on the authenticated active member', async () => {
    const { resolver, updateOne } = setup(1);
    const url = await resolver.imageUploader(file(), 'members', memberId);
    try {
        expect(await readFile(url, 'utf8')).toBe('photo');
        expect(updateOne).toHaveBeenCalledWith(
            { _id: memberId, memberStatus: MemberStatus.ACTIVE }, { $set: { memberImage: url } },
        );
    } finally {
        await rm(url, { force: true });
    }
});

it('removes the new upload if no active member matches', async () => {
    const { resolver, updateOne } = setup(0);
    await expect(resolver.imageUploader(file(), 'member', memberId)).rejects.toThrow();
    await expect(readFile(updateOne.mock.calls[0][1].$set.memberImage)).rejects.toMatchObject({ code: 'ENOENT' });
});
