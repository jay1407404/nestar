import { Module } from '@nestjs/common';
import { CommentResolver } from './comment.resolver.js';
import { CommentService } from './comment.service.js';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module.js';
import { MemberModule } from '../member/member.module.js';
import { PropertyModule } from '../property/property.module.js';
import { BoardArticleModule } from '../board-article/board-article.module.js';
import CommentSchema from '../../schemas/Comment.model.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: 'Comment',
        schema: CommentSchema,
      },
    ]),
    AuthModule,
    MemberModule,
    PropertyModule,
    BoardArticleModule,
  ],
  providers: [CommentResolver, CommentService],
})
export class CommentModule { }
