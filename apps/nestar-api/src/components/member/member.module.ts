import { Module } from '@nestjs/common';
import { MemberResolver } from './member.resolver.js';
import { MemberService } from './member.service.js';
import { MongooseModule } from '@nestjs/mongoose';
import MemberSchema from '../../schemas/Member.model.js';
import { AuthModule } from '../auth/auth.module.js';
import { ViewModule } from '../view/view.module.js';

@Module({
  imports: [MongooseModule.forFeature([{
    name: 'Member',
    schema: MemberSchema
  },
  ]),
    AuthModule,
    ViewModule
  ],
  providers: [MemberResolver, MemberService],
  exports: [MemberService],
})
export class MemberModule { }
