import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, Public, SignInService } from '@nestjs/authentication';
import { ThrottlerGuard } from '@nestjs/throttler';
import { CredentialsService } from './credentials.service.js';
import { signInSchema } from './auth.schemas.js';
import type { SignInInput } from './auth.schemas.js';
import type { AuthResponse, AuthUser } from './auth.types.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly credentials: CredentialsService,
    private readonly signIns: SignInService,
  ) {}

  @Public()
  @Post('sign-in')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @UseGuards(ThrottlerGuard)
  async signIn(
    @Body({ schema: signInSchema }) input: SignInInput,
  ): Promise<AuthResponse> {
    const user = await this.credentials.verify(input.email, input.password);
    if (!user) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'INVALID_CREDENTIALS',
        message: 'Email or password is incorrect',
      });
    }
    await this.signIns.signIn(user.id, { method: 'password' });
    return { user };
  }

  @Get('me')
  @Header('Cache-Control', 'no-store')
  me(@CurrentUser() user: AuthUser): AuthResponse {
    return { user };
  }

  @Public()
  @Post('sign-out')
  @HttpCode(204)
  @Header('Cache-Control', 'no-store')
  async signOut(): Promise<void> {
    // Clearing an expired or already-revoked session is still a successful exit.
    await this.signIns.signOut();
  }
}
