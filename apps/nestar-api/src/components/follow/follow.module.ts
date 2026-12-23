import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import FollowSchema from '../../schemas/Follow.model.js';
import MemberSchema from '../../schemas/Member.model.js';
import { AuthModule } from '../auth/auth.module.js';
import { FollowResolver } from './follow.resolver.js';
import { FollowService } from './follow.service.js';

@Module({
    imports: [
        AuthModule,
        MongooseModule.forFeature([
            { name: 'Follow', schema: FollowSchema },
            { name: 'Member', schema: MemberSchema },
        ]),
    ],
    providers: [FollowResolver, FollowService],
    exports: [FollowService],
})
export class FollowModule {}
