import { Module } from '@nestjs/common';
import { MemberResolver } from './member.resolver.js';
import { MemberService } from './member.service.js';
import { Mongoose } from 'mongoose';
import { MongooseModule } from '@nestjs/mongoose';
import MemberSchema from '../../schemas/Member.model.js';

@Module({
  imports: [
    MongooseModule.forFeature([{name: "Member", schema: MemberSchema}])
  ],
  providers: [MemberResolver, MemberService]
})
export class MemberModule {}
