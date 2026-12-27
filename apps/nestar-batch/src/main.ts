import { NestFactory } from '@nestjs/core';
import { BatchModule } from './batch.module.js';

async function bootstrap() {
  const app = await NestFactory.create(BatchModule);
  await app.listen(process.env.PORT_BATCH ?? 3000);
}
await bootstrap();
