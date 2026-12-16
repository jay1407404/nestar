import { MemberService } from '../member/member.service.js';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { expect, it } from 'vitest';
import { PropertyService } from './property.service.js';

it('resolves PropertyService with the Property model and MemberService', async () => {
    const module = await Test.createTestingModule({
        providers: [PropertyService, { provide: MemberService, useValue: {} }, { provide: getModelToken('Property'), useValue: {} }],
    }).compile();

    expect(module.get(PropertyService)).toBeInstanceOf(PropertyService);
    await module.close();
});
