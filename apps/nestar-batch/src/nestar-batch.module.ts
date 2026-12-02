import { Module } from '@nestjs/common';
import { NestarBatchController } from './nestar-batch.controller.js';
import { NestarBatchService } from './nestar-batch.service.js';

@Module({
  imports: [],
  controllers: [NestarBatchController],
  providers: [NestarBatchService],
})
export class NestarBatchModule {}
