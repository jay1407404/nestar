import { Module } from '@nestjs/common';
import { ViewService } from './view.service.js';
import { MongooseModule } from '@nestjs/mongoose';
import ViewSchema from '../../schemas/View.model.js';

@Module({
    imports: [MongooseModule.forFeature([{ name: 'View', schema: ViewSchema }])],
    providers: [ViewService],
    exports: [ViewService],
})
export class ViewModule {}
