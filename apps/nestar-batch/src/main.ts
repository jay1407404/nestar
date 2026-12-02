import { NestFactory } from '@nestjs/core';
import { NestarBatchModule } from './nestar-batch.module.js';

async function bootstrap() {
  const app = await NestFactory.create(NestarBatchModule);
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
