import { FollowModule } from '../follow/follow.module.js';
import { Module } from '@nestjs/common';
import { MemberResolver } from './member.resolver.js';
import { MemberService } from './member.service.js';
import { MongooseModule } from '@nestjs/mongoose';
import MemberSchema from '../../schemas/Member.model.js';
import { AuthModule } from '../auth/auth.module.js';
import { ViewModule } from '../view/view.module.js';
import { LikeModule } from '../like/like.module.js';

@Module({
  imports: [MongooseModule.forFeature([{
    name: 'Member',
    schema: MemberSchema
  },
  ]),
    AuthModule,
    ViewModule,
    FollowModule,
    LikeModule
  ],
  providers: [MemberResolver, MemberService],
  exports: [MemberService],
})
export class MemberModule { }
