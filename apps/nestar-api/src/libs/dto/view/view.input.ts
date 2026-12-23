import { Field, InputType } from '@nestjs/graphql';
import { IsNotEmpty, IsOptional, Length } from 'class-validator';
import { MemberAuthType, MemberType } from '../../enums/member.enum.js';
import type { Types } from 'mongoose';
import { ViewGroup } from '../../enums/view.enum.js';

@InputType()
export class ViewInput {
    @IsNotEmpty()
    @Field(() => String)
    memberId: Types.ObjectId;

    @IsNotEmpty()
    @Field(() => String)
    viewRefId: Types.ObjectId;

    @IsNotEmpty()
    @Field(() => ViewGroup)
    viewGroup: ViewGroup;
}
