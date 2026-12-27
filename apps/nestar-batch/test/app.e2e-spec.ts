import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { SchedulerRegistry } from '@nestjs/schedule';
import { DatabaseModule } from '../src/database/database.module.js';
import { BatchModule } from '../src/batch.module.js';

describe('BatchController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [BatchModule],
    })
      .overrideModule(DatabaseModule)
      .useModule(class TestDatabaseModule {})
      .overrideProvider(getModelToken('Property')).useValue({})
      .overrideProvider(getModelToken('Member')).useValue({})
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Welcome to Nestar BATCH   Server!');
  });

  it('registers all three batch jobs', () => {
    const jobs = app.get(SchedulerRegistry).getCronJobs();
    expect([...jobs.keys()].sort()).toEqual(['BATCH_ROLLBACK', 'BATCH_TOP_AGENTS', 'BATCH_TOP_PROPERTIES']);
  });

  afterEach(async () => {
    await app.close();
  });
});
