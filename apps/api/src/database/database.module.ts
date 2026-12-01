import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { environmentSchema } from './environment.schema.js';
import type { Environment } from './environment.schema.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      skipProcessEnv: true,
      validationSchema: environmentSchema,
    }),
    DrizzleModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Environment, true>) => ({
        drizzle,
        connection: {
          connectionString: config.getOrThrow('DATABASE_URL', { infer: true }),
          application_name: 'seatlab-api',
          max: 5,
          connectionTimeoutMillis: 2_000,
          idleTimeoutMillis: 30_000,
          statement_timeout: 3_000,
        },
        logger: false,
      }),
    }),
  ],
})
export class DatabaseModule {}
