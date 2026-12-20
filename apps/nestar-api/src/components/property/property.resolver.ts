import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { PropertyService } from './property.service.js';
import { Property } from '../../libs/dto/property/property.js';
import { PropertyInput } from '../../libs/dto/property/ptoperty.input.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { MemberType } from '../../libs/enums/member.enum.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { UseGuards } from '@nestjs/common';
import type { ObjectId, Types } from 'mongoose';
import { AuthMember } from '../auth/decorators/authMember.decorator.js';
import { WithoutGuard } from '../auth/guards/without.guard.js';
import { shapeIntoMongoObjectId } from '../../libs/config.js';

@Resolver()
export class PropertyResolver {

    constructor(private readonly propertyService: PropertyService) { }

    @Roles(MemberType.AGENT)
    @UseGuards(RolesGuard)
    @Mutation(() => Property)
    public async createProperty(
        @Args('input') input: PropertyInput,
        @AuthMember('_id') memberId: Types.ObjectId,
    ) {
        console.log('Mutation: createProperty');
        input.memberId = memberId;
        return this.propertyService.createProperty(input);
    }

    @UseGuards(WithoutGuard)
    @Query(() => Property)
    public async getProperty(
        @Args('propertyId') input: string,
        @AuthMember('_id') memberId: ObjectId | null,
    ) {
        console.log('Query: getProperty');
        const propertyId = shapeIntoMongoObjectId(input);
        return this.propertyService.getProperty(memberId, propertyId);
    }

}
