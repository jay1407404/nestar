import { Module } from '@nestjs/common';
import { MemberResolver } from './member.resolver.js';
import { MemberService } from './member.service.js';
import { MongooseModule } from '@nestjs/mongoose';
import MemberSchema from '../../schemas/Member.model.js';

@Module({
  imports: [
    MongooseModule.forFeatureAsync([{
      name: 'Member',
      useFactory: () => MemberSchema.clone().set(
        'collection',
        process.env.NODE_ENV === 'production' ? 'members' : 'member',
      ),
    }]),
  ],
  providers: [MemberResolver, MemberService]
})
export class MemberModule {}
