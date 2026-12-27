import { Controller, Get } from '@nestjs/common';
import { BatchService } from './batch.service.js';

@Controller()
export class BatchController {
  constructor(private readonly BatchService: BatchService) { }

  @Get()
  getHello(): string {
    return this.BatchService.getHello();
  }
}
