import { MemberService } from '../member/member.service.js';
import { Types } from 'mongoose';
import { expect, it, vi } from 'vitest';
import { PropertyInput } from '../../libs/dto/property/ptoperty.input.js';
import { PropertyResolver } from './property.resolver.js';
import { PropertyService } from './property.service.js';

it('uses the authenticated member as owner and returns the created property', async () => {
    const memberId = new Types.ObjectId();
    const input = new PropertyInput();
    input.memberId = new Types.ObjectId();
    const created = { _id: new Types.ObjectId(), memberId };
    const create = vi.fn().mockResolvedValue(created);
    const memberStatsEditor = vi.fn();
    const resolver = new PropertyResolver(
        new PropertyService({ create } as never, { memberStatsEditor } as unknown as MemberService),
    );

    await expect(resolver.createProperty(input, memberId)).resolves.toBe(created);
    expect(memberStatsEditor).toHaveBeenCalledWith({ _id: memberId, targetKey: 'memberProperties', modifier: 1 });
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ memberId }));
});
