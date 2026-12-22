import { Global, Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { randomBytes } from 'crypto';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { USER_MODEL, UserSchema } from './user.schema';
import { ProjectsModule } from '../projects/projects.module';

/** Global so any controller can use JwtAuthGuard without importing this module. */
@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        let secret = config.get<string>('JWT_SECRET');
        if (!secret) {
          secret = randomBytes(32).toString('hex');
          new Logger('AuthModule').warn(
            'JWT_SECRET not set — using a random secret; everyone is logged out on restart',
          );
        }
        return { secret, signOptions: { expiresIn: '7d' } };
      },
    }),
    MongooseModule.forFeature([{ name: USER_MODEL, schema: UserSchema }]),
    ProjectsModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard],
  exports: [JwtModule, JwtAuthGuard],
})
export class AuthModule {}
