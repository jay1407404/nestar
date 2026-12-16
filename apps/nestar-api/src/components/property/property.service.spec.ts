import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { expect, it } from 'vitest';
import { PropertyService } from './property.service.js';

it('resolves PropertyService with only the Property model', async () => {
    const module = await Test.createTestingModule({
        providers: [PropertyService, { provide: getModelToken('Property'), useValue: {} }],
    }).compile();

    expect(module.get(PropertyService)).toBeInstanceOf(PropertyService);
    await module.close();
});
