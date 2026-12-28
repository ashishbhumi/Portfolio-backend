import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';

import { AdminsModule } from '@/modules/admins/admins.module';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

/** Global so the app-wide JwtAuthGuard can inject JwtService + AdminsRepository. */
@Global()
@Module({
  imports: [AdminsModule, JwtModule.register({})],
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService, JwtModule, AdminsModule],
})
export class AuthModule {}
