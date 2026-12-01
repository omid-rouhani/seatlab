import { Module } from '@nestjs/common';
import { AuthenticationModule } from '@nestjs/authentication';
import { ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthController } from './auth.controller.js';
import { CredentialsService } from './credentials.service.js';
import { SessionAuth } from './session-auth.js';
import { SessionStore } from './session-store.js';
import { authenticationOptions } from './auth.config.js';
import { signInThrottle } from './auth.throttle.js';

@Module({
  imports: [
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: authenticationOptions,
    }),
    ThrottlerModule.forRoot(signInThrottle),
  ],
  controllers: [AuthController],
  providers: [CredentialsService, SessionAuth, SessionStore],
})
export class AuthModule {}
