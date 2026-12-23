import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Like, MeLiked } from '../../libs/dto/like/like.js';
import { LikeInput } from '../../libs/dto/like/like.input.js';
import { Message } from '../../libs/enums/common.enum.js';
import { T } from '../../libs/types/common.js';

@Injectable()
export class LikeService {
    constructor(@InjectModel('Like') private readonly likeModel: Model<Like>) { }

    public async toggleLike(input: LikeInput): Promise<number> {
        const search: T = { memberId: input.memberId, likeRefId: input.likeRefId, likeGroup: input.likeGroup },
            exist = await this.likeModel.findOne(search).exec();
        let modifier = 1;

        if (exist) {
            await this.likeModel.findOneAndDelete(search).exec();
            modifier = -1;
        } else {
            try {
                await this.likeModel.create(input);
            } catch (err) {
                console.log('Error, Service.model:', err instanceof Error ? err.message : err);
                throw new BadRequestException(Message.CREATE_FAILED);
            }
        }

        console.log(`- Like modifier ${modifier} -`);
        return modifier;
    }

    public async checkLikeExistence(input: LikeInput): Promise<MeLiked[]> {
        const { memberId, likeRefId, likeGroup } = input;
        const result = await this.likeModel.findOne({ memberId, likeRefId, likeGroup }).exec();
        return result ? [{ memberId: memberId, likeRefId: likeRefId, myFavorite: true }] : [];
    }
}
