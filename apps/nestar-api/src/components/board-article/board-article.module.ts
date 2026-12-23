import { Module } from '@nestjs/common';
import { BoardArticleResolver } from './board-article.resolver.js';
import { BoardArticleService } from './board-article.service.js';
import { MongooseModule } from '@nestjs/mongoose';
import BoardArticleSchema from '../../schemas/BoardArticle.model.js';
import { AuthModule } from '../auth/auth.module.js';
import { MemberModule } from '../member/member.module.js';
import { ViewModule } from '../view/view.module.js';
import { LikeModule } from '../like/like.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([
  {
    name: 'BoardArticle',
    schema: BoardArticleSchema
   },
  ]),
  AuthModule,
  MemberModule,
  LikeModule,
  ViewModule,
  ],
  providers: [BoardArticleResolver, BoardArticleService],
  exports: [BoardArticleService],
})
export class BoardArticleModule {}
