import { type ExecutionContext, ForbiddenException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { MemberType } from '../../libs/enums/member.enum.js';
import { AuthService } from '../auth/auth.service.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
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

it('rejects ordinary users and allows agents to create properties', async () => {
    const handler = PropertyResolver.prototype.createProperty;
    const reflector = new Reflector();
    expect(reflector.get(GUARDS_METADATA, handler)).toContain(RolesGuard);
    const jwt = new JwtService({ secret: 'local-test-only' });
    const guard = new RolesGuard(reflector, new AuthService(jwt));

    function authorize(memberType: MemberType) {
        const token = jwt.sign({ _id: new Types.ObjectId().toString(), memberType });
        const req = { headers: { authorization: 'Bearer ' + token }, body: {} };
        return guard.canActivate({
            getHandler: () => handler,
            getType: () => 'graphql',
            getArgByIndex: () => ({ req }),
        } as unknown as ExecutionContext);
    }

    await expect(authorize(MemberType.USER)).rejects.toThrow(ForbiddenException);
    await expect(authorize(MemberType.AGENT)).resolves.toBe(true);
});
