import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import type { SignOptions } from 'jsonwebtoken';
import { EmailModule } from '../email/email.module';
import { AdminAllowlist } from './admin-allowlist';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';
import { SignInLinkService } from './sign-in-link.service';

@Module({
  imports: [
    EmailModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_SECRET');
        if (!secret) {
          throw new Error(
            'JWT_SECRET must be set (see apps/api/.env and root .env.example)',
          );
        }
        // Keep access tokens short-lived so refresh-token rotation/revocation
        // governs session lifetime; a long-lived access JWT can't be revoked.
        const expiresIn = (config.get<string>('JWT_EXPIRES_IN') ??
          '15m') as SignOptions['expiresIn'];
        return {
          secret,
          signOptions: {
            expiresIn,
          },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AdminAllowlist, AuthService, JwtStrategy, SignInLinkService],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}
