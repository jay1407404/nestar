import { Module } from '@nestjs/common';
import { LikeService } from './like.service.js';
import { MongooseModule } from '@nestjs/mongoose';
import LikeSchema from '../../schemas/Like.model.js';

@Module({
    imports: [
        MongooseModule.forFeature([
            {
                name: 'Like',
                schema: LikeSchema,
            },
        ]),
    ],
    providers: [LikeService],
    exports: [LikeService],
})
export class LikeModule { }
