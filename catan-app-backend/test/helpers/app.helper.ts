import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { AppModule } from '../../src/app.module';
import { SupabaseAuthGuard } from '../../src/auth/supabase-auth.guard';
import { MockSupabaseAuthGuard } from './mock-auth.guard';

export interface TestApp {
  app: INestApplication;
  dataSource: DataSource;
}

export async function createTestApp(): Promise<TestApp> {
  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideGuard(SupabaseAuthGuard)
    .useClass(MockSupabaseAuthGuard)
    .compile();

  const app = moduleFixture.createNestApplication();
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
  );
  await app.init();

  const dataSource = moduleFixture.get<DataSource>(DataSource);

  return { app, dataSource };
}

/**
 * Returns an Authorization header value for a given supabaseId + email.
 * The MockSupabaseAuthGuard will parse this without hitting Supabase.
 */
export function authHeader(supabaseId: string, email: string): string {
  return `Bearer test:${supabaseId}:${email}`;
}
