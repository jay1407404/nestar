import { Field, ObjectType } from '@nestjs/graphql';
import type { Types } from 'mongoose';
import { LikeGroup } from '../../enums/like.enum.js';

@ObjectType()
export class MeLiked {
	@Field(() => String)
	memberId: Types.ObjectId;

	@Field(() => String)
	likeRefId: Types.ObjectId;

	@Field(() => Boolean)
	myFavorite: boolean;
}

@ObjectType()
export class Like {
	@Field(() => String)
	_id: Types.ObjectId;

	@Field(() => LikeGroup)
	likeGroup: LikeGroup;

	@Field(() => String)
	likeRefId: Types.ObjectId;

	@Field(() => String)
	memberId: Types.ObjectId;

	@Field(() => Date)
	createdAt: Date;

	@Field(() => Date)
	updatedAt: Date;
}


