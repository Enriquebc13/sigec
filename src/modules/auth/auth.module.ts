import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { AuthController } from './infrastructure/controllers/auth.controller';
import { LocalStrategy } from './infrastructure/strategies/local.strategy';
import { JwtStrategy } from './infrastructure/strategies/jwt.strategy';

import { LoginUseCase } from './application/use-cases/login.use-case';
import { UsersModule } from 'src/modules/users/users.module';
import type { IUserRepository } from 'src/modules/users/domain/interfaces/user.repository.interface';
import { JwtAuthGuard } from './infrastructure/guards/jwt-auth.guard';
import { RolesGuard } from './infrastructure/guards/roles.guard';
import { PasswordResetController } from './infrastructure/controllers/password-reset.controller';
import { ResetPasswordUseCase } from './application/use-cases/reset-password.use-case';
import { ChangePasswordUseCase } from './application/use-cases/change-password.use-case';
import { AttemptLimiter } from './application/services/attempt-limiter';

@Module({
  imports: [
    UsersModule,
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: {
          expiresIn:
            (configService.get<string>('JWT_EXP') || '24h') as
              `${number}${'s' | 'm' | 'h' | 'd'}`,
        },
      }),
    }),
  ],
  controllers: [AuthController, PasswordResetController],
  providers: [
    LocalStrategy,
    JwtStrategy,
    JwtAuthGuard,
    RolesGuard,
    AttemptLimiter,
    ResetPasswordUseCase,
    ChangePasswordUseCase,
    {
      provide: LoginUseCase,
      useFactory: (
        userRepo: IUserRepository,
        jwtService: JwtService,
      ) => new LoginUseCase(userRepo, jwtService),
      inject: ['IUserRepository', JwtService],
    },
  ],
  exports: [JwtAuthGuard, RolesGuard],
})
export class AuthModule {}